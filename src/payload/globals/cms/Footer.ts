import type { GlobalConfig } from "payload";
import { hideForNonAdmin, isAdmin } from "~/payload/hooks";
import { standardFields } from "~/payload/fields/standards";
import { menuLinkField } from "~/payload/fields/menuLink";
import { seoGroup, seoTab } from "~/payload/fields/seo";
import {
	FOOTER_LOCKED_LINKS_AFTER,
	FOOTER_LOCKED_LINKS_BEFORE,
} from "~/utils/footer";

export const CMSFooter: GlobalConfig = {
	slug: "footer",
	label: "Footer",
	admin: {
		group: { fr: "Pages" },
		hidden: hideForNonAdmin,
	},
	access: {
		read: isAdmin,
		update: isAdmin,
	},
	fields: [
		standardFields.title,
		{
			type: "tabs",
			tabs: [
				{
					label: "Liens du bas de page",
					fields: [
						{
							name: "bottomLinks",
							type: "array",
							label: { fr: "Liens du bas de page" },
							labels: {
								singular: { fr: "Lien" },
								plural: { fr: "Liens" },
							},
							admin: {
								initCollapsed: true,
								description:
									"Les liens fixes sont imposés (obligations légales, accessibilité, DSFR). Les modifications apparaissent sur le site sous une minute.",
								components: {
									RowLabel: "../payload/components/ArrayRowLabel",
									beforeInput: [
										{
											path: "../payload/components/LockedRows",
											clientProps: { items: FOOTER_LOCKED_LINKS_BEFORE },
										},
									],
									afterInput: [
										{
											path: "../payload/components/LockedRows",
											clientProps: { items: FOOTER_LOCKED_LINKS_AFTER },
										},
									],
								},
							},
							fields: [
								{
									name: "title",
									type: "text",
									required: true,
									label: { fr: "Libellé" },
								},
								menuLinkField,
							],
						},
					],
				},
				{
					label: "Accessibilité",
					name: "accessibility",
					fields: [standardFields.title, standardFields.wysiwyg],
				},
				{
					label: "Mentions légales",
					name: "legalNotice",
					fields: [standardFields.title, standardFields.wysiwyg],
				},
				{
					label: "Données personnelles",
					name: "personalData",
					fields: [standardFields.title, standardFields.wysiwyg],
				},
				seoTab([
					seoGroup({
						name: "accessibilityMeta",
						label: "Page « Accessibilité »",
						description: "/accessibilite",
					}),
					seoGroup({
						name: "legalNoticeMeta",
						label: "Page « Mentions légales »",
						description: "/mentions-legales",
					}),
					seoGroup({
						name: "personalDataMeta",
						label: "Page « Données personnelles »",
						description: "/donnees-personnelles",
					}),
				]),
			],
		},
	],
};
