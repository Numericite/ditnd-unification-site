import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   DO $$ BEGIN
    CREATE TYPE "public"."enum_commissions_color" AS ENUM('green-tilleul-verveine', 'green-bourgeon', 'green-emeraude', 'green-menthe', 'green-archipel', 'blue-ecume', 'blue-cumulus', 'purple-glycine', 'pink-macaron', 'pink-tuile', 'yellow-tournesol', 'yellow-moutarde', 'orange-terre-battue', 'brown-cafe-creme', 'brown-caramel', 'brown-opera', 'beige-gris-galet');
  EXCEPTION WHEN duplicate_object THEN null;
  END $$;
  CREATE TABLE IF NOT EXISTS "commissions" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"_order" varchar,
  	"title" varchar NOT NULL,
  	"description" varchar NOT NULL,
  	"color" "enum_commissions_color" NOT NULL,
  	"page_id" integer,
  	"slug" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  ALTER TABLE "courses" ADD COLUMN IF NOT EXISTS "commission_id" integer;
  ALTER TABLE "_courses_v" ADD COLUMN IF NOT EXISTS "version_commission_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN IF NOT EXISTS "commissions_id" integer;
  DO $$ BEGIN
    ALTER TABLE "commissions" ADD CONSTRAINT "commissions_page_id_pages_id_fk" FOREIGN KEY ("page_id") REFERENCES "public"."pages"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN null;
  END $$;
  DO $$ BEGIN
    ALTER TABLE "courses" ADD CONSTRAINT "courses_commission_id_commissions_id_fk" FOREIGN KEY ("commission_id") REFERENCES "public"."commissions"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN null;
  END $$;
  DO $$ BEGIN
    ALTER TABLE "_courses_v" ADD CONSTRAINT "_courses_v_version_commission_id_commissions_id_fk" FOREIGN KEY ("version_commission_id") REFERENCES "public"."commissions"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN null;
  END $$;
  DO $$ BEGIN
    ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_commissions_fk" FOREIGN KEY ("commissions_id") REFERENCES "public"."commissions"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN null;
  END $$;
  CREATE INDEX IF NOT EXISTS "commissions__order_idx" ON "commissions" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "commissions_page_idx" ON "commissions" USING btree ("page_id");
  CREATE UNIQUE INDEX IF NOT EXISTS "commissions_slug_idx" ON "commissions" USING btree ("slug");
  CREATE INDEX IF NOT EXISTS "commissions_updated_at_idx" ON "commissions" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "commissions_created_at_idx" ON "commissions" USING btree ("created_at");
  CREATE INDEX IF NOT EXISTS "courses_commission_idx" ON "courses" USING btree ("commission_id");
  CREATE INDEX IF NOT EXISTS "_courses_v_version_version_commission_idx" ON "_courses_v" USING btree ("version_commission_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_commissions_id_idx" ON "payload_locked_documents_rels" USING btree ("commissions_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "courses" DROP CONSTRAINT IF EXISTS "courses_commission_id_commissions_id_fk";
  ALTER TABLE "_courses_v" DROP CONSTRAINT IF EXISTS "_courses_v_version_commission_id_commissions_id_fk";
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_commissions_fk";
  DROP INDEX IF EXISTS "courses_commission_idx";
  DROP INDEX IF EXISTS "_courses_v_version_version_commission_idx";
  DROP INDEX IF EXISTS "payload_locked_documents_rels_commissions_id_idx";
  ALTER TABLE "courses" DROP COLUMN IF EXISTS "commission_id";
  ALTER TABLE "_courses_v" DROP COLUMN IF EXISTS "version_commission_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "commissions_id";
  DROP TABLE IF EXISTS "commissions" CASCADE;
  DROP TYPE IF EXISTS "public"."enum_commissions_color";`)
}
