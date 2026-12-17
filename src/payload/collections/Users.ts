import type { Access, CollectionConfig } from "payload";
import {
	forgotPasswordEmailHTML,
	forgotPasswordEmailSubject,
} from "../emails/forgotPassword";
import { hideForNonAdmin, isAdmin } from "../hooks";

// La page « Compte » lit et enregistre le document de l'utilisateur connecté :
// hors admin, chacun n'accède qu'au sien.
const isAdminOrSelf: Access = ({ req }) => {
	if (isAdmin({ req })) return true;
	if (!req.user) return false;
	return { id: { equals: req.user.id } };
};

export const Users: CollectionConfig = {
	slug: "users",
	admin: {
		useAsTitle: "email",
		group: { fr: "Autre" },
		hidden: hideForNonAdmin,
	},
	labels: {
		singular: "Utilisateur",
		plural: "Utilisateurs",
	},
	access: {
		read: isAdminOrSelf,
		create: isAdmin,
		update: isAdminOrSelf,
		delete: isAdmin,
		// Par défaut, tout utilisateur connecté peut déverrouiller n'importe quel
		// compte bloqué après trop d'échecs de connexion.
		unlock: isAdmin,
	},
	auth: {
		forgotPassword: {
			generateEmailSubject: forgotPasswordEmailSubject,
			generateEmailHTML: forgotPasswordEmailHTML,
		},
	},
	fields: [
		// Complète le champ `email` de Payload. L'adresse sert à se connecter et
		// à réinitialiser le mot de passe, et Payload ne la fait pas confirmer :
		// seul un admin la change.
		{ name: "email", type: "email", access: { update: isAdmin } },
		{ type: "text", name: "firstName", label: { fr: "Prénom" } },
		{ type: "text", name: "lastName", label: { fr: "Nom" } },
		{
			name: "role",
			type: "select",
			options: [
				{ label: "Admin", value: "admin" },
				{ label: "Editor", value: "editor" },
				{ label: "Pôle formations", value: "courses-team" },
			],
			required: true,
			defaultValue: "editor",
			label: { fr: "Rôle" },
			// Sans cela, modifier son propre compte permettrait de se nommer admin.
			access: { update: isAdmin },
		},
	],
};
