import { fr } from "@codegouvfr/react-dsfr";
import Link from "next/link";
import { tss } from "tss-react/dsfr";
import type { CommissionSummary } from "~/server/api/routers/commissions";

type Props = {
	commission: CommissionSummary;
};

export default function CommissionNotice({ commission }: Props) {
	const { classes, cx } = useStyles();

	return (
		<div className={classes.notice}>
			<p
				className={cx(
					fr.cx("fr-badge", "fr-badge--sm"),
					`fr-badge--${commission.color}`,
					classes.badge,
				)}
			>
				<span
					className={fr.cx("ri-verified-badge-line", "fr-icon--xs")}
					aria-hidden="true"
				/>
				{commission.badgeLabel}
			</p>
			<p className={cx(fr.cx("fr-text--sm"), classes.description)}>
				{commission.description}
			</p>
			{commission.href && (
				<Link
					className={fr.cx(
						"fr-link",
						"fr-link--sm",
						commission.external
							? "fr-icon-external-link-line"
							: "fr-icon-arrow-right-line",
						"fr-link--icon-right",
					)}
					href={commission.href}
					{...(commission.external && {
						target: "_blank",
						rel: "noopener noreferrer",
						title: `En savoir plus sur ${commission.title}, nouvelle fenêtre`,
					})}
				>
					En savoir plus
					<span className={fr.cx("fr-sr-only")}>
						{` sur ${commission.title}`}
					</span>
				</Link>
			)}
		</div>
	);
}

const useStyles = tss.withName({ CommissionNotice }).create(() => ({
	notice: {
		display: "flex",
		flexDirection: "column",
		alignItems: "flex-start",
		gap: fr.spacing("1w"),
		padding: fr.spacing("2w"),
		backgroundColor: fr.colors.decisions.background.alt.blueFrance.default,
	},
	badge: {
		margin: 0,
		gap: fr.spacing("1v"),
		paddingLeft: "0.1875rem",
	},
	description: {
		margin: 0,
		whiteSpace: "pre-line",
		color: fr.colors.decisions.text.default.grey.default,
	},
}));
