import type { Field, GlobalConfig, TextFieldSingleValidation } from "payload";
import { text } from "payload/shared";
import { hideForNonAdmin, isAdmin } from "~/payload/hooks";
import { menuLinkField } from "~/payload/fields/menuLink";
import { seoGroup, seoTab } from "~/payload/fields/seo";
import { standardFields } from "~/payload/fields/standards";
import { validateHttpOrInternalUrl } from "~/payload/fields/validateHttpUrl";

// Pour un lien facultatif, le texte et l'URL vont ensemble : un seul des deux
// renseigné masquerait le lien côté public sans prévenir l'éditeur.
const missingWithSibling =
	(sibling: "label" | "url", message: string): TextFieldSingleValidation =>
	(value, { siblingData }) =>
		!value && (siblingData as Record<string, unknown>)?.[sibling]
			? message
			: true;

const linkField = ({
	name = "link",
	label,
	required,
	description,
}: {
	name?: string;
	label: string;
	required: boolean;
	description?: string;
}): Field => {
	const validateLabel: TextFieldSingleValidation = (value, options) => {
		const result = required
			? true
			: missingWithSibling("url", "Renseignez aussi le texte du lien.")(
					value,
					options,
				);
		return result === true ? text(value, options) : result;
	};

	const validateUrl: TextFieldSingleValidation = (value, options) => {
		const result = required
			? true
			: missingWithSibling("label", "Renseignez aussi l'URL du lien.")(
					value,
					options,
				);
		return result === true ? validateHttpOrInternalUrl(value, options) : result;
	};

	return {
		name,
		type: "group",
		label: { fr: label },
		admin: { description },
		fields: [
			{
				type: "row",
				fields: [
					{
						name: "label",
						type: "text",
						label: { fr: "Texte du lien" },
						required,
						validate: validateLabel,
						admin: { width: "50%" },
					},
					{
						name: "url",
						type: "text",
						label: { fr: "URL" },
						required,
						validate: validateUrl,
						admin: {
							width: "50%",
							description:
								"Lien interne (ex : /formations) ou externe (ex : https://...)",
						},
					},
				],
			},
		],
	};
};

const platformCardFields: Field[] = [
	{
		name: "badge",
		type: "text",
		label: { fr: "Badge" },
		admin: {
			description: "Nom de l'organisme (ex : Campus du GNCRA)",
		},
	},
	standardFields.title,
	standardFields.longDescription,
	{
		...standardFields.image,
		required: false,
		admin: {
			description:
				"Facultative : une illustration par défaut est affichée en son absence",
		},
	},
	linkField({ label: "Lien", required: true }),
];

export const CMSCoursesPage: GlobalConfig = {
	slug: "courses-page",
	label: "Formations",
	admin: {
		group: { fr: "Pages" },
		hidden: hideForNonAdmin,
	},
	access: {
		read: isAdmin,
		update: isAdmin,
	},
	fields: [
		{
			type: "tabs",
			tabs: [
				{
					label: "En-tête",
					name: "header",
					description: "Haut de la page : titre, présentation et image.",
					fields: [
						standardFields.title,
						standardFields.longDescription,
						{
							...standardFields.image,
							required: false,
							admin: {
								description:
									"Facultative : sans image, le texte occupe toute la largeur.",
							},
						},
						{
							name: "primaryLink",
							type: "group",
							label: { fr: "Bouton principal" },
							fields: [
								{
									name: "label",
									type: "text",
									required: true,
									label: { fr: "Texte du bouton" },
								},
								menuLinkField,
							],
						},
						{
							name: "secondaryLink",
							type: "group",
							label: { fr: "Bouton secondaire" },
							admin: {
								description:
									"Facultatif : renseignez le texte du bouton pour l'afficher et choisir sa cible.",
							},
							fields: [
								{
									name: "label",
									type: "text",
									label: { fr: "Texte du bouton" },
								},
								{
									...menuLinkField,
									admin: {
										condition: (_, siblingData) => Boolean(siblingData?.label),
									},
								},
							],
						},
					],
				},
				{
					label: "Offres de formation",
					name: "platforms",
					fields: [
						{
							...standardFields.title,
							required: false,
							admin: {
								description:
									"Facultatif : sans titre, les cartes s'affichent directement.",
							},
						},
						{
							...standardFields.longDescription,
							required: false,
							admin: {
								description:
									"Facultative : sans description, les cartes suivent directement le titre.",
							},
						},
						{
							name: "cards",
							type: "array",
							label: { fr: "Cartes" },
							labels: {
								singular: { fr: "Carte" },
								plural: { fr: "Cartes" },
							},
							minRows: 1,
							required: true,
							admin: {
								description:
									"La première carte est mise en avant : image et texte à parts égales, avec un bouton. Les suivantes s'affichent en dessous, avec l'image en entier à gauche du texte et un lien.",
								components: {
									RowLabel: "../payload/components/ArrayRowLabel",
								},
							},
							fields: platformCardFields,
						},
					],
				},
				{
					label: "Sélection des formations",
					name: "selection",
					fields: [
						standardFields.title,
						standardFields.longDescription,
						{
							name: "steps",
							type: "array",
							label: { fr: "Étapes" },
							labels: {
								singular: { fr: "Étape" },
								plural: { fr: "Étapes" },
							},
							minRows: 1,
							maxRows: 3,
							required: true,
							admin: {
								description:
									"Les étapes sont numérotées automatiquement dans l'ordre de la liste.",
								components: {
									RowLabel: "../payload/components/ArrayRowLabel",
								},
							},
							fields: [standardFields.title, standardFields.longDescription],
						},
						linkField({
							label: "Bouton",
							required: false,
							description:
								"Facultatif : le bouton n'est affiché que si le texte et l'URL sont renseignés.",
						}),
					],
				},
				{
					label: "Catalogue",
					name: "catalogue",
					description:
						"Haut de la page du catalogue (/formations), au-dessus des filtres et des résultats.",
					fields: [
						{
							...standardFields.title,
							admin: {
								description:
									"Titre de la page, repris dans l'onglet du navigateur, les résultats des moteurs de recherche et le fil d'Ariane des fiches formation.",
							},
						},
						{
							name: "intro",
							type: "textarea",
							label: { fr: "Texte d'introduction" },
							admin: {
								description:
									"Deux ou trois lignes pour présenter le catalogue. Restez court : les formations doivent rester visibles sans faire défiler la page.",
							},
						},
						{
							name: "moreLink",
							type: "group",
							label: { fr: "Lien sous l'introduction" },
							admin: {
								description:
									"Facultatif : renseignez le texte du lien pour l'afficher et choisir sa cible.",
							},
							fields: [
								{
									name: "label",
									type: "text",
									label: { fr: "Texte du lien" },
								},
								{
									...menuLinkField,
									admin: {
										condition: (_, siblingData) => Boolean(siblingData?.label),
									},
								},
							],
						},
					],
				},
				seoTab([
					seoGroup({
						name: "seFormerMeta",
						label: "Page « Me former »",
						description: "/presentation-formations-tnd",
					}),
					seoGroup({
						name: "catalogueMeta",
						label: "Page du catalogue",
						description: "/formations",
					}),
				]),
			],
		},
	],
};
