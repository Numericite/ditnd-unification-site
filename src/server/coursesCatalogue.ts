import type { Payload } from "payload";

export async function getCatalogueTitle(payload: Payload): Promise<string> {
	const { catalogue } = await payload.findGlobal({
		slug: "courses-page",
		select: { catalogue: { title: true } },
	});
	return catalogue.title;
}
