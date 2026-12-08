import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "courses" ADD COLUMN "show_description_on_card" boolean DEFAULT true;
  ALTER TABLE "_courses_v" ADD COLUMN "version_show_description_on_card" boolean DEFAULT true;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "courses" DROP COLUMN "show_description_on_card";
  ALTER TABLE "_courses_v" DROP COLUMN "version_show_description_on_card";`)
}
