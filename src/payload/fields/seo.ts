import {
	MetaDescriptionField,
	MetaImageField,
	MetaTitleField,
	OverviewField,
	PreviewField,
} from "@payloadcms/plugin-seo/fields";
import type { Field, GroupField, Tab } from "payload";

// Le plugin n'ajoute qu'un groupe `meta` par document ; Aperçu et Prévisualisation lisent les champs par chemin complet.
export const seoFields = (path: string): Field[] => [
	OverviewField({
		titlePath: `${path}.title`,
		descriptionPath: `${path}.description`,
		imagePath: `${path}.image`,
	}),
	MetaTitleField({}),
	MetaDescriptionField({}),
	MetaImageField({ relationTo: "medias" }),
	PreviewField({
		titlePath: `${path}.title`,
		descriptionPath: `${path}.description`,
	}),
];

/** À placer à la racine des champs ou dans un onglet sans `name`. */
export const seoGroup = ({
	name,
	label,
	description,
}: {
	name: string;
	label: string;
	description: string;
}): GroupField => ({
	name,
	type: "group",
	label: { fr: label },
	admin: { description },
	fields: seoFields(name),
});

export const seoTab = (groups: GroupField[]): Tab => ({
	label: "SEO",
	description:
		"Laissés vides, le titre, la description et l'image reprennent le contenu de la page ou les valeurs par défaut du site.",
	fields: groups,
});
