import { lexicalEditor } from "@payloadcms/richtext-lexical";
import type { Field, TextareaFieldValidation } from "payload";
import { textarea } from "payload/shared";
import { AccordionBlock } from "../plugins/blocks/AccordionBlock";
import { CalloutBlock } from "../plugins/blocks/CalloutBlock";
import { HighlightBlock } from "../plugins/blocks/HighlightBlock";
import { leafBlocks } from "../plugins/blocks/leafBlocks";
import { defaultWysiwygFeatures } from "./defaultWysiwygFeatures";

export const DESCRIPTION_MAX_LENGTH = 120;

export const standardFields = {
	title: {
		name: "title",
		label: "Titre",
		type: "text",
		required: true,
	},
	description: {
		name: "description",
		label: "Description",
		type: "textarea",
		required: true,
		maxLength: DESCRIPTION_MAX_LENGTH,
		admin: {
			description:
				"Description courte affichée sur les cartes (120 caractères max)",
			components: {
				Field: "../payload/components/DescriptionTextarea",
			},
		},
		validate: ((value, options) => {
			if (value && value.length > DESCRIPTION_MAX_LENGTH) {
				return `La description ne doit pas dépasser ${DESCRIPTION_MAX_LENGTH} caractères (actuellement ${value.length})`;
			}
			return textarea(value, options);
		}) satisfies TextareaFieldValidation,
	},
	longDescription: {
		name: "description",
		label: "Description",
		type: "textarea",
		required: true,
	},
	button: {
		label: "Lien associé",
		type: "collapsible",
		admin: {
			initCollapsed: true,
		},
		required: true,
		fields: [
			{
				name: "buttonText",
				label: "Texte du bouton",
				type: "text",
				required: true,
			},
			{
				name: "buttonLink",
				label: "Lien du bouton",
				type: "text",
				required: true,
			},
		],
	},
	wysiwyg: {
		name: "content",
		type: "richText",
		required: true,
		label: { fr: "Contenu" },
		editor: lexicalEditor({
			admin: {
				placeholder: "Commencez à écrire...",
				hideGutter: false,
			},

			features: ({ defaultFeatures }) =>
				defaultWysiwygFeatures({
					defaultFeatures,
					blocks: [AccordionBlock, ...leafBlocks, HighlightBlock, CalloutBlock],
				}),
		}),
	},
	image: {
		name: "image",
		label: "Image",
		type: "upload",
		relationTo: "medias",
		required: true,
	},
} satisfies Record<string, Field>;
