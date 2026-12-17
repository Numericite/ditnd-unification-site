import { fr } from "@codegouvfr/react-dsfr";
import Head from "next/head";
import { useState } from "react";
import Breadcrumb from "@codegouvfr/react-dsfr/Breadcrumb";
import SingleSkipLink from "~/components/ui/SingleSkipLink";
import {
	SearchCoursesDisplay,
	type CoursesFiltersQuery,
} from "~/components/Courses/SearchCoursesDisplay";
import { CoursesFiltersDisplay } from "~/components/Courses/CoursesFiltersDisplay";
import { tss } from "tss-react/dsfr";
import { deserialize } from "~/utils/tools";
import PageContent from "~/components/ui/PageContent";
import type { GetServerSideProps } from "next";
import { createCaller } from "~/server/api/root";
import { createTRPCContext } from "~/server/api/trpc";
import type { AugmentedCourse } from "~/server/api/routers/courses";
import { DEFAULT_PAGE_SIZE, type PaginatedResult } from "~/utils/pagination";
import { getPayload } from "payload";
import payloadConfig from "~/payload/payload.config";
import Link from "next/link";
import { REFERENCE_POPULATE } from "~/utils/links";
import { type NavLink, resolveLinks } from "~/utils/menu";
import { DEFAULT_CATALOGUE_TITLE } from "~/server/coursesCatalogue";

type CoursesPaginatedResult = PaginatedResult<AugmentedCourse>;

type Props = {
	title: string;
	metaDescription: string | null;
	intro: string | null;
	moreLink: NavLink | null;
	initialFilters: CoursesFiltersQuery;
	initialQuery: string;
	initialPage: number;
	initialData: CoursesPaginatedResult;
};

export default function Courses({
	title,
	metaDescription,
	intro,
	moreLink,
	initialFilters,
	initialQuery,
	initialPage,
	initialData,
}: Props) {
	const { classes, cx } = useStyles();

	const [filters, setFilters] = useState<CoursesFiltersQuery>(initialFilters);

	return (
		<>
			<Head>
				<title>{`${title} - Maison de l'autisme`}</title>
				{metaDescription && (
					<meta name="description" content={metaDescription} />
				)}
			</Head>
			<div className={classes.header}>
				<div className={fr.cx("fr-container")}>
					<Breadcrumb
						className={classes.breadcrumb}
						currentPageLabel={title}
						homeLinkProps={{
							href: "/",
						}}
						segments={[
							{
								label: "Me former",
								linkProps: { href: "/presentation-formations-tnd" },
							},
						]}
					/>
					<h1 className={classes.title}>{title}</h1>
					{intro && <p className={classes.intro}>{intro}</p>}
					{moreLink &&
						(moreLink.external ? (
							<a
								className={cx(
									fr.cx(
										"fr-link",
										"fr-link--sm",
										"fr-icon-external-link-line",
										"fr-link--icon-right",
									),
									classes.moreLink,
								)}
								href={moreLink.href}
								target="_blank"
								rel="noopener noreferrer"
								title={`${moreLink.title} - nouvelle fenêtre`}
							>
								{moreLink.title}
							</a>
						) : (
							<Link
								className={cx(
									fr.cx(
										"fr-link",
										"fr-link--sm",
										"fr-icon-arrow-right-line",
										"fr-link--icon-right",
									),
									classes.moreLink,
								)}
								href={moreLink.href}
							>
								{moreLink.title}
							</Link>
						))}
				</div>
			</div>
			<div className={fr.cx("fr-container", "fr-pt-4w", "fr-pb-8w")}>
				<PageContent>
					<div className={fr.cx("fr-grid-row", "fr-grid-row--gutters")}>
						<aside
							className={cx(
								fr.cx("fr-col-12", "fr-col-md-4"),
								classes.borderRight,
							)}
						>
							<div className={fr.cx("fr-p-3w")}>
								<h2 className={fr.cx("fr-h4")}>Affiner la recherche</h2>
								<SingleSkipLink
									label="Aller aux résultats de recherche"
									anchor="#results"
								/>
								<div className={fr.cx("fr-mt-2w")}>
									<CoursesFiltersDisplay setFilters={setFilters} />
								</div>
							</div>
						</aside>

						<div
							className={fr.cx(
								"fr-col-12",
								"fr-col-md-8",
								"fr-px-0",
								"fr-px-md-4w",
							)}
						>
							<SearchCoursesDisplay
								filters={filters}
								initialFilters={initialFilters}
								initialQuery={initialQuery}
								initialPage={initialPage}
								initialData={initialData}
							/>
						</div>
					</div>
				</PageContent>
			</div>
		</>
	);
}

function parsePageParam(value: string | string[] | undefined): number {
	const raw = Array.isArray(value) ? value[0] : value;
	const parsed = raw ? parseInt(raw, 10) : 1;
	return Number.isFinite(parsed) && parsed >= 1 ? parsed : 1;
}

export const getServerSideProps: GetServerSideProps<Props> = async (ctx) => {
	const initialFilters: CoursesFiltersQuery = {
		conditions: deserialize(
			ctx.query.conditions as string | string[] | undefined,
		),
		themes: deserialize(ctx.query.themes as string | string[] | undefined),
		personas: deserialize(ctx.query.personas as string | string[] | undefined),
		formats: deserialize(ctx.query.formats as string | string[] | undefined),
		durations: deserialize(
			ctx.query.durations as string | string[] | undefined,
		),
		commissions: deserialize(
			ctx.query.commissions as string | string[] | undefined,
		),
	};
	const initialQuery =
		typeof ctx.query.search === "string" ? ctx.query.search : "";
	const initialPage = parsePageParam(ctx.query.page);

	const caller = createCaller(await createTRPCContext());
	const payload = await getPayload({ config: payloadConfig });

	const [initialData, { catalogue }] = await Promise.all([
		caller.course.getByFilters({
			...initialFilters,
			text: initialQuery,
			page: initialPage,
			limit: DEFAULT_PAGE_SIZE,
		}),
		payload.findGlobal({
			slug: "courses-page",
			select: { catalogue: true },
			depth: 2,
			populate: REFERENCE_POPULATE,
		}),
	]);

	return {
		props: {
			title: catalogue?.title?.trim() || DEFAULT_CATALOGUE_TITLE,
			metaDescription: catalogue?.metaDescription?.trim() || null,
			intro: catalogue?.intro?.trim() || null,
			moreLink: catalogue?.moreLink?.label
				? (resolveLinks([
						{ title: catalogue.moreLink.label, link: catalogue.moreLink.link },
					])[0] ?? null)
				: null,
			initialFilters,
			initialQuery,
			initialPage,
			initialData,
		},
	};
};

const useStyles = tss.withName({ Courses }).create({
	header: {
		backgroundColor: fr.colors.decisions.background.alt.blueFrance.default,
		paddingTop: fr.spacing("2w"),
		paddingBottom: fr.spacing("4w"),
	},
	breadcrumb: {
		margin: `0 0 ${fr.spacing("2w")}`,
	},
	title: {
		color: fr.colors.decisions.text.active.blueFrance.default,
		marginBottom: fr.spacing("2w"),
	},
	intro: {
		maxWidth: "58rem",
		marginBottom: 0,
		whiteSpace: "pre-line",
		color: fr.colors.decisions.text.default.grey.default,
	},
	moreLink: {
		display: "inline-block",
		marginTop: fr.spacing("2w"),
	},
	borderRight: {
		borderRight: "2px solid var(--border-default-grey)",
	},
});
