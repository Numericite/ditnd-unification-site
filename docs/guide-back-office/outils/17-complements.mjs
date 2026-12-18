// Captures complémentaires : verrou d'édition, onglet SEO, menu des tables,
// sélection de médias, page de présentation des formations, éléments du menu,
// export, accueil.
import { COMPTES } from "./comptes.mjs";
import {
	BROUILLON_SLUG,
	VITRINE_SLUG,
	fieldWrap,
	forget,
	go,
	idOf,
	login,
	open,
	report,
	scrollTo,
	session,
	settle,
	shot,
	step,
	unlock,
} from "./lib.mjs";

const only = process.argv.slice(2);
const want = (name) => !only.length || only.some((o) => name.startsWith(o));
const run = (name, fn) => (want(name) ? step(name, fn) : null);

// --- Site public -----------------------------------------------------------------
{
	const { browser, page } = await open({ width: 1280, height: 1000 });
	await run("presentation-formations-front", async () => {
		await go(page, "/presentation-formations-tnd", 1500);
		await shot(page, "presentation-formations-front", { fullPage: true });
	});
	await run("accueil-reperes", async () => {
		await page.setViewportSize({ width: 1280, height: 900 });
		await go(page, "/", 2500);
		const heading = (text) => page.getByRole("heading", { name: text }).first();
		await shot(page, "accueil-front", {
			fullPage: true,
			marks: {
				entete: page.locator("main h1, h1").first(),
				contact: page.getByText("Par téléphone").first(),
				actualites: heading("À la une"),
				persona: heading(/Qui êtes-vous/),
				fiches: heading(/Fiches pratiques les plus lues/),
				lettre: page.locator(".fr-follow").first(),
			},
		});
	});
	await run("recherche-front", async () => {
		await page.setViewportSize({ width: 1280, height: 900 });
		await go(page, "/recherche?search=AEEH", 3000);
		await shot(page, "recherche-front", {
			marks: {
				terme: page.locator(".fr-callout, .fr-notice, .fr-alert").first(),
			},
		});
	});
	await run("fiches-front-filtres", async () => {
		await page.setViewportSize({ width: 1280, height: 1500 });
		await go(page, "/fiches-pratiques", 2500);
		// Déplie tous les filtres latéraux.
		for (const button of await page
			.locator(
				"aside button[aria-expanded='false'], .fr-sidemenu button[aria-expanded='false'], button.fr-accordion__btn[aria-expanded='false']",
			)
			.all()) {
			await button.click().catch(() => {});
			await page.waitForTimeout(300);
		}
		await settle(page, 800);
		await shot(page, "fiches-front-filtres", {});
	});
	await browser.close();
}

// --- Verrou d'édition : un compte ouvre la fiche, un autre tente de l'ouvrir -------
if (want("verrou")) {
	const first = await session("admin", { width: 1280, height: 800 });
	const second = await open({ width: 1280, height: 700 });
	await step("verrou", async () => {
		const id = await idOf(
			first.page,
			"practical-guides",
			"slug",
			BROUILLON_SLUG,
		);
		await go(first.page, `/admin/collections/practical-guides/${id}`, 1500);
		await first.page.locator("#field-description").click();
		await first.page.keyboard.press("End");
		await first.page.keyboard.type(" ");
		await first.page.keyboard.press("Backspace");
		await settle(first.page, 3000);

		await login(second.page, COMPTES.editor.email, COMPTES.editor.password);
		await go(second.page, "/admin/collections/practical-guides", 1200);
		const row = second.page
			.locator("tbody tr", { hasText: "Préparer la rentrée" })
			.first();
		await shot(second.page, "verrou-liste", {
			clip: { x: 0, y: 150, width: 1280, height: 330 },
			marks: { ligne: row, cadenas: row.locator("svg, .locked").first() },
		});
		await go(second.page, `/admin/collections/practical-guides/${id}`, 1800);
		const modal = second.page
			.locator(
				".document-locked__wrapper, .document-locked, dialog[open] .payload__modal-item",
			)
			.first();
		await modal.waitFor({ timeout: 8000 });
		await shot(second.page, "verrou", { clip: modal, pad: 24 });
	});
	await unlock(first.page);
	await first.browser.close();
	await second.browser.close();
}

// --- Back-office (éditeur) ---------------------------------------------------------
{
	const { browser, page } = await session("editor", {
		width: 1280,
		height: 900,
	});
	const vitrine = await idOf(page, "practical-guides", "slug", VITRINE_SLUG);

	await run("fiche-seo", async () => {
		await go(page, `/admin/collections/practical-guides/${vitrine}`, 1500);
		await page
			.locator(".tabs-field__tab-button", { hasText: "SEO" })
			.first()
			.click();
		await settle(page, 1200);
		await shot(page, "fiche-seo", {
			marks: {
				onglet: page
					.locator(".tabs-field__tab-button", { hasText: "SEO" })
					.first(),
			},
		});
		// L'onglet ouvert est mémorisé par compte : on revient sur « Contenu ».
		await page
			.locator(".tabs-field__tab-button", { hasText: "Contenu" })
			.first()
			.click();
		await page.waitForTimeout(600);
	});

	// Fiche publiée dont une modification n'est pas encore en ligne, puis retour
	// à la version publiée (« Republier ») pour laisser la fiche vitrine intacte.
	await run("publier-modifie", async () => {
		await page.setViewportSize({ width: 1280, height: 900 });
		await go(page, `/admin/collections/practical-guides/${vitrine}`, 1500);
		await page.locator("#field-description").click();
		await page.keyboard.press("End");
		await page.keyboard.type(" Mise à jour.");
		await settle(page, 3500);
		await page.mouse.move(640, 300);
		await page.mouse.wheel(0, -3000);
		await page.waitForTimeout(400);
		const revert = page.locator("#action-revert-to-published");
		await shot(page, "publier-modifie", {
			clip: { x: 0, y: 52, width: 1280, height: 134 },
			marks: {
				statut: ".doc-controls__status",
				republier: revert,
				publier: "#action-save",
			},
		});
		await revert.click();
		await page.waitForTimeout(700);
		const modal = page
			.locator(".confirmation-modal__wrapper, .confirmation-modal")
			.first();
		await modal.getByRole("button").last().click();
		await settle(page, 2500);
		console.log(
			"  statut après retour :",
			(await page.locator(".doc-controls__status").innerText()).replace(
				/\n+/g,
				" ",
			),
		);
	});

	await run("fiches-selection", async () => {
		await page.setViewportSize({ width: 1280, height: 560 });
		await go(page, "/admin/collections/practical-guides");
		const rows = page.locator("tbody tr");
		await rows.nth(1).locator("input[type=checkbox]").check({ force: true });
		await rows.nth(2).locator("input[type=checkbox]").check({ force: true });
		await page.waitForTimeout(500);
		await shot(page, "fiches-selection", {
			clip: { x: 0, y: 40, width: 1280, height: 330 },
			marks: {
				actions:
					".list-selection, .list-header__actions, .list-selection__actions",
			},
		});
		console.log(
			"  actions :",
			(
				await page
					.locator(".list-selection, .list-header__actions")
					.first()
					.innerText()
					.catch(() => "?")
			).replace(/\n+/g, " | "),
		);
	});

	await run("ed-table-menu", async () => {
		await page.setViewportSize({ width: 1280, height: 900 });
		await go(page, `/admin/collections/practical-guides/${vitrine}`, 1500);
		const table = page
			.locator(".LexicalEditorTheme__tableScrollableWrapper")
			.first();
		await table.waitFor();
		await scrollTo(page, table, 300);
		// Le bouton « ⋯ » n'apparaît que lorsque le curseur est dans une cellule.
		const box = await table.locator("td, th").nth(3).boundingBox();
		await page.mouse.click(box.x + 40, box.y + box.height / 2);
		await page.keyboard.press("End");
		await page.waitForTimeout(600);
		const button = page.locator("button.table-cell-action-button").first();
		await button.click({ force: true });
		await page.waitForTimeout(700);
		const menu = page.locator(".table-action-menu-dropdown").first();
		await shot(page, "ed-table-menu", {
			clip: [table, menu],
			pad: 14,
			marks: { bouton: button, menu },
		});
		await page.keyboard.press("Escape");
	});

	await run("medias-selection", async () => {
		await page.setViewportSize({ width: 1280, height: 620 });
		await go(page, "/admin/browse-by-folder");
		await page.getByText("Illustrations").first().dblclick();
		await settle(page, 1200);
		await page.getByText("cours-de-mathematiques.jpg").first().click();
		await page.waitForTimeout(600);
		await shot(page, "medias-selection", {
			marks: {
				deplacer: page.getByRole("button", { name: /Déplacer/ }).first(),
				supprimer: page.getByRole("button", { name: /Supprimer/ }).first(),
			},
		});
		await page
			.getByRole("button", { name: /Déplacer/ })
			.first()
			.click();
		await settle(page, 1200);
		// La fenêtre s'ouvre sur le dossier courant : on remonte à la racine.
		const drawer = page.locator(".drawer--is-open").last();
		await drawer.locator(".folderBreadcrumbs__crumb-item").first().click();
		await settle(page, 1000);
		const folder = drawer.getByText("Bannières", { exact: true }).last();
		await folder.click();
		await page.waitForTimeout(500);
		const confirm = drawer
			.locator("button.btn--style-primary", { hasText: "Sélectionner" })
			.first();
		await shot(page, "medias-deplacer", {
			clip: { x: 0, y: 0, width: 1280, height: 400 },
			marks: {
				dossier: folder.locator(
					"xpath=ancestor::*[contains(@class,'folder-file-card')][1]",
				),
				valider: confirm,
			},
		});
		await confirm.click();
		await page.waitForTimeout(900);
		const modal = page
			.locator(".confirmation-modal, dialog[open] .payload__modal-item")
			.last();
		console.log(
			"  confirmation :",
			(await modal.innerText().catch(() => "aucune")).replace(/\n+/g, " | "),
		);
		await page.keyboard.press("Escape");
	});
	await unlock(page);
	await browser.close();
}

// --- Back-office (administrateur) ---------------------------------------------------
{
	const { browser, page } = await session("admin", {
		width: 1280,
		height: 900,
	});

	await run("menu-element", async () => {
		await page.setViewportSize({ width: 1280, height: 1250 });
		// Toutes les lignes repliées, puis « À propos » seule dépliée.
		await forget(page, "global-menu");
		await go(page, "/admin/globals/menu", 1500);
		const rows = page.locator(".array-field__row");
		const row = rows.filter({ hasText: "À propos" }).last();
		await row.locator(".collapsible__toggle").first().click();
		await settle(page, 900);
		await scrollTo(page, page.getByText("Éléments du menu").first(), 120);
		await shot(page, "menu-element", {
			marks: {
				fixes: page
					.getByText("Élément fixe")
					.first()
					.locator(
						"xpath=ancestor::*[contains(@class,'locked') or contains(@class,'row')][1]",
					),
				element: row,
				ajouter: page.getByText("Ajouter Élément").first(),
				sauver: "#action-save",
			},
		});
	});

	await run("menu-sous-menu", async () => {
		await page.setViewportSize({ width: 1280, height: 1100 });
		await go(page, "/admin/globals/menu", 1500);
		const unfold = async (row) => {
			const toggle = row.locator(".collapsible__toggle").first();
			const collapsed = await toggle.evaluate((el) =>
				el.classList.contains("collapsible__toggle--collapsed"),
			);
			if (collapsed) await toggle.click();
			await settle(page, 700);
		};
		const parent = page
			.locator(".array-field__row")
			.filter({ hasText: "À propos" })
			.last();
		await unfold(parent);
		const sub = parent.locator(".array-field__row").first();
		await unfold(sub);
		// Affiche le type conseillé, « Page, fiche ou formation », avec une page
		// choisie. Rien n'est sauvegardé.
		await sub
			.locator("label", { hasText: "Page, fiche ou formation" })
			.first()
			.click();
		await settle(page, 900);
		const select = sub.locator(".field-type.relationship").first();
		await select.locator(".rs__control").first().click();
		await page.waitForTimeout(900);
		await page
			.locator(".rs__option", { hasText: "Maison de l'autisme" })
			.first()
			.click();
		await settle(page, 700);
		await scrollTo(page, sub, 180);
		await shot(page, "menu-sous-menu", {
			clip: sub,
			pad: { top: 14, bottom: 16, left: 14, right: 14 },
			marks: {
				libelle: sub.locator(".field-type.text").first(),
				type: sub.locator(".field-type.radio-group").first(),
				contenu: select,
			},
		});
	});

	await run("accueil-section", async () => {
		await page.setViewportSize({ width: 1280, height: 1200 });
		await forget(page, "global-home");
		await go(page, "/admin/globals/home", 1200);
		await page
			.locator(".tabs-field__tab-button", { hasText: "Sections" })
			.first()
			.click();
		await settle(page, 900);
		const rows = page.locator(".blocks-field__row");
		const row = rows.filter({ hasText: "Persona" }).first();
		await row.locator(".collapsible__toggle").first().click();
		await settle(page, 900);
		await shot(page, "accueil-section", {
			marks: {
				onglet: page
					.locator(".tabs-field__tab-button", { hasText: "Sections" })
					.first(),
				section: row,
				afficher: fieldWrap(page, "sections__2__visible"),
			},
		});
	});

	await run("export-fenetre", async () => {
		await page.setViewportSize({ width: 1280, height: 900 });
		await go(page, "/admin/collections/practical-guides");
		await page
			.locator("#list-menu button, .list-controls__popup button")
			.first()
			.click();
		await page.waitForTimeout(400);
		await page
			.getByText(/^Exporter/)
			.first()
			.click();
		await settle(page, 1500);
		await shot(page, "export-fenetre", {});
		await page.keyboard.press("Escape");
	});

	await run("compte", async () => {
		// Assez haut pour montrer les réglages de langue et de thème.
		await page.setViewportSize({ width: 1456, height: 1000 });
		await go(page, "/admin/account", 1200);
		await shot(page, "compte", {
			marks: {
				avatar: ".app-header__account",
				motdepasse: page
					.getByRole("button", { name: /Changer le mot de passe/ })
					.first(),
				deconnexion: ".nav__log-out, a[href*='logout']",
				langue: ".payload-settings__language",
			},
		});
	});

	await unlock(page);
	await browser.close();
}

process.exit(report() ? 1 : 0);
