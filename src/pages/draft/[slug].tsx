import Breadcrumb from "@codegouvfr/react-dsfr/Breadcrumb";
import Head from "next/head";
import PracticalGuidesDisplay from "~/components/PracticalGuides/PracticalGuidesDisplay";
import CourseDisplay from "~/components/Courses/CourseDisplay";
import PageView from "~/components/Pages/PageView";
import { fr } from "@codegouvfr/react-dsfr";
import PageContent from "~/components/ui/PageContent";
import type { GetServerSideProps } from "next";
import { getPayload } from "payload";
import payloadConfig from "~/payload/payload.config";
import { onlyPublished, resolveRelations } from "~/server/api/trpc";
import type { AugmentedPracticalGuide } from "~/server/api/routers/practical-guides";
import type { AugmentedPage } from "~/server/api/routers/pages";
import type { AugmentedCourse } from "~/server/api/routers/courses";
import { withCommissionSummaries } from "~/server/api/routers/commissions";
import { getCatalogueTitle } from "~/server/coursesCatalogue";
import type { Condition, Media, Persona, Theme } from "~/payload/payload-types";
import { populated } from "~/utils/tools";
import ErrorPage from "~/components/ui/ErrorPage/ErrorPage";

type Props =
	| { isNotFound: true }
	| { isNotFound?: false; kind: "guide"; guide: AugmentedPracticalGuide }
	| { isNotFound?: false; kind: "page"; page: AugmentedPage }
	| {
			isNotFound?: false;
			kind: "course";
			course: AugmentedCourse;
			catalogueTitle: string;
	  };

export default function DraftPage(props: Props) {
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

	if (props.kind === "guide") {
		const { guide } = props;
		return (
			<>
				<Head>
					<title>{guide.title} (brouillon) - Maison de l'autisme</title>
					<meta name="robots" content="noindex" />
				</Head>
				<div className={fr.cx("fr-container")}>
					<Breadcrumb
						currentPageLabel={guide.title}
						homeLinkProps={{ href: "/" }}
						segments={[
							{
								label: "Fiches Pratiques",
								linkProps: { href: "/fiches-pratiques" },
							},
						]}
					/>
					<PageContent>
						<PracticalGuidesDisplay guide={guide} />
					</PageContent>
				</div>
			</>
		);
	}

	if (props.kind === "course") {
		const { course, catalogueTitle } = props;
		return (
			<>
				<Head>
					<title>{course.title} (brouillon) - Maison de l'autisme</title>
					<meta name="robots" content="noindex" />
				</Head>
				<CourseDisplay course={course} catalogueTitle={catalogueTitle} />
			</>
		);
	}

	return <PageView page={props.page} draft />;
}

async function getAuthenticatedPayloadUser(
	ctx: Parameters<GetServerSideProps>[0],
) {
	const payload = await getPayload({ config: payloadConfig });
	const headers = new Headers();
	for (const [key, value] of Object.entries(ctx.req.headers)) {
		if (typeof value === "string") headers.set(key, value);
		else if (Array.isArray(value)) headers.set(key, value.join(", "));
	}
	const { user } = await payload.auth({ headers });
	return { payload, user };
}

export const getServerSideProps: GetServerSideProps<Props> = async (ctx) => {
	const slug = ctx.params?.slug;
	const collection = ctx.query?.collection;

	if (typeof slug !== "string") {
		ctx.res.statusCode = 404;
		return { props: { isNotFound: true } };
	}

	const { payload, user } = await getAuthenticatedPayloadUser(ctx);

	const role = (user as { role?: string } | null)?.role;
	const canPreview =
		role === "admin" ||
		role === "editor" ||
		(role === "courses-team" && collection === "courses");
	if (!canPreview) {
		ctx.res.statusCode = 404;
		return { props: { isNotFound: true } };
	}

	if (collection === "pages") {
		try {
			const result = await payload.find({
				collection: "pages",
				limit: 1,
				depth: 2,
				draft: true,
				where: { slug: { equals: slug } },
			});

			const page = result.docs[0];
			if (!page) {
				ctx.res.statusCode = 404;
				return { props: { isNotFound: true } };
			}

			const metaImage = page.meta?.image;

			return {
				props: {
					kind: "page",
					page: {
						...page,
						imageBanner:
							typeof page.imageBanner === "object" && page.imageBanner !== null
								? (page.imageBanner as Media)
								: null,
						meta: {
							...page.meta,
							image:
								typeof metaImage === "object" && metaImage !== null
									? (metaImage as Media)
									: null,
						},
					} as AugmentedPage,
				},
			};
		} catch {
			ctx.res.statusCode = 404;
			return { props: { isNotFound: true } };
		}
	}

	if (collection === "courses") {
		try {
			const result = await payload.find({
				collection: "courses",
				limit: 1,
				depth: 2,
				draft: true,
				where: { slug: { equals: slug } },
			});

			const course = result.docs[0];
			if (!course) {
				ctx.res.statusCode = 404;
				return { props: { isNotFound: true } };
			}

			const [[withSummary], catalogueTitle] = await Promise.all([
				withCommissionSummaries(payload, [course]),
				getCatalogueTitle(payload),
			]);

			return {
				props: {
					kind: "course",
					catalogueTitle,
					course: {
						...withSummary,
						conditions: populated<Condition>(course.conditions),
						persona: populated<Persona>(course.persona),
						themes: populated<Theme>(course.themes),
					} as AugmentedCourse,
				},
			};
		} catch {
			ctx.res.statusCode = 404;
			return { props: { isNotFound: true } };
		}
	}

	// Default: practical-guides
	try {
		const result = await payload.find({
			collection: "practical-guides",
			limit: 1,
			depth: 2,
			draft: true,
			joins: false,
			where: { slug: { equals: slug } },
		});

		const guide = result.docs[0];
		if (!guide || !guide["practical-guides"] || !guide.courses) {
			ctx.res.statusCode = 404;
			return { props: { isNotFound: true } };
		}

		const { relatedPracticalGuides: _, ...guideWithoutJoin } = guide;
		const augmented = {
			...guideWithoutJoin,
			themes: await resolveRelations(guide.themes, "themes"),
			courses: await withCommissionSummaries(
				payload,
				onlyPublished(await resolveRelations(guide.courses, "courses")),
			),
			"practical-guides": await resolveRelations(
				guide["practical-guides"],
				"practical-guides",
			),
		} as AugmentedPracticalGuide;

		return { props: { kind: "guide", guide: augmented } };
	} catch {
		ctx.res.statusCode = 404;
		return { props: { isNotFound: true } };
	}
};
