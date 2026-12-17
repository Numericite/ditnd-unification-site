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
			"Référencement des pages qui n'ont pas de contenu modifiable dans le back-office. Les champs laissés vides reprennent le texte prévu pour la page ; l'image laissée vide reprend celle de la page, sinon celle de l'onglet « Par défaut ».",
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
					"Image : utilisée par toute page sans image SEO. Description : utilisée par les pages sans description (pages et rubriques du back-office, formations). Titre : utilisé seulement par les pages techniques (page introuvable, confirmation d'inscription à la newsletter).",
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
