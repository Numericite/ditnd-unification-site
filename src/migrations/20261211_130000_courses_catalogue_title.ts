import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

const CATALOGUE_TITLE = 'Catalogue des formations'
const CATALOGUE_META_DESCRIPTION =
  'Découvrez les formations sur l\'autisme et ses troubles associés : sensibilisation, accompagnement, pratiques professionnelles.'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "courses_page" ADD COLUMN IF NOT EXISTS "catalogue_title" varchar;
  ALTER TABLE "courses_page" ADD COLUMN IF NOT EXISTS "catalogue_meta_description" varchar;`)
  await db.execute(sql`
   UPDATE "courses_page" SET "catalogue_title" = ${CATALOGUE_TITLE} WHERE "catalogue_title" IS NULL`)
  await db.execute(sql`
   UPDATE "courses_page" SET "catalogue_meta_description" = ${CATALOGUE_META_DESCRIPTION} WHERE "catalogue_meta_description" IS NULL`)
  await db.execute(sql`
   ALTER TABLE "courses_page" ALTER COLUMN "catalogue_title" SET NOT NULL;
  ALTER TABLE "courses_page" ALTER COLUMN "catalogue_meta_description" SET NOT NULL;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "courses_page" DROP COLUMN IF EXISTS "catalogue_title";
  ALTER TABLE "courses_page" DROP COLUMN IF EXISTS "catalogue_meta_description";`)
}
