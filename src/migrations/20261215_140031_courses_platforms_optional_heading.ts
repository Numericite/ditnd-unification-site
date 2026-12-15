import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "courses_page" ALTER COLUMN "platforms_title" DROP NOT NULL;
  ALTER TABLE "courses_page" ALTER COLUMN "platforms_description" DROP NOT NULL;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "courses_page" ALTER COLUMN "platforms_title" SET NOT NULL;
  ALTER TABLE "courses_page" ALTER COLUMN "platforms_description" SET NOT NULL;`)
}
