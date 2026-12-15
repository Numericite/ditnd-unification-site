// storage-adapter-import-placeholder
import { postgresAdapter } from "@payloadcms/db-postgres";
import { nodemailerAdapter } from "@payloadcms/email-nodemailer";
import {
	type DefaultTypedEditorState,
	lexicalEditor,
} from "@payloadcms/richtext-lexical";
import path from "node:path";
import { buildConfig } from "payload";
import { createTransport } from "nodemailer";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { s3Storage } from "@payloadcms/storage-s3";
import { searchPlugin } from "@payloadcms/plugin-search";
import { seoPlugin } from "@payloadcms/plugin-seo";
import { beforeSyncPracticalGuide } from "./search";
import { mdaRedirectsPlugin } from "./plugins/redirects";
import { mdaImportExportPlugin } from "./plugins/importExport";
import { coursesTeamPlugin } from "./plugins/coursesTeam";

import { Users } from "./collections/Users";
import { Personas } from "./collections/Personas";
import { Conditions } from "./collections/Conditions";
import { Commissions } from "./collections/Commissions";
import { Courses } from "./collections/Courses";
import { PracticalGuides } from "./collections/PracticalGuides";
import { Themes } from "./collections/Themes";
import { Journeys } from "./collections/Journeys";
import { Medias } from "./collections/Medias";
import { Glossary } from "./collections/Glossary";
import { GlossaryCategories } from "./collections/GlossaryCategories";
import { MapCategories } from "./collections/MapCategories";
import { MapMarkers } from "./collections/MapMarkers";
import { Maps } from "./collections/Maps";
import { News } from "./collections/News";
import { Pages } from "./collections/Pages";
import { PageSections } from "./collections/PageSections";
import { en } from "@payloadcms/translations/languages/en";
import { fr } from "@payloadcms/translations/languages/fr";

import {
	addPracticalGuidesTable,
	addPracticalGuidesTableVector,
	addCoursesTable,
	addCoursesTableVector,
	addPagesTable,
	addPagesTableVector,
	hideForNonAdmin,
	isAdmin,
} from "./hooks";
import { firstParagraphText } from "~/utils/tools";

const hasAwsCreds = Boolean(
	process.env.S3_ACCESS_KEY_ID &&
		process.env.S3_SECRET_ACCESS_KEY &&
		process.env.S3_BUCKET &&
		process.env.S3_REGION,
);
import { CMSHome } from "./globals/cms/Home";
import { CMSFooter } from "./globals/cms/Footer";
import { CMSMenu } from "./globals/cms/Menu";
import { CMSCoursesPage } from "./globals/cms/CoursesPage";
import { CMSSeoPages } from "./globals/cms/SeoPages";
import { PracticalGuideViews } from "./collections/PracticalGuidesViews";
import { withSafeLinkFeature } from "./features/link/safeLinkFeature";
import { SimplifiedContentGenerator } from "./globals/SimplifiedContentGenerator";
import {
	type SectionRef,
	documentPath,
	sectionPath,
	withPopulatedSection,
} from "~/utils/pages";

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);

const smtpHost = process.env.SMTP_HOST;
const smtpPort = Number(process.env.SMTP_PORT) || 1025;
const smtpUser = process.env.SMTP_USER;
const smtpPassword = process.env.SMTP_PASSWORD;

export default buildConfig({
	email: nodemailerAdapter({
		defaultFromAddress:
			process.env.SMTP_FROM_ADDRESS || "contact@maisondelautisme.gouv.fr",
		defaultFromName: process.env.SMTP_FROM_NAME || "Maison de l'autisme",
		transport: createTransport({
			host: smtpHost || "localhost",
			port: smtpPort,
			secure: smtpPort === 465,
			auth:
				smtpUser && smtpPassword
					? { user: smtpUser, pass: smtpPassword }
					: undefined,
			ignoreTLS: !smtpUser && !smtpPassword,
		}),
	}),
	admin: {
		user: Users.slug,
		importMap: {
			baseDir: path.resolve(dirname),
		},
		components: {
			actions: ["./components/SimplifiedContentGeneratorHeaderButton"],
			views: {
				MapImport: {
					Component: "./views/MapImportView",
					path: "/map-import",
					exact: true,
				},
				SimplifiedContentGenerator: {
					Component: "./views/SimplifiedContentGeneratorView",
					path: "/simplified-content-generator",
					exact: true,
				},
			},
		},
		livePreview: {
			url: async ({ data, collectionConfig, req }) => {
				if (!data) return;

				if (collectionConfig?.slug === "pages") {
					const basePath =
						data._status === "draft"
							? `/draft/${data.slug}?collection=pages`
							: documentPath("pages", await withPopulatedSection(req, data));
					return `${basePath}${data._status !== "draft" ? `?v=${data.updatedAt}` : `&v=${data.updatedAt}`}`;
				}

				if (collectionConfig?.slug === "practical-guides") {
					const basePath =
						data._status === "draft"
							? `/draft/${data.slug}`
							: documentPath("practical-guides", data);
					return `${basePath}?v=${data.updatedAt}`;
				}

				if (collectionConfig?.slug === "courses") {
					const basePath =
						data._status === "draft"
							? `/draft/${data.slug}?collection=courses`
							: documentPath("courses", data);
					return `${basePath}${data._status !== "draft" ? `?v=${data.updatedAt}` : `&v=${data.updatedAt}`}`;
				}
			},
			breakpoints: [
				{
					label: "Mobile",
					name: "mobile",
					width: 375,
					height: 667,
				},
				{
					label: "Tablette",
					name: "tablet",
					width: 768,
					height: 1024,
				},
				{
					label: "Bureau",
					name: "desktop",
					width: 1440,
					height: 900,
				},
			],
			collections: ["practical-guides", "pages", "courses"],
		},
	},
	collections: [
		Medias,
		Pages,
		PageSections,
		PracticalGuides,
		Courses,
		Commissions,
		News,
		Journeys,
		PracticalGuideViews,
		Glossary,
		GlossaryCategories,
		MapCategories,
		MapMarkers,
		Maps,
		Personas,
		Conditions,
		Themes,
		Users,
	],
	globals: [
		CMSMenu,
		CMSHome,
		CMSFooter,
		CMSCoursesPage,
		CMSSeoPages,
		SimplifiedContentGenerator,
	],
	editor: lexicalEditor({
		features: ({ defaultFeatures }) => withSafeLinkFeature(defaultFeatures),
	}),
	i18n: {
		supportedLanguages: { en, fr },
		translations: {
			fr: {
				version: {
					changed: "Publié · modifications non publiées",
					draft: "Non publié",
					draftHasPublishedVersion: "Publié · modifications non publiées",
					published: "Publié",
				},
			},
		},
	},
	secret: process.env.PAYLOAD_SECRET || "",
	typescript: {
		outputFile: path.resolve(dirname, "payload-types.ts"),
	},
	db: postgresAdapter({
		extensions: ["vector"],
		beforeSchemaInit: [addPracticalGuidesTable, addCoursesTable, addPagesTable],
		afterSchemaInit: [
			addPracticalGuidesTableVector,
			addCoursesTableVector,
			addPagesTableVector,
		],
		// Par défaut l'adaptateur pousse le schéma dès que NODE_ENV n'est pas
		// "production" — ce qui inclut les `payload run` des scripts seed, qui ne
		// positionnent aucun NODE_ENV et synchronisaient donc silencieusement toute
		// la config dans la base visée, sans trace dans payload_migrations.
		// Le push est désormais réservé au développement explicite.
		push: process.env.NODE_ENV === "development",
		pool: {
			connectionString: process.env.POSTGRESQL_ADDON_URI || "",
		},
	}),
	folders: {
		collectionOverrides: [
			({ collection }) => ({
				...collection,
				labels: {
					singular: "Dossier",
					plural: "Dossiers",
				},
			}),
		],
	},
	sharp: (inputFile, options) =>
		sharp(inputFile, { ...options, failOn: "none" }),
	plugins: [
		mdaRedirectsPlugin,
		searchPlugin({
			collections: ["practical-guides"],
			defaultPriorities: {
				"practical-guides": 1,
			},
			beforeSync: beforeSyncPracticalGuide,
			searchOverrides: {
				slug: "search-results",
				labels: {
					singular: "Résultat de recherche",
					plural: "Résultats de recherche",
				},
				admin: {
					group: { fr: "Autre" },
					hidden: hideForNonAdmin,
				},
				access: {
					create: isAdmin,
					update: isAdmin,
					delete: isAdmin,
				},
				fields: ({ defaultFields }) => [
					...defaultFields,
					{
						name: "slug",
						type: "text",
					},
					{
						name: "description",
						type: "textarea",
					},
					{
						name: "contentText",
						type: "textarea",
					},
					{
						name: "conditionNames",
						type: "text",
					},
					{
						name: "themeNames",
						type: "text",
					},
					{
						name: "personaNames",
						type: "text",
					},
				],
			},
		}),
		seoPlugin({
			collections: ["practical-guides", "courses", "pages", "page-sections"],
			globals: ["home"],
			uploadsCollection: "medias",
			tabbedUI: true,
			generateTitle: ({ doc }) => {
				const title = (doc as Record<string, unknown>)?.title;
				return typeof title === "string"
					? `${title} - Maison de l'autisme`
					: "Maison de l'autisme";
			},
			generateDescription: ({ doc, collectionConfig, globalConfig }) => {
				const data = doc as Record<string, unknown>;
				if (globalConfig?.slug === "home") {
					const header = data?.header as { description?: string } | undefined;
					return header?.description ?? "";
				}
				if (typeof data?.description === "string") return data.description;

				if (collectionConfig?.slug === "pages") {
					const text = firstParagraphText(
						data?.content as DefaultTypedEditorState | undefined,
					);
					return text.length > 155 ? `${text.slice(0, 152).trimEnd()}…` : text;
				}

				return "";
			},
			generateURL: async ({ doc, collectionConfig, globalConfig, req }) => {
				const data = (doc ?? {}) as {
					slug?: string | null;
					section?: SectionRef;
				};
				const path =
					globalConfig?.slug === "home"
						? "/"
						: collectionConfig?.slug === "page-sections"
							? data.slug && sectionPath(data.slug)
							: documentPath(
									collectionConfig?.slug,
									await withPopulatedSection(req, data),
								);
				return path ? `${process.env.NEXT_PUBLIC_SITE_URL || ""}${path}` : "";
			},
		}),
		s3Storage({
			enabled: hasAwsCreds && process.env.NODE_ENV === "production",
			// Le plugin n'est actif qu'en production, mais il ajoute des colonnes
			// (`prefix`, `_objectKey`) à `medias`. Sans ceci, le schéma de dev —
			// et donc les migrations générées — ne les contiennent pas.
			alwaysInsertFields: true,
			collections: {
				medias: true,
			},
			bucket: process.env.S3_BUCKET || "",
			config: {
				credentials: {
					accessKeyId: process.env.S3_ACCESS_KEY_ID || "",
					secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || "",
				},
				region: process.env.S3_REGION || "",
			},
		}),
		// Après les autres plugins : il doit voir les champs qu'ils ajoutent (SEO…).
		mdaImportExportPlugin,
		coursesTeamPlugin,
	],
});
