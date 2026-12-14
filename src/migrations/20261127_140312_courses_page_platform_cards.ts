import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Payload identifie les lignes de tableau par 24 caractères hexadécimaux.
const rowId = `substr(md5(random()::text || clock_timestamp()::text), 1, 24)`

const slots = ['featured', 'right', 'left'] as const

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE IF NOT EXISTS "courses_page_platforms_cards" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"badge" varchar,
  	"title" varchar NOT NULL,
  	"description" varchar NOT NULL,
  	"image_id" integer,
  	"link_label" varchar NOT NULL,
  	"link_url" varchar NOT NULL
  );
  DO $$ BEGIN
    ALTER TABLE "courses_page_platforms_cards" ADD CONSTRAINT "courses_page_platforms_cards_image_id_medias_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN null;
  END $$;
  DO $$ BEGIN
    ALTER TABLE "courses_page_platforms_cards" ADD CONSTRAINT "courses_page_platforms_cards_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."courses_page"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN null;
  END $$;
  CREATE INDEX IF NOT EXISTS "courses_page_platforms_cards_order_idx" ON "courses_page_platforms_cards" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "courses_page_platforms_cards_parent_id_idx" ON "courses_page_platforms_cards" USING btree ("_parent_id");
  CREATE INDEX IF NOT EXISTS "courses_page_platforms_cards_image_idx" ON "courses_page_platforms_cards" USING btree ("image_id");`)

  // Ordre actuel de la page : mise en avant, puis carte droite, puis carte gauche.
  const inserts = slots
    .map(
      (slot, index) => `
      INSERT INTO "courses_page_platforms_cards" ("_order", "_parent_id", "id", "badge", "title", "description", "image_id", "link_label", "link_url")
        SELECT ${index + 1}, "id", ${rowId}, "platforms_${slot}_badge", "platforms_${slot}_title", "platforms_${slot}_description", "platforms_${slot}_image_id", "platforms_${slot}_link_label", "platforms_${slot}_link_url"
        FROM "courses_page" WHERE "platforms_${slot}_title" IS NOT NULL;`,
    )
    .join('')

  await db.execute(
    sql.raw(`
  DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'courses_page' AND column_name = 'platforms_featured_title') THEN
      ${inserts}
    END IF;
  END $$;
  ALTER TABLE "courses_page" DROP CONSTRAINT IF EXISTS "courses_page_platforms_featured_image_id_medias_id_fk";
  ALTER TABLE "courses_page" DROP CONSTRAINT IF EXISTS "courses_page_platforms_right_image_id_medias_id_fk";
  ALTER TABLE "courses_page" DROP CONSTRAINT IF EXISTS "courses_page_platforms_left_image_id_medias_id_fk";
  DROP INDEX IF EXISTS "courses_page_platforms_featured_platforms_featured_image_idx";
  DROP INDEX IF EXISTS "courses_page_platforms_right_platforms_right_image_idx";
  DROP INDEX IF EXISTS "courses_page_platforms_left_platforms_left_image_idx";
  ${slots
    .flatMap((slot) =>
      ['badge', 'title', 'description', 'image_id', 'link_label', 'link_url'].map(
        (column) => `ALTER TABLE "courses_page" DROP COLUMN IF EXISTS "platforms_${slot}_${column}";`,
      ),
    )
    .join('\n  ')}`),
  )
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  const columns = slots
    .flatMap((slot) => [
      `ALTER TABLE "courses_page" ADD COLUMN IF NOT EXISTS "platforms_${slot}_badge" varchar;`,
      `ALTER TABLE "courses_page" ADD COLUMN IF NOT EXISTS "platforms_${slot}_title" varchar;`,
      `ALTER TABLE "courses_page" ADD COLUMN IF NOT EXISTS "platforms_${slot}_description" varchar;`,
      `ALTER TABLE "courses_page" ADD COLUMN IF NOT EXISTS "platforms_${slot}_image_id" integer;`,
      `ALTER TABLE "courses_page" ADD COLUMN IF NOT EXISTS "platforms_${slot}_link_label" varchar;`,
      `ALTER TABLE "courses_page" ADD COLUMN IF NOT EXISTS "platforms_${slot}_link_url" varchar;`,
    ])
    .join('\n  ')

  // Seules les trois premières cartes trouvent une place dans l'ancien modèle.
  const restores = slots
    .map(
      (slot, index) => `
  UPDATE "courses_page" p SET
    "platforms_${slot}_badge" = c."badge",
    "platforms_${slot}_title" = c."title",
    "platforms_${slot}_description" = c."description",
    "platforms_${slot}_image_id" = c."image_id",
    "platforms_${slot}_link_label" = c."link_label",
    "platforms_${slot}_link_url" = c."link_url"
  FROM (
    SELECT *, row_number() OVER (PARTITION BY "_parent_id" ORDER BY "_order") AS "position"
    FROM "courses_page_platforms_cards"
  ) c
  WHERE c."_parent_id" = p."id" AND c."position" = ${index + 1};`,
    )
    .join('')

  await db.execute(
    sql.raw(`
  ${columns}
  ${restores}
  DROP TABLE IF EXISTS "courses_page_platforms_cards" CASCADE;
  ${slots
    .map(
      (slot) => `DO $$ BEGIN
    ALTER TABLE "courses_page" ADD CONSTRAINT "courses_page_platforms_${slot}_image_id_medias_id_fk" FOREIGN KEY ("platforms_${slot}_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN null;
  END $$;
  CREATE INDEX IF NOT EXISTS "courses_page_platforms_${slot}_platforms_${slot}_image_idx" ON "courses_page" USING btree ("platforms_${slot}_image_id");`,
    )
    .join('\n  ')}`),
  )
}
