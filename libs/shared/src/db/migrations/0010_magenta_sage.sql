ALTER TABLE "jobs" DROP CONSTRAINT "jobs_source_file_id_files_id_fk";
--> statement-breakpoint
ALTER TABLE "jobs" DROP COLUMN "source_file_id";--> statement-breakpoint
ALTER TABLE "jobs" DROP COLUMN "prompt";--> statement-breakpoint
ALTER TABLE "jobs" DROP COLUMN "aspect_ratio";