import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_commissions_link_type" AS ENUM('page', 'url');
  ALTER TABLE "commissions" ADD COLUMN IF NOT EXISTS "link_type" "enum_commissions_link_type" DEFAULT 'page' NOT NULL;
  ALTER TABLE "commissions" ADD COLUMN IF NOT EXISTS "url" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "commissions" DROP COLUMN IF EXISTS "link_type";
  ALTER TABLE "commissions" DROP COLUMN IF EXISTS "url";
  DROP TYPE IF EXISTS "public"."enum_commissions_link_type";`)
}
