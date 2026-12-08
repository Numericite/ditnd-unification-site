import { fr } from "@codegouvfr/react-dsfr";
import Button from "@codegouvfr/react-dsfr/Button";
import { tss } from "tss-react/dsfr";
import { PhoneSchedulePanel } from "~/components/ui/Contact/PhoneSchedulePanel";
import {
	PhoneStatusIndicator,
	usePhoneStatus,
	useSchedulePanel,
} from "~/components/ui/Contact/PhoneStatus";
import type { HomeContactSection } from "~/payload/payload-types";
import { contactPathStore } from "~/state/store";

type Props = {
	contactCMS: HomeContactSection;
	className?: string;
};

export function ContactBanner({ contactCMS, className }: Props) {
	const { classes, cx } = useStyles();
	const { phone, contactForm } = contactCMS;
	const { isOpen, currentSlotLabel, closedLabel } = usePhoneStatus(
		phone.schedule,
	);
	const schedulePanel = useSchedulePanel();
	const phoneNumber = phone.number ?? "0 800 71 40 40";

	return (
		<section className={cx(classes.root, className)}>
			<h2 className={classes.title}>
				Une question sur une situation individuelle ?
			</h2>
			<div className={classes.contact}>
				<a
					href={`tel:${phoneNumber.replace(/\s/g, "")}`}
					className={cx(fr.cx("fr-icon-phone-line"), classes.phoneNumber)}
				>
					{phoneNumber}
				</a>
				<div ref={schedulePanel.containerRef} className={classes.status}>
					{isOpen !== null && (
						<PhoneStatusIndicator
							isOpen={isOpen}
							label={isOpen ? currentSlotLabel : closedLabel}
						/>
					)}
					<button
						{...schedulePanel.buttonProps}
						className={cx(
							fr.cx("fr-btn", "fr-btn--sm", "fr-icon-information-line"),
							"fr-btn--tertiary-no-outline",
						)}
					/>
					{schedulePanel.isOpen && (
						<PhoneSchedulePanel
							ref={schedulePanel.panelRef}
							id={schedulePanel.panelId}
							schedule={phone.schedule}
							scheduleNote={phone.scheduleNote}
							className={classes.schedulePanel}
						/>
					)}
				</div>
				<span aria-hidden="true" className={classes.separator} />
				<Button
					priority="secondary"
					iconId="fr-icon-arrow-right-line"
					iconPosition="right"
					linkProps={{ href: contactForm?.url ?? contactPathStore.get() }}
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
		display: "flex",
		alignItems: "center",
		gap: fr.spacing("1w"),
		fontSize: "0.875rem",
	},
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
