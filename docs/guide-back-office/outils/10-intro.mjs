// Captures de l'introduction : connexion, tableaux de bord par rôle.
import { go, open, report, session, shot, step } from "./lib.mjs";

// --- Connexion (sans session) ------------------------------------------------
{
	const { browser, page } = await open({ width: 1280, height: 800 });
	await step("connexion", async () => {
		await go(page, "/admin/login");
		await shot(page, "connexion", {
			clip: [".login__brand", "form"],
			pad: 40,
			marks: {
				email: "#field-email",
				password: "#field-password",
				oubli: 'a[href*="forgot"]',
				valider: 'button[type="submit"]',
			},
		});
	});
	await step("mot-de-passe-oublie", async () => {
		await go(page, "/admin/forgot");
		await shot(page, "mot-de-passe-oublie", { clip: "form", pad: 40 });
	});
	await browser.close();
}

// Repères « groupe-<nom> » (cartes du tableau de bord) et « menu-<nom> » (menu latéral).
const slug = (text) =>
	text
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-|-$/g, "");
async function groups(page) {
	const marks = {};
	const cards = page.locator(".collections__group");
	for (let i = 0; i < (await cards.count()); i++) {
		const label = await cards
			.nth(i)
			.locator(".collections__label")
			.first()
			.textContent();
		marks[`groupe-${slug(label)}`] = cards.nth(i);
	}
	// « carte-<collection> » : chaque carte du tableau de bord ; « lien-<collection> » : son lien dans le menu.
	for (const id of await page
		.locator(".collections .card")
		.evaluateAll((els) =>
			els.map((el) =>
				[...el.classList].find(
					(c) => /^card-(?!-)/.test(c) && c !== "card--has-onclick",
				),
			),
		))
		if (id) marks[id.replace(/^card-/, "carte-")] = `.collections .${id}`;
	for (const id of await page
		.locator("nav a[id^='nav-']")
		.evaluateAll((els) => els.map((el) => el.id)))
		marks[id.replace(/^nav-/, "lien-")] = `nav a[id="${id}"]`;
	const nav = page.locator(".nav-group");
	for (let i = 0; i < (await nav.count()); i++) {
		const label = await nav
			.nth(i)
			.locator(".nav-group__toggle")
			.first()
			.textContent();
		marks[`menu-${slug(label)}`] = nav.nth(i);
	}
	return marks;
}

// --- Tableaux de bord : un par rôle (menu latéral ouvert à partir de 1441 px) --
for (const [role, name, height] of [
	["admin", "tableau-de-bord-admin", 1482],
	["editor", "tableau-de-bord-editeur", 1040],
	["coursesTeam", "tableau-de-bord-formations", 580],
]) {
	const { browser, page } = await session(role, { width: 1456, height });
	await step(name, async () => {
		await go(page, "/admin");
		await shot(page, name, {
			marks: {
				menu: "aside.nav, .nav",
				dossiers: ".browse-by-folder-button, [class*=browse-by-folder]",
				generateur: 'a[href*="simplified-content-generator"]',
				compte: ".app-header__account",
				cartes: ".collections",
				deconnexion: ".nav__log-out, a[href*='logout']",
				...(await groups(page)),
			},
		});
	});
	await browser.close();
}

process.exit(report() ? 1 : 0);
