import { useId } from "react";
import { fr } from "@codegouvfr/react-dsfr";
import { tss } from "tss-react/dsfr";
import type { HomeContactSection } from "~/payload/payload-types";
import type { SchedulePanel } from "./PhoneStatus";
import {
	type DayOfWeek,
	formatSlot,
	getParisNow,
	toMinuteSlots,
} from "~/utils/scheduleTime";

type Schedule = HomeContactSection["phone"]["schedule"];

const SCHEDULE_DAYS: ReadonlyArray<{
	label: string;
	key: keyof NonNullable<Schedule>;
	dayOfWeek: DayOfWeek;
}> = [
	{ label: "Lundi", key: "lundi", dayOfWeek: 1 },
	{ label: "Mardi", key: "mardi", dayOfWeek: 2 },
	{ label: "Mercredi", key: "mercredi", dayOfWeek: 3 },
	{ label: "Jeudi", key: "jeudi", dayOfWeek: 4 },
	{ label: "Vendredi", key: "vendredi", dayOfWeek: 5 },
	{ label: "Samedi", key: "samedi", dayOfWeek: 6 },
	{ label: "Dimanche", key: "dimanche", dayOfWeek: 0 },
];

type Props = {
	schedulePanel: SchedulePanel;
	schedule: Schedule;
	scheduleNote?: string | null;
	className?: string;
};

export function PhoneSchedulePanel({
	schedulePanel,
	schedule,
	scheduleNote,
	className,
}: Props) {
	const { classes, cx } = useStyles();
	const titleId = useId();

	if (!schedulePanel.isOpen) return null;

	const todayDayOfWeek = getParisNow().dayOfWeek;

	return (
		<section
			ref={schedulePanel.panelRef}
			id={schedulePanel.panelId}
			aria-labelledby={titleId}
			tabIndex={-1}
			className={cx(classes.panel, className)}
		>
			<p id={titleId} className={classes.title}>
				Horaires de la ligne
			</p>
			<table className={classes.table} aria-labelledby={titleId}>
				<thead className={fr.cx("fr-sr-only")}>
					<tr>
						<th scope="col">Jour</th>
						<th scope="col">Horaires</th>
					</tr>
				</thead>
				<tbody>
					{SCHEDULE_DAYS.map(({ label, key, dayOfWeek }) => {
						const day = schedule?.[key];
						const isToday = dayOfWeek === todayDayOfWeek;
						const slots = toMinuteSlots(day?.slots);
						const baseCell = isToday ? classes.todayCell : classes.cell;
						const hoursCell = isToday
							? classes.todayCell
							: day?.closed
								? classes.closedCell
								: classes.cell;
						return (
							<tr
								key={key}
								className={isToday ? classes.todayRow : classes.row}
							>
								<th scope="row" className={cx(baseCell, classes.dayCell)}>
									{isToday ? `${label} (aujourd'hui)` : label}
								</th>
								<td className={cx(hoursCell, classes.cellRight)}>
									{day?.closed ? (
										"Fermé"
									) : slots.length > 0 ? (
										<ul className={classes.slots}>
											{slots.map((slot) => (
												<li key={slot.open}>{formatSlot(slot)}</li>
											))}
										</ul>
									) : (
										"–"
									)}
								</td>
							</tr>
						);
					})}
				</tbody>
			</table>
			{scheduleNote && <p className={classes.note}>{scheduleNote}</p>}
		</section>
	);
}

const useStyles = tss.withName({ PhoneSchedulePanel }).create({
	panel: {
		position: "absolute",
		top: "calc(100% - 32px)",
		left: "50%",
		transform: "translateX(-50%)",
		// Grows with the longest day so its slots stay on one line
		width: "max-content",
		minWidth: "min(320px, calc(100vw - 2rem))",
		maxWidth: "calc(100vw - 2rem)",
		backgroundColor: fr.colors.decisions.background.default.grey.default,
		boxShadow: "var(--lifted-shadow)",
		padding: fr.spacing("2w"),
		zIndex: 100,
	},
	title: {
		fontSize: "1.25rem",
		fontWeight: 700,
		margin: `${fr.spacing("1w")} ${fr.spacing("2w")} ${fr.spacing("1w")} 0`,
	},
	table: {
		width: "100%",
		borderCollapse: "collapse",
	},
	row: {},
	todayRow: {
		backgroundColor: fr.colors.decisions.background.alt.blueFrance.default,
	},
	cell: {
		padding: `${fr.spacing("2v")} ${fr.spacing("2w")}`,
		fontSize: "0.9375rem",
	},
	todayCell: {
		padding: `${fr.spacing("2v")} ${fr.spacing("2w")}`,
		fontSize: "0.9375rem",
		color: fr.colors.decisions.text.actionHigh.blueFrance.default,
	},
	closedCell: {
		padding: `${fr.spacing("2v")} ${fr.spacing("2w")}`,
		fontSize: "0.9375rem",
		color: fr.colors.decisions.text.default.error.default,
	},
	dayCell: {
		textAlign: "left",
		verticalAlign: "top",
		fontWeight: 400,
		fontSize: "14px",
	},
	cellRight: {
		textAlign: "right",
		verticalAlign: "top",
	},
	slots: {
		listStyle: "none",
		margin: 0,
		padding: 0,
		"& li": { display: "inline", padding: 0, whiteSpace: "nowrap" },
		"& li:not(:last-child)::after": { content: '", "', whiteSpace: "normal" },
	},
	note: {
		fontSize: "0.875rem",
		color: fr.colors.decisions.text.mention.grey.default,
		margin: 0,
	},
});
