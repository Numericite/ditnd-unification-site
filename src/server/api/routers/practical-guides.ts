import { z } from "zod";
import { sql } from "@payloadcms/db-postgres";

import {
	createTRPCRouter,
	fetchOrReturnRealValue,
	publicProcedure,
	onlyPublished,
	resolveRelations,
} from "~/server/api/trpc";
import type { Where } from "payload";
import { generateEmbedding } from "~/payload/services/embedding";
import type {
	Condition,
	Media,
	PracticalGuide,
	PracticalGuideView,
	Theme,
} from "~/payload/payload-types";
import type { AugmentedCourse } from "./courses";
import {
	DEFAULT_PAGE_SIZE,
	MAX_PAGE_SIZE,
	VECTOR_SEARCH_CAP,
	emptyPage,
	type PaginatedResult,
} from "~/utils/pagination";
import {
	isAllConditionsSelected,
	withoutAllConditions,
} from "~/utils/conditions-filter";
import { findDocsWithAllConditions } from "~/server/api/all-conditions";
import { practicalGuideCardSelect } from "~/payload/collections/PracticalGuides";
import { withCommissionSummaries } from "./commissions";

export interface AugmentedPracticalGuide extends PracticalGuide {
	themes: Theme[];
	conditions?: Condition[] | undefined;
	"practical-guides": AugmentedPracticalGuide[];
	courses: AugmentedCourse[];
	image: Media | undefined;
	imageBanner: Media | undefined;
	_status: "draft" | "published";
}

export interface AugmentedPracticalGuideViews extends PracticalGuideView {
	guide: AugmentedPracticalGuide;
}

export const isPublishedGuide = (guide: PracticalGuide) =>
	guide._status === "published";

export const practicalGuidesRouter = createTRPCRouter({
	getBySlug: publicProcedure
		.input(z.object({ slug: z.string() }))
		.query(async ({ input, ctx }) => {
			const result = await ctx.payload.find({
				collection: "practical-guides",
				limit: 0,
				depth: 2,
				draft: false,
				joins: false,
				where: {
					slug: {
						equals: input.slug,
					},
					_status: { equals: "published" },
				},
			});

			const guide = result.docs[0];
			if (!guide)
				throw new Error("No guides found on practicalGuidesRouter - getBySlug");

			const sanitizedResult = (await Promise.all(
				result.docs.map(async (guide) => {
					if (!guide["practical-guides"] || !guide.courses) {
						throw new Error(
							"No guides found on practicalGuidesRouter - getBySlug",
						);
					}
					const { relatedPracticalGuides: _, ...guideWithoutJoin } = guide;
					return {
						...guideWithoutJoin,
						themes: await resolveRelations(guide.themes, "themes"),
						courses: await withCommissionSummaries(
							ctx.payload,
							onlyPublished(await resolveRelations(guide.courses, "courses")),
						),
						"practical-guides": (
							await resolveRelations(
								guide["practical-guides"],
								"practical-guides",
							)
						).filter(isPublishedGuide),
					};
				}),
			)) as AugmentedPracticalGuide[];

			return sanitizedResult[0];
		}),

	getByViews: publicProcedure.query(async ({ ctx }) => {
		const result = await ctx.payload.find({
			collection: "practical-guide-views",
			limit: 6,
			depth: 2,
			sort: "-viewCount",
			draft: false,
			where: {
				"guide._status": { equals: "published" },
			},
		});

		const sanitizedResult = await Promise.all(
			result.docs.map(async (view) => {
				const guide = await fetchOrReturnRealValue(
					view.guide,
					"practical-guides",
				);
				return {
					...guide,
					viewCount: view.viewCount,
					themes: await resolveRelations(guide.themes ?? [], "themes"),
					courses: onlyPublished(
						await resolveRelations(guide.courses ?? [], "courses"),
					),
					"practical-guides": (
						await resolveRelations(
							guide["practical-guides"] ?? [],
							"practical-guides",
						)
					).filter(isPublishedGuide),
				} as AugmentedPracticalGuide;
			}),
		);

		return sanitizedResult;
	}),

	getByFilters: publicProcedure
		.input(
			z.object({
				conditions: z.array(z.string()),
				themes: z.array(z.string()),
				personas: z.array(z.string()),
				text: z.string(),
				page: z.number().int().min(1).default(1),
				limit: z
					.number()
					.int()
					.min(1)
					.max(MAX_PAGE_SIZE)
					.default(DEFAULT_PAGE_SIZE),
			}),
		)
		.query(
			async ({
				input,
				ctx,
			}): Promise<PaginatedResult<AugmentedPracticalGuide>> => {
				const whereConditions: Where[] = [];

				const { conditions, themes, personas, text, page, limit } = input;

				if (conditions?.length) {
					if (isAllConditionsSelected(conditions)) {
						const ids = await findDocsWithAllConditions(
							ctx.payload,
							"practical-guides",
						);
						if (!ids.length)
							return emptyPage<AugmentedPracticalGuide>(page, limit);
						whereConditions.push({ id: { in: ids.map(String) } });
					}

					const selectedConditions = withoutAllConditions(conditions);
					if (selectedConditions.length) {
						whereConditions.push({
							"conditions.slug": { in: selectedConditions },
						});
					}
				}

				if (themes?.length) {
					whereConditions.push({
						"themes.slug": { in: themes },
					});
				}

				if (personas?.length) {
					whereConditions.push({
						"persona.slug": { in: personas },
					});
				}

				const trimmedText = text?.trim();
				let matchingIds: number[] = [];

				if (trimmedText) {
					// 1. Try pgvector semantic similarity search
					try {
						const queryEmbedding = await generateEmbedding(trimmedText);
						// eslint-disable-next-line @typescript-eslint/no-explicit-any
						const vectorResults = await (
							ctx.payload.db as any
						).drizzle.execute(sql`
            SELECT doc_id
            FROM practical_guide_search_vectors
            WHERE doc_id IN (SELECT id::text FROM practical_guides WHERE _status = 'published')
            ORDER BY embedding <=> ${JSON.stringify(queryEmbedding)}::vector
            LIMIT ${VECTOR_SEARCH_CAP}
          `);
						matchingIds = (vectorResults.rows as { doc_id: string }[])
							.map((row) => parseInt(row.doc_id, 10))
							.filter((id) => !Number.isNaN(id));
					} catch (err) {
						console.warn(
							"[VectorSearch] Semantic search failed, falling back to keyword search:",
							err,
						);
					}

					// 2. Fallback to keyword search if vector search returned nothing
					if (matchingIds.length === 0) {
						const searchResults = await ctx.payload.find({
							collection: "search-results" as any,
							limit: VECTOR_SEARCH_CAP,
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
						matchingIds = (searchResults.docs as Record<string, any>[])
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

					if (matchingIds.length === 0) {
						return emptyPage<AugmentedPracticalGuide>(page, limit);
					}

					whereConditions.push({
						id: { in: matchingIds.map(String) },
					});

					// Text path: paginate in-memory on the similarity-ordered list.
					// Total is capped at VECTOR_SEARCH_CAP by design — an accepted tradeoff of vector search.
					const result = await ctx.payload.find({
						collection: "practical-guides",
						depth: 1,
						limit: VECTOR_SEARCH_CAP,
						draft: false,
						select: practicalGuideCardSelect,
						where: {
							and: [...whereConditions, { _status: { equals: "published" } }],
						},
					});

					const orderMap = new Map(matchingIds.map((id, index) => [id, index]));
					result.docs.sort((a, b) => {
						const posA = orderMap.get(Number(a.id)) ?? Number.MAX_SAFE_INTEGER;
						const posB = orderMap.get(Number(b.id)) ?? Number.MAX_SAFE_INTEGER;
						return posA - posB;
					});

					const total = result.docs.length;
					const offset = (page - 1) * limit;
					const items = result.docs.slice(
						offset,
						offset + limit,
					) as AugmentedPracticalGuide[];

					return {
						items,
						total,
						pageCount: Math.ceil(total / limit),
						page,
						limit,
					};
				}

				// No text: use Payload's native pagination (efficient SQL LIMIT/OFFSET).
				const result = await ctx.payload.find({
					collection: "practical-guides",
					depth: 1,
					page,
					limit,
					draft: false,
					select: practicalGuideCardSelect,
					where: {
						and: [...whereConditions, { _status: { equals: "published" } }],
					},
				});

				return {
					items: result.docs as AugmentedPracticalGuide[],
					total: result.totalDocs,
					pageCount: result.totalPages,
					page: result.page ?? page,
					limit: result.limit,
				};
			},
		),
	incrementView: publicProcedure
		.input(z.object({ guideId: z.number() }))
		.mutation(async ({ input, ctx }) => {
			const guide = await ctx.payload.find({
				collection: "practical-guide-views",
				where: {
					guide: {
						equals: input.guideId,
					},
				},
				limit: 1,
			});

			if (!guide.docs.length || !guide.docs[0]) {
				try {
					await ctx.payload.create({
						collection: "practical-guide-views",
						data: {
							guide: input.guideId,
							viewCount: 1,
						},
					});
				} catch (err) {
					const existing = await ctx.payload.find({
						collection: "practical-guide-views",
						where: { guide: { equals: input.guideId } },
						limit: 1,
					});
					if (!existing.docs[0]) throw err;
					await ctx.payload.update({
						collection: "practical-guide-views",
						id: existing.docs[0].id,
						data: { viewCount: existing.docs[0].viewCount + 1 },
					});
				}
			} else {
				await ctx.payload.update({
					collection: "practical-guide-views",
					id: guide.docs[0].id,
					data: {
						viewCount: guide.docs[0].viewCount + 1,
					},
				});
			}

			return { success: true };
		}),
});
