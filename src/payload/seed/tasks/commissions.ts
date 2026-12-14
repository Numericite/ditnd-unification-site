import type { Payload } from "payload";
import type { Commission } from "~/payload/payload-types";

// Contenus provisoires : noms, descriptions et couleurs à confirmer.
export const defaultCommissions: Pick<
	Commission,
	"slug" | "title" | "description" | "color"
>[] = [
	{
		slug: "commission-etp",
		title: "Commission ETP",
		description: "Formation évaluée par la commission ETP.",
		color: "blue-cumulus",
	},
	{
		slug: "commission-proche-aidant",
		title: "Commission proche aidant",
		description: "Formation évaluée par la commission proche aidant.",
		color: "pink-macaron",
	},
	{
		slug: "commission-cnia",
		title: "Commission CNIA",
		description: "Formation évaluée par la commission CNIA.",
		color: "purple-glycine",
	},
	{
		slug: "commission-des-reperes",
		title: "Commission des repères",
		description:
			"Cette formation respecte les repères nationaux de bonnes pratiques.",
		color: "green-emeraude",
	},
];

// Upsert par slug : relancer le seed met à jour les commissions existantes
// sans toucher à leur page de détail ni aux formations rattachées.
export async function seedCommissions(payload: Payload) {
	for (const commission of defaultCommissions) {
		const { docs } = await payload.find({
			collection: "commissions",
			where: { slug: { equals: commission.slug } },
			limit: 1,
			depth: 0,
		});
		const existing = docs[0];

		if (existing) {
			await payload.update({
				collection: "commissions",
				id: existing.id,
				data: commission,
			});
		} else {
			await payload.create({
				collection: "commissions",
				data: { ...commission, linkType: "page" },
			});
		}
	}

	payload.logger.info("Commissions seeded successfully");
}
