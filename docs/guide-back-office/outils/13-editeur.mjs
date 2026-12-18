// Captures de l'éditeur de contenu : barre d'outils, menus, fenêtres, blocs
// (vue back-office) et leur rendu sur le site.
// Certaines captures modifient la fiche « vitrine » : relancer ensuite
// `GUIDE_FORCE=1 node 01-donnees-demo.mjs` pour la remettre en état.
import {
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

// --- Rendu sur le site ---------------------------------------------------------
{
	const { browser, page } = await open({ width: 1280, height: 2000 });
	const main = page.locator("main");
	const fronts = {
		"front-exergue": () => [main.locator(".fr-highlight").first()],
		"front-avant": () => [main.locator(".fr-callout").first()],
		"front-table": () => [main.locator(".fr-table").first()],
		"front-liens": () => [
			main.locator("p", { hasText: "Pour en savoir plus" }).first(),
		],
		"front-telecharger": () => [
			main.locator("a", { hasText: "Télécharger Modèle" }).first(),
			main.getByText("PDF", { exact: true }).first(),
		],
		"front-citation": () => [main.locator(".fr-quote").first()],
		"front-image": () => [
			main
				.locator(
					'img[alt="Un parent échange avec un conseiller devant un ordinateur"]',
				)
				.first(),
		],
		"front-youtube": () => [
			main.locator("button", { hasText: "Voir la vidéo YouTube" }).first(),
			main.getByText("Transcription").first(),
		],
		"front-accordeons": () => [main.locator(".fr-accordions-group").first()],
		"front-langue": () => [
			main.locator("p", { hasText: "Certaines méthodes" }).first(),
		],
		"front-carte": () => [
			main.getByText("Structures d'accompagnement en France").first(),
			main
				.locator(".maplibregl-map, .leaflet-container, .ol-viewport, canvas")
				.first(),
		],
		"front-relation": () => [
			main.locator(".fr-card", { hasText: "Où trouver du soutien" }).first(),
		],
		"front-carrousel": () => [
			main
				.getByRole("heading", { name: "Pour aller plus loin" })
				.first()
				.locator("xpath=.."),
			main.locator(".fr-card", { hasText: "guide pratique" }).first(),
			main.locator(".fr-card", { hasText: "Droit du proche aidant" }).first(),
		],
		"front-bouton": () => [
			main.locator("p", { hasText: "Vous n'avez pas trouvé" }).first(),
			main.locator("a.fr-btn", { hasText: "Poser une question" }).first(),
		],
	};
	// Marge autour de l'élément capturé, réduite là où un voisin déborderait.
	const pads = {
		"front-citation": { top: 14, bottom: 2, left: 14, right: 14 },
		"front-bouton": { top: 8, bottom: 14, left: 14, right: 14 },
	};
	if (Object.keys(fronts).some(want)) {
		await go(page, `/fiches-pratiques/${VITRINE_SLUG}`, 1500);
		for (const [name, targets] of Object.entries(fronts)) {
			await run(name, async () => {
				const list = targets();
				await scrollTo(page, list[0], 220);
				await settle(page, name === "front-carte" ? 6000 : 500);
				if (name === "front-accordeons") {
					await list[0].locator(".fr-accordion__btn").first().click();
					await page.waitForTimeout(700);
				}
				await shot(page, name, { clip: list, pad: pads[name] ?? 14 });
			});
		}
	}
	await browser.close();
}

// --- Back-office -----------------------------------------------------------------
{
	const { browser, page } = await session("editor", {
		width: 1280,
		height: 900,
	});
	const vitrine = await idOf(page, "practical-guides", "slug", VITRINE_SLUG);
	const url = `/admin/collections/practical-guides/${vitrine}`;
	const editor = page.locator(".rich-text-lexical").first();
	const toolbar = editor.locator(".fixed-toolbar").first();
	const group = (name) =>
		toolbar.locator(`.fixed-toolbar__group-${name}`).first();
	const firstParagraph = editor
		.locator("p.LexicalEditorTheme__paragraph")
		.first();
	const items = page.locator(".toolbar-popup__dropdown-items").last();
	const drawer = page.locator(".drawer--is-open, dialog[open]").last();

	const load = async (height = 900) => {
		await unlock(page);
		await page.setViewportSize({ width: 1280, height });
		await go(page, url, 1500);
	};
	// Place la barre d'outils en haut de la fenêtre, curseur dans le premier paragraphe.
	const focusEditor = async () => {
		await scrollTo(page, editor, 150);
		await firstParagraph.click();
		await page.waitForTimeout(200);
	};
	const openMenu = async (name) => {
		await group(name).locator("button").first().click();
		await items.waitFor({ timeout: 5000 });
		await page.waitForTimeout(300);
	};
	const closeMenu = async () => {
		await page.keyboard.press("Escape");
		await firstParagraph.click();
		await page.waitForTimeout(200);
	};
	const pick = async (menu, label) => {
		await openMenu(menu);
		await items.locator(`button[aria-label="${label}"]`).click();
		await page.waitForTimeout(1200);
		await settle(page, 600);
	};

	await run("editeur-barre", async () => {
		await load();
		await focusEditor();
		await shot(page, "editeur-barre", {
			clip: toolbar,
			pad: 10,
			marks: {
				ajout: group("add"),
				blocs: group("blocks"),
				inline: group("inlineBlocks"),
				texte: group("text"),
				alignement: group("align"),
				retrait: group("indent"),
				format: group("format"),
				lien: group("features"),
			},
		});
		await shot(page, "editeur-vue", {
			clip: [toolbar, editor.locator("ul.LexicalEditorTheme__ul").first()],
			pad: { top: 10, bottom: 14, left: 10, right: 10 },
		});
	});

	for (const [name, menu] of [
		["editeur-menu-texte", "text"],
		["editeur-menu-alignement", "align"],
		["editeur-menu-ajout", "add"],
		["editeur-menu-blocs", "blocks"],
		["editeur-menu-inline", "inlineBlocks"],
	]) {
		await run(name, async () => {
			await load();
			await focusEditor();
			await openMenu(menu);
			await shot(page, name, {
				clip: [toolbar, items],
				pad: { top: 10, bottom: 14, left: 10, right: 10 },
				marks: { bouton: group(menu), menu: items },
			});
			await closeMenu();
		});
	}

	await run("editeur-selection", async () => {
		await load();
		await focusEditor();
		await firstParagraph.locator("em, i").first().dblclick();
		await page.waitForTimeout(600);
		const floating = page.locator(".inline-toolbar-popup").first();
		await shot(page, "editeur-selection", {
			clip: [toolbar, firstParagraph],
			pad: { top: 10, bottom: 14, left: 10, right: 10 },
			marks: { flottante: floating, lien: group("features") },
		});
	});

	await run("editeur-lien", async () => {
		await load();
		await focusEditor();
		await firstParagraph.locator("em, i").first().dblclick();
		await page.waitForTimeout(400);
		await group("features").locator("button").first().click();
		await page.waitForTimeout(1200);
		const submit = drawer.locator('button[type="submit"]').last();
		const url = drawer.locator('input[id*="url"]').first();
		await url.fill("https://www.monparcourshandicap.gouv.fr").catch(() => {});
		await shot(page, "editeur-lien", {
			clip: [drawer.getByText("Modifier le lien").first(), submit],
			pad: { top: 26, bottom: 26, left: 30, right: 30 },
			marks: {
				type: drawer.locator(".radio-group, [class*=radio-group]").first(),
				url,
				onglet: drawer.getByText("Ouvrir dans un nouvel onglet"),
				valider: submit,
			},
		});
		await page.keyboard.press("Escape");
	});

	await run("editeur-lien-bulle", async () => {
		await load();
		const para = editor
			.locator("p", { hasText: "Pour en savoir plus" })
			.first();
		await scrollTo(page, para, 300);
		// Clic par coordonnées : le paragraphe intercepte le clic sur le lien.
		const box = await para.locator("a").first().boundingBox();
		await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
		await page.waitForTimeout(700);
		// Une bulle par éditeur de la page : seule celle du lien cliqué est visible.
		const bubbles = page.locator(".link-editor");
		const index = await bubbles.evaluateAll((els) =>
			els.findIndex((el) => getComputedStyle(el).opacity === "1"),
		);
		const bubble = bubbles.nth(index);
		// Masque le média situé juste en dessous, le temps de la capture : son
		// rectangle sombre passerait sous la bulle.
		await para.evaluate((el) => {
			if (el.nextElementSibling)
				el.nextElementSibling.style.visibility = "hidden";
		});
		await shot(page, "editeur-lien-bulle", {
			clip: [para, bubble],
			pad: { top: 12, bottom: 14, left: 12, right: 12 },
			marks: {
				crayon: bubble.locator(".link-edit"),
				croix: bubble.locator(".link-trash"),
			},
		});
		await page.keyboard.press("Escape");
	});

	await run("editeur-table", async () => {
		await load();
		await focusEditor();
		await pick("add", "Table");
		const submit = drawer.locator('button[type="submit"]').last();
		await shot(page, "editeur-table", {
			clip: [drawer.locator(".drawer__header, h2").first(), submit],
			pad: { top: 26, bottom: 26, left: 30, right: 30 },
		});
		await page.keyboard.press("Escape");
	});

	await run("editeur-telecharger", async () => {
		await load(820);
		await focusEditor();
		await pick("add", "Télécharger");
		await shot(page, "editeur-telecharger", {
			marks: {
				creer: drawer
					.locator(".list-header__title-actions, .list-create-new-doc")
					.first(),
				recherche: drawer.locator(".search-filter").first(),
				liste: drawer.locator(".table").first(),
			},
		});
		await page.keyboard.press("Escape");
	});

	await run("editeur-relation", async () => {
		await load(820);
		await focusEditor();
		await pick("add", "Relation");
		// Seules les fiches pratiques et les formations s'affichent sur le site.
		await drawer.locator(".react-select").first().click();
		await page
			.locator(".rs__option", { hasText: /Fiches? pratiques?/ })
			.first()
			.click();
		await settle(page, 1200);
		await shot(page, "editeur-relation", {
			marks: {
				collection: drawer
					.locator(".list-header, .list-drawer__header")
					.first(),
				liste: drawer.locator(".table").first(),
			},
		});
		await page.keyboard.press("Escape");
	});

	// Éléments déjà en place dans la fiche vitrine.
	const node = (cls) => editor.locator(`.LexicalEditorTheme__${cls}`).first();
	const block = (label) =>
		editor
			.locator(".LexicalEditorTheme__block")
			.filter({ hasText: new RegExp(`Bloc bascule${label}Remove`) })
			.first();
	const inPlace = {
		"ed-telecharger": () => node("upload"),
		"ed-relation": () => node("relationship"),
		"bloc-exergue": () => block("Mise en exergue"),
		"bloc-avant": () => block("Mise en avant"),
		"bloc-citation": () => block("Citation"),
		"bloc-image": () => block("Image"),
		"bloc-youtube": () => block("Vidéo YouTube"),
		"bloc-accordeons": () => block("Groupe d'accordéons"),
		"bloc-carte": () => block("Carte"),
		"bloc-carrousel": () => block("Carrousel de cartes"),
		"bloc-bouton": () => block("Bouton"),
	};
	if (Object.keys(inPlace).some(want)) {
		await load(2200);
		for (const [name, locate] of Object.entries(inPlace)) {
			await run(name, async () => {
				const target = locate();
				await scrollTo(page, target, 260);
				if (name === "bloc-accordeons") {
					// Un seul accordéon déplié : la capture reste lisible.
					await target.getByText("Tout réduire").first().click();
					await page.waitForTimeout(500);
					await target
						.locator(".array-field__row .collapsible__toggle")
						.first()
						.click();
					await page.waitForTimeout(500);
					await scrollTo(page, target, 260);
				}
				await settle(page, 400);
				// L'aperçu de la vidéo d'exemple (identifiant fictif) est laissé hors champ.
				const clip =
					name === "bloc-youtube"
						? [
								target.locator(".collapsible__toggle-wrap, header").first(),
								target.locator('[id="field-sizeValue"]').first(),
							]
						: target;
				await shot(page, name, {
					clip,
					pad:
						name === "bloc-youtube"
							? { top: 16, bottom: 8, left: 32, right: 32 }
							: 10,
					// Le champ « Contenu » a sa propre barre d'outils : son menu des
					// blocs permet d'insérer un bloc dans le bloc.
					marks:
						name === "bloc-avant"
							? {
									blocs: target.locator(".fixed-toolbar__group-blocks").first(),
								}
							: {},
				});
			});
		}
	}

	await run("bloc-actions", async () => {
		await load(1000);
		await focusEditor();
		// La poignée apparaît à gauche du bloc survolé ; un clic ouvre le menu « Dupliquer ».
		const target = editor.locator("h2.LexicalEditorTheme__h2").nth(1);
		await scrollTo(page, target, 320);
		const box = await target.boundingBox();
		await page.mouse.move(box.x + 40, box.y + 10);
		await page.mouse.move(box.x + 60, box.y + 12, { steps: 5 });
		await page.waitForTimeout(700);
		// Chaque éditeur imbriqué a sa propre poignée : celle de l'éditeur principal est la dernière.
		const handle = page.locator(".draggable-block-menu").last();
		const h = await handle.boundingBox();
		await page.mouse.click(h.x + h.width / 2, h.y + h.height / 2);
		await page.waitForTimeout(500);
		const actions = page.locator('[aria-label="Actions sur le bloc"]').first();
		await shot(page, "bloc-actions", {
			clip: [
				target,
				handle,
				actions,
				editor.locator("ul.LexicalEditorTheme__ul").first(),
			],
			pad: { top: 16, bottom: 12, left: 16, right: 0 },
			marks: {
				poignee: handle,
				ajouter: page.locator(".add-block-menu").last(),
				dupliquer: actions,
			},
		});
		await page.keyboard.press("Escape");
	});

	await run("editeur-langue", async () => {
		await load(1300);
		const para = editor.locator("p", { hasText: "Certaines méthodes" }).first();
		await scrollTo(page, para, 300);
		await shot(page, "ed-langue", { clip: para, pad: 12 });
		// Ouvre le terme existant (crayon de l'étiquette) : la fenêtre affiche
		// ainsi le même terme que les captures voisines.
		const pencil = para
			.locator(".LexicalEditorTheme__inlineBlock__editButton")
			.first();
		const box = await pencil.boundingBox();
		await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
		await page.waitForTimeout(1200);
		await settle(page, 600);
		const submit = drawer.locator('button[type="submit"]').last();
		await shot(page, "editeur-langue", {
			clip: [drawer.locator(".drawer__header, h2").first(), submit],
			pad: { top: 26, bottom: 26, left: 30, right: 30 },
		});
		await page.keyboard.press("Escape");
	});

	await unlock(page);
	await browser.close();
}

process.exit(report() ? 1 : 0);
