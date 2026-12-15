import type { CollectionConfig, Condition, Field } from "payload";
import { hideForNonAdmin, isAdmin } from "../hooks";

type FormName = "contact-pros-cra" | "contact-particuliers";

const isForm =
	(form: FormName): Condition =>
	(data) =>
		data?.form === form;

// Choices are stored as their displayed labels so the CSV export reads as is.
const textField = (name: string, label: string, form?: FormName): Field => ({
	name,
	type: "text",
	label: { fr: label },
	...(form ? { admin: { condition: isForm(form) } } : {}),
});

type SelectOption = { label: string; value: string };

// The export plugin writes a select's raw value; the CSV should show what the back-office shows.
const csvExportsLabel = (options: SelectOption[]) => ({
	"plugin-import-export": {
		hooks: {
			beforeExport: ({ format, value }: { format: string; value: unknown }) =>
				format === "csv"
					? (options.find((option) => option.value === value)?.label ?? value)
					: value,
		},
	},
});

const FORM_OPTIONS: SelectOption[] = [
	{ label: "Contact professionnels des CRA", value: "contact-pros-cra" },
	{ label: "Contact particuliers", value: "contact-particuliers" },
];

const DELIVERY_STATUS_OPTIONS: SelectOption[] = [
	{ label: "En cours", value: "pending" },
	{ label: "Envoyée", value: "sent" },
	{ label: "Échec", value: "failed" },
];

const checkboxField = (name: string, label: string, form: FormName): Field => ({
	name,
	type: "checkbox",
	label: { fr: label },
	admin: { condition: isForm(form) },
});

export const FormSubmissions: CollectionConfig = {
	slug: "form-submissions",
	labels: {
		singular: { fr: "Demande" },
		plural: { fr: "Demandes" },
	},
	admin: {
		useAsTitle: "email",
		group: { fr: "Formulaires" },
		hidden: hideForNonAdmin,
		defaultColumns: [
			"createdAt",
			"form",
			"lastName",
			"firstName",
			"email",
			"deliveryStatus",
		],
		description:
			"Trace des demandes envoyées depuis les formulaires du site. Utilisez « Exporter » dans le menu « ⋯ » pour les télécharger.",
	},
	defaultSort: "-createdAt",
	// Written only by the contact router through the Local API: nobody creates or edits a submission from the back-office.
	access: {
		read: isAdmin,
		create: () => false,
		update: () => false,
		delete: isAdmin,
	},
	fields: [
		// Declared here only to override Payload's default timestamp field and get a French display format.
		{
			name: "createdAt",
			type: "date",
			index: true,
			label: { fr: "Date de la demande" },
			admin: {
				position: "sidebar",
				readOnly: true,
				disableBulkEdit: true,
				date: {
					pickerAppearance: "dayAndTime",
					displayFormat: "dd/MM/yyyy HH:mm",
				},
			},
		},
		{
			name: "form",
			type: "select",
			required: true,
			index: true,
			label: { fr: "Formulaire" },
			options: FORM_OPTIONS,
			custom: csvExportsLabel(FORM_OPTIONS),
		},
		{
			name: "deliveryStatus",
			type: "select",
			required: true,
			defaultValue: "pending",
			label: { fr: "Statut de l'envoi" },
			options: DELIVERY_STATUS_OPTIONS,
			custom: csvExportsLabel(DELIVERY_STATUS_OPTIONS),
			admin: {
				description:
					"« Échec » : la demande n'a pas pu être transmise (e-mail ou Gravity Forms) et l'utilisateur a vu une erreur.",
			},
		},
		{
			name: "gravityFormsEntryId",
			type: "number",
			label: { fr: "N° d'entrée Gravity Forms" },
			admin: { condition: isForm("contact-particuliers") },
		},
		textField("firstName", "Prénom"),
		textField("lastName", "Nom"),
		textField("email", "E-mail"),
		textField("phone", "Téléphone", "contact-pros-cra"),
		textField("profile", "Profil", "contact-pros-cra"),
		textField("craName", "CRA", "contact-pros-cra"),
		textField("craRole", "Fonction", "contact-pros-cra"),
		textField("wish", "Demande", "contact-pros-cra"),
		textField("civility", "Civilité", "contact-particuliers"),
		textField("objet", "Objet", "contact-particuliers"),
		textField("classification", "Vous êtes", "contact-particuliers"),
		textField("departement", "Département", "contact-particuliers"),
		textField("sexe", "Sexe", "contact-particuliers"),
		textField("ageRange", "Tranche d'âge", "contact-particuliers"),
		{ name: "message", type: "textarea", label: { fr: "Message" } },
		checkboxField(
			"newsletter",
			"Inscription à la newsletter",
			"contact-particuliers",
		),
		checkboxField(
			"consent",
			"Consentement à l'exploitation des données",
			"contact-particuliers",
		),
	],
};
