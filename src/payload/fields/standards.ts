import { lexicalEditor } from "@payloadcms/richtext-lexical";
import type { Field, TextareaFieldValidation } from "payload";
import { textarea } from "payload/shared";
import { AccordionBlock } from "../plugins/blocks/AccordionBlock";
import { CalloutBlock } from "../plugins/blocks/CalloutBlock";
import { CitationBlock } from "../plugins/blocks/CitationBlock";
import { CustomImageBlock } from "../plugins/blocks/CustomImageBlock";
import { YouTubeBlock } from "../plugins/blocks/YouTubeBlock";
import { HighlightBlock } from "../plugins/blocks/HighlightBlock";
import { MapBlock } from "../plugins/blocks/MapBlock";
import { CarouselBlock } from "../plugins/blocks/CarouselBlock";
import { ButtonBlock } from "../plugins/blocks/ButtonBlock";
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
					blocks: [
						AccordionBlock,
						CustomImageBlock,
						YouTubeBlock,
						CitationBlock,
						HighlightBlock,
						CalloutBlock,
						MapBlock,
						CarouselBlock,
						ButtonBlock,
					],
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
