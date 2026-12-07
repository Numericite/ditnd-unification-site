import { fr } from "@codegouvfr/react-dsfr";
import Tabs from "@codegouvfr/react-dsfr/Tabs";
import {
	type Dispatch,
	type KeyboardEvent,
	type ReactNode,
	type SetStateAction,
	useEffect,
	useRef,
} from "react";
import { tss } from "tss-react/dsfr";

const INFO_TAB_ID = "je-m-informe";
const COURSES_TAB_ID = "je-me-forme";
const TABS_NAVIGATION_KEYS = ["ArrowRight", "ArrowLeft", "Home", "End"];

export default function InfoOrCoursesTabs({
	viewCourses,
	setViewCourses,
	children,
}: {
	viewCourses: boolean;
	setViewCourses: Dispatch<SetStateAction<boolean>>;
	children: ReactNode;
}) {
	const { classes } = useStyles();
	const tabsRef = useRef<HTMLDivElement>(null);

	// react-dsfr met tabIndex={-1} sur l'onglet non sélectionné (navigation aux
	// flèches) et le réécrit à chaque changement d'onglet : on le rend aussi
	// atteignable avec la touche Tab.
	useEffect(() => {
		for (const tab of tabsRef.current?.querySelectorAll<HTMLButtonElement>(
			".fr-tabs__tab",
		) ?? []) {
			tab.tabIndex = 0;
		}
	}, [viewCourses]);

	const tabLabel = (title: string, subtitle: string) => (
		<span className={classes.label}>
			<span className={classes.title}>{title}</span>
			<span className={classes.subtitle}>{subtitle}</span>
		</span>
	);

	// Pour toute autre touche que les flèches, Début et Fin, le gestionnaire
	// clavier de react-dsfr clique et remet le focus sur l'onglet sélectionné :
	// Entrée sur l'autre onglet ne l'activait pas et Tab ne pouvait pas l'atteindre.
	const keepNativeKeys = (event: KeyboardEvent<HTMLDivElement>) => {
		if (
			!TABS_NAVIGATION_KEYS.includes(event.key) &&
			(event.target as HTMLElement).closest(".fr-tabs__list")
		) {
			event.stopPropagation();
		}
	};

	return (
		<div onKeyDownCapture={keepNativeKeys}>
			<Tabs
				ref={tabsRef}
				className={classes.tabs}
				label="Type de contenu du parcours"
				selectedTabId={viewCourses ? COURSES_TAB_ID : INFO_TAB_ID}
				onTabChange={(tabId: string) =>
					setViewCourses(tabId === COURSES_TAB_ID)
				}
				tabs={[
					{
						tabId: INFO_TAB_ID,
						label: tabLabel("Je m'informe", "Fiches pratiques"),
						iconId: "fr-icon-article-line",
					},
					{
						tabId: COURSES_TAB_ID,
						label: tabLabel("Je me forme", "Formations"),
						iconId: "fr-icon-school-line",
					},
				]}
			>
				{children}
			</Tabs>
		</div>
	);
}

const useStyles = tss.withName({ InfoOrCoursesTabs }).create({
	tabs: {
		".fr-tabs__list": {
			paddingLeft: 0,
			paddingRight: 0,
		},
		".fr-tabs__list > li": {
			flex: 1,
			display: "flex",
		},
		".fr-tabs__list > li:first-of-type .fr-tabs__tab": {
			marginLeft: 0,
		},
		".fr-tabs__list > li:last-of-type .fr-tabs__tab": {
			marginRight: 0,
		},
		".fr-tabs__tab": {
			flex: 1,
			minHeight: "6.375rem",
			alignItems: "center",
			padding: fr.spacing("3w"),
			// L'ombre DSFR (0 2px 0 0) déborde sous l'onglet et masque le haut des
			// bordures latérales du panneau : on la rétrécit de 1px sur les côtés.
			boxShadow: `0 2px 0 -1px ${fr.colors.decisions.background.default.grey.default}`,
		},
		".fr-tabs__tab:not([aria-selected=true])": {
			backgroundColor: fr.colors.decisions.background.alt.blueFrance.default,
			"--hover": fr.colors.decisions.background.alt.blueFrance.hover,
			"--active": fr.colors.decisions.background.alt.blueFrance.active,
			backgroundSize: "100% 1px, 1px 100%, 1px 100%, 100% 1px",
			backgroundPosition: "0 0, 0 0, 100% 0, 100% 100%",
		},
		".fr-tabs__tab[aria-selected=true]:not(:disabled)": {
			backgroundSize: "100% 2px, 1px 100%, 1px 100%, 0 1px",
			backgroundPosition: "0 0, 0 0, 100% 0, 100% 100%",
		},
		".fr-tabs__tab[class*=' fr-icon-']::before": {
			"--icon-size": "1.5rem",
			marginRight: fr.spacing("2w"),
		},
		[fr.breakpoints.down("md")]: {
			".fr-tabs__tab": {
				justifyContent: "center",
				paddingLeft: fr.spacing("1w"),
				paddingRight: fr.spacing("1w"),
			},
			".fr-tabs__tab[class*=' fr-icon-']::before": {
				"--icon-size": "1.25rem",
				marginRight: fr.spacing("1w"),
			},
		},
	},
	label: {
		display: "flex",
		flexDirection: "column",
		alignItems: "flex-start",
		textAlign: "left",
	},
	title: {
		fontSize: "1.25rem",
		fontWeight: 700,
		lineHeight: "1.75rem",
		[fr.breakpoints.down("md")]: {
			fontSize: "1rem",
			lineHeight: "1.5rem",
		},
	},
	subtitle: {
		fontSize: "0.875rem",
		fontWeight: 400,
		lineHeight: "1.5rem",
		color: fr.colors.decisions.text.mention.grey.default,
	},
});
