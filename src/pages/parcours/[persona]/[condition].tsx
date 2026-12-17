import { fr } from "@codegouvfr/react-dsfr";
import Breadcrumb from "@codegouvfr/react-dsfr/Breadcrumb";
import type { GetServerSideProps } from "next";
import Head from "next/head";
import Image from "next/image";
import { tss } from "tss-react/dsfr";
import PersonaDisplay from "~/components/PersonaPage/PersonaDisplay";
import PageContent from "~/components/ui/PageContent";
import { createCaller } from "~/server/api/root";
import type { AugmentedJourney } from "~/server/api/routers/journeys";
import { createTRPCContext } from "~/server/api/trpc";
import ErrorPage from "~/components/ui/ErrorPage/ErrorPage";
import SeoMeta, { fillSeoTemplate } from "~/components/ui/SeoMeta";
import { seoPagesStore } from "~/state/store";

function isProfessionalPersona(_slug: string) {
	// TODO: Réactiver le sous-niveau spécifique aux professionnels
	// return slug.startsWith("pro");
	return false;
}

type Props =
	| { isNotFound: true }
	| {
			isNotFound?: false;
			journey: AugmentedJourney;
			persona: string;
			condition: string;
			conditionDescription: string;
			customTitle: string | null;
	  };

export default function JourneyPage(props: Props) {
	const { classes, cx } = useStyles();

	if (props.isNotFound) {
		return (
			<>
				<Head>
					<title>Page non trouvée - Maison de l'autisme</title>
					<meta name="robots" content="noindex" />
				</Head>
				<ErrorPage />
			</>
		);
	}

	const { journey, persona, condition, conditionDescription, customTitle } =
		props;

	const isProPersona = isProfessionalPersona(persona);

	const journeyBreadcrumbText = journey.persona?.displayName
		? `Je suis ${journey.persona.displayName}`
		: (journey.persona?.name ?? "");

	const conditionLabel = condition.toUpperCase();
	const journeyIntro =
		journey.persona.journeyIntro ??
		`Je suis un ${journey.persona.name.toLowerCase()} interessé par le`;
	const pageTitle = customTitle ?? `${journeyIntro} ${conditionLabel}`;

	const breadcrumbSegments = isProPersona
		? [
				{
					label: "Je suis un professionnel",
					linkProps: { href: "/parcours/professional" },
				},
				{
					label: journeyBreadcrumbText,
					linkProps: { href: `/parcours/${persona}` },
				},
			]
		: [
				{
					label: journeyBreadcrumbText,
					linkProps: { href: `/parcours/${persona}` },
				},
			];

	return (
		<>
			<SeoMeta
				meta={fillSeoTemplate(seoPagesStore.get()?.conditionJourney, {
					profil: journey.persona.name,
					trouble: conditionLabel,
				})}
				title={pageTitle}
				description={`Page de parcours en tant que ${journey.persona.name.toLowerCase()}, où vous trouverez des ressources sur le ${conditionLabel}`}
				image={journey.image?.url}
				pathname={`/parcours/${persona}/${condition}`}
			/>
			<div className={fr.cx("fr-container")}>
				<Breadcrumb
					currentPageLabel={conditionLabel}
					homeLinkProps={{
						href: "/",
					}}
					segments={breadcrumbSegments}
				/>
			</div>
			<PageContent>
				<div className={fr.cx("fr-container")}>
					<div className={fr.cx("fr-pb-4w")}>
						<div
							className={fr.cx("fr-grid-row", "fr-grid-row--gutters")}
							style={{ alignItems: "stretch" }}
						>
							<div
								className={fr.cx("fr-col-12", "fr-col-lg-8")}
								style={{ alignContent: "center" }}
							>
								<h1>{pageTitle}</h1>
								<p className={classes.description}>{conditionDescription}</p>
							</div>
							<div
								className={cx(
									fr.cx("fr-col-12", "fr-col-lg-4"),
									classes.imageColumn,
								)}
							>
								<Image
									className={classes.image}
									fetchPriority="high"
									priority
									alt=""
									role="presentation"
									src={journey.image?.url ?? "/placeholder.16x9.png"}
									width={384}
									height={384}
									sizes="12rem"
								/>
							</div>
						</div>
					</div>
				</div>
				<div className={cx(classes.coloredContainer)}>
					<PersonaDisplay journey={journey} from={`${persona}/${condition}`} />
				</div>
			</PageContent>
		</>
	);
}

export const getServerSideProps: GetServerSideProps<Props> = async (ctx) => {
	const persona = ctx.params?.persona;
	const condition = ctx.params?.condition;

	if (typeof persona !== "string" || typeof condition !== "string") {
		ctx.res.statusCode = 404;
		return { props: { isNotFound: true } };
	}

	const lowerCondition = condition.toLowerCase();
	if (condition !== lowerCondition) {
		const queryString = ctx.resolvedUrl.split("?")[1];
		return {
			redirect: {
				destination: `/parcours/${persona}/${lowerCondition}${queryString ? `?${queryString}` : ""}`,
				permanent: true,
			},
		};
	}

	const caller = createCaller(await createTRPCContext());

	try {
		const [journeys, conditionData] = await Promise.all([
			caller.journey.getByPersona({ persona }),
			caller.condition.getBySlug({ slug: condition }),
		]);
		const journey = journeys[0];

		if (!journey) {
			ctx.res.statusCode = 404;
			return { props: { isNotFound: true } };
		}

		const customText = conditionData
			? journey.conditionTexts?.find((row) => {
					const id =
						typeof row.condition === "object"
							? row.condition.id
							: row.condition;
					return id === conditionData.id;
				})
			: undefined;

		return {
			props: {
				journey,
				persona,
				condition,
				conditionDescription:
					customText?.description ?? conditionData?.fullDescription ?? "",
				customTitle: customText?.title ?? null,
			},
		};
	} catch {
		ctx.res.statusCode = 404;
		return { props: { isNotFound: true } };
	}
};

const useStyles = tss.withName("JourneyConditionPage").create({
	coloredContainer: {
		backgroundColor: fr.colors.decisions.background.alt.blueFrance.default,
	},
	summarySticky: {
		position: "sticky",
		top: "var(--sticky-top)",
		".fr-summary__link:before": {
			visibility: "hidden",
		},
	},
	description: {
		whiteSpace: "pre-line",
	},
	imageColumn: {
		display: "flex",
		justifyContent: "center",
		alignItems: "center",
		[fr.breakpoints.down("lg")]: {
			order: -1,
		},
	},
	image: {
		height: "12rem",
		width: "auto",
		[fr.breakpoints.down("lg")]: {
			height: "9rem",
		},
	},
	centeredContainer: {
		textAlign: "center",
		paddingTop: fr.spacing("4w"),
	},
});
