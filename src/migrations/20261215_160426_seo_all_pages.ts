import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// `catalogue.metaDescription` devient `catalogueMeta.description` : même colonne
// `catalogue_meta_description`, la valeur saisie est donc conservée.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE IF NOT EXISTS "seo_pages" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"defaults_title" varchar,
  	"defaults_description" varchar,
  	"defaults_image_id" integer,
  	"practical_guides_title" varchar,
  	"practical_guides_description" varchar,
  	"practical_guides_image_id" integer,
  	"glossary_title" varchar,
  	"glossary_description" varchar,
  	"glossary_image_id" integer,
  	"search_title" varchar,
  	"search_description" varchar,
  	"search_image_id" integer,
  	"site_map_title" varchar,
  	"site_map_description" varchar,
  	"site_map_image_id" integer,
  	"persona_journey_title" varchar,
  	"persona_journey_description" varchar,
  	"persona_journey_image_id" integer,
  	"condition_journey_title" varchar,
  	"condition_journey_description" varchar,
  	"condition_journey_image_id" integer,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "courses_page" ALTER COLUMN "catalogue_meta_description" DROP NOT NULL;
  ALTER TABLE "page_sections" ADD COLUMN IF NOT EXISTS "meta_title" varchar;
  ALTER TABLE "page_sections" ADD COLUMN IF NOT EXISTS "meta_description" varchar;
  ALTER TABLE "page_sections" ADD COLUMN IF NOT EXISTS "meta_image_id" integer;
  ALTER TABLE "home" ADD COLUMN IF NOT EXISTS "meta_title" varchar;
  ALTER TABLE "home" ADD COLUMN IF NOT EXISTS "meta_description" varchar;
  ALTER TABLE "home" ADD COLUMN IF NOT EXISTS "meta_image_id" integer;
  ALTER TABLE "footer" ADD COLUMN IF NOT EXISTS "accessibility_meta_title" varchar;
  ALTER TABLE "footer" ADD COLUMN IF NOT EXISTS "accessibility_meta_description" varchar;
  ALTER TABLE "footer" ADD COLUMN IF NOT EXISTS "accessibility_meta_image_id" integer;
  ALTER TABLE "footer" ADD COLUMN IF NOT EXISTS "legal_notice_meta_title" varchar;
  ALTER TABLE "footer" ADD COLUMN IF NOT EXISTS "legal_notice_meta_description" varchar;
  ALTER TABLE "footer" ADD COLUMN IF NOT EXISTS "legal_notice_meta_image_id" integer;
  ALTER TABLE "footer" ADD COLUMN IF NOT EXISTS "personal_data_meta_title" varchar;
  ALTER TABLE "footer" ADD COLUMN IF NOT EXISTS "personal_data_meta_description" varchar;
  ALTER TABLE "footer" ADD COLUMN IF NOT EXISTS "personal_data_meta_image_id" integer;
  ALTER TABLE "courses_page" ADD COLUMN IF NOT EXISTS "se_former_meta_title" varchar;
  ALTER TABLE "courses_page" ADD COLUMN IF NOT EXISTS "se_former_meta_description" varchar;
  ALTER TABLE "courses_page" ADD COLUMN IF NOT EXISTS "se_former_meta_image_id" integer;
  ALTER TABLE "courses_page" ADD COLUMN IF NOT EXISTS "catalogue_meta_title" varchar;
  ALTER TABLE "courses_page" ADD COLUMN IF NOT EXISTS "catalogue_meta_image_id" integer;
  DO $$ BEGIN
    ALTER TABLE "seo_pages" ADD CONSTRAINT "seo_pages_defaults_image_id_medias_id_fk" FOREIGN KEY ("defaults_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN null;
  END $$;
  DO $$ BEGIN
    ALTER TABLE "seo_pages" ADD CONSTRAINT "seo_pages_practical_guides_image_id_medias_id_fk" FOREIGN KEY ("practical_guides_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN null;
  END $$;
  DO $$ BEGIN
    ALTER TABLE "seo_pages" ADD CONSTRAINT "seo_pages_glossary_image_id_medias_id_fk" FOREIGN KEY ("glossary_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN null;
  END $$;
  DO $$ BEGIN
    ALTER TABLE "seo_pages" ADD CONSTRAINT "seo_pages_search_image_id_medias_id_fk" FOREIGN KEY ("search_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN null;
  END $$;
  DO $$ BEGIN
    ALTER TABLE "seo_pages" ADD CONSTRAINT "seo_pages_site_map_image_id_medias_id_fk" FOREIGN KEY ("site_map_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN null;
  END $$;
  DO $$ BEGIN
    ALTER TABLE "seo_pages" ADD CONSTRAINT "seo_pages_persona_journey_image_id_medias_id_fk" FOREIGN KEY ("persona_journey_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN null;
  END $$;
  DO $$ BEGIN
    ALTER TABLE "seo_pages" ADD CONSTRAINT "seo_pages_condition_journey_image_id_medias_id_fk" FOREIGN KEY ("condition_journey_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN null;
  END $$;
  CREATE INDEX IF NOT EXISTS "seo_pages_defaults_defaults_image_idx" ON "seo_pages" USING btree ("defaults_image_id");
  CREATE INDEX IF NOT EXISTS "seo_pages_practical_guides_practical_guides_image_idx" ON "seo_pages" USING btree ("practical_guides_image_id");
  CREATE INDEX IF NOT EXISTS "seo_pages_glossary_glossary_image_idx" ON "seo_pages" USING btree ("glossary_image_id");
  CREATE INDEX IF NOT EXISTS "seo_pages_search_search_image_idx" ON "seo_pages" USING btree ("search_image_id");
  CREATE INDEX IF NOT EXISTS "seo_pages_site_map_site_map_image_idx" ON "seo_pages" USING btree ("site_map_image_id");
  CREATE INDEX IF NOT EXISTS "seo_pages_persona_journey_persona_journey_image_idx" ON "seo_pages" USING btree ("persona_journey_image_id");
  CREATE INDEX IF NOT EXISTS "seo_pages_condition_journey_condition_journey_image_idx" ON "seo_pages" USING btree ("condition_journey_image_id");
  DO $$ BEGIN
    ALTER TABLE "page_sections" ADD CONSTRAINT "page_sections_meta_image_id_medias_id_fk" FOREIGN KEY ("meta_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN null;
  END $$;
  DO $$ BEGIN
    ALTER TABLE "home" ADD CONSTRAINT "home_meta_image_id_medias_id_fk" FOREIGN KEY ("meta_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN null;
  END $$;
  DO $$ BEGIN
    ALTER TABLE "footer" ADD CONSTRAINT "footer_accessibility_meta_image_id_medias_id_fk" FOREIGN KEY ("accessibility_meta_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN null;
  END $$;
  DO $$ BEGIN
    ALTER TABLE "footer" ADD CONSTRAINT "footer_legal_notice_meta_image_id_medias_id_fk" FOREIGN KEY ("legal_notice_meta_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN null;
  END $$;
  DO $$ BEGIN
    ALTER TABLE "footer" ADD CONSTRAINT "footer_personal_data_meta_image_id_medias_id_fk" FOREIGN KEY ("personal_data_meta_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN null;
  END $$;
  DO $$ BEGIN
    ALTER TABLE "courses_page" ADD CONSTRAINT "courses_page_se_former_meta_image_id_medias_id_fk" FOREIGN KEY ("se_former_meta_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN null;
  END $$;
  DO $$ BEGIN
    ALTER TABLE "courses_page" ADD CONSTRAINT "courses_page_catalogue_meta_image_id_medias_id_fk" FOREIGN KEY ("catalogue_meta_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN null;
  END $$;
  CREATE INDEX IF NOT EXISTS "page_sections_meta_meta_image_idx" ON "page_sections" USING btree ("meta_image_id");
  CREATE INDEX IF NOT EXISTS "home_meta_meta_image_idx" ON "home" USING btree ("meta_image_id");
  CREATE INDEX IF NOT EXISTS "footer_accessibility_meta_accessibility_meta_image_idx" ON "footer" USING btree ("accessibility_meta_image_id");
  CREATE INDEX IF NOT EXISTS "footer_legal_notice_meta_legal_notice_meta_image_idx" ON "footer" USING btree ("legal_notice_meta_image_id");
  CREATE INDEX IF NOT EXISTS "footer_personal_data_meta_personal_data_meta_image_idx" ON "footer" USING btree ("personal_data_meta_image_id");
  CREATE INDEX IF NOT EXISTS "courses_page_se_former_meta_se_former_meta_image_idx" ON "courses_page" USING btree ("se_former_meta_image_id");
  CREATE INDEX IF NOT EXISTS "courses_page_catalogue_meta_catalogue_meta_image_idx" ON "courses_page" USING btree ("catalogue_meta_image_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE IF EXISTS "seo_pages" DISABLE ROW LEVEL SECURITY;
  DROP TABLE IF EXISTS "seo_pages" CASCADE;
  ALTER TABLE "page_sections" DROP CONSTRAINT IF EXISTS "page_sections_meta_image_id_medias_id_fk";
  
  ALTER TABLE "home" DROP CONSTRAINT IF EXISTS "home_meta_image_id_medias_id_fk";
  
  ALTER TABLE "footer" DROP CONSTRAINT IF EXISTS "footer_accessibility_meta_image_id_medias_id_fk";
  
  ALTER TABLE "footer" DROP CONSTRAINT IF EXISTS "footer_legal_notice_meta_image_id_medias_id_fk";
  
  ALTER TABLE "footer" DROP CONSTRAINT IF EXISTS "footer_personal_data_meta_image_id_medias_id_fk";
  
  ALTER TABLE "courses_page" DROP CONSTRAINT IF EXISTS "courses_page_se_former_meta_image_id_medias_id_fk";
  
  ALTER TABLE "courses_page" DROP CONSTRAINT IF EXISTS "courses_page_catalogue_meta_image_id_medias_id_fk";
  
  DROP INDEX IF EXISTS "page_sections_meta_meta_image_idx";
  DROP INDEX IF EXISTS "home_meta_meta_image_idx";
  DROP INDEX IF EXISTS "footer_accessibility_meta_accessibility_meta_image_idx";
  DROP INDEX IF EXISTS "footer_legal_notice_meta_legal_notice_meta_image_idx";
  DROP INDEX IF EXISTS "footer_personal_data_meta_personal_data_meta_image_idx";
  DROP INDEX IF EXISTS "courses_page_se_former_meta_se_former_meta_image_idx";
  DROP INDEX IF EXISTS "courses_page_catalogue_meta_catalogue_meta_image_idx";
  ALTER TABLE "courses_page" ALTER COLUMN "catalogue_meta_description" SET NOT NULL;
  ALTER TABLE "page_sections" DROP COLUMN IF EXISTS "meta_title";
  ALTER TABLE "page_sections" DROP COLUMN IF EXISTS "meta_description";
  ALTER TABLE "page_sections" DROP COLUMN IF EXISTS "meta_image_id";
  ALTER TABLE "home" DROP COLUMN IF EXISTS "meta_title";
  ALTER TABLE "home" DROP COLUMN IF EXISTS "meta_description";
  ALTER TABLE "home" DROP COLUMN IF EXISTS "meta_image_id";
  ALTER TABLE "footer" DROP COLUMN IF EXISTS "accessibility_meta_title";
  ALTER TABLE "footer" DROP COLUMN IF EXISTS "accessibility_meta_description";
  ALTER TABLE "footer" DROP COLUMN IF EXISTS "accessibility_meta_image_id";
  ALTER TABLE "footer" DROP COLUMN IF EXISTS "legal_notice_meta_title";
  ALTER TABLE "footer" DROP COLUMN IF EXISTS "legal_notice_meta_description";
  ALTER TABLE "footer" DROP COLUMN IF EXISTS "legal_notice_meta_image_id";
  ALTER TABLE "footer" DROP COLUMN IF EXISTS "personal_data_meta_title";
  ALTER TABLE "footer" DROP COLUMN IF EXISTS "personal_data_meta_description";
  ALTER TABLE "footer" DROP COLUMN IF EXISTS "personal_data_meta_image_id";
  ALTER TABLE "courses_page" DROP COLUMN IF EXISTS "se_former_meta_title";
  ALTER TABLE "courses_page" DROP COLUMN IF EXISTS "se_former_meta_description";
  ALTER TABLE "courses_page" DROP COLUMN IF EXISTS "se_former_meta_image_id";
  ALTER TABLE "courses_page" DROP COLUMN IF EXISTS "catalogue_meta_title";
  ALTER TABLE "courses_page" DROP COLUMN IF EXISTS "catalogue_meta_image_id";`)
}
