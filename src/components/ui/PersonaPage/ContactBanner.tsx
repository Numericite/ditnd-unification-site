import { fr } from "@codegouvfr/react-dsfr";
import Button from "@codegouvfr/react-dsfr/Button";
import { tss } from "tss-react/dsfr";
import {
	DEFAULT_PHONE_NUMBER,
	getContactFormHref,
	toTelHref,
} from "~/components/ui/Contact/contactLinks";
import { PhoneSchedulePanel } from "~/components/ui/Contact/PhoneSchedulePanel";
import {
	PhoneStatusLine,
	useSchedulePanel,
} from "~/components/ui/Contact/PhoneStatus";
import type { HomeContactSection } from "~/payload/payload-types";

type Props = {
	contactCMS: HomeContactSection;
	className?: string;
};

export function ContactBanner({ contactCMS, className }: Props) {
	const { classes, cx } = useStyles();
	const { phone, contactForm } = contactCMS;
	const schedulePanel = useSchedulePanel();
	const phoneNumber = phone.number ?? DEFAULT_PHONE_NUMBER;

	return (
		<section className={cx(classes.root, className)}>
			<h2 className={classes.title}>
				Une question sur une situation individuelle ?
			</h2>
			<div className={classes.contact}>
				<a
					href={toTelHref(phoneNumber)}
					className={cx(fr.cx("fr-icon-phone-line"), classes.phoneNumber)}
				>
					{phoneNumber}
				</a>
				<div ref={schedulePanel.containerRef} className={classes.status}>
					<PhoneStatusLine
						schedule={phone.schedule}
						schedulePanel={schedulePanel}
						className={classes.statusLine}
					/>
					<PhoneSchedulePanel
						schedulePanel={schedulePanel}
						schedule={phone.schedule}
						scheduleNote={phone.scheduleNote}
						className={classes.schedulePanel}
					/>
				</div>
				<span aria-hidden="true" className={classes.separator} />
				<Button
					priority="secondary"
					iconId="fr-icon-arrow-right-line"
					iconPosition="right"
					linkProps={{ href: getContactFormHref(contactForm) }}
				>
					Nous contacter
				</Button>
			</div>
		</section>
	);
}

const useStyles = tss.withName({ ContactBanner }).create({
	root: {
		display: "flex",
		alignItems: "center",
		justifyContent: "space-between",
		flexWrap: "wrap",
		gap: fr.spacing("2w"),
		padding: `${fr.spacing("2w")} ${fr.spacing("3w")}`,
		backgroundColor: fr.colors.decisions.background.default.grey.default,
		border: `1px solid ${fr.colors.decisions.border.default.grey.default}`,
	},
	title: {
		margin: 0,
		fontSize: "1rem",
		lineHeight: "1.5rem",
	},
	contact: {
		display: "flex",
		alignItems: "center",
		flexWrap: "wrap",
		gap: fr.spacing("3w"),
	},
	phoneNumber: {
		display: "inline-flex",
		alignItems: "center",
		gap: fr.spacing("1w"),
		fontSize: "1.25rem",
		fontWeight: 700,
		color: fr.colors.decisions.text.actionHigh.blueFrance.default,
		backgroundImage: "none",
		"&:hover": {
			backgroundImage: "none",
		},
		"&::before": {
			"--icon-size": "1.25rem",
		},
	},
	status: {
		position: "relative",
		fontSize: "0.875rem",
	},
	statusLine: {
		gap: fr.spacing("1w"),
	},
	// The panel's default offset fits the home tile's bottom padding; doubled
	// selector to outrank its own `top`.
	schedulePanel: {
		"&&": {
			top: "100%",
		},
	},
	separator: {
		height: "1.5rem",
		borderLeft: `1px solid ${fr.colors.decisions.border.default.grey.default}`,
		[fr.breakpoints.down("md")]: {
			display: "none",
		},
	},
});
