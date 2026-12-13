CREATE TYPE "public"."job_status" AS ENUM('queued', 'successful', 'failed');--> statement-breakpoint
CREATE TABLE "jobs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"queue_job_id" text NOT NULL,
	"name" text NOT NULL,
	"status" "job_status" DEFAULT 'queued' NOT NULL,
	"finished_at" timestamp,
	CONSTRAINT "jobs_queue_job_id_unique" UNIQUE("queue_job_id")
);
