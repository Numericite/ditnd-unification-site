import { fr } from "@codegouvfr/react-dsfr";
import { tss } from "tss-react/dsfr";
import Tile from "@codegouvfr/react-dsfr/Tile";
import Button from "@codegouvfr/react-dsfr/Button";
import type { HomeContactSection } from "~/payload/payload-types";
import { PhoneSchedulePanel } from "~/components/ui/Contact/PhoneSchedulePanel";
import {
	PhoneStatusIndicator,
	usePhoneStatus,
	useSchedulePanel,
} from "~/components/ui/Contact/PhoneStatus";
import { contactPathStore } from "~/state/store";

type Props = {
	contactCMS: HomeContactSection | undefined;
};

export function ContactInfos({ contactCMS }: Props) {
	const { classes, cx } = useStyles();

	const { isOpen, currentSlotLabel, closedLabel } = usePhoneStatus(
		contactCMS?.phone.schedule,
	);
	const schedulePanel = useSchedulePanel();

	const phone = contactCMS?.phone;
	const phoneNumber = phone?.number ?? "0 800 71 40 40";
	const contactForm = contactCMS?.contactForm;
	const directory = contactCMS?.directory;
	const directoryLabel = directory?.buttonLabel ?? "Consulter l'annuaire";

	return (
		<div className={fr.cx("fr-container")}>
			<div className={fr.cx("fr-py-4w")}>
				<h2 className={fr.cx("fr-sr-only")}>Nous contacter</h2>
				<div className={fr.cx("fr-grid-row", "fr-grid-row--gutters")}>
					<div
						ref={schedulePanel.containerRef}
						className={cx(
							fr.cx("fr-col-12", "fr-col-md-4"),
							classes.phoneColumn,
						)}
					>
						<Tile
							title={phone?.title ?? "Par téléphone"}
							start={
								<span
									className={cx(fr.cx("fr-icon-phone-line"), classes.tileIcon)}
									aria-hidden="true"
								/>
							}
							desc={
								<>
									<a
										href={`tel:${phoneNumber.replace(/\s/g, "")}`}
										className={classes.phoneNumber}
									>
										{phoneNumber}
									</a>
									<span className={classes.phoneLabel}>
										{phone?.label ?? "Service et appel gratuits"}
									</span>
								</>
							}
							detail={
								<span className={classes.detailRow}>
									{isOpen !== null && (
										<PhoneStatusIndicator
											isOpen={isOpen}
											label={
												isOpen
													? `Aujourd'hui, ${currentSlotLabel}`
													: closedLabel
											}
										/>
									)}
									<button
										{...schedulePanel.buttonProps}
										className={cx(
											fr.cx("fr-btn", "fr-btn--sm", "fr-icon-information-line"),
											"fr-btn--tertiary-no-outline",
											classes.scheduleButton,
										)}
									/>
								</span>
							}
							noIcon
							classes={{
								root: cx(classes.tileLeft, classes.tilePhoneDetail),
							}}
						/>
						{schedulePanel.isOpen && (
							<PhoneSchedulePanel
								ref={schedulePanel.panelRef}
								id={schedulePanel.panelId}
								schedule={phone?.schedule}
								scheduleNote={phone?.scheduleNote}
							/>
						)}
					</div>
					<div className={fr.cx("fr-col-12", "fr-col-md-4")}>
						<Tile
							title={contactForm?.title ?? "Par écrit"}
							start={
								<span
									className={cx(fr.cx("fr-icon-mail-line"), classes.tileIcon)}
									aria-hidden="true"
								/>
							}
							desc={contactForm?.description ?? ""}
							detail={
								<Button
									priority="secondary"
									iconId="fr-icon-arrow-right-line"
									iconPosition="right"
									linkProps={{
										href: contactForm?.url ?? contactPathStore.get(),
									}}
								>
									{contactForm?.buttonLabel ?? "Écrire au service"}
								</Button>
							}
							noIcon
							classes={{ root: classes.tileLeft }}
						/>
					</div>
					<div className={fr.cx("fr-col-12", "fr-col-md-4")}>
						<Tile
							title={directory?.title ?? "Annuaire"}
							start={
								<span
									className={cx(
										fr.cx("fr-icon-map-pin-user-line"),
										classes.tileIcon,
									)}
									aria-hidden="true"
								/>
							}
							desc={directory?.description ?? ""}
							detail={
								<Button
									priority="secondary"
									iconId="fr-icon-external-link-line"
									iconPosition="right"
									linkProps={{
										href:
											directory?.url ??
											"https://annuaire.autismeinfoservice.fr/",
										target: "_blank",
										rel: "noopener noreferrer",
										title: `${directoryLabel} - nouvelle fenêtre`,
									}}
								>
									{directoryLabel}
								</Button>
							}
							noIcon
							classes={{ root: classes.tileLeft }}
						/>
					</div>
				</div>
			</div>
		</div>
	);
}

const useStyles = tss.withName({ ContactInfos }).create({
	phoneNumber: {
		display: "block",
		fontSize: "1.75rem",
		fontWeight: 700,
		color: fr.colors.decisions.text.actionHigh.blueFrance.default,
		marginBottom: "8px",
		backgroundImage: "none",
		"&:hover": {
			backgroundImage: "none",
		},
	},
	phoneLabel: {
		fontSize: "0.875rem",
		color: fr.colors.decisions.text.mention.grey.default,
	},
	detailRow: {
		display: "flex",
		alignItems: "center",
		gap: "12px",
		flexWrap: "wrap",
	},
	phoneColumn: {
		position: "relative",
	},
	scheduleButton: {
		flexShrink: 0,
	},
	tileIcon: {
		display: "flex",
		alignItems: "center",
		justifyContent: "center",
		width: "56px",
		height: "56px",
		borderRadius: "50%",
		backgroundColor: fr.colors.decisions.background.alt.blueFrance.default,
		color: fr.colors.decisions.text.actionHigh.blueFrance.default,
		"&::before": {
			"--icon-size": "1.5rem",
		},
	},
	tilePhoneDetail: {
		"& .fr-tile__desc": {
			flexGrow: 0,
		},
	},
	tileLeft: {
		"& .fr-tile__header": {
			justifyContent: "flex-start",
		},
		"& .fr-tile__body": {
			alignItems: "flex-start",
			textAlign: "left",
		},
		"& .fr-tile__content": {
			alignItems: "flex-start",
		},
		"& .fr-tile__title:before": {
			backgroundImage:
				"linear-gradient(0deg,var(--border-active-blue-france),var(--border-active-blue-france))",
		},
		"& .fr-tile__title": {
			marginBottom: "0.75rem",
		},
	},
});
