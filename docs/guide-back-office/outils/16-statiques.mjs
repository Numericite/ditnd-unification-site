// Captures des contenus « statiques » : glossaire, cartographie, taxonomies,
// pages du site (menu, footer, formations), demandes des formulaires
// et rubrique « Autre ».
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
	BASE,
	editShot,
	fieldWrap,
	firstId,
	forget,
	go,
	listShot,
	open,
	report,
	scrollTo,
	session,
	settle,
	shot,
	step,
	unlock,
	VITRINE_SLUG,
} from "./lib.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, "../../..");
const only = process.argv.slice(2);
const want = (name) => !only.length || only.some((o) => name.startsWith(o));
const run = (name, fn) => (want(name) ? step(name, fn) : null);

// --- Site public -----------------------------------------------------------------
{
	const { browser, page } = await open({ width: 1280, height: 1000 });
	await run("glossaire-front", async () => {
		await go(page, "/glossaire", 1500);
		await shot(page, "glossaire-front", {});
	});
	await run("carto-front", async () => {
		await page.setViewportSize({ width: 1280, height: 1100 });
		await go(page, `/fiches-pratiques/${VITRINE_SLUG}`, 1500);
		const main = page.locator("main");
		const title = main
			.getByText("Structures d'accompagnement en France")
			.first();
		// Attention : la bascule « Version standard / simplifiée » est aussi un contrôle segmenté.
		const control = main
			.locator("fieldset.fr-segmented")
			.filter({ hasText: "Tableau" })
			.first();
		const modes = control.locator("input");
		await scrollTo(page, title, 200);
		await settle(page, 6000);
		for (const [name, index] of [
			["carto-front-liste", 1],
			["carto-front-tableau", 2],
		]) {
			await modes.nth(index).check({ force: true });
			await settle(page, 1200);
			await scrollTo(page, title, 200);
			const box = await title.boundingBox();
			await shot(page, name, {
				clip: { x: box.x - 14, y: box.y - 14, width: 944, height: 640 },
				marks: { modes: control },
			});
		}
	});
	await run("menu-front", async () => {
		await page.setViewportSize({ width: 1280, height: 700 });
		await go(page, "/", 1500);
		await page.locator("nav").getByText("Je suis").first().click();
		await page.waitForTimeout(700);
		await shot(page, "menu-front", {
			clip: { x: 0, y: 0, width: 1280, height: 560 },
		});
	});
	await run("footer-front", async () => {
		await page.setViewportSize({ width: 1280, height: 900 });
		await go(page, "/", 1500);
		const footer = page.locator("footer").first();
		await footer.scrollIntoViewIfNeeded();
		await page.evaluate(() =>
			window.scrollTo(0, document.documentElement.scrollHeight),
		);
		await settle(page, 800);
		await shot(page, "footer-front", { clip: footer, pad: 6 });
	});
	await browser.close();
}

// --- Back-office (administrateur) ---------------------------------------------------
{
	const { browser, page } = await session("admin", {
		width: 1280,
		height: 820,
	});
	const first = (collection, query) => firstId(page, collection, query);

	// Glossaire
	await run("glossaire-liste", () =>
		listShot(page, "glossary", "glossaire-liste", { height: 760 }),
	);
	await run("glossaire-edition", async () =>
		editShot(
			page,
			`/admin/collections/glossary/${await first("glossary")}`,
			"glossaire-edition",
			{ height: 900 },
		),
	);
	await run("glossaire-categories", async () => {
		await editShot(
			page,
			`/admin/collections/glossary-categories/${await first("glossary-categories")}`,
			"glossaire-categorie-edition",
			{ height: 420 },
		);
	});

	// Cartographie
	await run("carto-categories", async () => {
		await editShot(
			page,
			"/admin/collections/map-categories/1",
			"carto-categorie-edition",
			{ height: 1700 },
		);
	});
	await run("carto-points", async () => {
		await listShot(page, "map-markers", "carto-points-liste", {
			height: 820,
			marks: { import: page.getByText("Importer depuis Excel").first() },
		});
		await editShot(
			page,
			`/admin/collections/map-markers/${await first("map-markers")}`,
			"carto-point-edition",
			{
				height: 1500,
			},
		);
	});
	await run("carto-import", async () => {
		// Fichier d'exemple : le modèle de la catégorie, complété de trois lignes.
		const ExcelJS = createRequire(path.join(ROOT, "package.json"))("exceljs");
		const template = await page.request.get(
			`${BASE}/api/map-category-template?categoryId=2`,
		);
		const workbook = new ExcelJS.Workbook();
		await workbook.xlsx.load(await template.body());
		const sheet = workbook.worksheets[0];
		const rows = [
			[
				"Maison des familles – Exemple Nord",
				"12 rue de la République",
				"59000",
				"Lille",
				"03 53 01 00 11",
				"contact@exemple-nord.example",
				"https://exemple-nord.example",
				"Accueil sur rendez-vous.",
			],
			[
				"Espace ressources – Exemple Ouest",
				"5 place du Commerce",
				"44000",
				"Nantes",
				"02 61 91 00 22",
				"bonjour@exemple-ouest.example",
				"",
				"Permanence le mardi et le jeudi.",
			],
			[
				"Point d'accueil – Exemple Sud",
				"",
				"13001",
				"",
				"04 65 71 00 33",
				"",
				"",
				"",
			],
		];
		const start = Math.max(2, sheet.actualRowCount + 1);
		rows.forEach((row, index) => {
			row.forEach((value, col) => {
				sheet.getRow(start + index).getCell(col + 1).value = value;
			});
		});
		const file = path.join(here, "demo/points-exemple.xlsx");
		writeFileSync(file, Buffer.from(await workbook.xlsx.writeBuffer()));

		await page.setViewportSize({ width: 1280, height: 760 });
		await go(page, "/admin/map-import", 1200);
		await page.selectOption("#map-import-category", "2");
		await page.setInputFiles("#map-import-file", file);
		await page.waitForTimeout(600);
		const analyze = page.getByRole("button", { name: "Analyser le fichier" });
		await shot(page, "carto-import-1", {
			marks: {
				categorie: "#map-import-category",
				fichier: "#map-import-file",
				analyser: analyze,
			},
		});
		await analyze.click();
		await page.getByText("lignes chargées").first().waitFor({ timeout: 30000 });
		await settle(page, 800);
		const line = page.locator("tbody tr").nth(2);
		await shot(page, "carto-import-2", {
			marks: {
				erreurs: page.getByText("1 erreur", { exact: true }).first(),
				ligne: line,
				corriger: page.getByRole("button", { name: "Corriger les erreurs" }),
			},
		});
		// La ligne en erreur se corrige directement dans le tableau.
		await line.locator("input").nth(1).fill("3 cours Belsunce");
		await line.locator("input").nth(3).fill("Marseille");
		await page.locator("h1").first().click();
		const importer = page.getByRole("button", { name: /Importer \d+ point/ });
		await importer.waitFor({ timeout: 10000 });
		await settle(page, 500);
		await shot(page, "carto-import-3", { marks: { importer, ligne: line } });
	});
	await run("carto-cartes", async () => {
		await editShot(page, "/admin/collections/maps/1", "carto-carte-edition", {
			height: 1500,
		});
	});

	// Taxonomies
	for (const [slug, name, height] of [
		["personas", "persona", 1500],
		["conditions", "trouble", 1500],
		["themes", "theme", 1200],
	]) {
		await run(`${name}s`, async () => {
			await listShot(page, slug, `${name}s-liste`, { height: 620 });
			await editShot(
				page,
				`/admin/collections/${slug}/${await first(slug)}`,
				`${name}-edition`,
				{ height },
			);
		});
	}

	// Pages du site (globals)
	await run("globals", async () => {
		await page.setViewportSize({ width: 1456, height: 900 });
		await go(page, "/admin");
		const links = await page.evaluate(() =>
			Object.fromEntries(
				[...document.querySelectorAll('a[href*="/admin/globals/"]')].map(
					(a) => [a.textContent.trim(), a.getAttribute("href")],
				),
			),
		);
		console.log("  globals :", JSON.stringify(links));
		// Premier onglet et lignes repliées, quel que soit l'affichage mémorisé.
		for (const key of ["footer", "courses-page"])
			await forget(page, `global-${key}`);
		for (const [label, name, height] of [
			["Footer", "footer-edition", 1300],
			["Formations", "formations-page-edition", 1000],
		]) {
			await step(name, async () => {
				await editShot(page, links[label], name, { height });
			});
		}
	});

	// Formulaires : les demandes sont en lecture seule (ni « Créer », ni
	// « Sauvegarder »), d'où des captures sans les repères habituels.
	await run("demandes", async () => {
		await page.setViewportSize({ width: 1280, height: 600 });
		await go(page, "/admin/collections/form-submissions");
		await shot(page, "demandes-liste", {
			marks: {
				statut: [
					"#heading-deliveryStatus",
					page.locator("td.cell-deliveryStatus").last(),
				],
			},
		});
		// La demande la plus récente, envoyée depuis le formulaire des particuliers.
		const id = await first("form-submissions", "sort=-createdAt");
		const fields = (...names) => names.map((name) => fieldWrap(page, name));
		await page.setViewportSize({ width: 1280, height: 1480 });
		await go(page, `/admin/collections/form-submissions/${id}`, 1300);
		await shot(page, "demande-edition", {
			marks: {
				formulaire: fields("form", "deliveryStatus", "gravityFormsEntryId"),
				coordonnees: fields("firstName", "lastName", "email"),
				reponses: fields("civility", "consent"),
				date: fieldWrap(page, "createdAt"),
			},
		});
	});

	// Autre
	await run("utilisateurs", async () => {
		await listShot(page, "users", "utilisateurs-liste", { height: 480 });
		await editShot(
			page,
			"/admin/collections/users/create",
			"utilisateur-nouveau",
			{ height: 880 },
		);
	});
	await run("redirections", async () => {
		await listShot(page, "redirects", "redirections-liste", { height: 560 });
		await editShot(
			page,
			`/admin/collections/redirects/${await first("redirects")}`,
			"redirection-edition",
			{
				height: 900,
			},
		);
	});
	await run("recherche-liste", () =>
		listShot(page, "search-results", "recherche-liste", { height: 700 }),
	);
	await run("export-menu", async () => {
		await page.setViewportSize({ width: 1280, height: 520 });
		await go(page, "/admin/collections/practical-guides");
		await page
			.locator("#list-menu button, .list-controls__popup button")
			.first()
			.click();
		await page.waitForTimeout(500);
		await shot(page, "export-menu", {
			clip: { x: 640, y: 40, width: 640, height: 240 },
			marks: {
				menu: page.locator("#list-menu, .list-controls__popup").first(),
			},
		});
		await page.keyboard.press("Escape");
	});

	await unlock(page);
	await browser.close();
}

process.exit(report() ? 1 : 0);
