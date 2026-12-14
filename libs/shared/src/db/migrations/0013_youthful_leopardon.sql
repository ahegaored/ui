ALTER TABLE "files" ADD COLUMN "width" integer;--> statement-breakpoint
ALTER TABLE "files" ADD COLUMN "height" integer;--> statement-breakpoint
ALTER TABLE "jobs" ADD COLUMN "source_file_id" uuid;--> statement-breakpoint
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_source_file_id_files_id_fk" FOREIGN KEY ("source_file_id") REFERENCES "public"."files"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
UPDATE "jobs" AS job
SET "source_file_id" = source."id",
    "metadata" = job."metadata" - 'source_file_id'
FROM "files" AS source
WHERE job."metadata" ->> 'source_file_id' = source."id"::text;
