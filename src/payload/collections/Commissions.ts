import type { CollectionConfig } from "payload";
import { dsfrAccentColors } from "~/utils/dsfr-colors";
import { slugField } from "../fields/slug";
import { standardFields } from "../fields/standards";
import { isAdmin } from "../hooks";

export const Commissions: CollectionConfig = {
	slug: "commissions",
	admin: {
		useAsTitle: "title",
		group: { fr: "Taxonomies" },
		defaultColumns: ["title", "color", "page", "updatedAt"],
	},
	access: {
		create: isAdmin,
		delete: isAdmin,
	},
	labels: {
		singular: "Modalités de sélection",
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
			name: "page",
			type: "relationship",
			relationTo: "pages",
			required: false,
			label: { fr: "Page de détail" },
			admin: {
				description:
					"Page ouverte par le lien « En savoir plus ». Sans page publiée, le lien n'est pas affiché.",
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
