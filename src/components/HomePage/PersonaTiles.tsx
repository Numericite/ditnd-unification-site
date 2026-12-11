import { fr } from "@codegouvfr/react-dsfr";
import { useState, useRef, useEffect } from "react";
import { trackEvent } from "~/components/Matomo/Matomo";
import { homeCMSStore, proStore, tdhStore } from "~/state/store";
import { PersonaGrid } from "../ui/HomePage/PersonaGrid";
import Tag from "@codegouvfr/react-dsfr/Tag";
import { useRouter } from "next/router";
import { tss } from "tss-react/dsfr";
import type { HomePersonaTilesSection, Persona } from "~/payload/payload-types";
import { findHomeSection } from "~/utils/homeSections";
import { type PictogramName, pictogramMap } from "~/utils/pictograms";
import Breadcrumb from "@codegouvfr/react-dsfr/Breadcrumb";

export type PersonaTypes =
	| "person"
	| "professional"
	| "afterProfessional"
	| "condition"
	| "default";

export interface PersonaTile
	extends Omit<Persona, "updatedAt" | "createdAt" | "id"> {
	display: PersonaTypes;
	pictogram?: PictogramName | null;
}

export type TagItem = {
	label: string;
	display: PersonaTypes;
	slug: string;
	dismissible?: boolean;
};

// TODO: Réactiver la tuile "Un trouble que je ne sais pas identifier"
// const unknownTile: TDH = {
// 	name: "Un trouble que je ne sais pas identifier",
// 	description: "Mieux comprendre vos symptômes et être accompagné",
// 	acronym: "unknown",
// 	slug: "unknown",
// 	display: "condition",
// };

type SectionContent = { title: string; description?: string };

const EMPTY_CONTENT: SectionContent = { title: "" };

const getContentByDisplay = (
	section: HomePersonaTilesSection | undefined,
): Record<PersonaTypes, SectionContent> => ({
	default: section?.persona ?? EMPTY_CONTENT,
	person: section?.condition ?? EMPTY_CONTENT,
	professional: { title: "Quel type de professionnel êtes-vous ?" },
	afterProfessional: section?.condition ?? EMPTY_CONTENT,
	condition: EMPTY_CONTENT,
});

type Props = {
	tiles: PersonaTile[];
	defaultDisplay?: PersonaTypes;
	defaultTags?: TagItem[];
	hideTags?: boolean;
	breadCrumb?: boolean;
	mainTitle?: boolean;
};

export const PersonaTiles = ({
	tiles,
	defaultDisplay,
	defaultTags,
	hideTags = false,
	breadCrumb = false,
	mainTitle = false,
}: Props) => {
	const { classes, cx } = useStyles();

	const [display, setDisplay] = useState<PersonaTypes>(
		defaultDisplay || "default",
	);
	const [tags, setTags] = useState<TagItem[]>(defaultTags || []);

	const pendingFocusToTag = useRef(false);
	const tagsContainerRef = useRef<HTMLDivElement>(null);
	const pendingFocusToTileSlug = useRef<string | null>(null);
	const gridWrapperRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		if (
			pendingFocusToTag.current &&
			tags.length > 0 &&
			tagsContainerRef.current
		) {
			pendingFocusToTag.current = false;
			const buttons =
				tagsContainerRef.current.querySelectorAll<HTMLButtonElement>("button");
			buttons[buttons.length - 1]?.focus();
		}
	}, [tags]);

	useEffect(() => {
		if (pendingFocusToTileSlug.current && gridWrapperRef.current) {
			const slug = pendingFocusToTileSlug.current;
			pendingFocusToTileSlug.current = null;
			const wrapper = gridWrapperRef.current.querySelector<HTMLElement>(
				`[data-slug="${CSS.escape(slug)}"]`,
			);
			wrapper?.querySelector<HTMLButtonElement>("button")?.focus();
		}
	}, [display]);

	const professionalPersonas = proStore.get();

	const router = useRouter();

	const tdh = tdhStore.get();

	const homeCMS = homeCMSStore.get();

	const { title: subTitle, description } = getContentByDisplay(
		findHomeSection(homeCMS, "personaTiles"),
	)[display];

	// TODO: Réactiver la tuile "Un trouble que je ne sais pas identifier"
	// const tdhTiles = [unknownTile, ...tdh];
	const tdhTiles = [...tdh];

	const handleClick = (tile: PersonaTile, prevDisplay: PersonaTypes) => {
		pendingFocusToTag.current = true;
		trackEvent("Parcours", "choix", tile.slug);
		setTags((prev) => [
			...prev,
			{
				label: tile.name,
				slug: tile.slug,
				display: prevDisplay,
			},
		]);
	};

	const tileDispatchTable: Record<PersonaTypes, (tile: PersonaTile) => void> = {
		person: (tile) => {
			handleClick(tile, "default");
			setDisplay("person");
		},
		professional: (tile) => {
			// TODO: Réactiver le sous-niveau spécifique aux professionnels
			// quand les sous-groupes pros seront disponibles côté back-office.
			// handleClick(tile, "default");
			// setDisplay("professional");
			handleClick(tile, "default");
			setDisplay("person");
		},
		afterProfessional: (tile) => {
			trackEvent("Parcours", "choix", tile.slug);
			router.push(`/parcours/${tile.slug}`);
		},
		condition: (tile) => {
			const personaSlug = tags
				// TODO: Réactiver ce filtre avec le retour des sous-groupes pros
				// (le slug "professional" était alors un niveau intermédiaire à retirer de l'URL).
				// .filter((tag) => tag.slug !== "professional")
				.map((tag) => tag.slug);
			trackEvent("Parcours", "choix", tile.slug.toLowerCase());
			router.push(`/parcours/${personaSlug}/${tile.slug.toLowerCase()}`);
		},
		default: () => {
			setDisplay("default");
		},
	};

	function deleteTag(tag: TagItem) {
		const isDismissible = tag.dismissible ?? true;
		if (isDismissible) {
			pendingFocusToTileSlug.current = tag.slug;
			setDisplay(tag.display);
			tag.display === "default"
				? setTags([])
				: setTags([...tags].filter((t) => t.slug !== tag.slug));
		}
	}

	function navigateBreadcrumb(tag: TagItem) {
		setTags((prev) => {
			const index = prev.findIndex((t) => t.slug === tag.slug);
			if (index === -1) return prev;
			return prev.slice(0, index + 1);
		});

		setDisplay(tag.display);
	}

	const renderContent = () => {
		switch (display) {
			case "person":
				return (
					<PersonaGrid
						key="person"
						tiles={tdhTiles}
						onClick={tileDispatchTable}
						ariaLabel={subTitle}
					/>
				);

			case "professional":
				if (!professionalPersonas)
					return (
						<div role="alert" aria-live="assertive">
							Aucun persona professionnel trouvé
						</div>
					);

				return (
					<PersonaGrid
						key="professional"
						tiles={professionalPersonas}
						onClick={tileDispatchTable}
						ariaLabel={subTitle}
					/>
				);

			case "afterProfessional":
				return (
					<PersonaGrid
						key="afterProfessional"
						tiles={tdh}
						onClick={tileDispatchTable}
						ariaLabel={subTitle}
					/>
				);

			default:
				return (
					<PersonaGrid
						key="default"
						tiles={tiles}
						onClick={tileDispatchTable}
						ariaLabel={subTitle}
					/>
				);
		}
	};

	const lastTag = tags.at(-1);
	const lastTagPictogram = [...tiles, ...professionalPersonas].find(
		(tile) => tile.slug === lastTag?.slug,
	)?.pictogram;
	const TitlePictogram = lastTagPictogram
		? pictogramMap[lastTagPictogram]
		: null;

	return (
		<>
			<div className={fr.cx("fr-col-12")}>
				{breadCrumb && (
					<Breadcrumb
						className={cx(classes.customBreadcrumb)}
						currentPageLabel={lastTag?.label}
						homeLinkProps={{
							href: "/",
						}}
						segments={tags.slice(0, -1).map((tag) => ({
							label: tag.label,
							linkProps: {
								href: `/parcours/${tag.slug}`,
								onClick: (e: React.MouseEvent) => {
									e.preventDefault();
									navigateBreadcrumb(tag);
								},
							},
						}))}
					/>
				)}
				{mainTitle && (
					<h1 className={cx(classes.coloredTitle)}>
						{TitlePictogram && (
							<span aria-hidden="true" className={classes.titlePictogram}>
								<TitlePictogram />
							</span>
						)}
						{lastTag?.slug !== "professional" && lastTag?.label}
					</h1>
				)}
			</div>

			<fieldset className={cx(classes.fieldset)}>
				<legend className={cx(classes.legend)}>
					<h2>{subTitle}</h2>
				</legend>
				{description && (
					<div
						className={fr.cx("fr-text--sm", "fr-mb-8v")}
						style={{ whiteSpace: "pre-line" }}
					>
						{description}
					</div>
				)}

				{!hideTags && (
					<div
						ref={tagsContainerRef}
						className={cx(fr.cx("fr-grid-row", "fr-grid-row--gutters"))}
					>
						{tags.map((tag, index) => (
							<Tag
								key={index}
								className={cx(classes.tagStyles)}
								dismissible
								nativeButtonProps={{
									onClick: () => deleteTag(tag),
									"aria-label": `Retirer "${tag.label}" et refaire votre choix`,
								}}
							>
								{tag.label}
							</Tag>
						))}
					</div>
				)}

				<div ref={gridWrapperRef}>{renderContent()}</div>
			</fieldset>
		</>
	);
};

const useStyles = tss.withName({ PersonaTiles }).create(() => ({
	tagStyles: {
		marginLeft: fr.spacing("3v"),
		marginBottom: fr.spacing("1v"),
	},
	fieldset: {
		border: "none",
		padding: 0,
		margin: 0,
		minInlineSize: 0,
		width: "100%",
	},
	legend: {
		width: "100%",
		padding: 0,
	},
	coloredTitle: {
		display: "flex",
		alignItems: "center",
		gap: fr.spacing("2w"),
		marginTop: fr.spacing("3w"),
		color: fr.colors.decisions.artwork.major.blueFrance.default,
		[fr.breakpoints.down("md")]: {
			flexDirection: "column",
			alignItems: "flex-start",
		},
	},
	titlePictogram: {
		flexShrink: 0,
		display: "flex",
		alignItems: "center",
		justifyContent: "center",
		width: "6rem",
		height: "6rem",
		borderRadius: "50%",
		backgroundColor: fr.colors.decisions.background.default.grey.default,
		"& svg": {
			width: "4rem",
			height: "4rem",
		},
		[fr.breakpoints.down("md")]: {
			width: "4.5rem",
			height: "4.5rem",
			"& svg": {
				width: "2.5rem",
				height: "2.5rem",
			},
		},
	},
	customBreadcrumb: {
		paddingTop: fr.spacing("2w"),
		marginBottom: fr.spacing("2v"),
		marginTop: "0",
	},
}));
