import type {
	Block,
	FieldHook,
	RelationshipFieldSingleValidation,
	TextFieldSingleValidation,
} from "payload";
import { normalizeLinkUrl } from "../../features/link/normalizeLinkUrl";

const normalizeUrlHook: FieldHook = ({ value }) => normalizeLinkUrl(value);

const validateDoc: RelationshipFieldSingleValidation = (
	value,
	{ siblingData },
) =>
	(siblingData as { linkType?: string }).linkType !== "internal" || value
		? true
		: "Choisissez le contenu vers lequel le bouton renvoie";

const validateUrl: TextFieldSingleValidation = (value, { siblingData }) =>
	(siblingData as { linkType?: string }).linkType !== "custom" ||
	normalizeLinkUrl(value)
		? true
		: "Saisissez l'adresse vers laquelle le bouton renvoie";

export const ButtonBlock: Block = {
	slug: "button",
	labels: {
		singular: "Bouton",
		plural: "Boutons",
	},
	fields: [
		{
			name: "label",
			label: { fr: "Texte du bouton" },
			type: "text",
			required: true,
		},
		{
			name: "linkType",
			label: { fr: "Type de lien" },
			type: "radio",
			defaultValue: "internal",
			options: [
				{ label: "Contenu du site", value: "internal" },
				{ label: "Adresse personnalisée", value: "custom" },
			],
			admin: { layout: "horizontal" },
		},
		{
			name: "doc",
			label: { fr: "Contenu lié" },
			type: "relationship",
			relationTo: ["pages", "practical-guides", "courses"],
			validate: validateDoc,
			admin: {
				description:
					"Page, fiche pratique ou formation. Le bouton n'est pas affiché tant que ce contenu n'est pas publié.",
				condition: (_, siblingData) => siblingData?.linkType === "internal",
			},
		},
		{
			name: "url",
			label: { fr: "Adresse" },
			type: "text",
			validate: validateUrl,
			hooks: { beforeChange: [normalizeUrlHook] },
			admin: {
				description: "Adresse complète (https://…) ou chemin du site (/…)",
				condition: (_, siblingData) => siblingData?.linkType === "custom",
			},
		},
		{
			type: "row",
			fields: [
				{
					name: "priority",
					label: { fr: "Style" },
					type: "select",
					defaultValue: "primary",
					options: [
						{ label: "Principal", value: "primary" },
						{ label: "Secondaire", value: "secondary" },
						{ label: "Tertiaire", value: "tertiary" },
					],
					admin: { width: "50%" },
				},
				{
					name: "newTab",
					label: { fr: "Ouvrir dans un nouvel onglet" },
					type: "checkbox",
					defaultValue: false,
					admin: { width: "50%", style: { alignSelf: "center" } },
				},
			],
		},
	],
};
