import {
	type Access,
	APIError,
	type CollectionBeforeOperationHook,
	type CollectionConfig,
	type Config,
	type PayloadRequest,
} from "payload";
import { isCoursesTeam } from "../hooks";

/**
 * Rôle « Pôle formations » : seules les formations sont modifiables, et
 * uniquement en brouillon. Toute autre collection, y compris celles ajoutées
 * plus tard, est fermée en écriture pour ce rôle.
 */

// Masquer une collection la retire aussi des liens internes et des blocs du
// contenu riche (filterOptions de lexical) : celles que le contenu d'une
// formation peut référencer restent visibles, en lecture seule.
const REFERENCED_BY_COURSES = [
	"pages",
	"practical-guides",
	"news",
	"maps",
	"medias",
];

const UNRESTRICTED = ["practical-guides-views"];

type Hidden = NonNullable<CollectionConfig["admin"]>["hidden"];

const loggedIn: Access = ({ req }) => Boolean(req.user);

const denyCoursesTeam =
	(access: Access = loggedIn): Access =>
	(args) =>
		isCoursesTeam(args.req.user) ? false : access(args);

const hideForCoursesTeam =
	(hidden: Hidden): Hidden =>
	({ user }) =>
		isCoursesTeam(user) ||
		(typeof hidden === "function" ? hidden({ user }) : Boolean(hidden));

const lock = (
	collection: CollectionConfig,
	operations: ("create" | "update" | "delete")[],
	hide: boolean,
): CollectionConfig => ({
	...collection,
	admin: hide
		? {
				...collection.admin,
				hidden: hideForCoursesTeam(collection.admin?.hidden),
			}
		: collection.admin,
	access: {
		...collection.access,
		...Object.fromEntries(
			operations.map((op) => [op, denyCoursesTeam(collection.access?.[op])]),
		),
	},
});

const notPublishing: Access = ({ req, data }) =>
	Boolean(req.user) &&
	(!isCoursesTeam(req.user) || data?._status !== "published");

const deleteUnpublishedOnly: Access = ({ req }) => {
	if (!req.user) return false;
	if (!isCoursesTeam(req.user)) return true;
	return { _status: { not_equals: "published" } };
};

const publicationForbidden = () =>
	new APIError(
		"Le rôle Pôle formations enregistre uniquement des brouillons : publier ou dépublier une formation est réservé aux autres rôles.",
		403,
	);

// Restaurer hors brouillon une version « draft » remet la formation en
// brouillon : c'est une dépublication si elle est en ligne.
const isPublishedCourseVersion = async (
	req: PayloadRequest,
	versionId: number | string,
) => {
	const { docs } = await req.payload.findVersions({
		collection: "courses",
		where: { id: { equals: versionId } },
		depth: 0,
		limit: 1,
		req,
	});
	const parent = docs[0]?.parent;
	if (parent === undefined) return false;
	const { docs: published } = await req.payload.find({
		collection: "courses",
		where: {
			id: { equals: parent },
			_status: { equals: "published" },
		},
		depth: 0,
		limit: 1,
		req,
	});
	return published.length > 0;
};

// L'accès `update` masque Publier / Dépublier et refuse `_status: "published"`.
// Reste à refuser les écritures hors brouillon, dont la dépublication.
const draftOnly: CollectionBeforeOperationHook = async ({
	args,
	operation,
	overrideAccess,
	req,
}) => {
	if (overrideAccess || !isCoursesTeam(req.user)) return args;

	if (
		operation === "restoreVersion" &&
		!args.draft &&
		(await isPublishedCourseVersion(req, args.id))
	)
		throw publicationForbidden();

	if (
		(operation === "create" || operation === "update") &&
		(!args.draft ||
			(args.data as { _status?: string } | undefined)?._status === "published")
	)
		throw publicationForbidden();

	return args;
};

const restrictCourses = (collection: CollectionConfig): CollectionConfig => ({
	...collection,
	access: {
		...collection.access,
		create: notPublishing,
		update: notPublishing,
		delete: deleteUnpublishedOnly,
	},
	hooks: {
		...collection.hooks,
		beforeOperation: [...(collection.hooks?.beforeOperation ?? []), draftOnly],
	},
});

const restrict = (collection: CollectionConfig): CollectionConfig => {
	if (collection.slug === "courses") return restrictCourses(collection);
	if (UNRESTRICTED.includes(collection.slug)) return collection;
	// Les images des formations se téléversent depuis leur formulaire.
	if (collection.slug === "medias") return lock(collection, ["delete"], false);
	// Page « Compte » : la collection limite déjà chacun à son propre compte.
	if (collection.slug === "users")
		return lock(collection, ["create", "delete"], true);
	return lock(
		collection,
		["create", "update", "delete"],
		!REFERENCED_BY_COURSES.includes(collection.slug),
	);
};

// À déclarer en dernier : les collections des autres plugins (redirections,
// recherche) doivent déjà exister.
export const coursesTeamPlugin = (config: Config): Config => ({
	...config,
	collections: config.collections?.map(restrict),
	folders: config.folders && {
		...config.folders,
		collectionOverrides: [
			...(config.folders.collectionOverrides ?? []),
			({ collection }) =>
				lock(collection, ["create", "update", "delete"], true),
		],
	},
});
