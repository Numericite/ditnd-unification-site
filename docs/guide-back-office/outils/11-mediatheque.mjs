// Captures « Médiathèque » : liste, dossiers, ajout et modification d'un média.
import { go, report, session, settle, shot, step, unlock } from "./lib.mjs";

const only = process.argv.slice(2);
const want = (name) => !only.length || only.some((o) => name.startsWith(o));
const run = (name, fn) => (want(name) ? step(name, fn) : null);

const { browser, page } = await session("editor", { width: 1280, height: 820 });

await run("medias-liste", async () => {
	await go(page, "/admin/collections/medias");
	await shot(page, "medias-liste", {
		marks: {
			creer: ".list-create-new-doc__create-new-button",
			masse: page.getByText("Téléchargement en masse").first(),
			recherche: ".search-filter",
			tout: page.getByText("Tout Medias", { exact: true }).first(),
			pardossier: page.getByText("Par Dossier", { exact: true }).first(),
			alt: "td.cell-alt",
			dossier: "td.cell-folder",
		},
	});
});

await run("medias-dossiers", async () => {
	await page.setViewportSize({ width: 1280, height: 560 });
	await go(page, "/admin/browse-by-folder");
	await shot(page, "medias-dossiers", {
		marks: {
			creer: page.getByText("Créer dossier").first(),
			recherche: ".search-filter, .search-bar",
			dossiers: page
				.getByText("Illustrations")
				.first()
				.locator(
					"xpath=ancestor::*[contains(@class,'folder-file-card') or contains(@class,'item-card')][1]",
				),
		},
	});
});

await run("medias-dossier", async () => {
	await page.setViewportSize({ width: 1280, height: 760 });
	await go(page, "/admin/browse-by-folder");
	await page.getByText("Illustrations").first().dblclick();
	await settle(page, 1200);
	await page.getByText("Créer un(e) nouveau ou nouvelle").first().click();
	await page.waitForTimeout(500);
	await shot(page, "medias-dossier-creer", {
		clip: { x: 0, y: 0, width: 1280, height: 330 },
		marks: {
			creer: page.getByText("Créer un(e) nouveau ou nouvelle").first(),
			dossier: page
				.getByRole("button", { name: "Dossier", exact: true })
				.first(),
			media: page.getByRole("button", { name: /^Medi?a$/i }).first(),
		},
	});
	await page
		.getByRole("button", { name: /^Medi?a$/i })
		.first()
		.click();
	await settle(page, 1200);
	const drawer = page.locator(".drawer--is-open, dialog[open]").last();
	await shot(page, "medias-creation", {
		marks: {
			fichier: drawer.getByText("Sélectionnez un fichier").first(),
			url: drawer.getByText("Coller l'URL").first(),
			alt: drawer.locator("#field-alt").first(),
			sauver: drawer.locator("#action-save, button[type=submit]").first(),
		},
	});
	await page.keyboard.press("Escape");
});

await run("media-edition", async () => {
	await page.setViewportSize({ width: 1280, height: 900 });
	await go(page, "/admin/collections/medias/8", 1200);
	await shot(page, "media-edition", {
		marks: {
			alt: "#field-alt",
			modifier: page.getByText(/Modifier l.image/).first(),
			tailles: page.getByText(/Tailles d.aperçu/).first(),
			dossier: page
				.locator(".move-doc-to-folder, [class*=move-doc-to-folder]")
				.first(),
			sauver: "#action-save",
		},
	});
});

await unlock(page);
await browser.close();
process.exit(report() ? 1 : 0);
