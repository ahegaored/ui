ALTER TABLE "jobs" ADD COLUMN "prompt" text;--> statement-breakpoint
ALTER TABLE "jobs" ADD COLUMN "source_file_id" uuid;--> statement-breakpoint
ALTER TABLE "jobs" ADD COLUMN "file_id" uuid;--> statement-breakpoint
ALTER TABLE "jobs" ADD COLUMN "error" text;--> statement-breakpoint
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_source_file_id_files_id_fk" FOREIGN KEY ("source_file_id") REFERENCES "public"."files"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_file_id_files_id_fk" FOREIGN KEY ("file_id") REFERENCES "public"."files"("id") ON DELETE no action ON UPDATE no action;