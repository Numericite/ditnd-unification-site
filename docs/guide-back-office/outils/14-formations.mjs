// Captures « Formations » : site, liste, édition, import JSON, modalités de
// sélection (collection « commissions ») et ce que voit le rôle « Pôle formations ».
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
	BASE,
	editShot,
	fieldWrap,
	firstId,
	go,
	idOf,
	listShot,
	open,
	report,
	session,
	settle,
	shot,
	step,
	unlock,
} from "./lib.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const only = process.argv.slice(2);
const want = (name) => !only.length || only.some((o) => name.startsWith(o));
const run = (name, fn) => (want(name) ? step(name, fn) : null);

{
	const { browser, page } = await open({ width: 1280, height: 1000 });
	await run("formations-front", async () => {
		await go(page, "/formations", 1500);
		await shot(page, "formations-front", {
			marks: {
				menu: page.locator("nav").getByText("Me former").first(),
				carte: page.locator("main .fr-card").first(),
			},
		});
	});
	await run("formation-front", async () => {
		await go(page, "/formations/comprendre-le-tsa-chez-l-enfant", 1500);
		await shot(page, "formation-front", { marks: { titre: "h1" } });
	});
	await browser.close();
}

{
	const { browser, page } = await session("editor", {
		width: 1280,
		height: 820,
	});
	const TITLES = [
		"Accompagner un élève autiste à l'école",
		"Repérer les troubles DYS chez l'enfant",
		"TDAH : comprendre et agir au quotidien",
	];
	const removeImported = async () => {
		for (const title of TITLES) {
			const url = `${BASE}/api/courses?draft=true&depth=0&where[title][equals]=${encodeURIComponent(title)}`;
			const { docs } = await (await page.request.get(url)).json();
			for (const doc of docs ?? [])
				await page.request.delete(`${BASE}/api/courses/${doc.id}`);
		}
	};

	await run("formations-liste", async () => {
		await removeImported();
		await listShot(page, "courses", "formations-liste", {
			marks: {
				import: page
					.getByText("Ajoutez des formations depuis")
					.first()
					.locator("xpath=.."),
				importer: page
					.getByRole("button", { name: "Importer", exact: true })
					.first(),
			},
		});
	});

	await run("formations-import", async () => {
		await removeImported();
		await page.setViewportSize({ width: 1280, height: 900 });
		await go(page, "/admin/collections/courses");
		await page
			.locator('input[type="file"][accept*="json"]')
			.setInputFiles(path.join(here, "demo/formations-exemple.json"));
		await page
			.getByText("Récapitulatif de l'import")
			.first()
			.waitFor({ timeout: 30000 });
		await settle(page, 1200);
		await shot(page, "formations-import", {});
		await page.keyboard.press("Escape");
		await go(page, "/admin/collections/courses");
		await page.click("#toggle-list-columns");
		await page.waitForTimeout(400);
		const active = async (id) =>
			page
				.locator(`.pill-selector [id="${id}"]`)
				.evaluate((el) => el.className.includes("--selected"));
		for (const id of ["_status"])
			if (!(await active(id))) await page.click(`.pill-selector [id="${id}"]`);
		await page.click("#toggle-list-columns");
		await settle(page, 900);
		await shot(page, "formations-liste-import", {});
	});

	await run("formation-edition", async () => {
		const id = await firstId(page, "courses");
		await editShot(
			page,
			`/admin/collections/courses/${id}`,
			"formation-edition",
			{
				height: 1320,
				marks: {
					lien: fieldWrap(page, "link"),
					format: fieldWrap(page, "format"),
					duree: fieldWrap(page, "duration"),
					commission: fieldWrap(page, "commission"),
					ditnd: fieldWrap(page, "ditndId"),
					carte: fieldWrap(page, "showDescriptionOnCard"),
				},
			},
		);
	});

	await run("commissions-liste", async () => {
		await listShot(page, "commissions", "commissions-liste", { height: 560 });
	});
	await run("commission-edition", async () => {
		// Celle de la formation montrée sur le site : cartouche et lien renseignés.
		const id = await idOf(
			page,
			"commissions",
			"slug",
			"commission-des-reperes",
		);
		await editShot(
			page,
			`/admin/collections/commissions/${id}`,
			"commission-edition",
			{ height: 1000 },
		);
	});
	await unlock(page);
	await browser.close();
}

// --- Rôle « Pôle formations » ------------------------------------------------------
{
	const { browser, page } = await session("coursesTeam", {
		width: 1280,
		height: 820,
	});
	await run("pole-publiee", async () => {
		const id = await firstId(page, "courses");
		await page.setViewportSize({ width: 1280, height: 620 });
		await go(page, `/admin/collections/courses/${id}`, 1300);
		await shot(page, "pole-publiee", {
			marks: { statut: ".doc-controls__status" },
		});
	});
	await unlock(page);
	await browser.close();
}

process.exit(report() ? 1 : 0);
