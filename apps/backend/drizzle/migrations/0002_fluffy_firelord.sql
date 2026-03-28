CREATE TABLE "dead_letter_queue" (
	"id" serial PRIMARY KEY NOT NULL,
	"event_id" text NOT NULL,
	"event_name" text NOT NULL,
	"aggregate_id" text NOT NULL,
	"payload" jsonb NOT NULL,
	"error" text NOT NULL,
	"retry_count" integer DEFAULT 0 NOT NULL,
	"occurred_on" timestamp with time zone NOT NULL,
	"failed_at" timestamp with time zone DEFAULT now() NOT NULL,
	"reprocessed_at" timestamp with time zone,
	CONSTRAINT "dead_letter_queue_event_id_unique" UNIQUE("event_id")
);
--> statement-breakpoint
CREATE INDEX "dlq_event_id_idx" ON "dead_letter_queue" USING btree ("event_id");--> statement-breakpoint
CREATE INDEX "dlq_event_name_idx" ON "dead_letter_queue" USING btree ("event_name");--> statement-breakpoint
CREATE INDEX "dlq_failed_at_idx" ON "dead_letter_queue" USING btree ("failed_at");