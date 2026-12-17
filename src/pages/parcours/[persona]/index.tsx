import { fr } from "@codegouvfr/react-dsfr";
import configPromise from "@payload-config";
import type { GetServerSideProps } from "next";
import Head from "next/head";
import { useRouter } from "next/router";
import { getPayload } from "payload";
import { tss } from "tss-react/dsfr";
import { PersonaTiles, type TagItem } from "~/components/HomePage/PersonaTiles";
import ErrorPage from "~/components/ui/ErrorPage/ErrorPage";
import PageContent from "~/components/ui/PageContent";
import { legacyRedirect } from "~/server/redirects";
import { ContactBanner } from "~/components/ui/PersonaPage/ContactBanner";
import SeoMeta, { fillSeoTemplate } from "~/components/ui/SeoMeta";
import {
	homeCMSStore,
	personStore,
	proStore,
	seoPagesStore,
	tdhStore,
} from "~/state/store";
import { findHomeSection } from "~/utils/homeSections";
import { personsAndProTiles } from "~/utils/pictograms";

function isProfessional(persona_slug: string) {
	return persona_slug === "professional";
}

function isProfessionalSub(_persona_slug: string) {
	// TODO: Réactiver le sous-niveau spécifique aux professionnels
	// return persona_slug.startsWith("pro") && persona_slug !== "professional";
	return false;
}

type Props = { isNotFound?: boolean };

export default function JourneyPage({ isNotFound }: Props) {
	const { classes, cx } = useStyles();

	const router = useRouter();
	const persona_slug = router.query.persona as string;

	if (isNotFound) {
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

	const conditions = tdhStore.get();
	const professionalPersonas = proStore.get();
	const personas = personsAndProTiles(personStore.get());
	const contactCMS = findHomeSection(homeCMSStore.get(), "contact");

	const persona = isProfessionalSub(persona_slug)
		? professionalPersonas.find((p) => p.slug === persona_slug)
		: personas.find((p) => p.slug === persona_slug);

	const defaultTags: TagItem[] = isProfessionalSub(persona_slug)
		? [
				{
					display: "default",
					label: "Je suis un professionnel",
					slug: "professional",
					dismissible: false,
				},
				{
					display: "professional",
					label: persona?.displayName
						? `Je suis ${persona.displayName}`
						: (persona?.name ?? ""),
					slug: persona_slug,
				},
			]
		: [
				{
					display: isProfessional(persona_slug) ? "professional" : "default",
					label: persona?.displayName
						? `Je suis ${persona.displayName}`
						: (persona?.name ?? ""),
					slug: persona_slug,
				},
			];

	const defaultDisplay = isProfessional(persona_slug)
		? "professional"
		: isProfessionalSub(persona_slug)
			? "afterProfessional"
			: "person";

	if (
		!conditions ||
		!professionalPersonas ||
		conditions.length === 0 ||
		professionalPersonas.length === 0
	)
		return <div>Conditions ou personas introuvables</div>;

	return (
		<>
			<SeoMeta
				meta={fillSeoTemplate(seoPagesStore.get()?.personaJourney, {
					profil: persona?.name ?? "Mon parcours",
				})}
				title={persona?.name ?? "Mon parcours"}
				description="Formulaire pour déterminer quelles ressources vous correspondent le mieux"
				pathname={`/parcours/${persona_slug}`}
			/>

			<PageContent>
				<div className={cx(classes.coloredContainer)}>
					<div className={fr.cx("fr-pb-4w", "fr-container")}>
						<PersonaTiles
							key={persona_slug}
							tiles={personas}
							defaultDisplay={defaultDisplay}
							defaultTags={defaultTags}
							hideTags
							breadCrumb
							mainTitle
						/>
						{contactCMS && (
							<ContactBanner
								contactCMS={contactCMS}
								className={fr.cx("fr-mt-4w")}
							/>
						)}
					</div>
				</div>
			</PageContent>
		</>
	);
}

export const getServerSideProps: GetServerSideProps<Props> = async (ctx) => {
	const persona = ctx.params?.persona;
	const payload = await getPayload({ config: configPromise });
	const { totalDocs } =
		typeof persona === "string"
			? await payload.count({
					collection: "personas",
					where: { slug: { equals: persona } },
				})
			: { totalDocs: 0 };
	if (totalDocs > 0) return { props: {} };

	const redirect = await legacyRedirect(ctx.resolvedUrl);
	if (redirect) return redirect;

	ctx.res.statusCode = 404;
	return { props: { isNotFound: true } };
};

const useStyles = tss.withName("JourneyPersonaPage").create({
	coloredContainer: {
		height: "auto",
		backgroundColor: fr.colors.decisions.background.alt.blueFrance.default,
	},
});
