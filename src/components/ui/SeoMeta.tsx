import Head from "next/head";
import type { Media } from "~/payload/payload-types";
import { seoPagesStore } from "~/state/store";

const SITE_NAME = "Maison de l'autisme";
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "";
const DEFAULT_TITLE = `${SITE_NAME} - Informations sur l'autisme et ses troubles associés`;
const DEFAULT_DESCRIPTION =
	"Site national d'informations pour toutes les personnes concernées par l'autisme et ses troubles associés. Retrouvez des ressources, diagnostics et formations.";
const DEFAULT_IMAGE = "/main-logo.png";
const NOINDEX = process.env.NEXT_PUBLIC_NOINDEX === "true";

/** Groupe de champs de l'onglet SEO d'un document. */
export type SeoMetaGroup = {
	title?: string | null;
	description?: string | null;
	image?: number | Media | null;
};

type SeoMetaProps = {
	/** Prioritaire sur `title`, `description` et `image`, qui servent de repli. */
	meta?: SeoMetaGroup | null;
	title?: string;
	description?: string;
	image?: string | null;
	type?: "website" | "article";
	pathname?: string;
};

/** Remplace les variables `{nom}` du titre et de la description saisis dans le BO. */
export const fillSeoTemplate = (
	meta: SeoMetaGroup | null | undefined,
	values: Record<string, string>,
): SeoMetaGroup | undefined => {
	const fill = (text?: string | null) =>
		text?.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match);
	return meta
		? { ...meta, title: fill(meta.title), description: fill(meta.description) }
		: undefined;
};

const mediaUrl = (image: SeoMetaGroup["image"]) =>
	typeof image === "object" ? image?.url : undefined;

const firstFilled = (...values: (string | null | undefined)[]) =>
	values.map((value) => value?.trim()).find(Boolean);

export default function SeoMeta({
	meta,
	title,
	description,
	image,
	type = "website",
	pathname,
}: SeoMetaProps) {
	const defaults = seoPagesStore.get()?.defaults;

	const baseTitle =
		firstFilled(meta?.title, title, defaults?.title) ?? DEFAULT_TITLE;
	const fullTitle = baseTitle.includes(SITE_NAME)
		? baseTitle
		: `${baseTitle} - ${SITE_NAME}`;
	const finalDescription =
		firstFilled(meta?.description, description, defaults?.description) ??
		DEFAULT_DESCRIPTION;

	const rawImage =
		firstFilled(mediaUrl(meta?.image), image, mediaUrl(defaults?.image)) ??
		DEFAULT_IMAGE;
	const finalImage = rawImage.startsWith("http")
		? rawImage
		: `${SITE_URL}${rawImage}`;

	// URL canonique : sans query string ni ancre (filtres, pagination,
	// paramètres de campagne), pour ne pas indexer une variante par combinaison.
	const url = pathname ? `${SITE_URL}${pathname.split(/[?#]/)[0]}` : undefined;

	return (
		<Head>
			<title>{fullTitle}</title>
			{NOINDEX && (
				<meta
					key="robots"
					name="robots"
					content="noindex, nofollow, noarchive"
				/>
			)}
			<meta key="description" name="description" content={finalDescription} />
			<meta key="og:title" property="og:title" content={fullTitle} />
			<meta
				key="og:description"
				property="og:description"
				content={finalDescription}
			/>
			<meta key="og:type" property="og:type" content={type} />
			<meta key="og:site_name" property="og:site_name" content={SITE_NAME} />
			<meta key="og:locale" property="og:locale" content="fr_FR" />
			<meta key="og:image" property="og:image" content={finalImage} />
			{/* Absolue uniquement : sans NEXT_PUBLIC_SITE_URL, pas de canonical. */}
			{url && SITE_URL && <link key="canonical" rel="canonical" href={url} />}
			{url && <meta key="og:url" property="og:url" content={url} />}
			<meta
				key="twitter:card"
				name="twitter:card"
				content="summary_large_image"
			/>
			<meta key="twitter:title" name="twitter:title" content={fullTitle} />
			<meta
				key="twitter:description"
				name="twitter:description"
				content={finalDescription}
			/>
			<meta key="twitter:image" name="twitter:image" content={finalImage} />
		</Head>
	);
}
