import { fr } from "@codegouvfr/react-dsfr";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { tss } from "tss-react/dsfr";
import type { CommissionSummary } from "~/server/api/routers/commissions";

type Props = {
	commission: CommissionSummary;
	className?: string;
};

export default function CommissionBadge({ commission, className }: Props) {
	const { classes, cx } = useStyles();
	const popoverId = useId();
	const wrapperRef = useRef<HTMLDivElement>(null);
	const buttonRef = useRef<HTMLButtonElement>(null);
	const [pinned, setPinned] = useState(false);
	const [hovered, setHovered] = useState(false);
	const open = pinned || hovered;

	useEffect(() => {
		if (!pinned) return;
		const onPointerDown = (event: PointerEvent) => {
			if (!wrapperRef.current?.contains(event.target as Node)) setPinned(false);
		};
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key !== "Escape") return;
			setPinned(false);
			setHovered(false);
		};
		document.addEventListener("pointerdown", onPointerDown);
		document.addEventListener("keydown", onKeyDown);
		return () => {
			document.removeEventListener("pointerdown", onPointerDown);
			document.removeEventListener("keydown", onKeyDown);
		};
	}, [pinned]);

	const close = () => {
		setPinned(false);
		setHovered(false);
	};

	return (
		// biome-ignore lint/a11y/noStaticElementInteractions: le survol et Échap pilotent l'infobulle, le bouton reste le contrôle accessible
		<div
			ref={wrapperRef}
			className={cx(classes.wrapper, className)}
			onMouseEnter={() => setHovered(true)}
			onMouseLeave={() => setHovered(false)}
			onKeyDown={(event) => {
				if (event.key !== "Escape" || !open) return;
				event.stopPropagation();
				close();
				buttonRef.current?.focus();
			}}
			onBlur={(event) => {
				const next = event.relatedTarget as Node | null;
				const wrapper = wrapperRef.current;
				if (!next || !wrapper) return;
				if (!wrapper.contains(next) && !next.contains(wrapper))
					setPinned(false);
			}}
		>
			<button
				ref={buttonRef}
				type="button"
				className={cx(
					fr.cx("fr-badge", "fr-badge--sm"),
					`fr-badge--${commission.color}`,
					classes.badge,
				)}
				aria-expanded={open}
				aria-controls={popoverId}
				onClick={() => {
					setPinned(!pinned);
					if (pinned) setHovered(false);
				}}
			>
				<span
					className={fr.cx("ri-verified-badge-line", "fr-icon--xs")}
					aria-hidden="true"
				/>
				{commission.badgeLabel}
			</button>
			<div id={popoverId} className={classes.popover} hidden={!open}>
				<p className={classes.popoverTitle}>{commission.title}</p>
				<p className={classes.popoverText}>{commission.description}</p>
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
		</div>
	);
}

const useStyles = tss.withName({ CommissionBadge }).create(() => ({
	wrapper: {
		position: "absolute",
		// +1px pour la bordure de la carte, afin de s'aligner sur le badge de format placé à l'intérieur
		top: `calc(${fr.spacing("3v")} + 1px)`,
		right: `calc(${fr.spacing("3v")} + 1px)`,
		zIndex: 2,
		display: "flex",
		flexDirection: "column",
		alignItems: "flex-end",
		maxWidth: `calc(100% - ${fr.spacing("3w")})`,
	},
	badge: {
		margin: 0,
		gap: fr.spacing("1v"),
		paddingLeft: "0.1875rem",
		cursor: "pointer",
	},
	popover: {
		width: "16.25rem",
		maxWidth: "100%",
		marginTop: fr.spacing("3v"),
		padding: `${fr.spacing("3v")} ${fr.spacing("2w")}`,
		display: "flex",
		flexDirection: "column",
		alignItems: "flex-start",
		gap: fr.spacing("1v"),
		backgroundColor: fr.colors.decisions.background.default.grey.default,
		boxShadow: "0 6px 18px 0 rgba(0, 0, 18, 0.16)",
		"&[hidden]": {
			display: "none",
		},
		"& > p": {
			margin: 0,
			fontSize: "0.875rem",
			lineHeight: "1.5rem",
			color: fr.colors.decisions.text.default.grey.default,
		},
	},
	popoverTitle: {
		fontWeight: 700,
	},
	popoverText: {
		whiteSpace: "pre-line",
	},
}));
