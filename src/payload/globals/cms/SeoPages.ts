import type { GlobalConfig, Tab } from "payload";
import { hideForNonAdmin, isAdmin } from "~/payload/hooks";
import { seoFields } from "~/payload/fields/seo";

const pageTab = (name: string, label: string, description: string): Tab => ({
	name,
	label,
	description,
	fields: seoFields(name),
});

export const CMSSeoPages: GlobalConfig = {
	slug: "seo-pages",
	label: "SEO des pages fixes",
	admin: {
		group: { fr: "Pages" },
		hidden: hideForNonAdmin,
		description:
			"Référencement des pages qui n'ont pas de contenu modifiable dans le back-office. Les champs laissés vides reprennent les valeurs par défaut.",
	},
	access: {
		read: isAdmin,
		update: isAdmin,
	},
	fields: [
		{
			type: "tabs",
			tabs: [
				pageTab(
					"defaults",
					"Par défaut",
					"Utilisés par toutes les pages du site dont le titre, la description ou l'image SEO ne sont pas renseignés.",
				),
				pageTab("practicalGuides", "Fiches pratiques", "/fiches-pratiques"),
				pageTab("glossary", "Glossaire", "/glossaire"),
				pageTab("search", "Recherche", "/recherche"),
				pageTab("siteMap", "Plan du site", "/plan-du-site"),
				pageTab(
					"personaJourney",
					"Parcours par profil",
					"/parcours/{profil} — {profil} est remplacé par le nom du profil.",
				),
				pageTab(
					"conditionJourney",
					"Parcours par trouble",
					"/parcours/{profil}/{trouble} — {profil} et {trouble} sont remplacés par le nom du profil et le sigle du trouble.",
				),
			],
		},
	],
};
