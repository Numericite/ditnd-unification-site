import type { PostgresAdapter } from "@payloadcms/db-postgres";
import type { PayloadRequest } from "payload";
import { pgTable, text, vector } from "@payloadcms/db-postgres/drizzle/pg-core";

export const isAdmin = ({ req }: { req: PayloadRequest }) => {
	const user = req.user;

	if (!user) return false;

	return user.role === "admin";
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const isCoursesTeam = (user: any): boolean =>
	user?.role === "courses-team";

// Used as `admin.hidden`; Payload narrows `user` differently for collections
// (ClientUser, never null) vs globals (User | null), so we accept either.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const hideForNonAdmin = ({ user }: { user: any }): boolean =>
	user?.role !== "admin";

export const addPracticalGuidesTable: PostgresAdapter["beforeSchemaInit"][number] =
	({ schema }) => {
		return {
			...schema,
			tables: {
				...schema.tables,
				practical_guide_search_vectors: pgTable(
					"practical_guide_search_vectors",
					{
						doc_id: text("doc_id").primaryKey(),
						text: text("text").notNull(),
					},
				),
			},
		};
	};

export const addPracticalGuidesTableVector: PostgresAdapter["afterSchemaInit"][number] =
	({ schema, extendTable }) => {
		const practicalGuideVectorsTable =
			schema.tables.practical_guide_search_vectors;

		if (!practicalGuideVectorsTable) return schema;

		extendTable({
			table: practicalGuideVectorsTable,
			columns: {
				embedding: vector("embedding", { dimensions: 1024 }).notNull(),
			},
		});

		return schema;
	};

export const addCoursesTable: PostgresAdapter["beforeSchemaInit"][number] = ({
	schema,
}) => {
	return {
		...schema,
		tables: {
			...schema.tables,
			courses_search_vectors: pgTable("courses_search_vectors", {
				doc_id: text("doc_id").primaryKey(),
				text: text("text").notNull(),
			}),
		},
	};
};

export const addCoursesTableVector: PostgresAdapter["afterSchemaInit"][number] =
	({ schema, extendTable }) => {
		const coursesVectorsTable = schema.tables.courses_search_vectors;

		if (!coursesVectorsTable) return schema;

		extendTable({
			table: coursesVectorsTable,
			columns: {
				embedding: vector("embedding", { dimensions: 1024 }).notNull(),
			},
		});

		return schema;
	};

export const addPagesTable: PostgresAdapter["beforeSchemaInit"][number] = ({
	schema,
}) => {
	return {
		...schema,
		tables: {
			...schema.tables,
			pages_search_vectors: pgTable("pages_search_vectors", {
				doc_id: text("doc_id").primaryKey(),
				text: text("text").notNull(),
			}),
		},
	};
};

export const addPagesTableVector: PostgresAdapter["afterSchemaInit"][number] =
	({ schema, extendTable }) => {
		const pagesVectorsTable = schema.tables.pages_search_vectors;

		if (!pagesVectorsTable) return schema;

		extendTable({
			table: pagesVectorsTable,
			columns: {
				embedding: vector("embedding", { dimensions: 1024 }).notNull(),
			},
		});

		return schema;
	};
