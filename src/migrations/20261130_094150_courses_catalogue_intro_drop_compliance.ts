import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

const CATALOGUE_INTRO =
  "Des formations sur l'autisme et les troubles du neurodéveloppement, proposées par des organismes de formation et évaluées par une commission. Filtrez-les par trouble, thématique, public, format ou commission."

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   DO $$ BEGIN
    CREATE TYPE "public"."enum_courses_page_catalogue_more_link_link_type" AS ENUM('reference', 'internal', 'external');
  EXCEPTION WHEN duplicate_object THEN null;
  END $$;
  ALTER TABLE "courses_page" ADD COLUMN IF NOT EXISTS "catalogue_intro" varchar;
  ALTER TABLE "courses_page" ADD COLUMN IF NOT EXISTS "catalogue_more_link_label" varchar;
  ALTER TABLE "courses_page" ADD COLUMN IF NOT EXISTS "catalogue_more_link_link_type" "enum_courses_page_catalogue_more_link_link_type" DEFAULT 'reference';
  ALTER TABLE "courses_page" ADD COLUMN IF NOT EXISTS "catalogue_more_link_link_internal_url" varchar;
  ALTER TABLE "courses_page" ADD COLUMN IF NOT EXISTS "catalogue_more_link_link_external_url" varchar;
  ALTER TABLE "courses" DROP COLUMN IF EXISTS "compliant_with_guidelines";
  ALTER TABLE "_courses_v" DROP COLUMN IF EXISTS "version_compliant_with_guidelines";`)
  await db.execute(sql`
   UPDATE "courses_page" SET "catalogue_intro" = ${CATALOGUE_INTRO} WHERE "catalogue_intro" IS NULL`)
  await db.execute(sql`
   UPDATE "courses_page" SET
    "catalogue_more_link_label" = 'Comment sont sélectionnées les formations ?',
    "catalogue_more_link_link_type" = 'internal',
    "catalogue_more_link_link_internal_url" = '/se-former#selection'
   WHERE "catalogue_more_link_label" IS NULL`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "courses" ADD COLUMN IF NOT EXISTS "compliant_with_guidelines" boolean DEFAULT false;
  ALTER TABLE "_courses_v" ADD COLUMN IF NOT EXISTS "version_compliant_with_guidelines" boolean DEFAULT false;
  DELETE FROM "courses_page_rels" WHERE "path" = 'catalogue.moreLink.link.reference';
  ALTER TABLE "courses_page" DROP COLUMN IF EXISTS "catalogue_intro";
  ALTER TABLE "courses_page" DROP COLUMN IF EXISTS "catalogue_more_link_label";
  ALTER TABLE "courses_page" DROP COLUMN IF EXISTS "catalogue_more_link_link_type";
  ALTER TABLE "courses_page" DROP COLUMN IF EXISTS "catalogue_more_link_link_internal_url";
  ALTER TABLE "courses_page" DROP COLUMN IF EXISTS "catalogue_more_link_link_external_url";
  DROP TYPE IF EXISTS "public"."enum_courses_page_catalogue_more_link_link_type";`)
}
