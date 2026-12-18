// Captures « Fiches pratiques » : liste, création, champs, publication,
// aperçu, versions, version simplifiée, et leurs équivalents sur le site.
import {
	BROUILLON_SLUG,
	deleteCurrentDoc,
	go,
	idOf,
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

const only = process.argv.slice(2);
const want = (name) => !only.length || only.some((o) => name.startsWith(o));
const run = (name, fn) => (want(name) ? step(name, fn) : null);

// --- Site public ---------------------------------------------------------------
{
	const { browser, page } = await open({ width: 1280, height: 900 });
	await run("fiches-front-liste", async () => {
		await go(page, "/fiches-pratiques", 1200);
		await shot(page, "fiches-front-liste", {
			marks: {
				menu: page.locator("nav a", { hasText: "Fiches pratiques" }),
				recherche: page
					.locator("main input[type=search], main input[type=text]")
					.first(),
				carte: page.locator("main .fr-card").first(),
			},
		});
	});
	await run("fiche-front-haut", async () => {
		await page.setViewportSize({ width: 1280, height: 1120 });
		await go(page, `/fiches-pratiques/${VITRINE_SLUG}`, 1200);
		await shot(page, "fiche-front-haut", {
			marks: {
				banniere: page.locator("main img").first(),
				titre: "h1",
				versions: page.getByText("Version simplifiée").first(),
				sommaire: "#summary",
			},
		});
	});
	await run("fiche-front-bas", async () => {
		await page.setViewportSize({ width: 1280, height: 1500 });
		await go(page, `/fiches-pratiques/${VITRINE_SLUG}`, 1200);
		const fiches = page.getByRole("heading", {
			name: "Ces fiches pratiques pourraient vous intéresser",
		});
		const formations = page.getByRole("heading", {
			name: "Ces formations pourraient vous intéresser",
		});
		await scrollTo(page, fiches, 200);
		await settle(page, 600);
		const lastCard = page.locator("main .fr-card").last();
		await shot(page, "fiche-front-bas", {
			clip: [fiches, lastCard],
			pad: { top: 20, bottom: 20, left: 0, right: 0 },
			marks: { fiches, formations },
		});
	});
	await run("fiche-front-simplifiee", async () => {
		await page.setViewportSize({ width: 1280, height: 1250 });
		await go(page, `/fiches-pratiques/${VITRINE_SLUG}`, 1200);
		await page.getByText("Version simplifiée").first().click();
		await settle(page, 800);
		await shot(page, "fiche-front-simplifiee", {
			clip: { x: 0, y: 590, width: 1280, height: 660 },
			marks: { versions: page.getByText("Version simplifiée").first() },
		});
	});
	await browser.close();
}

// --- Back-office (éditeur) -------------------------------------------------------
{
	const { browser, page } = await session("editor", {
		width: 1280,
		height: 900,
	});
	const vitrine = await idOf(page, "practical-guides", "slug", VITRINE_SLUG);
	const brouillon = await idOf(
		page,
		"practical-guides",
		"slug",
		BROUILLON_SLUG,
	);
	const edit = (id) => `/admin/collections/practical-guides/${id}`;

	await run("fiches-liste", async () => {
		await page.setViewportSize({ width: 1280, height: 820 });
		await go(page, "/admin/collections/practical-guides");
		await shot(page, "fiches-liste", {
			marks: {
				creer: ".list-create-new-doc__create-new-button",
				recherche: ".search-filter",
				colonnes: "#toggle-list-columns",
				filtres: "#toggle-list-filters",
			},
		});
	});

	await run("fiches-liste-colonnes", async () => {
		await page.setViewportSize({ width: 1280, height: 900 });
		await go(page, "/admin/collections/practical-guides");
		await page.click("#toggle-list-columns");
		await page.waitForTimeout(500);
		// Colonnes utiles au quotidien : titre, statut, date de modification.
		const active = async (id) =>
			page
				.locator(`.pill-selector [id="${id}"]`)
				.evaluate((el) => el.className.includes("--selected"));
		for (const id of ["simplifiedTitle", "description", "content"]) {
			if (await active(id)) await page.click(`.pill-selector [id="${id}"]`);
		}
		for (const id of ["_status", "updatedAt"]) {
			if (!(await active(id))) await page.click(`.pill-selector [id="${id}"]`);
		}
		await settle(page, 800);
		await shot(page, "fiches-liste-colonnes", {
			marks: {
				colonnes: "#toggle-list-columns",
				choix: ".pill-selector",
				statut: page.locator('.pill-selector [id="_status"]'),
			},
		});
	});

	await run("fiche-nouvelle", async () => {
		await page.setViewportSize({ width: 1280, height: 1180 });
		await go(page, "/admin/collections/practical-guides/create", 1200);
		await shot(page, "fiche-nouvelle", {
			marks: {
				titre: "#field-title",
				description: "#field-description",
				contenu: ".rich-text-lexical",
				lateral: ".document-fields__sidebar-fields",
			},
		});
		await deleteCurrentDoc(page, "practical-guides");
	});

	await run("fiche-champs-lateraux", async () => {
		await page.setViewportSize({ width: 1280, height: 2300 });
		await go(page, edit(vitrine), 1500);
		const field = (name) =>
			page
				.locator(`.document-fields__sidebar-fields [id="field-${name}"]`)
				.first();
		const wrap = (name) =>
			field(name).locator(
				"xpath=ancestor-or-self::div[contains(@class,'field-type')][1]",
			);
		await shot(page, "fiche-champs-lateraux", {
			clip: [wrap("image"), wrap("courses")],
			pad: 14,
			marks: {
				image: wrap("image"),
				banniere: wrap("imageBanner"),
				slug: wrap("slug"),
				troubles: wrap("conditions"),
				persona: wrap("persona"),
				themes: wrap("themes"),
				fiches: wrap("practical-guides"),
				formations: wrap("courses"),
			},
		});
		await shot(page, "fiche-simplifiee-champs", {
			clip: [wrap("hideSimplifiedVersion"), wrap("simplifiedGeneratedAt")],
			pad: 14,
			marks: {
				masquer: wrap("hideSimplifiedVersion"),
				statut: wrap("simplifiedGenerationStatus"),
			},
		});
	});

	await run("publier-barre", async () => {
		await page.setViewportSize({ width: 1280, height: 900 });
		await go(page, edit(brouillon), 1200);
		// Une modification rend les deux boutons actifs.
		await page.locator("#field-title").click();
		await page.keyboard.press("End");
		await page.keyboard.type(" ");
		await page.mouse.move(640, 300);
		await page.mouse.wheel(0, -3000);
		await page.waitForTimeout(400);
		await shot(page, "publier-barre", {
			clip: { x: 0, y: 52, width: 1280, height: 134 },
			marks: {
				onglets: ".doc-tabs",
				statut: ".doc-controls__status",
				apercu: "#live-preview-toggler",
				brouillon: "#action-save-draft",
				publier: "#action-save",
				menu: ".doc-controls__popup",
			},
		});
		await page.locator("#field-title").click();
		await page.keyboard.press("End");
		await page.keyboard.press("Backspace");
		await settle(page, 2600);
		await unlock(page);
	});

	await run("publier-menu", async () => {
		await page.setViewportSize({ width: 1280, height: 900 });
		await go(page, edit(vitrine), 1200);
		await page.click(".doc-controls__popup button");
		await page.waitForTimeout(500);
		await shot(page, "publier-menu", {
			clip: { x: 700, y: 118, width: 580, height: 220 },
			marks: {
				bouton: ".doc-controls__popup button",
				dupliquer: page.getByText("Dupliquer", { exact: true }),
				depublier: page.getByText("Annuler la publication", { exact: true }),
			},
		});
		await page.keyboard.press("Escape");
	});

	await run("versions", async () => {
		await page.setViewportSize({ width: 1280, height: 760 });
		await go(page, `${edit(vitrine)}/versions`, 1200);
		await shot(page, "versions", {
			marks: { onglet: page.locator(".doc-tab", { hasText: "Versions" }) },
		});
	});

	await run("apercu", async () => {
		await page.setViewportSize({ width: 1280, height: 860 });
		await go(page, edit(vitrine), 1200);
		await page.click("#live-preview-toggler");
		await page.waitForTimeout(1500);
		const frame = page
			.frameLocator("iframe.live-preview-iframe, .live-preview-window iframe")
			.first();
		await frame
			.locator("h1")
			.waitFor({ timeout: 20000 })
			.catch(() => {});
		await settle(page, 2500);
		await shot(page, "apercu", {
			marks: {
				oeil: "#live-preview-toggler",
				fenetre: ".live-preview-window",
				tailles: ".live-preview-toolbar, .live-preview-toolbar-controls",
			},
		});
		// L'état de l'aperçu est mémorisé : on le referme pour les captures suivantes.
		await page.click("#live-preview-toggler");
		await settle(page, 800);
	});

	await browser.close();
}

process.exit(report() ? 1 : 0);
