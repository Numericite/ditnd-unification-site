// Outils communs aux scripts de capture du guide du back-office.
// Pilote le Chrome installé sur le poste (playwright-core, sans téléchargement
// de navigateur) et enregistre, pour chaque capture, l'image et la position
// des éléments à annoter dans le guide.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { COMPTES } from "./comptes.mjs";

const require = createRequire(
	process.env.PLAYWRIGHT_FROM
		? path.join(process.env.PLAYWRIGHT_FROM, "noop.js")
		: import.meta.url,
);
const { chromium } = require("playwright-core");

const here = path.dirname(fileURLToPath(import.meta.url));
export const OUT = path.resolve(here, "../captures");
export const BASE = process.env.GUIDE_BASE_URL || "http://localhost:3210";
const META_FILE = path.join(OUT, "captures.json");

mkdirSync(OUT, { recursive: true });

const readMeta = () => {
	try {
		return JSON.parse(readFileSync(META_FILE, "utf-8"));
	} catch {
		return {};
	}
};

export async function open({ width = 1280, height = 800, scale = 2 } = {}) {
	const browser = await chromium.launch({ channel: "chrome", headless: true });
	const context = await browser.newContext({
		viewport: { width, height },
		deviceScaleFactor: scale,
		locale: "fr-FR",
		timezoneId: "Europe/Paris",
		colorScheme: "light",
	});
	// Bandeau cookies du site public : consentement déjà donné.
	await context.addInitScript(() => {
		try {
			window.localStorage.setItem(
				"@codegouvfr/react-dsfr finalityConsent youtube-cartographie-matomo",
				JSON.stringify({
					youtube: true,
					cartographie: true,
					matomo: true,
					isFullConsent: true,
				}),
			);
		} catch {}
	});
	// Thème clair de l'admin, quel que soit le réglage du poste.
	await context.addCookies([
		{ name: "payload-theme", value: "light", url: BASE },
	]);
	const page = await context.newPage();
	page.setDefaultTimeout(20_000);
	return { browser, context, page, scale };
}

export async function login(page, email, password) {
	await page.goto(`${BASE}/admin/login`);
	await page.fill("#field-email", email);
	await page.fill("#field-password", password);
	await Promise.all([
		page.waitForURL((url) => !url.pathname.includes("/login")),
		page.click('button[type="submit"]'),
	]);
	await settle(page);
}

// Attend la fin du chargement : réseau au repos, plus aucun champ « fantôme »
// (shimmer) de l'admin, images chargées.
export async function settle(page, ms = 500) {
	await page.waitForLoadState("networkidle").catch(() => {});
	await page
		.waitForFunction(
			() =>
				document.querySelectorAll(".shimmer-effect").length === 0 &&
				[...document.images].every((img) => img.complete),
			null,
			{ timeout: 15_000 },
		)
		.catch(() => {});
	await page.waitForTimeout(ms);
}

const boxOf = async (page, target) => {
	const locator = typeof target === "string" ? page.locator(target) : target;
	const box = await locator.first().boundingBox();
	if (!box) throw new Error(`Élément introuvable ou masqué : ${target}`);
	return box;
};

const union = (boxes) => {
	const x = Math.min(...boxes.map((b) => b.x));
	const y = Math.min(...boxes.map((b) => b.y));
	const right = Math.max(...boxes.map((b) => b.x + b.width));
	const bottom = Math.max(...boxes.map((b) => b.y + b.height));
	return { x, y, width: right - x, height: bottom - y };
};

/**
 * Enregistre une capture.
 * - clip : sélecteur, locator, liste (union) ou rectangle {x,y,width,height} ; absent = fenêtre entière
 * - pad : marge autour du clip (px) ou {top,right,bottom,left}
 * - marks : { nom: sélecteur | locator | [sélecteurs] } — positions gardées pour les annotations
 */
export async function shot(
	page,
	name,
	{ clip, pad = 0, marks = {}, fullPage = false } = {},
) {
	const viewport = page.viewportSize();
	const scale = await page.evaluate(() => window.devicePixelRatio);
	let area = { x: 0, y: 0, width: viewport.width, height: viewport.height };

	if (clip) {
		const targets = Array.isArray(clip) ? clip : [clip];
		const boxes = [];
		for (const target of targets) {
			boxes.push(
				typeof target === "object" &&
					"width" in target &&
					!("boundingBox" in target)
					? target
					: await boxOf(page, target),
			);
		}
		area = union(boxes);
		const p =
			typeof pad === "number"
				? { top: pad, right: pad, bottom: pad, left: pad }
				: { top: 0, right: 0, bottom: 0, left: 0, ...pad };
		area = {
			x: area.x - p.left,
			y: area.y - p.top,
			width: area.width + p.left + p.right,
			height: area.height + p.top + p.bottom,
		};
		if (!fullPage) {
			const x = Math.max(0, area.x);
			const y = Math.max(0, area.y);
			area = {
				x,
				y,
				width: Math.min(viewport.width, area.x + area.width) - x,
				height: Math.min(viewport.height, area.y + area.height) - y,
			};
		}
	}

	const resolved = {};
	for (const [key, target] of Object.entries(marks)) {
		const targets = Array.isArray(target) ? target : [target];
		const boxes = [];
		try {
			for (const t of targets) boxes.push(await boxOf(page, t));
		} catch {
			console.warn(`  ! repère « ${key} » introuvable dans ${name}`);
			continue;
		}
		const b = union(boxes);
		resolved[key] = {
			x: Math.round((b.x - area.x) * scale),
			y: Math.round((b.y - area.y) * scale),
			w: Math.round(b.width * scale),
			h: Math.round(b.height * scale),
		};
	}

	const file = path.join(OUT, `${name}.png`);
	await page.screenshot({
		path: file,
		clip: clip ? area : undefined,
		fullPage: fullPage && !clip,
		animations: "disabled",
		caret: "hide",
	});

	const meta = readMeta();
	meta[name] = {
		w: Math.round(area.width * scale),
		h: Math.round(area.height * scale),
		scale,
		marks: resolved,
	};
	if (fullPage && !clip) {
		const size = await page.evaluate(() => ({
			w: document.documentElement.scrollWidth,
			h: document.documentElement.scrollHeight,
		}));
		meta[name].w = Math.round(size.w * scale);
		meta[name].h = Math.round(size.h * scale);
	}
	writeFileSync(META_FILE, `${JSON.stringify(meta, null, "\t")}\n`);
	console.log(`✓ ${name} (${meta[name].w}×${meta[name].h})`);
	return meta[name];
}

/** Ouvre un navigateur connecté au back-office avec un des comptes de démonstration. */
export async function session(role, size = {}) {
	const ctx = await open(size);
	const compte = COMPTES[role];
	await login(ctx.page, compte.email, compte.password);
	await unlock(ctx.page);
	return ctx;
}

export async function go(page, pathname, ms) {
	await page.goto(`${BASE}${pathname}`);
	await settle(page, ms);
}

/** Exécute une capture sans interrompre les suivantes en cas d'échec. */
const failures = [];
export async function step(name, fn) {
	try {
		await fn();
	} catch (error) {
		failures.push(name);
		console.error(`✗ ${name} : ${String(error.message).split("\n")[0]}`);
	}
}
export const report = () => {
	if (failures.length)
		console.error(
			`\n${failures.length} capture(s) en échec : ${failures.join(", ")}`,
		);
	return failures.length;
};

/** Identifiant d'un document retrouvé par un champ (slug, titre…), brouillons compris. */
export async function idOf(page, collection, field, value) {
	const url = `${BASE}/api/${collection}?depth=0&draft=true&limit=1&where[${field}][equals]=${encodeURIComponent(value)}`;
	const { docs } = await (await page.request.get(url)).json();
	if (!docs?.[0])
		throw new Error(`Document introuvable : ${collection} ${field}=${value}`);
	return docs[0].id;
}

/** Fait défiler la page pour placer un élément à `offset` px du haut de la fenêtre. */
export async function scrollTo(page, target, offset = 100) {
	const locator =
		typeof target === "string" ? page.locator(target).first() : target;
	await locator.evaluate((el, top) => {
		const y = el.getBoundingClientRect().top + window.scrollY - top;
		window.scrollTo({ top: Math.max(0, y), behavior: "instant" });
	}, offset);
	await page.waitForTimeout(250);
}

export const VITRINE_SLUG =
	"demander-l-allocation-d-education-de-l-enfant-handicape-aeeh";
export const BROUILLON_SLUG = "preparer-la-rentree-scolaire-de-son-enfant";

// Un document ouvert en édition reste « verrouillé » quelques minutes pour les
// autres comptes : on lève les verrous laissés par les captures précédentes.
export async function unlock(page) {
	await page.request.delete(
		`${BASE}/api/payload-locked-documents?where[id][exists]=true`,
	);
}

// Le back-office mémorise, pour chaque compte, l'affichage d'un écran (lignes
// dépliées, onglet ouvert…). On l'oublie avant une capture qui en dépend, pour
// repartir de l'affichage par défaut. `key` : « global-menu », « global-home »…
export async function forget(page, key) {
	await page.request.delete(`${BASE}/api/payload-preferences/${key}`);
}

// L'enregistrement automatique crée un brouillon dès l'ouverture de l'écran de
// création : on le supprime une fois la capture faite.
export async function deleteCurrentDoc(page, collection) {
	const id = page
		.url()
		.match(new RegExp(`/collections/${collection}/(\\d+)`))?.[1];
	if (id) await page.request.delete(`${BASE}/api/${collection}/${id}`);
}

/** Identifiant du premier document d'une collection (ordre de création). */
export async function firstId(page, collection, query = "sort=id") {
	const { docs } = await (
		await page.request.get(`${BASE}/api/${collection}?depth=0&limit=1&${query}`)
	).json();
	if (!docs?.[0]) throw new Error(`Collection vide : ${collection}`);
	return docs[0].id;
}

/** Capture standard d'une liste du back-office. */
export async function listShot(
	page,
	slug,
	name,
	{ height = 820, marks = {} } = {},
) {
	await page.setViewportSize({ width: 1280, height });
	await go(page, `/admin/collections/${slug}`);
	await shot(page, name, {
		marks: {
			creer: ".list-create-new-doc__create-new-button",
			recherche: ".search-filter",
			colonnes: "#toggle-list-columns",
			filtres: "#toggle-list-filters",
			...marks,
		},
	});
}

/** Capture standard d'un écran d'édition (haut de page). */
export async function editShot(
	page,
	pathname,
	name,
	{ height = 900, marks = {}, before } = {},
) {
	await page.setViewportSize({ width: 1280, height });
	await go(page, pathname, 1300);
	if (before) await before();
	await shot(page, name, { marks: { sauver: "#action-save", ...marks } });
}

/** Libellé d'un champ → son bloc complet (libellé, champ, aide). */
export const fieldWrap = (page, name, scope = page) =>
	scope
		.locator(`[id="field-${name}"]`)
		.first()
		.locator("xpath=ancestor-or-self::div[contains(@class,'field-type')][1]");
