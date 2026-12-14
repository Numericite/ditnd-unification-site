import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   DO $$ BEGIN
    CREATE TYPE "public"."enum_courses_page_header_primary_link_link_type" AS ENUM('reference', 'internal', 'external');
  EXCEPTION WHEN duplicate_object THEN null;
  END $$;
  DO $$ BEGIN
    CREATE TYPE "public"."enum_courses_page_header_secondary_link_link_type" AS ENUM('reference', 'internal', 'external');
  EXCEPTION WHEN duplicate_object THEN null;
  END $$;
  CREATE TABLE IF NOT EXISTS "courses_page_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"pages_id" integer,
  	"practical_guides_id" integer,
  	"courses_id" integer
  );
  ALTER TABLE "courses_page" ADD COLUMN IF NOT EXISTS "header_primary_link_link_type" "enum_courses_page_header_primary_link_link_type" DEFAULT 'reference' NOT NULL;
  ALTER TABLE "courses_page" ADD COLUMN IF NOT EXISTS "header_primary_link_link_internal_url" varchar;
  ALTER TABLE "courses_page" ADD COLUMN IF NOT EXISTS "header_primary_link_link_external_url" varchar;
  ALTER TABLE "courses_page" ADD COLUMN IF NOT EXISTS "header_secondary_link_link_type" "enum_courses_page_header_secondary_link_link_type" DEFAULT 'reference';
  ALTER TABLE "courses_page" ADD COLUMN IF NOT EXISTS "header_secondary_link_link_internal_url" varchar;
  ALTER TABLE "courses_page" ADD COLUMN IF NOT EXISTS "header_secondary_link_link_external_url" varchar;
  DO $$ BEGIN
    ALTER TABLE "courses_page_rels" ADD CONSTRAINT "courses_page_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."courses_page"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN null;
  END $$;
  DO $$ BEGIN
    ALTER TABLE "courses_page_rels" ADD CONSTRAINT "courses_page_rels_pages_fk" FOREIGN KEY ("pages_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN null;
  END $$;
  DO $$ BEGIN
    ALTER TABLE "courses_page_rels" ADD CONSTRAINT "courses_page_rels_practical_guides_fk" FOREIGN KEY ("practical_guides_id") REFERENCES "public"."practical_guides"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN null;
  END $$;
  DO $$ BEGIN
    ALTER TABLE "courses_page_rels" ADD CONSTRAINT "courses_page_rels_courses_fk" FOREIGN KEY ("courses_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN null;
  END $$;
  CREATE INDEX IF NOT EXISTS "courses_page_rels_order_idx" ON "courses_page_rels" USING btree ("order");
  CREATE INDEX IF NOT EXISTS "courses_page_rels_parent_idx" ON "courses_page_rels" USING btree ("parent_id");
  CREATE INDEX IF NOT EXISTS "courses_page_rels_path_idx" ON "courses_page_rels" USING btree ("path");
  CREATE INDEX IF NOT EXISTS "courses_page_rels_pages_id_idx" ON "courses_page_rels" USING btree ("pages_id");
  CREATE INDEX IF NOT EXISTS "courses_page_rels_practical_guides_id_idx" ON "courses_page_rels" USING btree ("practical_guides_id");
  CREATE INDEX IF NOT EXISTS "courses_page_rels_courses_id_idx" ON "courses_page_rels" USING btree ("courses_id");`)

  await db.execute(sql`
   DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'courses_page' AND column_name = 'header_primary_link_url') THEN
      UPDATE "courses_page" SET
        "header_primary_link_link_type" = CASE WHEN "header_primary_link_url" LIKE '/%' THEN 'internal' ELSE 'external' END::"enum_courses_page_header_primary_link_link_type",
        "header_primary_link_link_internal_url" = CASE WHEN "header_primary_link_url" LIKE '/%' THEN "header_primary_link_url" END,
        "header_primary_link_link_external_url" = CASE WHEN "header_primary_link_url" LIKE '/%' THEN NULL ELSE "header_primary_link_url" END
      WHERE "header_primary_link_url" IS NOT NULL;
      UPDATE "courses_page" SET
        "header_secondary_link_link_type" = CASE WHEN "header_secondary_link_url" LIKE '/%' THEN 'internal' ELSE 'external' END::"enum_courses_page_header_secondary_link_link_type",
        "header_secondary_link_link_internal_url" = CASE WHEN "header_secondary_link_url" LIKE '/%' THEN "header_secondary_link_url" END,
        "header_secondary_link_link_external_url" = CASE WHEN "header_secondary_link_url" LIKE '/%' THEN NULL ELSE "header_secondary_link_url" END
      WHERE "header_secondary_link_url" IS NOT NULL;
    END IF;
  END $$;
  ALTER TABLE "courses_page" DROP COLUMN IF EXISTS "header_primary_link_url";
  ALTER TABLE "courses_page" DROP COLUMN IF EXISTS "header_secondary_link_url";`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "courses_page" ADD COLUMN IF NOT EXISTS "header_primary_link_url" varchar;
  ALTER TABLE "courses_page" ADD COLUMN IF NOT EXISTS "header_secondary_link_url" varchar;
  UPDATE "courses_page" SET
    "header_primary_link_url" = coalesce("header_primary_link_link_internal_url", "header_primary_link_link_external_url", '/formations'),
    "header_secondary_link_url" = coalesce("header_secondary_link_link_internal_url", "header_secondary_link_link_external_url");
  ALTER TABLE "courses_page" ALTER COLUMN "header_primary_link_url" SET NOT NULL;
  DROP TABLE IF EXISTS "courses_page_rels" CASCADE;
  ALTER TABLE "courses_page" DROP COLUMN IF EXISTS "header_primary_link_link_type";
  ALTER TABLE "courses_page" DROP COLUMN IF EXISTS "header_primary_link_link_internal_url";
  ALTER TABLE "courses_page" DROP COLUMN IF EXISTS "header_primary_link_link_external_url";
  ALTER TABLE "courses_page" DROP COLUMN IF EXISTS "header_secondary_link_link_type";
  ALTER TABLE "courses_page" DROP COLUMN IF EXISTS "header_secondary_link_link_internal_url";
  ALTER TABLE "courses_page" DROP COLUMN IF EXISTS "header_secondary_link_link_external_url";
  DROP TYPE IF EXISTS "public"."enum_courses_page_header_primary_link_link_type";
  DROP TYPE IF EXISTS "public"."enum_courses_page_header_secondary_link_link_type";`)
}
