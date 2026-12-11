import { TRPCError } from "@trpc/server";
import Head from "next/head";
import type { GetServerSideProps } from "next";
import { getPayload } from "payload";
import payloadConfig from "~/payload/payload.config";
import { getCatalogueTitle } from "~/server/coursesCatalogue";
import { createCaller } from "~/server/api/root";
import { createTRPCContext } from "~/server/api/trpc";
import { legacyRedirect } from "~/server/redirects";
import type { AugmentedCourse } from "~/server/api/routers/courses";
import type { Media } from "~/payload/payload-types";
import SeoMeta from "~/components/ui/SeoMeta";
import CourseDisplay from "~/components/Courses/CourseDisplay";
import ErrorPage from "~/components/ui/ErrorPage/ErrorPage";

type Props =
	| { isNotFound: true }
	| {
			isNotFound?: false;
			course: AugmentedCourse;
			catalogueTitle: string;
	  };

export default function CoursePage(props: Props) {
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

	const { course, catalogueTitle } = props;

	const metaImageRef = course.meta?.image;
	const metaImageObj =
		metaImageRef && typeof metaImageRef === "object"
			? (metaImageRef as Media)
			: undefined;

	const metaTitle = course.meta?.title?.trim() || course.title;
	const metaDescription =
		course.meta?.description?.trim() || course.description?.trim();
	const metaImage =
		metaImageObj?.url ||
		course.imageBanner?.url ||
		course.image?.url ||
		undefined;

	return (
		<>
			<SeoMeta
				title={metaTitle}
				description={metaDescription}
				image={metaImage}
				type="article"
				pathname={`/formations/${course.slug}`}
			/>
			<CourseDisplay course={course} catalogueTitle={catalogueTitle} />
		</>
	);
}

export const getServerSideProps: GetServerSideProps<Props> = async (ctx) => {
	const slug = ctx.params?.slug as string | undefined;

	if (!slug) {
		ctx.res.statusCode = 404;
		return { props: { isNotFound: true } };
	}

	const caller = createCaller(await createTRPCContext());
	const payload = await getPayload({ config: payloadConfig });

	try {
		const [course, catalogueTitle] = await Promise.all([
			caller.course.getBySlug({ slug }),
			getCatalogueTitle(payload),
		]);

		return { props: { course, catalogueTitle } };
	} catch (error) {
		if (error instanceof TRPCError && error.code === "NOT_FOUND") {
			const redirect = await legacyRedirect(ctx.resolvedUrl);
			if (redirect) return redirect;

			ctx.res.statusCode = 404;
			return { props: { isNotFound: true } };
		}

		throw error;
	}
};
