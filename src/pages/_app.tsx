import { Footer } from "@codegouvfr/react-dsfr/Footer";
import { headerFooterDisplayItem } from "@codegouvfr/react-dsfr/Display";
import { createNextDsfrIntegrationApi } from "@codegouvfr/react-dsfr/next-pagesdir";
import NextApp, { type AppContext, type AppProps } from "next/app";
import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect } from "react";
import { createEmotionSsrAdvancedApproach } from "tss-react/next/pagesDir";
import { api } from "~/utils/api";
import {
	footerLinksStore,
	footerTitleStore,
	homeCMSStore,
	menuStore,
	lockedMenuStore,
	contactPathStore,
	personStore,
	proStore,
	themeCountStore,
	tdhStore,
} from "~/state/store";
import { tss } from "tss-react/dsfr";
import ChatBot from "~/components/Chatbot/Chatbot";
import { CHATBOT_ENABLED } from "~/utils/chatbot";
import Matomo from "~/components/Matomo/Matomo";
import "~/utils/styles/keyframes.css";
import "~/utils/styles/contrast.css";
import "~/utils/styles/sticky-header.css";
import "~/utils/styles/checkbox.css";
import BackToTop from "~/components/ui/BackToTop";
import MainNavigation from "~/components/ui/Navigation/MainNavigation";
import SeoMeta from "~/components/ui/SeoMeta";
import { fr } from "@codegouvfr/react-dsfr";
import type { GlobalData } from "~/server/global-data";
import type { NavLink } from "~/utils/menu";
import {
	ConsentBannerAndConsentManagement,
	FooterConsentManagementItem,
	FooterPersonalDataPolicyItem,
} from "~/utils/consentManagement";

declare module "@codegouvfr/react-dsfr/next-pagesdir" {
	interface RegisterLink {
		Link: typeof Link;
	}
}

const { augmentDocumentWithEmotionCache, withAppEmotionCache } =
	createEmotionSsrAdvancedApproach({ key: "css" });

const { withDsfr, dsfrDocumentApi } = createNextDsfrIntegrationApi({
	defaultColorScheme: "system",
	Link,
	preloadFonts: [
		//"Marianne-Light",
		//"Marianne-Light_Italic",
		"Marianne-Regular",
		//"Marianne-Regular_Italic",
		"Marianne-Medium",
		//"Marianne-Medium_Italic",
		"Marianne-Bold",
		//"Marianne-Bold_Italic",
		//"Spectral-Regular",
		//"Spectral-ExtraBold"
	],
});

export { augmentDocumentWithEmotionCache, dsfrDocumentApi };

type AppPropsWithGlobal = AppProps & {
	pageProps: AppProps["pageProps"] & { globalData?: GlobalData };
};

function seedStoresFromGlobalData(globalData: GlobalData) {
	homeCMSStore.set(globalData.homeCMS);
	personStore.set(globalData.persons);
	proStore.set(globalData.professionals);
	tdhStore.set(globalData.conditions);
	themeCountStore.set(globalData.themeCount);
	footerTitleStore.set(globalData.footerTitle);
	footerLinksStore.set(globalData.footerLinks);
	menuStore.set(globalData.menu);
	lockedMenuStore.set(globalData.lockedMenu);
	contactPathStore.set(globalData.contactPath);
}

function App({ Component, pageProps }: AppPropsWithGlobal) {
	const { classes, cx } = useStyles();
	const router = useRouter();

	if (pageProps.globalData) {
		seedStoresFromGlobalData(pageProps.globalData);
	}

	useEffect(() => {
		// Skip shallow navs so filter/search/pagination don't steal focus mid-update.
		const handleRouteChange = (
			_url: string,
			{ shallow }: { shallow: boolean },
		) => {
			if (shallow) return;
			document.getElementById("contenu")?.focus({ preventScroll: true });
		};
		router.events.on("routeChangeComplete", handleRouteChange);
		return () => {
			router.events.off("routeChangeComplete", handleRouteChange);
		};
	}, [router.events]);

	const footerTitle =
		pageProps.globalData?.footerTitle ?? footerTitleStore.get();
	const footerLinks: NavLink[] =
		pageProps.globalData?.footerLinks ?? footerLinksStore.get();

	return (
		<>
			<SeoMeta
				title="Maison de l'autisme - Informations sur l'autisme et ses troubles associés"
				description="Site national d'informations pour toutes les personnes concernées par l'autisme et ses troubles associés. Retrouvez des ressources, diagnostics et formations."
				pathname={router.asPath}
			/>
			<ConsentBannerAndConsentManagement />
			<Matomo />
			<div id="top" tabIndex={-1} className={cx(classes.headerContainer)}>
				<MainNavigation />

				<main>
					<Component {...pageProps} />
				</main>

				<div className={cx(classes.chatBotsWrapper)}>
					<BackToTop />
					{CHATBOT_ENABLED && <ChatBot />}
				</div>

				<Footer
					id="footer"
					className={cx(classes.footer)}
					accessibility="partially compliant"
					contentDescription={footerTitle}
					websiteMapLinkProps={{
						href: "/plan-du-site",
					}}
					accessibilityLinkProps={{
						href: "/accessibilite",
					}}
					termsLinkProps={{
						href: "/mentions-legales",
					}}
					bottomItems={[
						<FooterConsentManagementItem key="consent-management" />,
						<FooterPersonalDataPolicyItem key="personal-data-policy" />,
						...footerLinks.map((link) => ({
							text: link.title,
							linkProps: link.external
								? {
										href: link.href,
										target: "_blank",
										rel: "noopener noreferrer",
										title: `${link.title}, nouvelle fenêtre`,
									}
								: { href: link.href },
						})),
						headerFooterDisplayItem,
					]}
				/>
			</div>
		</>
	);
}

const useStyles = tss.withName({ App }).create({
	headerContainer: {
		minHeight: "100vh",
		display: "flex",
		flexDirection: "column",
		"&:focus": {
			outline: "none",
		},
	},
	megaMenuCustom: {
		".fr-menu__list": {
			position: "relative",
		},
		".fr-collapse": {
			overflow: "visible",
			"&:is(.fr-collapsing)": {
				overflow: "hidden",
			},
		},
	},
	chatBotsWrapper: {
		position: "fixed",
		bottom: fr.spacing("2w"),
		right: fr.spacing("3w"),
		display: "flex",
		justifyContent: "end",
		alignItems: "flex-end",
		gap: fr.spacing("2v"),
		zIndex: 1100,
		pointerEvents: "none",
		"& > *": {
			pointerEvents: "auto",
		},
		[fr.breakpoints.down("md")]: {
			bottom: 0,
			right: 0,
			left: 0,
		},
	},
	footer: {
		[fr.breakpoints.down("md")]: {
			paddingBottom: fr.spacing("10v"),
		},
	},
});

const WrappedApp = withDsfr(api.withTRPC(withAppEmotionCache(App)));

(
	WrappedApp as unknown as {
		getInitialProps: (ctx: AppContext) => Promise<unknown>;
	}
).getInitialProps = async (appContext: AppContext) => {
	const appProps = await NextApp.getInitialProps(appContext);

	if (typeof window !== "undefined") {
		return appProps;
	}

	let globalData: GlobalData | undefined;
	try {
		const { getGlobalData } = await import("~/server/global-data");
		globalData = await getGlobalData();
	} catch (err) {
		console.error("[_app.getInitialProps] global-data failed:", err);
	}

	return {
		...appProps,
		pageProps: {
			...appProps.pageProps,
			globalData,
		},
	};
};

export default WrappedApp;
