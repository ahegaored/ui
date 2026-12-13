ALTER TABLE "jobs" ALTER COLUMN "status" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "jobs" ALTER COLUMN "status" SET DEFAULT 'QUEUED'::text;--> statement-breakpoint
DROP TYPE "public"."job_status";--> statement-breakpoint
CREATE TYPE "public"."job_status" AS ENUM('QUEUED', 'SUCCESSFUL', 'FAILED');--> statement-breakpoint
ALTER TABLE "jobs" ALTER COLUMN "status" SET DEFAULT 'QUEUED'::"public"."job_status";--> statement-breakpoint
ALTER TABLE "jobs" ALTER COLUMN "status" SET DATA TYPE "public"."job_status" USING (
  CASE "status"
    WHEN 'queued' THEN 'QUEUED'::"public"."job_status"
    WHEN 'successful' THEN 'SUCCESSFUL'::"public"."job_status"
    WHEN 'failed' THEN 'FAILED'::"public"."job_status"
    ELSE "status"::"public"."job_status"
  END
);