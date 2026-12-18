// Assemble le guide : contenu (HTML simple) + captures annotées → PDF A4.
//
//   node docs/guide-back-office/outils/20-construire.mjs
//
// Le contenu est rédigé dans ../contenu/*.html avec quelques balises maison :
//
//   <capture nom="fiches-liste" largeur="90" zone="0,0,1280,420"
//            legende="Vue de la liste des fiches pratiques">
//     <cadre sur="creer"/>                      rectangle autour d'un repère
//     <fleche vers="creer" depuis="droite"/>    flèche pointant un repère
//     <pastille sur="recherche" n="1"/>         pastille numérotée
//   </capture>
//   (attributs de <capture> : largeur en % de la largeur du texte, zone à
//    afficher, marge autour de la zone, blanc="haut,droite,bas,gauche" en mm ;
//    annotations : cote / depuis, ecart, dx, dy, longueur en mm, et pour
//    <cadre> marge="1" ou marge="haut,droite,bas,gauche" en mm)
//   <astuce>Texte mis en avant (ampoule).</astuce>
//   <ref vers="identifiant-de-titre"/>          → « p. 12 »
//   <sommaire/>                                 → table des matières
//
// et quelques classes (voir ../contenu/guide.css) :
//
//   <ul class="reperes">   légende d'une capture, une pastille par ligne
//   <ol class="etapes">    pas-à-pas, numéroté automatiquement
//   <table class="aide">   tableau « situation / que faire ? »
//
// Les repères (« creer », « recherche »…) sont enregistrés avec chaque capture
// dans ../captures/captures.json : les annotations suivent donc l'interface
// quand les captures sont refaites. À défaut, des coordonnées « x,y,l,h »
// (en pixels de la fenêtre capturée) sont acceptées partout.
import { createHash } from "node:crypto";
import {
	closeSync,
	existsSync,
	mkdirSync,
	openSync,
	readFileSync,
	readSync,
	readdirSync,
	statSync,
	writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const DOC = path.resolve(here, "..");
const ROOT = path.resolve(DOC, "../..");
const CONTENU = path.join(DOC, "contenu");
const CAPTURES = path.join(DOC, "captures");
const BUILD = path.join(DOC, "build");
const PDF = path.join(DOC, "Guide-utilisation-back-office.pdf");

// Largeur utile de la page (A4 moins les marges), résolution et qualité des images.
const TEXT_WIDTH_MM = 180;
const DPI = Number(process.env.GUIDE_DPI || 200);
const QUALITY = Number(process.env.GUIDE_QUALITE || 82);

const projectRequire = createRequire(path.join(ROOT, "package.json"));
const toolRequire = createRequire(
	process.env.PLAYWRIGHT_FROM
		? path.join(process.env.PLAYWRIGHT_FROM, "noop.js")
		: import.meta.url,
);
const sharp = projectRequire("sharp");
const { chromium } = toolRequire("playwright-core");

const meta = JSON.parse(
	readFileSync(path.join(CAPTURES, "captures.json"), "utf-8"),
);
// La taille réelle de chaque image fait foi (lue dans l'en-tête du PNG).
for (const [name, info] of Object.entries(meta)) {
	const source = path.join(CAPTURES, `${name}.png`);
	if (!existsSync(source)) {
		delete meta[name];
		continue;
	}
	const header = Buffer.alloc(24);
	const fd = openSync(source, "r");
	readSync(fd, header, 0, 24, 0);
	closeSync(fd);
	info.w = header.readUInt32BE(16);
	info.h = header.readUInt32BE(20);
}
const variables = JSON.parse(
	readFileSync(path.join(CONTENU, "variables.json"), "utf-8"),
);
const errors = [];

mkdirSync(path.join(BUILD, "img"), { recursive: true });

// --- Petits outils ---------------------------------------------------------------

const attrs = (text = "") =>
	Object.fromEntries(
		[...text.matchAll(/([a-zA-Z-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]),
	);
const escapeHtml = (text) =>
	text
		.replace(/&(?!#?\w+;)/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;");
const pct = (value) => `${Number(value.toFixed(3))}%`;

/** Rectangle {x,y,w,h} en pixels de l'image, depuis un nom de repère ou « x,y,l,h ». */
function rectOf(capture, spec, context) {
	const info = meta[capture];
	const parts = spec.split("+").map((part) => part.trim());
	const boxes = parts.map((part) => {
		if (/^-?[\d.]+(,-?[\d.]+){1,3}$/.test(part)) {
			const [x, y, w = 0, h = 0] = part.split(",").map(Number);
			return {
				x: x * info.scale,
				y: y * info.scale,
				w: w * info.scale,
				h: h * info.scale,
			};
		}
		const mark = info.marks[part];
		if (!mark) {
			errors.push(
				`${context} : repère « ${part} » absent de la capture « ${capture} »`,
			);
			return { x: 0, y: 0, w: 10, h: 10 };
		}
		return mark;
	});
	const x = Math.min(...boxes.map((b) => b.x));
	const y = Math.min(...boxes.map((b) => b.y));
	const right = Math.max(...boxes.map((b) => b.x + b.w));
	const bottom = Math.max(...boxes.map((b) => b.y + b.h));
	return { x, y, w: right - x, h: bottom - y };
}

// --- Images ----------------------------------------------------------------------

const jobs = [];

/** Recadre et allège une capture ; renvoie le chemin relatif de l'image produite. */
function image(capture, crop, widthMm) {
	const source = path.join(CAPTURES, `${capture}.png`);
	const target = Math.min(crop.w, Math.round((widthMm / 25.4) * DPI));
	const key = createHash("sha1")
		.update(
			JSON.stringify([
				capture,
				crop,
				target,
				QUALITY,
				statSync(source).mtimeMs,
			]),
		)
		.digest("hex")
		.slice(0, 10);
	const file = `img/${capture}-${key}.jpg`;
	const output = path.join(BUILD, file);
	if (!existsSync(output)) {
		jobs.push(
			sharp(source)
				.extract({ left: crop.x, top: crop.y, width: crop.w, height: crop.h })
				.resize({ width: target, kernel: "lanczos3" })
				.flatten({ background: "#ffffff" })
				.jpeg({ quality: QUALITY, mozjpeg: true, chromaSubsampling: "4:4:4" })
				.toFile(output),
		);
	}
	return {
		file,
		width: target,
		height: Math.round((target * crop.h) / crop.w),
	};
}

// --- Annotations -----------------------------------------------------------------

// Côté d'où vient la flèche → angle (sens horaire, 0 = la flèche arrive par la droite)
// et point visé sur le rectangle du repère.
const SIDES = {
	droite: { angle: 0, ax: 1, ay: 0.5, dx: 1, dy: 0 },
	"bas-droite": { angle: 45, ax: 1, ay: 1, dx: 0.7, dy: 0.7 },
	bas: { angle: 90, ax: 0.5, ay: 1, dx: 0, dy: 1 },
	"bas-gauche": { angle: 135, ax: 0, ay: 1, dx: -0.7, dy: 0.7 },
	gauche: { angle: 180, ax: 0, ay: 0.5, dx: -1, dy: 0 },
	"haut-gauche": { angle: 225, ax: 0, ay: 0, dx: -0.7, dy: -0.7 },
	haut: { angle: 270, ax: 0.5, ay: 0, dx: 0, dy: -1 },
	"haut-droite": { angle: 315, ax: 1, ay: 0, dx: 0.7, dy: -0.7 },
};

const mm = (value) => `${Number(value.toFixed(2))}mm`;
const offset = (percent, millimetres) =>
	millimetres
		? `calc(${pct(percent)} ${millimetres < 0 ? "-" : "+"} ${mm(Math.abs(millimetres))})`
		: pct(percent);

function annotations(capture, crop, body, context) {
	const out = [];
	const relative = (rect) => ({
		x: ((rect.x - crop.x) / crop.w) * 100,
		y: ((rect.y - crop.y) / crop.h) * 100,
		w: (rect.w / crop.w) * 100,
		h: (rect.h / crop.h) * 100,
	});
	for (const [, tag, raw] of body.matchAll(
		/<(cadre|fleche|pastille)\b([^>]*?)\/?>/g,
	)) {
		const a = attrs(raw);
		const target = a.sur ?? a.vers;
		if (!target) {
			errors.push(`${context} : <${tag}> sans attribut « sur » ou « vers »`);
			continue;
		}
		const r = relative(rectOf(capture, target, context));
		if (r.x > 100 || r.y > 100 || r.x + r.w < 0 || r.y + r.h < 0)
			errors.push(
				`${context} : « ${target} » est en dehors de la zone affichée`,
			);
		const side =
			SIDES[a.depuis ?? a.cote ?? (tag === "pastille" ? "gauche" : "droite")];
		if (!side) {
			errors.push(`${context} : côté inconnu « ${a.depuis ?? a.cote} »`);
			continue;
		}
		const dx = Number(a.dx ?? 0);
		const dy = Number(a.dy ?? 0);
		if (tag === "cadre") {
			// marge : une valeur, ou « haut,droite,bas,gauche » (mm).
			const sides = String(a.marge ?? 1)
				.split(",")
				.map(Number);
			const [mt, mr, mb, ml] =
				sides.length === 4 ? sides : [sides[0], sides[0], sides[0], sides[0]];
			out.push(
				`<span class="annot cadre" style="left:${offset(r.x, -ml)};top:${offset(r.y, -mt)};width:${offset(r.w, ml + mr)};height:${offset(r.h, mt + mb)}"></span>`,
			);
		} else if (tag === "fleche") {
			const gap = Number(a.ecart ?? 1.4);
			const length = Number(a.longueur ?? 14);
			const left = offset(r.x + r.w * side.ax, side.dx * gap + dx);
			const top = offset(r.y + r.h * side.ay, side.dy * gap + dy);
			const angle = a.angle ? Number(a.angle) : side.angle;
			out.push(
				`<svg class="annot fleche" style="left:${left};top:${top};width:${mm(length)};--angle:${angle}deg" viewBox="0 0 ${length} 4" aria-hidden="true"><path d="M${length} 2H2.6" /><path class="pointe" d="M0 2 3.6 .25V3.75Z" /></svg>`,
			);
		} else {
			const gap = Number(a.ecart ?? 3.6);
			const left = offset(r.x + r.w * side.ax, side.dx * gap + dx);
			const top = offset(r.y + r.h * side.ay, side.dy * gap + dy);
			out.push(
				`<span class="annot pastille" style="left:${left};top:${top}">${a.n ?? ""}</span>`,
			);
		}
	}
	return out.join("");
}

function figure(raw, body = "", index = 0) {
	const a = attrs(raw);
	const context = `capture « ${a.nom} »`;
	const info = meta[a.nom];
	if (!info) {
		errors.push(`${context} : capture inconnue`);
		return "";
	}
	let crop = { x: 0, y: 0, w: info.w, h: info.h };
	if (a.zone) {
		const zone = rectOf(a.nom, a.zone, context);
		const margin =
			(a.marge === undefined
				? /^[\d.,\s-]+$/.test(a.zone)
					? 0
					: 12
				: Number(a.marge)) * info.scale;
		const x = Math.max(0, Math.round(zone.x - margin));
		const y = Math.max(0, Math.round(zone.y - margin));
		crop = {
			x,
			y,
			w: Math.min(info.w, Math.round(zone.x + zone.w + margin)) - x,
			h: Math.min(info.h, Math.round(zone.y + zone.h + margin)) - y,
		};
		if (crop.w < 8 || crop.h < 8) {
			errors.push(`${context} : zone « ${a.zone} » hors de l'image`);
			return "";
		}
	}
	const width = Number(a.largeur ?? 100);
	const picture = image(a.nom, crop, (TEXT_WIDTH_MM * width) / 100);
	const caption = a.legende
		? `<figcaption>${nowrap(typographyOf(a.legende))}</figcaption>`
		: "";
	const alt = escapeHtml(typographyOf(a.alt ?? a.legende ?? "Capture d'écran"));
	const classes = [
		"capture",
		a.cadre === "non" ? "capture--nue" : "",
		a.classe ?? "",
	]
		.filter(Boolean)
		.join(" ");
	// blanc="haut,droite,bas,gauche" : marge blanche (mm) autour de l'image, pour
	// loger des annotations placées en dehors de la capture.
	const blanc = a.blanc
		? ` style="padding:${a.blanc
				.split(",")
				.map((value) => mm(Number(value) || 0))
				.join(" ")}"`
		: "";
	return `<figure class="${classes}" style="width:${width}%" data-capture="${a.nom}" data-n="${index}"><div class="capture__cadre"${blanc}><div class="capture__image"><img src="${picture.file}" width="${picture.width}" height="${picture.height}" alt="${alt}">${annotations(a.nom, crop, body, context)}</div></div>${caption}</figure>`;
}

// --- Contenu ---------------------------------------------------------------------

const AMPOULE =
	'<svg class="astuce__icone" viewBox="0 0 32 32" aria-hidden="true"><g fill="none" stroke="#000091" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M16 8.5a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.4 1.1 2.2v.5h5v-.5c0-.8.4-1.6 1.1-2.2A6 6 0 0 0 16 8.5Z"/><path d="M13.7 24.5h4.6M14.6 27h2.8M16 3v2.2M6.8 6.8l1.6 1.6M25.2 6.8l-1.6 1.6M3 16h2.2M26.8 16H29M14.6 15.2l1.4 1.6 1.4-1.6M16 16.8V22"/></g></svg>';

const typographyOf = (text) =>
	text
		// L'apostrophe peut être suivie d'une balise (« L'<b>adresse</b> ») : fin du texte.
		.replace(/(?<=[\p{L}\d»])'(?=[\p{L}«]|$)/gu, "\u2019")
		.replace(/« /g, "«\u00a0")
		.replace(/ »/g, "\u00a0»")
		.replace(/ ([:;?!])(?=\s|$|&|<)/g, "\u00a0$1")
		// L'ast\u00e9risque des champs obligatoires ne passe jamais seul \u00e0 la ligne.
		.replace(/ \*(?=\s|$)/g, "\u00a0*")
		.replace(/\bp\. (?=\d|<)/g, "p.\u00a0");

// Mots composés à ne pas couper en fin de ligne.
const nowrap = (text) =>
	text.replace(/\b(back-office|e-mails?)\b/gi, '<span class="nb">$1</span>');

// Typographie française (apostrophes, espaces insécables), uniquement dans le
// texte : les balises et leurs attributs ne sont pas touchés.
function typography(html) {
	return html.replace(
		/(^|>)([^<]+)/g,
		(_, open, text) => `${open}${nowrap(typographyOf(text))}`,
	);
}

function build() {
	let html = readdirSync(CONTENU)
		.filter((file) => file.endsWith(".html"))
		.sort()
		.map((file) => readFileSync(path.join(CONTENU, file), "utf-8"))
		.join("\n");

	html = html.replace(/\{\{([\w-]+)\}\}/g, (_, key) => {
		if (!(key in variables)) errors.push(`variable inconnue : {{${key}}}`);
		return variables[key] ?? "";
	});
	html = typography(html);

	let count = 0;
	html = html.replace(
		/<capture\b([^>]*?)(?:\/>|>([\s\S]*?)<\/capture>)/g,
		(_, raw, body) => figure(raw, body, ++count),
	);
	html = html.replace(/<astuce>([\s\S]*?)<\/astuce>/g, (_, body) => {
		const inner = /<(p|ul)\b/.test(body) ? body : `<p>${body.trim()}</p>`;
		return `<aside class="astuce">${AMPOULE}<div class="astuce__texte">${inner}</div></aside>`;
	});

	// Titres : identifiants, puis table des matières.
	const ids = new Set();
	const toc = [];
	html = html.replace(
		/<h([1-5])\b([^>]*)>([\s\S]*?)<\/h\1>/g,
		(whole, level, raw, inner) => {
			const a = attrs(raw);
			if (!a.id) return whole;
			if (ids.has(a.id)) errors.push(`identifiant en double : ${a.id}`);
			ids.add(a.id);
			if (!(a.class ?? "").includes("hors-sommaire"))
				toc.push({
					level: Number(level),
					id: a.id,
					title: inner.replace(/<[^>]+>/g, "").trim(),
				});
			return whole;
		},
	);
	for (const [, target] of html.matchAll(/<ref\b[^>]*\bvers="([^"]+)"/g))
		if (!ids.has(target) && !html.includes(`id="${target}"`))
			errors.push(`<ref> vers un identifiant inconnu : ${target}`);
	html = html.replace(
		/<ref\b[^>]*\bvers="([^"]+)"[^>]*\/?>/g,
		(_, target) =>
			`<a class="ref" href="#${target}">p. <span data-page="${target}">00</span></a>`,
	);

	const sommaire = toc
		.map(
			(entry) =>
				`<a class="sommaire__ligne sommaire__ligne--${entry.level}" href="#${entry.id}"><span class="sommaire__titre">${entry.title}</span><span class="sommaire__points"></span><span class="sommaire__page">p. <span data-page="${entry.id}">00</span></span></a>`,
		)
		.join("\n");
	html = html.replace(
		/<sommaire\s*\/>/,
		`<nav class="sommaire__liste">${sommaire}</nav>`,
	);

	const fonts = pathToFileURL(
		path.join(ROOT, "node_modules/@codegouvfr/react-dsfr/dsfr/fonts"),
	).href;
	const css = readFileSync(path.join(CONTENU, "guide.css"), "utf-8").replaceAll(
		"FONTS",
		fonts,
	);
	return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<title>${variables.titre}</title>
<style>${css}</style>
</head>
<body>
${html}
</body>
</html>
`;
}

// --- PDF -------------------------------------------------------------------------

/** Page de chaque ancre du document, lue dans le PDF produit par Chrome. */
function anchorPages(pdf) {
	const text = pdf.toString("latin1");
	const object = (number) =>
		new RegExp(`(?:^|\\n)${number} 0 obj\\n([\\s\\S]*?)\\nendobj`).exec(
			text,
		)?.[1] ?? "";
	const catalog = /<<\/Type \/Catalog[\s\S]*?\nendobj/.exec(text)?.[0] ?? "";
	const order = [];
	const walk = (number) => {
		const body = object(number);
		if (/\/Type \/Pages\b/.test(body)) {
			for (const [, kid] of (
				/\/Kids \[([^\]]*)\]/.exec(body)?.[1] ?? ""
			).matchAll(/(\d+) 0 R/g))
				walk(kid);
		} else order.push(number);
	};
	walk(/\/Pages (\d+) 0 R/.exec(catalog)?.[1]);
	const pages = {};
	const dests = object(/\/Dests (\d+) 0 R/.exec(catalog)?.[1]);
	for (const [, name, page] of dests.matchAll(/\/([^\s[\]/<>]+) \[(\d+) 0 R/g))
		pages[name] = order.indexOf(page) + 1;
	return { pages, count: order.length };
}

const fill = (html, pages) =>
	html.replace(/<span data-page="([^"]+)">\d*<\/span>/g, (_, id) => {
		if (!pages[id]) errors.push(`page introuvable pour l'ancre « ${id} »`);
		return `<span data-page="${id}">${pages[id] ?? "?"}</span>`;
	});

let html = build();
await Promise.all(jobs);
if (errors.length) {
	console.error(
		`${errors.length} erreur(s) dans le contenu :\n- ${[...new Set(errors)].join("\n- ")}`,
	);
	process.exit(1);
}

const file = path.join(BUILD, "guide.html");
const browser = await chromium.launch({ channel: "chrome", headless: true });
const page = await browser.newPage();
const print = async () => {
	writeFileSync(file, html);
	await page.goto(pathToFileURL(file).href, { waitUntil: "load" });
	await page.evaluate(() => document.fonts.ready);
	return page.pdf({
		preferCSSPageSize: true,
		printBackground: true,
		outline: true,
		tagged: true,
	});
};

// Les numéros de page du sommaire et des renvois ne sont connus qu'après une
// première mise en page : on imprime, on lit les pages, on réimprime.
let pdf = await print();
let previous = "";
for (let pass = 0; pass < 4; pass++) {
	const { pages, count } = anchorPages(pdf);
	const signature = JSON.stringify(pages);
	if (signature === previous) {
		console.log(`${count} pages`);
		break;
	}
	previous = signature;
	html = fill(html, pages);
	pdf = await print();
}
await browser.close();

if (errors.length) {
	console.error(
		`${errors.length} erreur(s) :\n- ${[...new Set(errors)].join("\n- ")}`,
	);
	process.exit(1);
}
writeFileSync(PDF, pdf);
console.log(
	`✓ ${path.relative(ROOT, PDF)} (${(pdf.length / 1e6).toFixed(1)} Mo)`,
);
