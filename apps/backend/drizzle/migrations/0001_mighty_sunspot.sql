CREATE TABLE "domain_events" (
	"id" serial PRIMARY KEY NOT NULL,
	"event_id" text NOT NULL,
	"event_type" text NOT NULL,
	"aggregate_id" text NOT NULL,
	"payload" jsonb NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"retry_count" integer DEFAULT 0 NOT NULL,
	"max_retries" integer DEFAULT 3 NOT NULL,
	"last_error" text,
	"occurred_at" timestamp with time zone NOT NULL,
	"processed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "domain_events_event_id_unique" UNIQUE("event_id")
);
--> statement-breakpoint
ALTER TABLE "activity_logs" ADD COLUMN "event_id" text NOT NULL;--> statement-breakpoint
ALTER TABLE "activity_logs" ADD COLUMN "occurred_on" timestamp with time zone NOT NULL;--> statement-breakpoint
CREATE INDEX "domain_events_event_id_idx" ON "domain_events" USING btree ("event_id");--> statement-breakpoint
CREATE INDEX "domain_events_event_type_idx" ON "domain_events" USING btree ("event_type");--> statement-breakpoint
CREATE INDEX "domain_events_aggregate_id_idx" ON "domain_events" USING btree ("aggregate_id");--> statement-breakpoint
CREATE INDEX "domain_events_status_idx" ON "domain_events" USING btree ("status");--> statement-breakpoint
CREATE INDEX "domain_events_occurred_at_idx" ON "domain_events" USING btree ("occurred_at");--> statement-breakpoint
CREATE INDEX "domain_events_created_at_idx" ON "domain_events" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "activity_logs_event_id_idx" ON "activity_logs" USING btree ("event_id");--> statement-breakpoint
CREATE INDEX "activity_logs_occurred_on_idx" ON "activity_logs" USING btree ("occurred_on");--> statement-breakpoint
ALTER TABLE "activity_logs" ADD CONSTRAINT "activity_logs_event_id_unique" UNIQUE("event_id");