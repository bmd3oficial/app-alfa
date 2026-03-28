DO $$ BEGIN
  CREATE TYPE "public"."operation_status" AS ENUM('Planejada', 'Em Andamento', 'Concluída', 'Cancelada');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "operations" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"status" "operation_status" DEFAULT 'Planejada' NOT NULL,
	"planned_date" timestamp with time zone NOT NULL,
	"started_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"cancelled_at" timestamp with time zone,
	"driver_id" integer,
	"vehicle_id" integer,
	"client_id" integer,
	"contract_id" integer,
	"route" text,
	"origin" text,
	"destination" text,
	"notes" text,
	"cancellation_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "operations" ADD CONSTRAINT "operations_driver_id_drivers_id_fk" FOREIGN KEY ("driver_id") REFERENCES "public"."drivers"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "operations" ADD CONSTRAINT "operations_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "operations" ADD CONSTRAINT "operations_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "operations" ADD CONSTRAINT "operations_contract_id_contracts_id_fk" FOREIGN KEY ("contract_id") REFERENCES "public"."contracts"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "operations_status_idx" ON "operations" USING btree ("status");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "operations_planned_date_idx" ON "operations" USING btree ("planned_date");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "operations_driver_id_idx" ON "operations" USING btree ("driver_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "operations_vehicle_id_idx" ON "operations" USING btree ("vehicle_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "operations_client_id_idx" ON "operations" USING btree ("client_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "operations_contract_id_idx" ON "operations" USING btree ("contract_id");
