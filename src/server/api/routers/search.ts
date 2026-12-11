import { z } from "zod";
import { sql } from "@payloadcms/db-postgres";
import { createTRPCRouter, publicProcedure } from "~/server/api/trpc";
import { generateEmbedding } from "~/payload/services/embedding";
import type { AugmentedPracticalGuide } from "./practical-guides";
import type { AugmentedCourse } from "./courses";
import type { Glossary } from "~/payload/payload-types";
import { practicalGuideCardSelect } from "~/payload/collections/PracticalGuides";
import { findPublishedPageCards, type PageCard } from "./pages";
import { withCommissionSummaries } from "./commissions";

// The site has only a handful of pages: without a cap, the top 30 would list
// them all for any query. Calibrated on bge-m3: related pages sit around
// 0.45-0.55 in cosine distance, unrelated ones from 0.58 up.
const PAGE_MAX_DISTANCE = 0.55;

export type GlossaryMatch = Pick<
	Glossary,
	"id" | "name" | "description" | "link"
>;

export type GlobalSearchResult = {
	guides: AugmentedPracticalGuide[];
	courses: AugmentedCourse[];
	pages: PageCard[];
	glossary: GlossaryMatch | null;
};

function normalizeGlossaryKey(text: string): string {
	return text
		.normalize("NFD")
		.replace(/\p{Diacritic}/gu, "")
		.replace(/[^a-z0-9]/gi, "")
		.toLowerCase();
}

export const searchRouter = createTRPCRouter({
	global: publicProcedure
		.input(
			z.object({
				text: z.string().min(1),
			}),
		)
		.query(async ({ input, ctx }): Promise<GlobalSearchResult> => {
			const trimmedText = input.text.trim();

			if (!trimmedText) {
				return { guides: [], courses: [], pages: [], glossary: null };
			}

			const glossaryKey = normalizeGlossaryKey(trimmedText);
			const glossaryMatchPromise: Promise<GlossaryMatch | null> =
				glossaryKey.length > 0
					? ctx.payload
							.find({
								collection: "glossary",
								limit: 1000,
							})
							.then(({ docs }) => {
								const match = docs.find(
									(d) => normalizeGlossaryKey(d.name) === glossaryKey,
								);
								return match
									? {
											id: match.id,
											name: match.name,
											description: match.description,
											link: match.link ?? null,
										}
									: null;
							})
							.catch((err) => {
								console.warn("[GlobalSearch] Glossary lookup failed:", err);
								return null;
							})
					: Promise.resolve(null);

			let guideIds: number[] = [];
			let courseIds: number[] = [];
			let pageIds: number[] = [];

			// Generate embedding once for all searches
			try {
				const queryEmbedding = await generateEmbedding(trimmedText);
				const embeddingJson = JSON.stringify(queryEmbedding);

				// Query all vector tables in parallel
				// eslint-disable-next-line @typescript-eslint/no-explicit-any
				const drizzle = (ctx.payload.db as any).drizzle;

				const [guideVectorResults, courseVectorResults, pageVectorResults] =
					await Promise.all([
						drizzle.execute(sql`
            SELECT doc_id
            FROM practical_guide_search_vectors
            WHERE doc_id IN (SELECT id::text FROM practical_guides WHERE _status = 'published')
            ORDER BY embedding <=> ${embeddingJson}::vector
            LIMIT 30
          `),
						drizzle.execute(sql`
            SELECT doc_id
            FROM courses_search_vectors
            WHERE doc_id IN (SELECT id::text FROM courses WHERE _status = 'published')
            ORDER BY embedding <=> ${embeddingJson}::vector
            LIMIT 30
          `),
						drizzle.execute(sql`
            SELECT doc_id
            FROM pages_search_vectors
            WHERE doc_id IN (SELECT id::text FROM pages WHERE _status = 'published')
              AND embedding <=> ${embeddingJson}::vector <= ${PAGE_MAX_DISTANCE}
            ORDER BY embedding <=> ${embeddingJson}::vector
            LIMIT 30
          `),
					]);

				guideIds = (guideVectorResults.rows as { doc_id: string }[])
					.map((row) => parseInt(row.doc_id, 10))
					.filter((id) => !Number.isNaN(id));

				courseIds = (courseVectorResults.rows as { doc_id: string }[])
					.map((row) => parseInt(row.doc_id, 10))
					.filter((id) => !Number.isNaN(id));

				pageIds = (pageVectorResults.rows as { doc_id: string }[])
					.map((row) => parseInt(row.doc_id, 10))
					.filter((id) => !Number.isNaN(id));
			} catch (err) {
				console.warn(
					"[GlobalSearch] Semantic search failed, falling back to keyword search:",
					err,
				);
			}

			// Fallback to keyword search if vector search returned nothing
			if (guideIds.length === 0) {
				const searchResults = await ctx.payload.find({
					collection: "search-results" as any,
					limit: 0,
					where: {
						or: [
							{ title: { contains: trimmedText } },
							{ description: { contains: trimmedText } },
							{ contentText: { contains: trimmedText } },
							{ conditionNames: { contains: trimmedText } },
							{ themeNames: { contains: trimmedText } },
							{ personaNames: { contains: trimmedText } },
						],
					},
				});
				guideIds = (searchResults.docs as Record<string, any>[])
					.map((doc) => {
						const ref = doc.doc;
						if (!ref) return null;
						return typeof ref.value === "number"
							? ref.value
							: typeof ref.value === "object" && ref.value !== null
								? (ref.value as { id: number }).id
								: null;
					})
					.filter((id): id is number => id !== null);
			}

			if (courseIds.length === 0) {
				const keywordResult = await ctx.payload.find({
					collection: "courses",
					limit: 0,
					where: {
						_status: { equals: "published" },
						or: [
							{ title: { contains: trimmedText } },
							{ description: { contains: trimmedText } },
							{ "conditions.acronym": { contains: trimmedText } },
							{ "persona.name": { contains: trimmedText } },
						],
					},
				});
				courseIds = keywordResult.docs.map((doc) => doc.id);
			}

			if (pageIds.length === 0) {
				const keywordResult = await ctx.payload.find({
					collection: "pages",
					limit: 0,
					depth: 0,
					draft: false,
					select: { slug: true },
					where: {
						_status: { equals: "published" },
						or: [
							{ title: { contains: trimmedText } },
							{ "meta.description": { contains: trimmedText } },
						],
					},
				});
				pageIds = keywordResult.docs.map((doc) => doc.id);
			}

			// Fetch actual documents in parallel
			const [guidesResult, coursesResult, pages] = await Promise.all([
				guideIds.length > 0
					? ctx.payload.find({
							collection: "practical-guides",
							depth: 1,
							limit: 0,
							draft: false,
							select: practicalGuideCardSelect,
							where: {
								id: { in: guideIds.map(String) },
								_status: { equals: "published" },
							},
						})
					: Promise.resolve({ docs: [] }),
				courseIds.length > 0
					? ctx.payload.find({
							collection: "courses",
							depth: 1,
							limit: 0,
							select: {
								updatedAt: false,
								createdAt: false,
							},
							where: {
								id: { in: courseIds.map(String) },
								_status: { equals: "published" },
							},
						})
					: Promise.resolve({ docs: [] }),
				findPublishedPageCards(ctx.payload, pageIds),
			]);

			// Preserve vector similarity order
			const guideOrderMap = new Map(guideIds.map((id, i) => [id, i]));
			const courseOrderMap = new Map(courseIds.map((id, i) => [id, i]));

			const sortedGuides = [...guidesResult.docs].sort((a, b) => {
				const posA = guideOrderMap.get(Number(a.id)) ?? Number.MAX_SAFE_INTEGER;
				const posB = guideOrderMap.get(Number(b.id)) ?? Number.MAX_SAFE_INTEGER;
				return posA - posB;
			});

			const sortedCourses = [...coursesResult.docs].sort((a, b) => {
				const posA =
					courseOrderMap.get(Number(a.id)) ?? Number.MAX_SAFE_INTEGER;
				const posB =
					courseOrderMap.get(Number(b.id)) ?? Number.MAX_SAFE_INTEGER;
				return posA - posB;
			});

			const glossary = await glossaryMatchPromise;

			return {
				guides: sortedGuides as AugmentedPracticalGuide[],
				courses: (await withCommissionSummaries(
					ctx.payload,
					sortedCourses,
				)) as AugmentedCourse[],
				pages,
				glossary,
			};
		}),
});
