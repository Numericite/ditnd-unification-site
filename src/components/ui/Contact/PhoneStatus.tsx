import { fr } from "@codegouvfr/react-dsfr";
import Badge from "@codegouvfr/react-dsfr/Badge";
import { tss } from "tss-react/dsfr";
import { useEffect, useId, useRef, useState } from "react";
import type { HomeContactSection } from "~/payload/payload-types";
import {
	addDays,
	type DayOfWeek,
	formatMinutes,
	formatSlot,
	getParisNow,
	toMinuteSlots,
} from "~/utils/scheduleTime";
import { useKeepInViewport } from "~/utils/useKeepInViewport";

type Schedule = NonNullable<HomeContactSection["phone"]["schedule"]>;

const DAY_KEYS: Readonly<Record<DayOfWeek, keyof Schedule>> = {
	0: "dimanche",
	1: "lundi",
	2: "mardi",
	3: "mercredi",
	4: "jeudi",
	5: "vendredi",
	6: "samedi",
};

type PhoneStatus = {
	/** null when the status cannot be computed (missing or invalid hours). */
	isOpen: boolean | null;
	currentSlotLabel: string;
	closedLabel: string;
};

const UNKNOWN_STATUS: PhoneStatus = {
	isOpen: null,
	currentSlotLabel: "",
	closedLabel: "",
};

function getNextOpenLabel(schedule: Schedule, today: DayOfWeek): string {
	// Up to 7 days ahead: the next opening can be the same weekday, next week
	for (let i = 1; i <= 7; i++) {
		const dayKey = DAY_KEYS[addDays(today, i)];
		const nextEntry = schedule[dayKey];
		if (!nextEntry || nextEntry.closed) continue;
		const [firstSlot] = toMinuteSlots(nextEntry.slots);
		if (!firstSlot) continue;
		const label = i === 1 ? "demain" : i === 7 ? `${dayKey} prochain` : dayKey;
		return `Réouvre ${label} à ${formatMinutes(firstSlot.open)}`;
	}
	return "";
}

function getPhoneStatus(schedule: Schedule | null | undefined): PhoneStatus {
	if (!schedule) return UNKNOWN_STATUS;

	const { dayOfWeek: today, minutesOfDay: currentMinutes } = getParisNow();
	const entry = schedule[DAY_KEYS[today]];

	if (!entry) return UNKNOWN_STATUS;

	if (entry.closed) {
		return {
			isOpen: false,
			currentSlotLabel: "",
			closedLabel: getNextOpenLabel(schedule, today),
		};
	}

	const slots = toMinuteSlots(entry.slots);
	if (slots.length === 0) return UNKNOWN_STATUS;

	const currentSlot = slots.find(
		({ open, close }) => currentMinutes >= open && currentMinutes < close,
	);
	if (currentSlot) {
		return {
			isOpen: true,
			currentSlotLabel: formatSlot(currentSlot),
			closedLabel: "",
		};
	}

	const nextSlot = slots.find(({ open }) => open > currentMinutes);
	const closedLabel = nextSlot
		? `${nextSlot === slots[0] ? "Ouvre" : "Réouvre"} aujourd'hui à ${formatMinutes(nextSlot.open)}`
		: getNextOpenLabel(schedule, today);

	return { isOpen: false, currentSlotLabel: "", closedLabel };
}

function usePhoneStatus(schedule: Schedule | null | undefined): PhoneStatus {
	const [status, setStatus] = useState<PhoneStatus>(UNKNOWN_STATUS);
	useEffect(() => {
		const update = () => setStatus(getPhoneStatus(schedule));
		update();
		const interval = setInterval(update, 60_000);
		return () => clearInterval(interval);
	}, [schedule]);
	return status;
}

type StatusLineProps = {
	schedule: Schedule | null | undefined;
	schedulePanel: SchedulePanel;
	withTodayPrefix?: boolean;
	className?: string;
};

export function PhoneStatusLine({
	schedule,
	schedulePanel,
	withTodayPrefix = false,
	className,
}: StatusLineProps) {
	const { classes, cx } = useStyles();
	const { isOpen, currentSlotLabel, closedLabel } = usePhoneStatus(schedule);
	const openLabel = withTodayPrefix
		? `Aujourd'hui, ${currentSlotLabel}`
		: currentSlotLabel;

	return (
		<span className={cx(classes.line, className)}>
			{isOpen !== null && (
				<>
					<span
						aria-hidden="true"
						className={cx(
							classes.statusHalo,
							isOpen ? classes.statusOpen : classes.statusClosed,
						)}
					>
						<span className={classes.statusDot} />
					</span>
					<Badge noIcon small severity={isOpen ? "success" : "error"}>
						{isOpen ? "OUVERT" : "FERMÉ"}
					</Badge>
					{isOpen ? openLabel : closedLabel}
				</>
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
	);
}

export type SchedulePanel = ReturnType<typeof useSchedulePanel>;

/**
 * Open/close state of the schedule panel: it closes on Escape (focus back on
 * the button), on a click outside the container and when keyboard focus
 * leaves the container.
 */
export function useSchedulePanel() {
	const [isOpen, setIsOpen] = useState(false);
	const containerRef = useRef<HTMLDivElement>(null);
	const panelRef = useRef<HTMLElement>(null);
	const buttonRef = useRef<HTMLButtonElement>(null);
	const panelId = useId();
	useKeepInViewport(panelRef, isOpen);

	useEffect(() => {
		if (isOpen) {
			panelRef.current?.focus();
		}
	}, [isOpen]);

	useEffect(() => {
		if (!isOpen) return;
		const handleClickOutside = (e: MouseEvent) => {
			if (
				containerRef.current &&
				!containerRef.current.contains(e.target as Node)
			) {
				setIsOpen(false);
			}
		};
		const handleEscape = (e: KeyboardEvent) => {
			if (e.key !== "Escape") return;
			setIsOpen(false);
			buttonRef.current?.focus();
		};
		// Keyboard focus leaving the container (e.g. Tab) closes the panel; mouse
		// clicks outside are handled by the mousedown listener
		const handleFocusOut = (e: FocusEvent) => {
			const next = e.relatedTarget as Node | null;
			if (next && !containerRef.current?.contains(next)) {
				setIsOpen(false);
			}
		};
		const container = containerRef.current;
		document.addEventListener("mousedown", handleClickOutside);
		document.addEventListener("keydown", handleEscape);
		container?.addEventListener("focusout", handleFocusOut);
		return () => {
			document.removeEventListener("mousedown", handleClickOutside);
			document.removeEventListener("keydown", handleEscape);
			container?.removeEventListener("focusout", handleFocusOut);
		};
	}, [isOpen]);

	return {
		isOpen,
		containerRef,
		panelRef,
		panelId,
		buttonProps: {
			ref: buttonRef,
			type: "button" as const,
			"aria-label": "Voir les horaires de la ligne",
			"aria-expanded": isOpen,
			"aria-controls": isOpen ? panelId : undefined,
			onClick: () => setIsOpen((v) => !v),
		},
	};
}

const useStyles = tss.withName({ PhoneStatusLine }).create({
	line: {
		display: "flex",
		alignItems: "center",
		flexWrap: "wrap",
	},
	scheduleButton: {
		flexShrink: 0,
	},
	statusHalo: {
		display: "inline-flex",
		alignItems: "center",
		justifyContent: "center",
		width: 20,
		height: 20,
		borderRadius: "50%",
		flexShrink: 0,
		backgroundColor: "color-mix(in srgb, var(--status-color) 20%, transparent)",
	},
	statusDot: {
		width: 10,
		height: 10,
		borderRadius: "50%",
		backgroundColor: "var(--status-color)",
	},
	statusOpen: {
		"--status-color": fr.colors.decisions.background.flat.success.default,
	},
	statusClosed: {
		"--status-color": fr.colors.decisions.background.flat.error.default,
	},
});
