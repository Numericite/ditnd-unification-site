import type { Where } from "payload";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { sql } from "@payloadcms/db-postgres";
import type {
	Condition,
	Course,
	Media,
	Persona,
	Theme,
} from "~/payload/payload-types";
import { createTRPCRouter, publicProcedure } from "~/server/api/trpc";
import { generateEmbedding } from "~/payload/services/embedding";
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
import { isCourseDuration, isCourseFormat } from "~/utils/courses";
import {
	type CommissionSummary,
	commissionOf,
	findCommissions,
} from "./commissions";

export interface AugmentedCourse extends Course {
	commissionSummary?: CommissionSummary | null;
	themes: Theme[];
	persona: Persona[];
	conditions: Condition[];
	image: Media | undefined;
	imageBanner: Media | undefined;
}

export const courseRouter = createTRPCRouter({
	getBySlug: publicProcedure
		.input(z.object({ slug: z.string() }))
		.query(async ({ input, ctx }): Promise<AugmentedCourse> => {
			const result = await ctx.payload.find({
				collection: "courses",
				depth: 2,
				limit: 1,
				where: {
					slug: { equals: input.slug },
					_status: { equals: "published" },
				},
			});

			const course = result.docs[0];
			if (!course) {
				throw new TRPCError({
					code: "NOT_FOUND",
					message: `No course found for slug: ${input.slug}`,
				});
			}

			const commissions = await findCommissions(ctx.payload);
			return {
				...course,
				commissionSummary: commissionOf(course.commission, commissions),
			} as AugmentedCourse;
		}),

	getByFilters: publicProcedure
		.input(
			z.object({
				conditions: z.array(z.string()),
				themes: z.array(z.string()),
				personas: z.array(z.string()),
				formats: z.array(z.string()),
				durations: z.array(z.string()),
				commissions: z.array(z.string()).default([]),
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
			async ({ input, ctx }): Promise<PaginatedResult<AugmentedCourse>> => {
				const whereConditions: Where[] = [{ _status: { equals: "published" } }];

				const {
					conditions,
					themes,
					personas,
					formats,
					durations,
					commissions,
					text,
					page,
					limit,
				} = input;

				if (conditions?.length) {
					if (isAllConditionsSelected(conditions)) {
						const ids = await findDocsWithAllConditions(ctx.payload, "courses");
						if (!ids.length) return emptyPage<AugmentedCourse>(page, limit);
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

				// Format et durée sont des colonnes enum : une valeur inconnue venue
				// de l'URL ferait échouer la requête SQL. On l'écarte, et sans valeur
				// valide on renvoie zéro résultat, comme pour un slug inconnu.
				if (formats?.length) {
					const validFormats = formats.filter(isCourseFormat);
					if (!validFormats.length)
						return emptyPage<AugmentedCourse>(page, limit);
					whereConditions.push({
						format: { in: validFormats },
					});
				}

				if (durations?.length) {
					const validDurations = durations.filter(isCourseDuration);
					if (!validDurations.length)
						return emptyPage<AugmentedCourse>(page, limit);
					whereConditions.push({
						duration: { in: validDurations },
					});
				}

				if (commissions?.length) {
					whereConditions.push({
						"commission.slug": { in: commissions },
					});
				}

				const allCommissions = await findCommissions(ctx.payload);
				const withCommission = (docs: Pick<Course, "commission">[]) =>
					docs.map((doc) => ({
						...doc,
						commissionSummary: commissionOf(doc.commission, allCommissions),
					})) as AugmentedCourse[];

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
						FROM courses_search_vectors
						WHERE doc_id IN (SELECT id::text FROM courses WHERE _status = 'published')
						ORDER BY embedding <=> ${JSON.stringify(queryEmbedding)}::vector
						LIMIT ${VECTOR_SEARCH_CAP}
					`);
						matchingIds = (vectorResults.rows as { doc_id: string }[])
							.map((row) => parseInt(row.doc_id, 10))
							.filter((id) => !Number.isNaN(id));
					} catch (err) {
						console.warn(
							"[VectorSearch] Course semantic search failed, falling back to keyword search:",
							err,
						);
					}

					// 2. Fallback to keyword search if vector search returned nothing
					if (matchingIds.length === 0) {
						const keywordResult = await ctx.payload.find({
							collection: "courses",
							limit: VECTOR_SEARCH_CAP,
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
						matchingIds = keywordResult.docs.map((doc) => doc.id);
					}

					if (matchingIds.length === 0) {
						return emptyPage<AugmentedCourse>(page, limit);
					}

					whereConditions.push({
						id: { in: matchingIds.map(String) },
					});

					// Text path: paginate in-memory on the similarity-ordered list.
					// Total is capped at VECTOR_SEARCH_CAP by design — an accepted tradeoff of vector search.
					const result = await ctx.payload.find({
						collection: "courses",
						depth: 1,
						limit: VECTOR_SEARCH_CAP,
						select: {
							updatedAt: false,
							createdAt: false,
						},
						where: { and: whereConditions },
					});

					const orderMap = new Map(matchingIds.map((id, index) => [id, index]));
					result.docs.sort((a, b) => {
						const posA = orderMap.get(Number(a.id)) ?? Number.MAX_SAFE_INTEGER;
						const posB = orderMap.get(Number(b.id)) ?? Number.MAX_SAFE_INTEGER;
						return posA - posB;
					});

					const total = result.docs.length;
					const offset = (page - 1) * limit;
					const items = withCommission(
						result.docs.slice(offset, offset + limit),
					);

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
					collection: "courses",
					depth: 1,
					page,
					limit,
					select: {
						updatedAt: false,
						createdAt: false,
					},
					where: { and: whereConditions },
				});

				return {
					items: withCommission(result.docs),
					total: result.totalDocs,
					pageCount: result.totalPages,
					page: result.page ?? page,
					limit: result.limit,
				};
			},
		),
});
