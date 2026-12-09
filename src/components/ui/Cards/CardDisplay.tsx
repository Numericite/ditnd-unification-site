import { fr } from "@codegouvfr/react-dsfr";
import Badge from "@codegouvfr/react-dsfr/Badge";
import Card from "@codegouvfr/react-dsfr/Card";
import Tag from "@codegouvfr/react-dsfr/Tag";
import type { Condition, Theme } from "~/payload/payload-types";
import { tdhStore, themeCountStore } from "~/state/store";
import { ALL_CONDITIONS_LABEL } from "~/utils/conditions-filter";
import { ALL_THEMES_LABEL, isFullSelection } from "~/utils/full-selection";
import { shortenDescription } from "~/utils/tools";
import { tss } from "tss-react/dsfr";

type Props = {
	title: string;
	description?: string;
	type?: string;
	imageUrl?: string;
	imageAlt?: string;
	noImg?: boolean;
	conditions: Condition[];
	themes: Theme[];
	redirect: string;
	titleAs?: "h2" | "h3" | "h4" | "h5" | "h6" | undefined;
	horizontal?: boolean;
	/**
	 * Remplace la liste des troubles (ou des thèmes) par un seul badge
	 * « Tous TND » (ou « Tous les thèmes ») quand ils y sont tous.
	 */
	groupFullSelections?: boolean;
};

export default function CardDisplay({
	title,
	description,
	type,
	imageUrl,
	imageAlt,
	noImg,
	conditions,
	themes,
	redirect = "/",
	titleAs = "h4",
	horizontal = false,
	groupFullSelections = false,
}: Props) {
	const { classes, cx } = useStyles();

	const showAllConditionsTag =
		groupFullSelections && isFullSelection(conditions, tdhStore.get().length);
	const showAllThemesTag =
		groupFullSelections && isFullSelection(themes, themeCountStore.get());

	const imgProps = !noImg
		? {
				imageUrl: imageUrl ?? "/placeholder.16x9.png",
				imageAlt: imageAlt ?? "",
				nativeImgProps: { role: "presentation" },
			}
		: { imageComponent: undefined };

	const isExternalLink = redirect.startsWith("http");
	const linkProps = isExternalLink
		? {
				href: redirect,
				target: "_blank",
				rel: "noopener noreferrer",
				title: `${title}, nouvelle fenêtre`,
				"aria-label": `${title}, nouvelle fenêtre`,
			}
		: { href: redirect };

	return (
		<Card
			background
			badge={
				type ? (
					<Badge noIcon severity="info">
						{type}
					</Badge>
				) : null
			}
			border
			{...(horizontal
				? { horizontal: true, ratio: "33/66" as const }
				: { horizontal: false })}
			desc={description ? shortenDescription(description) : undefined}
			enlargeLink
			linkProps={linkProps}
			{...imgProps}
			size={horizontal ? "small" : "medium"}
			start={
				<div className={cx(classes.tags)}>
					<ul className={cx(fr.cx("fr-tags-group"), classes.tags)}>
						{showAllConditionsTag ? (
							<li>
								<Tag small={horizontal}>
									<strong>{ALL_CONDITIONS_LABEL}</strong>
								</Tag>
							</li>
						) : (
							conditions.map((condition) => (
								<li key={condition.id}>
									<Tag
										small={horizontal}
										style={{
											color: condition.textColor,
											backgroundColor: condition.backgroundColor,
										}}
									>
										<strong>{condition.slug.toUpperCase()}</strong>
									</Tag>
								</li>
							))
						)}
						{showAllThemesTag ? (
							<li>
								<Tag small={horizontal}>
									<strong>{ALL_THEMES_LABEL}</strong>
								</Tag>
							</li>
						) : (
							themes.map((theme, index) => (
								<li key={index}>
									<Tag small={horizontal}>
										<strong>{theme.name}</strong>
									</Tag>
								</li>
							))
						)}
					</ul>
				</div>
			}
			title={title}
			titleAs={titleAs}
		/>
	);
}

const useStyles = tss.withName({ CardDisplay }).create(() => ({
	tags: {
		ul: {
			paddingInlineStart: "0rem!important",
		},
	},
}));
