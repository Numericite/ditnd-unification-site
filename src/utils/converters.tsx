import type {
	DefaultNodeTypes,
	DefaultTypedEditorState,
	SerializedBlockNode,
	SerializedInlineBlockNode,
} from "@payloadcms/richtext-lexical";
import {
	defaultJSXConverters,
	RichText,
	type JSXConverter,
	type JSXConverters,
} from "@payloadcms/richtext-lexical/react";
import {
	buildCourseRedirect,
	populated,
	extractYouTubeId,
	ImageSizes,
	lexicalToText,
	slugify,
} from "./tools";
import type { Condition, Media, Theme } from "~/payload/payload-types";
import { internalDocToHref } from "./internalLinks";
import type { AugmentedCourse } from "~/server/api/routers/courses";
import CardDisplay from "~/components/ui/Cards/CardDisplay";
import CardsCarousel from "~/components/ui/Cards/CardsCarousel";
import { fr } from "@codegouvfr/react-dsfr";
import type { AugmentedPracticalGuide } from "~/server/api/routers/practical-guides";
import WysiwygAccordionGroup from "~/components/ui/CmsPage/WysiwygAccordionGroup";
import Image from "next/image";
import LiteYouTube from "~/components/ui/CmsPage/LiteYoutube";
import Transcription from "~/components/ui/CmsPage/Transcription";
import { Table } from "@codegouvfr/react-dsfr/Table";
import { Download } from "@codegouvfr/react-dsfr/Download";
import { Quote, type QuoteProps } from "@codegouvfr/react-dsfr/Quote";
import { CallOut, type CallOutProps } from "@codegouvfr/react-dsfr/CallOut";
import { Button, type ButtonProps } from "@codegouvfr/react-dsfr/Button";
import MapBlockRenderer from "~/components/ui/CmsPage/MapBlockRenderer";
import { courseCardDescription } from "~/utils/courses";

interface CitationFields {
	quote?: string;
	author?: string;
	source?: string;
	sourceUrl?: string;
	image?: Media;
	size?: QuoteProps["size"];
}

interface HighlightFields {
	content?: DefaultTypedEditorState;
	size?: "sm" | "default" | "lg";
}

type HeadingLevel = "h2" | "h3" | "h4" | "h5" | "h6";

interface CarouselFields {
	title?: string;
	titleAs?: HeadingLevel;
	items?: { relationTo: string; value: unknown }[];
}

interface ButtonFields {
	label?: string;
	linkType?: "internal" | "custom";
	doc?: { relationTo: string; value: unknown } | null;
	url?: string | null;
	newTab?: boolean | null;
	priority?: ButtonProps["priority"];
}

interface CalloutFields {
	title?: string;
	titleAs?: CallOutProps["titleAs"];
	content?: DefaultTypedEditorState;
	iconId?: CallOutProps["iconId"];
	colorVariant?: CallOutProps["colorVariant"];
}

const imageStyle = { maxWidth: "100%", height: "auto" } as const;

export const headingConverter: JSXConverters<DefaultNodeTypes>["heading"] = (
	args,
) => {
	const { node, nodesToJSX, converters } = args;

	if (node.tag === "h2") {
		const childrenJSX = nodesToJSX({
			nodes: node.children ?? [],
			converters,
		});

		const headingText = lexicalToText(node.children ?? []);

		return <h2 id={slugify(headingText)}>{childrenJSX}</h2>;
	}

	const defaultHeadingConverter = defaultJSXConverters.heading;

	return typeof defaultHeadingConverter === "function"
		? defaultHeadingConverter(args)
		: null;
};

export const uploadConverter: JSXConverters<DefaultNodeTypes>["upload"] = ({
	node,
}) => {
	const value = node.value as Media;

	if (!value?.url) return null;

	const isVideo =
		value.mimeType?.startsWith("video/") ||
		value.url.endsWith(".mov") ||
		value.url.endsWith(".mp4");

	if (isVideo)
		return (
			<div className={fr.cx("fr-responsive-vid")}>
				{/** biome-ignore lint/a11y/useMediaCaption: <no captions> */}
				<video controls preload="metadata" style={{ width: "100%" }}>
					<source src={value.url} type={value.mimeType || "video/mp4"} />
				</video>
			</div>
		);

	const isPdf =
		value.mimeType === "application/pdf" || value.url.endsWith(".pdf");

	if (isPdf)
		return (
			<Download
				className={fr.cx("fr-my-3v")}
				label={`Télécharger ${value.alt || value.filename || "le document"}`}
				details="PDF"
				linkProps={{ href: value.url, download: true }}
			/>
		);

	if (value.width && value.height)
		return (
			<div
				className={fr.cx("fr-my-3v", "fr-col-12")}
				style={{ justifyContent: `${node.format}` }}
			>
				<Image
					style={imageStyle}
					fetchPriority="high"
					priority
					src={value.url}
					alt={value.alt ?? ""}
					width={value.width}
					height={value.height}
				/>
			</div>
		);

	return (
		<a
			target="_blank"
			rel="noopener noreferrer"
			href={value.url ?? ""}
			aria-label={`${value.alt}, nouvelle fenêtre`}
			title={`${value.alt}, nouvelle fenêtre`}
		>
			{value.alt}
		</a>
	);
};

export const quoteConverter: JSXConverters<DefaultNodeTypes>["quote"] = (
	args,
) => {
	const { node, nodesToJSX, converters } = args;

	const childrenJSX = nodesToJSX({
		nodes: node.children ?? [],
		converters,
	});

	return (
		<blockquote
			className={fr.cx("fr-my-3v", "fr-col-12", "fr-highlight")}
			style={{ justifyContent: `${node.format}` }}
		>
			{childrenJSX}
		</blockquote>
	);
};

export const tableConverter: JSXConverter<any> = ({
	node,
	nodesToJSX,
	converters,
}) => {
	if (!node?.children) return null;

	const rows = node.children.map((row: any) =>
		(row.children ?? []).map((cell: any) =>
			nodesToJSX({ nodes: cell.children ?? [], converters }),
		),
	);

	const headers = rows[0];
	const data = rows.slice(1);

	return <Table data={[...data]} headers={headers} />;
};

export const linkConverter: JSXConverters<DefaultNodeTypes>["link"] = (
	args,
) => {
	const { node, nodesToJSX, converters } = args;

	const href =
		node.fields.linkType === "internal" && node.fields.doc
			? internalDocToHref(node.fields.doc)
			: node.fields.url;

	const childrenJSX = nodesToJSX({
		nodes: node.children ?? [],
		converters,
	});

	// Cible introuvable : texte simple plutôt qu'un faux lien sans href.
	if (!href) return <>{childrenJSX}</>;

	if (node.fields.newTab) {
		const linkText = lexicalToText(node.children ?? []);

		return (
			<a
				href={href}
				target="_blank"
				rel="noopener noreferrer"
				aria-label={`${linkText}, nouvelle fenêtre`}
				title={`${linkText}, nouvelle fenêtre`}
			>
				{childrenJSX}
			</a>
		);
	}

	return <a href={href}>{childrenJSX}</a>;
};

export const buttonConverter: JSXConverter<SerializedBlockNode> = ({
	node,
}) => {
	const value = node.fields as ButtonFields | undefined;
	const label = value?.label?.trim();
	const href =
		value?.linkType === "custom"
			? value.url
			: value?.doc
				? internalDocToHref(value.doc)
				: undefined;

	// Cible introuvable ou dépubliée : pas de bouton menant nulle part.
	if (!label || !href) return null;

	const linkProps = value?.newTab
		? {
				href,
				target: "_blank",
				rel: "noopener noreferrer",
				title: `${label}, nouvelle fenêtre`,
			}
		: { href };

	return (
		<div className={fr.cx("fr-mb-4v")}>
			<Button priority={value?.priority ?? "primary"} linkProps={linkProps}>
				{label}
			</Button>
		</div>
	);
};

export const accordionConverter: JSXConverter<SerializedBlockNode> = ({
	node,
}) => {
	const items = node.fields?.items as
		| { title: string; content: any }[]
		| undefined;
	const openMode = node.fields?.openMode as string | undefined;

	if (!items?.length) return null;

	return <WysiwygAccordionGroup items={items} openMode={openMode} />;
};

export const citationConverter: JSXConverter<SerializedBlockNode> = ({
	node,
}) => {
	const value = node.fields as CitationFields | undefined;

	if (!value?.quote) return null;

	const source = value.source ? (
		<li>
			{value.sourceUrl ? (
				<a
					href={value.sourceUrl}
					target="_blank"
					rel="noopener noreferrer"
					aria-label={`${value.source}, nouvelle fenêtre`}
					title={`${value.source}, nouvelle fenêtre`}
				>
					{value.source}
				</a>
			) : (
				value.source
			)}
		</li>
	) : undefined;

	return (
		<Quote
			className={fr.cx("fr-my-3v")}
			text={value.quote}
			author={value.author}
			source={source}
			sourceUrl={value.sourceUrl}
			imageUrl={value.image?.url ?? undefined}
			size={value.size}
		/>
	);
};

export const highlightConverter: JSXConverter<SerializedBlockNode> = ({
	node,
}) => {
	const value = node.fields as HighlightFields | undefined;

	if (!value?.content) return null;

	const size = value.size === "default" ? undefined : value.size;

	return (
		<div className={fr.cx("fr-highlight", "fr-my-3v")}>
			<div className={size ? fr.cx(`fr-text--${size}`) : undefined}>
				<RichText data={value.content} converters={getConverters()} />
			</div>
		</div>
	);
};

export const calloutConverter: JSXConverter<SerializedBlockNode> = ({
	node,
}) => {
	const value = node.fields as CalloutFields | undefined;

	if (!value?.content) return null;

	return (
		<CallOut
			id={
				value.titleAs === "h2" && value.title ? slugify(value.title) : undefined
			}
			className={fr.cx("fr-my-3v")}
			title={value.title}
			titleAs={value.titleAs ?? "h3"}
			iconId={value.iconId?.startsWith("fr-icon-") ? value.iconId : undefined}
			colorVariant={value.colorVariant}
			bodyAs="div"
		>
			<RichText data={value.content} converters={getConverters()} />
		</CallOut>
	);
};

export const mapConverter: JSXConverter<SerializedBlockNode> = ({ node }) => {
	const value = node.fields as
		| { map?: number | { id?: number }; height?: number }
		| undefined;
	if (!value?.map) return null;
	const mapId =
		typeof value.map === "number"
			? value.map
			: typeof value.map === "object" && typeof value.map.id === "number"
				? value.map.id
				: null;
	if (mapId === null) return null;
	const height = typeof value.height === "number" ? value.height : 480;
	return <MapBlockRenderer mapId={mapId} height={height} />;
};

export const customImageSizeConverter: JSXConverter<SerializedBlockNode> = ({
	node,
}) => {
	const value = node.fields;

	if (typeof value?.image !== "object" || !value.image?.url) return null;

	const image = value.image;
	const size = value.size;
	const transcription = (value.transcription as string | undefined)?.trim();

	const a11yProps =
		value.altType === "nonDecorative"
			? { alt: `${value.alt || image.alt || ""}` }
			: ({ alt: "", role: "presentation" } as const);

	if (size === "full") {
		return (
			<div
				className={fr.cx("fr-my-3v", "fr-col-12")}
				style={{ justifyContent: `${node.format}` }}
			>
				<Image
					style={{ ...imageStyle, width: "100%" }}
					fetchPriority="high"
					priority
					src={image.url}
					{...a11yProps}
					width={image.width}
					height={image.height}
				/>
				{transcription && <Transcription content={transcription} />}
			</div>
		);
	}

	if (size === "custom") {
		const customWidth = (value.customWidth as number) || image.width;
		const customHeight = (value.customHeight as number) || undefined;
		let height = customHeight;
		if (!height) {
			const ratio = image.height / image.width;
			height = Math.round(customWidth * ratio);
		}

		return (
			<div
				className={fr.cx("fr-my-3v", "fr-col-12")}
				style={{ justifyContent: `${node.format}` }}
			>
				<Image
					style={imageStyle}
					fetchPriority="high"
					priority
					src={image.url}
					{...a11yProps}
					width={customWidth}
					height={height}
				/>
				{transcription && <Transcription content={transcription} />}
			</div>
		);
	}

	const currentSize = ImageSizes.find((imgSize) => imgSize.name === size);

	if (!currentSize) return null;

	const width = currentSize.width;
	let height = currentSize.height;

	if (width && !height) {
		const ratio = image.height / image.width;
		height = Math.round(width * ratio);
	}

	return (
		<div
			className={fr.cx("fr-my-3v", "fr-col-12")}
			style={{ justifyContent: `${node.format}` }}
		>
			<Image
				style={imageStyle}
				fetchPriority="high"
				priority
				src={image.url}
				{...a11yProps}
				width={width}
				height={height}
			/>
			{transcription && <Transcription content={transcription} />}
		</div>
	);
};

export const langConverter: JSXConverter<SerializedInlineBlockNode> = ({
	node,
}) => {
	const { text, lang } = node.fields as { text?: string; lang?: string };

	if (!text || !lang) return null;

	return <span lang={lang}>{text}</span>;
};

export const youtubeConverter: JSXConverter<SerializedBlockNode> = ({
	node,
}) => {
	const url = node.fields?.url as string;
	if (!url) return null;

	const videoId = extractYouTubeId(url);
	if (!videoId) return null;

	const sizeUnit = (node.fields?.sizeUnit as string) || "percent";
	const sizeValue = (node.fields?.sizeValue as number) ?? 100;
	const width = sizeUnit === "percent" ? `${sizeValue}%` : `${sizeValue}px`;
	const thumbnail = node.fields?.thumbnail as Media | undefined;
	const transcription = (
		node.fields?.transcription as string | undefined
	)?.trim();

	return (
		<div className={fr.cx("fr-my-3v")} style={{ width, maxWidth: "100%" }}>
			<LiteYouTube
				videoId={videoId}
				thumbnailUrl={
					thumbnail?.sizes?.large?.url ?? thumbnail?.url ?? undefined
				}
			/>
			{transcription && <Transcription content={transcription} />}
		</div>
	);
};

const relationCard = (
	relationTo: string,
	value: unknown,
	titleAs: HeadingLevel,
	horizontal = false,
) => {
	if (!value || typeof value !== "object") return null;

	if (relationTo === "practical-guides") {
		const guide = value as AugmentedPracticalGuide;

		return (
			<CardDisplay
				title={guide.simplifiedTitle || guide.title}
				description={horizontal ? (guide.description ?? undefined) : undefined}
				imageUrl={guide.image?.url ?? undefined}
				imageAlt=""
				conditions={populated<Condition>(guide.conditions)}
				themes={populated<Theme>(guide.themes)}
				redirect={`/fiches-pratiques/${guide.slug}`}
				titleAs={titleAs}
				horizontal={horizontal}
			/>
		);
	}

	if (relationTo === "courses") {
		const course = value as AugmentedCourse;
		if (course._status !== "published") return null;

		return (
			<CardDisplay
				title={course.simplifiedTitle || course.title}
				description={horizontal ? courseCardDescription(course) : undefined}
				imageUrl={course.image?.url ?? course.imageBanner?.url ?? undefined}
				imageAlt=""
				conditions={populated<Condition>(course.conditions)}
				themes={populated<Theme>(course.themes)}
				redirect={buildCourseRedirect(course)}
				titleAs={titleAs}
				horizontal={horizontal}
			/>
		);
	}

	return null;
};

export const relationshipConverter: JSXConverters<DefaultNodeTypes>["relationship"] =
	({ node }) => {
		const card = relationCard(node.relationTo, node.value, "h3", true);
		if (!card) return null;

		return <div className={fr.cx("fr-mb-4v")}>{card}</div>;
	};

const nextHeadingLevel: Record<HeadingLevel, HeadingLevel> = {
	h2: "h3",
	h3: "h4",
	h4: "h5",
	h5: "h6",
	h6: "h6",
};

const carouselLabel = (relations: string[]) => {
	if (relations.every((relationTo) => relationTo === "practical-guides"))
		return "Fiches pratiques";
	if (relations.every((relationTo) => relationTo === "courses"))
		return "Formations";
	return "Fiches pratiques et formations";
};

export const carouselConverter: JSXConverter<SerializedBlockNode> = ({
	node,
}) => {
	const value = node.fields as CarouselFields | undefined;
	const title = value?.title?.trim() || undefined;
	const titleAs = value?.titleAs ?? "h3";
	const cardTitleAs = title ? nextHeadingLevel[titleAs] : "h3";

	const entries = (value?.items ?? []).flatMap((item, index) => {
		const card = relationCard(item.relationTo, item.value, cardTitleAs);
		return card
			? [
					{
						key: `${item.relationTo}-${index}`,
						relationTo: item.relationTo,
						card,
					},
				]
			: [];
	});

	if (!entries.length) return null;

	return (
		<CardsCarousel
			items={entries}
			label={carouselLabel(entries.map((entry) => entry.relationTo))}
			title={title}
			titleAs={titleAs}
			titleId={title && titleAs === "h2" ? slugify(title) : undefined}
		/>
	);
};

export const getConverters = () => ({
	...defaultJSXConverters,
	heading: headingConverter,
	relationship: relationshipConverter,
	upload: uploadConverter,
	quote: quoteConverter,
	blocks: {
		accordion: accordionConverter,
		image: customImageSizeConverter,
		youtube: youtubeConverter,
		citation: citationConverter,
		highlight: highlightConverter,
		callout: calloutConverter,
		map: mapConverter,
		carousel: carouselConverter,
		button: buttonConverter,
	},
	inlineBlocks: {
		lang: langConverter,
	},
	link: linkConverter,
	table: tableConverter,
});
