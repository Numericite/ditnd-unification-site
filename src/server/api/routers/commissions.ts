import type { Payload } from "payload";
import type { Commission } from "~/payload/payload-types";
import { createTRPCRouter, publicProcedure } from "~/server/api/trpc";
import { REFERENCE_POPULATE } from "~/utils/links";
import { resolveLink } from "~/utils/menu";

export type CommissionSummary = Pick<
	Commission,
	"id" | "slug" | "title" | "badgeLabel" | "description" | "color"
> & {
	href: string | null;
	external: boolean;
};

export const findCommissions = async (
	payload: Payload,
): Promise<CommissionSummary[]> => {
	const result = await payload.find({
		collection: "commissions",
		depth: 2,
		pagination: false,
		sort: "_order",
		select: {
			slug: true,
			title: true,
			badgeLabel: true,
			description: true,
			color: true,
			showLink: true,
			link: true,
		},
		populate: REFERENCE_POPULATE,
	});

	return result.docs.map(
		({ id, slug, title, badgeLabel, description, color, showLink, link }) => {
			const target = showLink ? resolveLink(title, link) : null;
			return {
				id,
				slug,
				title,
				badgeLabel: badgeLabel || title,
				description,
				color,
				href: target?.href ?? null,
				external: target?.external ?? false,
			};
		},
	);
};

export const commissionOf = (
	commission: number | Commission | null | undefined,
	commissions: CommissionSummary[],
): CommissionSummary | null => {
	const id = typeof commission === "object" ? commission?.id : commission;
	return commissions.find((item) => item.id === id) ?? null;
};

export const withCommissionSummaries = async <
	T extends { commission?: number | Commission | null },
>(
	payload: Payload,
	courses: T[],
): Promise<(T & { commissionSummary: CommissionSummary | null })[]> => {
	const commissions = courses.some((course) => course.commission)
		? await findCommissions(payload)
		: [];
	return courses.map((course) => ({
		...course,
		commissionSummary: commissionOf(course.commission, commissions),
	}));
};

export const commissionRouter = createTRPCRouter({
	all: publicProcedure.query(({ ctx }) => findCommissions(ctx.payload)),
});
