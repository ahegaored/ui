ALTER TABLE "jobs" ADD COLUMN "metadata" jsonb;--> statement-breakpoint
UPDATE "jobs" SET "metadata" = jsonb_strip_nulls(jsonb_build_object(
  'prompt', "prompt",
  'aspect_ratio', "aspect_ratio",
  'source_file_id', "source_file_id"
));