import type { Payload } from "payload";

export const DEFAULT_CATALOGUE_TITLE = "Catalogue des formations";

export async function getCatalogueTitle(payload: Payload): Promise<string> {
	const { catalogue } = await payload.findGlobal({
		slug: "courses-page",
		select: { catalogue: { title: true } },
	});
	return catalogue?.title?.trim() || DEFAULT_CATALOGUE_TITLE;
}
