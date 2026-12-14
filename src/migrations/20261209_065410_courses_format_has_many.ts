import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// « Format » devient un choix multiple : la valeur unique de chaque formation
// (et de chaque version) est recopiée dans la nouvelle table avant de supprimer
// l'ancienne colonne. Lancer ensuite yarn reindex:courses pour réindexer le
// texte de recherche (« Formats : … »).
export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "courses_format" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_courses_format",
  	"id" serial PRIMARY KEY NOT NULL
  );

  CREATE TABLE "_courses_v_version_format" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__courses_v_version_format",
  	"id" serial PRIMARY KEY NOT NULL
  );

  ALTER TABLE "courses_format" ADD CONSTRAINT "courses_format_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_courses_v_version_format" ADD CONSTRAINT "_courses_v_version_format_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_courses_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "courses_format_order_idx" ON "courses_format" USING btree ("order");
  CREATE INDEX "courses_format_parent_idx" ON "courses_format" USING btree ("parent_id");
  CREATE INDEX "_courses_v_version_format_order_idx" ON "_courses_v_version_format" USING btree ("order");
  CREATE INDEX "_courses_v_version_format_parent_idx" ON "_courses_v_version_format" USING btree ("parent_id");

  INSERT INTO "courses_format" ("order", "parent_id", "value")
  SELECT 1, "id", "format" FROM "courses" WHERE "format" IS NOT NULL;
  INSERT INTO "_courses_v_version_format" ("order", "parent_id", "value")
  SELECT 1, "id", "version_format" FROM "_courses_v" WHERE "version_format" IS NOT NULL;

  ALTER TABLE "courses" DROP COLUMN "format";
  ALTER TABLE "_courses_v" DROP COLUMN "version_format";`)
}

// Retour arrière avec perte : une formation à plusieurs formats ne garde que
// le premier.
export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "courses" ADD COLUMN "format" "enum_courses_format";
  ALTER TABLE "_courses_v" ADD COLUMN "version_format" "enum__courses_v_version_format";

  UPDATE "courses" SET "format" = f."value"
  FROM (
    SELECT DISTINCT ON ("parent_id") "parent_id", "value"
    FROM "courses_format" ORDER BY "parent_id", "order"
  ) f
  WHERE f."parent_id" = "courses"."id";
  UPDATE "_courses_v" SET "version_format" = f."value"
  FROM (
    SELECT DISTINCT ON ("parent_id") "parent_id", "value"
    FROM "_courses_v_version_format" ORDER BY "parent_id", "order"
  ) f
  WHERE f."parent_id" = "_courses_v"."id";

  DROP TABLE "courses_format" CASCADE;
  DROP TABLE "_courses_v_version_format" CASCADE;`)
}
