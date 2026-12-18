// Captures « Pages et rubriques », « Actualités », « Parcours » et
// « Générateur de contenu simplifié ».
import {
	editShot,
	fieldWrap,
	firstId,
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
} from "./lib.mjs";

const only = process.argv.slice(2);
const want = (name) => !only.length || only.some((o) => name.startsWith(o));
const run = (name, fn) => (want(name) ? step(name, fn) : null);

// --- Site public -----------------------------------------------------------------
{
	const { browser, page } = await open({ width: 1280, height: 1000 });
	await run("page-front", async () => {
		await go(page, "/a-propos/cra", 1500);
		await shot(page, "page-front", {
			marks: {
				menu: page.locator("nav").getByText("À propos").first(),
				titre: "h1",
			},
		});
	});
	await run("page-front-menu", async () => {
		await go(page, "/a-propos/cra", 1200);
		await page.locator("nav").getByText("À propos").first().click();
		await page.waitForTimeout(600);
		await shot(page, "page-front-menu", {
			clip: { x: 0, y: 0, width: 1280, height: 420 },
		});
	});
	await run("parcours-front", async () => {
		await page.setViewportSize({ width: 1280, height: 1000 });
		await go(page, "/parcours/pp", 1500);
		await shot(page, "parcours-front", { marks: { titre: "h1" } });
		await go(page, "/parcours/pp/tsa", 1500);
		await shot(page, "parcours-front-trouble", { marks: { titre: "h1" } });
	});
	await browser.close();
}

// --- Back-office -------------------------------------------------------------------
{
	const { browser, page } = await session("editor", {
		width: 1280,
		height: 820,
	});

	await run("pages-liste", () =>
		listShot(page, "pages", "pages-liste", { height: 600 }),
	);
	await run("page-edition", async () => {
		await editShot(page, "/admin/collections/pages/3", "page-edition", {
			height: 1080,
			marks: {
				dates: fieldWrap(page, "showDates"),
				banniere: fieldWrap(page, "imageBanner"),
				rubrique: fieldWrap(page, "section"),
				module: fieldWrap(page, "module"),
				slug: fieldWrap(page, "slug"),
			},
		});
	});
	await run("rubriques-liste", () =>
		listShot(page, "page-sections", "rubriques-liste", { height: 480 }),
	);
	await run("rubrique-edition", () =>
		editShot(page, "/admin/collections/page-sections/1", "rubrique-edition", {
			height: 640,
		}),
	);

	await run("actualites-liste", () =>
		listShot(page, "news", "actualites-liste", { height: 560 }),
	);
	await run("actualite-edition", async () => {
		const id = await firstId(page, "news");
		await editShot(page, `/admin/collections/news/${id}`, "actualite-edition", {
			height: 1150,
		});
	});

	await run("parcours-liste", () =>
		listShot(page, "journeys", "parcours-liste", { height: 480 }),
	);
	await run("parcours-edition", async () => {
		await page.setViewportSize({ width: 1280, height: 1250 });
		await go(page, "/admin/collections/journeys/1", 1500);
		// Vue d'ensemble : textes par trouble et chapitres repliés.
		for (const field of ["conditionTexts", "chapter"]) {
			await fieldWrap(page, field)
				.getByText("Tout réduire")
				.first()
				.click()
				.catch(() => {});
			await page.waitForTimeout(400);
		}
		await page.evaluate(() => window.scrollTo(0, 0));
		await settle(page, 400);
		await shot(page, "parcours-edition", {
			marks: {
				nom: fieldWrap(page, "journey_name"),
				persona: fieldWrap(page, "persona"),
				image: fieldWrap(page, "image"),
				fiches: fieldWrap(page, "practicalGuideDescription"),
				formations: fieldWrap(page, "courseDescription"),
				troubles: fieldWrap(page, "conditionTexts"),
				chapitres: fieldWrap(page, "chapter"),
			},
		});
		await page.setViewportSize({ width: 1280, height: 2600 });
		await settle(page, 600);
		const troubles = fieldWrap(page, "conditionTexts");
		const chapitres = fieldWrap(page, "chapter");
		for (const [name, target] of [
			["parcours-textes-troubles", troubles],
			["parcours-chapitres", chapitres],
		]) {
			await step(name, async () => {
				await scrollTo(page, target, 200);
				// Un seul élément déplié pour garder la capture lisible.
				await target.getByText("Tout réduire").first().click();
				await page.waitForTimeout(500);
				await target
					.locator(".array-field__row .collapsible__toggle")
					.first()
					.click();
				await page.waitForTimeout(700);
				await scrollTo(page, target, 200);
				await shot(page, name, { clip: target, pad: 10 });
			});
		}
	});

	await run("generateur", async () => {
		await page.setViewportSize({ width: 1280, height: 900 });
		await go(page, "/admin", 800);
		await shot(page, "generateur-bouton", {
			clip: { x: 640, y: 0, width: 640, height: 60 },
			marks: { bouton: 'a[href*="simplified-content-generator"]' },
		});
		await go(page, "/admin/simplified-content-generator", 1500);
		await page.fill("#generator-title", "Faire une demande d'AEEH");
		const source = page
			.locator('.rich-text-lexical [contenteditable="true"]')
			.first();
		await source.click();
		await page.keyboard.type(
			"L'allocation d'éducation de l'enfant handicapé (AEEH) est une prestation destinée à compenser les frais d'éducation et de soins apportés à un enfant en situation de handicap. Elle est versée par la CAF ou la MSA, sur décision de la commission des droits et de l'autonomie des personnes handicapées (CDAPH).",
		);
		await page.keyboard.press("Enter");
		await page.keyboard.type(
			"Pour en bénéficier, le dossier de demande doit être déposé auprès de la maison départementale des personnes handicapées (MDPH) du lieu de résidence.",
		);
		await page.waitForTimeout(700);
		const generate = page
			.getByRole("button", { name: /Générer le contenu simplifié/ })
			.first();
		await shot(page, "generateur-1", {
			marks: { titre: "#generator-title", contenu: source, generer: generate },
		});
		await generate.click();
		await page
			.getByRole("button", { name: "Télécharger en PDF" })
			.first()
			.waitFor({ timeout: 60000 });
		await settle(page, 1200);
		await page.evaluate(() => window.scrollTo(0, 0));
		await shot(page, "generateur-2", {
			marks: {
				pdf: page.getByRole("button", { name: "Télécharger en PDF" }).first(),
				docx: page.getByRole("button", { name: "Télécharger en DOCX" }).first(),
				md: page
					.getByRole("button", { name: "Télécharger en Markdown" })
					.first(),
				modifier: page
					.getByRole("button", { name: /Modifier le contenu d.origine/ })
					.first(),
			},
		});
	});

	await unlock(page);
	await browser.close();
}

process.exit(report() ? 1 : 0);
