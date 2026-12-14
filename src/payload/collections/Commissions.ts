import type { CollectionConfig } from "payload";
import { dsfrAccentColors } from "~/utils/dsfr-colors";
import { slugField } from "../fields/slug";
import { standardFields } from "../fields/standards";
import { validateHttpOrInternalUrl } from "../fields/validateHttpUrl";
import { isAdmin } from "../hooks";

export const Commissions: CollectionConfig = {
	slug: "commissions",
	admin: {
		useAsTitle: "title",
		group: { fr: "Taxonomies" },
		defaultColumns: ["title", "color", "linkType", "page", "url"],
	},
	access: {
		create: isAdmin,
		delete: isAdmin,
	},
	labels: {
		singular: "Modalité de sélection",
		plural: "Modalités de sélection",
	},
	orderable: true,
	fields: [
		{
			name: "title",
			type: "text",
			required: true,
			label: { fr: "Nom" },
			admin: {
				description:
					"Affiché dans le filtre du catalogue et dans l'infobulle du badge.",
			},
		},
		{
			name: "badgeLabel",
			type: "text",
			label: { fr: "Nom du cartouche sur les pages de formation" },
			admin: {
				description:
					"Texte du badge sur les cartes et la page des formations. Laissez vide pour afficher le nom.",
			},
		},
		{
			...standardFields.description,
			admin: {
				...standardFields.description.admin,
				description:
					"Affichée dans l'infobulle du badge et sur la page de la formation (120 caractères max).",
			},
		},
		{
			name: "color",
			type: "select",
			required: true,
			label: { fr: "Couleur du badge" },
			options: [...dsfrAccentColors],
		},
		{
			name: "linkType",
			type: "radio",
			required: true,
			defaultValue: "page",
			label: { fr: "Lien « En savoir plus »" },
			options: [
				{ label: "Page du site", value: "page" },
				{ label: "Lien en dur", value: "url" },
			],
			admin: { layout: "horizontal" },
		},
		{
			name: "page",
			type: "relationship",
			relationTo: "pages",
			required: false,
			label: { fr: "Page de détail" },
			admin: {
				description: "Sans page publiée, le lien n'est pas affiché.",
				condition: (_, siblingData) => siblingData?.linkType !== "url",
			},
		},
		{
			name: "url",
			type: "text",
			label: { fr: "URL" },
			validate: validateHttpOrInternalUrl,
			admin: {
				description:
					"Chemin du site (/a-propos) ou adresse complète (https://exemple.fr). Une adresse complète s'ouvre dans un nouvel onglet. Laissez vide pour ne pas afficher le lien.",
				condition: (_, siblingData) => siblingData?.linkType === "url",
			},
		},
		slugField("commissions", {
			editable: true,
			description:
				"Utilisé dans l'URL du catalogue filtré par modalités de sélection. Laissez vide pour le générer à partir du nom.",
		}),
		{
			name: "relatedCourses",
			type: "join",
			collection: "courses",
			on: "commission",
			label: "Formations évaluées",
			admin: {
				position: "sidebar",
				allowCreate: false,
				defaultColumns: ["title", "_status"],
			},
		},
	],
};
