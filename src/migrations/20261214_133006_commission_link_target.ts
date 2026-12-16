import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  // Colonnes d'une version intermédiaire de la branche, présentes si elle a été déployée.
  await db.execute(sql`
   ALTER TABLE "commissions" DROP COLUMN IF EXISTS "link_type";
  ALTER TABLE "commissions" DROP COLUMN IF EXISTS "url";
  DROP TYPE IF EXISTS "public"."enum_commissions_link_type";`)
  await db.execute(sql`
   CREATE TYPE "public"."enum_commissions_link_type" AS ENUM('reference', 'internal', 'external');
  CREATE TABLE IF NOT EXISTS "commissions_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"pages_id" integer
  );

  ALTER TABLE "commissions" ADD COLUMN IF NOT EXISTS "show_link" boolean DEFAULT false;
  ALTER TABLE "commissions" ADD COLUMN IF NOT EXISTS "link_type" "enum_commissions_link_type" DEFAULT 'reference';
  ALTER TABLE "commissions" ADD COLUMN IF NOT EXISTS "link_internal_url" varchar;
  ALTER TABLE "commissions" ADD COLUMN IF NOT EXISTS "link_external_url" varchar;
  ALTER TABLE "commissions_rels" ADD CONSTRAINT "commissions_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."commissions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "commissions_rels" ADD CONSTRAINT "commissions_rels_pages_fk" FOREIGN KEY ("pages_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX IF NOT EXISTS "commissions_rels_order_idx" ON "commissions_rels" USING btree ("order");
  CREATE INDEX IF NOT EXISTS "commissions_rels_parent_idx" ON "commissions_rels" USING btree ("parent_id");
  CREATE INDEX IF NOT EXISTS "commissions_rels_path_idx" ON "commissions_rels" USING btree ("path");
  CREATE INDEX IF NOT EXISTS "commissions_rels_pages_id_idx" ON "commissions_rels" USING btree ("pages_id");`)
  await db.execute(sql`
   INSERT INTO "commissions_rels" ("parent_id", "path", "pages_id")
  SELECT "id", 'link.reference', "page_id" FROM "commissions" WHERE "page_id" IS NOT NULL;
  UPDATE "commissions" SET "show_link" = true WHERE "page_id" IS NOT NULL;`)
  await db.execute(sql`
   ALTER TABLE "commissions" DROP CONSTRAINT IF EXISTS "commissions_page_id_pages_id_fk";
  DROP INDEX IF EXISTS "commissions_page_idx";
  ALTER TABLE "commissions" DROP COLUMN IF EXISTS "page_id";`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "commissions" ADD COLUMN IF NOT EXISTS "page_id" integer;
  ALTER TABLE "commissions" ADD CONSTRAINT "commissions_page_id_pages_id_fk" FOREIGN KEY ("page_id") REFERENCES "public"."pages"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX IF NOT EXISTS "commissions_page_idx" ON "commissions" USING btree ("page_id");`)
  await db.execute(sql`
   UPDATE "commissions" c SET "page_id" = r."pages_id"
  FROM "commissions_rels" r
  WHERE r."parent_id" = c."id" AND r."path" = 'link.reference' AND c."show_link" AND c."link_type" = 'reference';`)
  await db.execute(sql`
   DROP TABLE IF EXISTS "commissions_rels" CASCADE;
  ALTER TABLE "commissions" DROP COLUMN IF EXISTS "show_link";
  ALTER TABLE "commissions" DROP COLUMN IF EXISTS "link_type";
  ALTER TABLE "commissions" DROP COLUMN IF EXISTS "link_internal_url";
  ALTER TABLE "commissions" DROP COLUMN IF EXISTS "link_external_url";
  DROP TYPE IF EXISTS "public"."enum_commissions_link_type";`)
}
