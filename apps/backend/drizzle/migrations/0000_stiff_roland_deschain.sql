CREATE TYPE "public"."client_status" AS ENUM('Ativo', 'Inativo');--> statement-breakpoint
CREATE TYPE "public"."contact_type" AS ENUM('phone', 'email', 'whatsapp');--> statement-breakpoint
CREATE TYPE "public"."contract_status" AS ENUM('Ativo', 'Inativo', 'Suspenso', 'Encerrado', 'Vencido');--> statement-breakpoint
CREATE TYPE "public"."account_status" AS ENUM('Pendente', 'Pago', 'Vencido', 'Cancelado');--> statement-breakpoint
CREATE TYPE "public"."account_type" AS ENUM('pagar', 'receber');--> statement-breakpoint
CREATE TYPE "public"."installment_status" AS ENUM('Em Aberto', 'Paga', 'Vencida', 'Cancelada');--> statement-breakpoint
CREATE TYPE "public"."transaction_status" AS ENUM('Em Aberto', 'Pago', 'Vencido', 'Cancelado');--> statement-breakpoint
CREATE TYPE "public"."transaction_type" AS ENUM('ENTRADA', 'SAIDA');--> statement-breakpoint
CREATE TYPE "public"."antt_status" AS ENUM('Pago', 'Pendente', 'Isento', 'Parcelado');--> statement-breakpoint
CREATE TYPE "public"."driver_status" AS ENUM('Ativo', 'Inativo');--> statement-breakpoint
CREATE TYPE "public"."implement_antt_status" AS ENUM('Pago', 'Pendente', 'Isento', 'Parcelado');--> statement-breakpoint
CREATE TYPE "public"."implement_ipva_status" AS ENUM('Pago', 'Pendente', 'Isento', 'Parcelado');--> statement-breakpoint
CREATE TYPE "public"."implement_status" AS ENUM('Ativo', 'Inativo');--> statement-breakpoint
CREATE TYPE "public"."ipva_status" AS ENUM('Pago', 'Pendente', 'Isento', 'Parcelado');--> statement-breakpoint
CREATE TYPE "public"."laudo_toxicologico" AS ENUM('Aprovado', 'Reprovado', 'Pendente');--> statement-breakpoint
CREATE TYPE "public"."supply_status" AS ENUM('Ativo', 'Inativo');--> statement-breakpoint
CREATE TYPE "public"."tacografo_status" AS ENUM('Pago', 'Pendente', 'Isento', 'Parcelado');--> statement-breakpoint
CREATE TYPE "public"."vehicle_status" AS ENUM('Ativo', 'Inativo');--> statement-breakpoint
CREATE TYPE "public"."incident_status" AS ENUM('Pendente', 'Em andamento', 'Concluida', 'Nao resolvida');--> statement-breakpoint
CREATE TYPE "public"."measurement_status" AS ENUM('Em Aberto', 'Aprovado', 'Rejeitado', 'Finalizado');--> statement-breakpoint
CREATE TYPE "public"."supplier_contact_type" AS ENUM('phone', 'email', 'whatsapp');--> statement-breakpoint
CREATE TYPE "public"."supplier_contract_status" AS ENUM('Ativo', 'Inativo', 'Suspenso', 'Encerrado');--> statement-breakpoint
CREATE TYPE "public"."supplier_status" AS ENUM('Ativo', 'Inativo');--> statement-breakpoint
CREATE TYPE "public"."tipo_conta" AS ENUM('Corrente', 'Poupanca');--> statement-breakpoint
CREATE TYPE "public"."tipo_pessoa" AS ENUM('Juridica', 'Fisica');--> statement-breakpoint
CREATE TABLE "auth_accounts" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp with time zone,
	"refresh_token_expires_at" timestamp with time zone,
	"scope" text,
	"password" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"token" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" text NOT NULL,
	CONSTRAINT "sessions_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"contato" text,
	"status" text DEFAULT 'Ativo',
	"role" text,
	"reset_password_token" text,
	"reset_password_expires" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "verification" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "client_attachments" (
	"id" serial PRIMARY KEY NOT NULL,
	"client_id" integer NOT NULL,
	"filename" text NOT NULL,
	"original_filename" text NOT NULL,
	"file_path" text NOT NULL,
	"file_size" integer,
	"content_type" text,
	"uploaded_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "client_extra_contacts" (
	"id" serial PRIMARY KEY NOT NULL,
	"client_id" integer NOT NULL,
	"contact_type" "contact_type" NOT NULL,
	"value" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "clients" (
	"id" serial PRIMARY KEY NOT NULL,
	"razao_social" text,
	"cnpj" text,
	"inscricao_estadual" text,
	"endereco" text,
	"numero" text,
	"bairro" text,
	"cidade" text,
	"estado" text,
	"cep" text,
	"email" text,
	"telefone" text,
	"observacoes" text,
	"status" "client_status" DEFAULT 'Ativo' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "clients_cnpj_unique" UNIQUE("cnpj")
);
--> statement-breakpoint
CREATE TABLE "contract_attachments" (
	"id" serial PRIMARY KEY NOT NULL,
	"contract_id" integer NOT NULL,
	"filename" text NOT NULL,
	"original_filename" text NOT NULL,
	"file_path" text,
	"file_size" integer,
	"content_type" text,
	"uploaded_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "contracts" (
	"id" serial PRIMARY KEY NOT NULL,
	"contract_number" text,
	"title" text NOT NULL,
	"description" text,
	"contract_type" text,
	"client_id" integer NOT NULL,
	"contract_value" numeric(12, 2),
	"monthly_value" numeric(12, 2),
	"unit_type" text,
	"total_quantity" numeric(10, 2),
	"consumed_quantity" numeric(10, 2) DEFAULT '0',
	"unit_price" numeric(8, 2),
	"price_per_ton" numeric(10, 2),
	"iss_rate" numeric(5, 2) DEFAULT '5.00',
	"ir_rate" numeric(5, 2) DEFAULT '1.50',
	"local_coleta" text,
	"valor_disposicao" numeric(10, 2),
	"valor_cobrado" numeric(10, 2),
	"valor_viagem" numeric(10, 2),
	"valor_km_rodado" numeric(10, 2),
	"aliquota" numeric(5, 2),
	"start_date" timestamp with time zone NOT NULL,
	"end_date" timestamp with time zone NOT NULL,
	"signing_date" timestamp with time zone,
	"status" "contract_status" DEFAULT 'Ativo' NOT NULL,
	"progress_percentage" integer DEFAULT 0,
	"payment_terms" text,
	"delivery_terms" text,
	"billing_frequency" text,
	"observations" text,
	"contract_conditions" text,
	"renewal_terms" text,
	"notification_count" integer DEFAULT 0,
	"alert_days_before_expiry" integer DEFAULT 30,
	"auto_renewal" boolean DEFAULT false,
	"renewal_period_months" integer,
	"user_id" text NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "account_attachments" (
	"id" serial PRIMARY KEY NOT NULL,
	"account_id" integer NOT NULL,
	"filename" text NOT NULL,
	"original_filename" text NOT NULL,
	"file_path" text NOT NULL,
	"file_size" integer,
	"content_type" text,
	"uploaded_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "account_categories" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"color" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "account_categories_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "accounts" (
	"id" serial PRIMARY KEY NOT NULL,
	"transaction_type" text NOT NULL,
	"responsible" text NOT NULL,
	"value" numeric(10, 2) NOT NULL,
	"due_date" timestamp with time zone NOT NULL,
	"provider" text NOT NULL,
	"account_type" "account_type" NOT NULL,
	"status" "account_status" DEFAULT 'Pendente' NOT NULL,
	"payment_date" timestamp with time zone,
	"payment_account" text,
	"interest" numeric(10, 2) DEFAULT '0',
	"fine" numeric(10, 2) DEFAULT '0',
	"discount" numeric(10, 2) DEFAULT '0',
	"amount_paid" numeric(10, 2),
	"description" text,
	"payment_method" text,
	"reference_number" text,
	"category" text,
	"cost_center" text,
	"installments" text,
	"user_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"paid_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "bank_accounts" (
	"id" serial PRIMARY KEY NOT NULL,
	"bank_name" text NOT NULL,
	"bank_image" text,
	"account_number" text NOT NULL,
	"agency" text NOT NULL,
	"account_type" text NOT NULL,
	"description" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cost_centers" (
	"id" serial PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"budget" numeric(12, 2),
	"manager" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "cost_centers_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "installments" (
	"id" serial PRIMARY KEY NOT NULL,
	"transaction_id" integer NOT NULL,
	"installment_number" integer NOT NULL,
	"amount" numeric(10, 2) NOT NULL,
	"due_date" timestamp with time zone NOT NULL,
	"status" "installment_status" DEFAULT 'Em Aberto' NOT NULL,
	"paid_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payment_methods" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "transaction_attachments" (
	"id" serial PRIMARY KEY NOT NULL,
	"transaction_id" integer NOT NULL,
	"filename" text NOT NULL,
	"original_filename" text NOT NULL,
	"file_path" text NOT NULL,
	"file_size" integer,
	"content_type" text,
	"uploaded_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "transactions" (
	"id" serial PRIMARY KEY NOT NULL,
	"transaction_type" "transaction_type" NOT NULL,
	"category" text NOT NULL,
	"amount" numeric(10, 2) NOT NULL,
	"percentage" text DEFAULT '0',
	"description" text,
	"transaction_date" timestamp with time zone NOT NULL,
	"payment_method_id" integer,
	"bank_account_id" integer,
	"cost_center_id" integer,
	"user_id" text NOT NULL,
	"is_installment" boolean DEFAULT false NOT NULL,
	"is_recurring" boolean DEFAULT false NOT NULL,
	"recurrence_months" integer,
	"status" "transaction_status" DEFAULT 'Em Aberto' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "driver_attachments" (
	"id" serial PRIMARY KEY NOT NULL,
	"driver_id" integer NOT NULL,
	"filename" text NOT NULL,
	"original_filename" text NOT NULL,
	"file_path" text NOT NULL,
	"file_size" integer,
	"content_type" text,
	"uploaded_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "drivers" (
	"id" serial PRIMARY KEY NOT NULL,
	"nome" text NOT NULL,
	"cpf" text NOT NULL,
	"email" text NOT NULL,
	"password" text NOT NULL,
	"telefone" text NOT NULL,
	"rua" text NOT NULL,
	"numero" text,
	"cidade" text,
	"estado" text,
	"cep" text,
	"cnh" text NOT NULL,
	"num_cnh" text NOT NULL,
	"vencimento_cnh" timestamp with time zone,
	"laudo_toxicologico" "laudo_toxicologico" NOT NULL,
	"vencimento_laudo" timestamp with time zone,
	"mopp" text NOT NULL,
	"vencimento_mopp" timestamp with time zone,
	"observacoes" text,
	"status" "driver_status" DEFAULT 'Ativo' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "drivers_cpf_unique" UNIQUE("cpf"),
	CONSTRAINT "drivers_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "implement_attachments" (
	"id" serial PRIMARY KEY NOT NULL,
	"implement_id" integer NOT NULL,
	"filename" text NOT NULL,
	"original_filename" text NOT NULL,
	"file_path" text NOT NULL,
	"file_size" integer,
	"content_type" text,
	"uploaded_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "implements" (
	"id" serial PRIMARY KEY NOT NULL,
	"modelo" text NOT NULL,
	"montadora" text NOT NULL,
	"tipo" text NOT NULL,
	"placa" text,
	"chassi" text NOT NULL,
	"renavam" text,
	"ano" text,
	"status_ipva" "implement_ipva_status" NOT NULL,
	"status_antt" "implement_antt_status",
	"data_vencimento_ipva" timestamp with time zone,
	"data_vencimento_antt" timestamp with time zone,
	"veiculo_id" integer,
	"observacoes" text,
	"status" "implement_status" DEFAULT 'Ativo' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "implements_placa_unique" UNIQUE("placa"),
	CONSTRAINT "implements_chassi_unique" UNIQUE("chassi"),
	CONSTRAINT "implements_renavam_unique" UNIQUE("renavam")
);
--> statement-breakpoint
CREATE TABLE "supplies" (
	"id" serial PRIMARY KEY NOT NULL,
	"fornecedor" text NOT NULL,
	"data_hora" timestamp with time zone NOT NULL,
	"placa" text NOT NULL,
	"motorista" text NOT NULL,
	"km" text NOT NULL,
	"cliente" text,
	"cost_center_id" text,
	"anexos" text,
	"observacoes" text,
	"status" "supply_status" DEFAULT 'Ativo' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "supply_attachments" (
	"id" serial PRIMARY KEY NOT NULL,
	"supply_id" integer NOT NULL,
	"filename" text NOT NULL,
	"original_filename" text NOT NULL,
	"file_path" text NOT NULL,
	"file_size" integer,
	"content_type" text,
	"uploaded_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "vehicle_attachments" (
	"id" serial PRIMARY KEY NOT NULL,
	"vehicle_id" integer NOT NULL,
	"filename" text NOT NULL,
	"original_filename" text NOT NULL,
	"file_path" text NOT NULL,
	"file_size" integer,
	"content_type" text,
	"uploaded_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "vehicles" (
	"id" serial PRIMARY KEY NOT NULL,
	"marca" text NOT NULL,
	"montadora" text,
	"modelo" text NOT NULL,
	"ano" integer,
	"placa" text NOT NULL,
	"chassi" text NOT NULL,
	"renavam" text,
	"status_ipva" "ipva_status" NOT NULL,
	"status_antt" "antt_status",
	"status_tacografo" "tacografo_status",
	"data_vencimento_ipva" timestamp with time zone,
	"data_vencimento_antt" timestamp with time zone,
	"data_vencimento_tacografo" timestamp with time zone,
	"observacoes" text,
	"status" "vehicle_status" DEFAULT 'Ativo' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "vehicles_placa_unique" UNIQUE("placa"),
	CONSTRAINT "vehicles_chassi_unique" UNIQUE("chassi"),
	CONSTRAINT "vehicles_renavam_unique" UNIQUE("renavam")
);
--> statement-breakpoint
CREATE TABLE "incident_attachments" (
	"id" serial PRIMARY KEY NOT NULL,
	"incident_id" integer NOT NULL,
	"filename" text NOT NULL,
	"original_filename" text NOT NULL,
	"file_path" text NOT NULL,
	"file_size" integer,
	"content_type" text,
	"uploaded_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "incidents" (
	"id" serial PRIMARY KEY NOT NULL,
	"incident_type" text NOT NULL,
	"custom_incident_type" text,
	"driver" text NOT NULL,
	"location" text NOT NULL,
	"cidade" text,
	"cep" text,
	"estado" text,
	"date" text NOT NULL,
	"time" text NOT NULL,
	"status" "incident_status" DEFAULT 'Pendente' NOT NULL,
	"description" text,
	"value" numeric(10, 2),
	"user_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "measurement_attachments" (
	"id" serial PRIMARY KEY NOT NULL,
	"measurement_id" integer NOT NULL,
	"filename" text NOT NULL,
	"original_filename" text NOT NULL,
	"file_path" text NOT NULL,
	"file_size" integer,
	"content_type" text,
	"uploaded_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "measurements" (
	"id" serial PRIMARY KEY NOT NULL,
	"client" text NOT NULL,
	"contract_date" text NOT NULL,
	"time" text,
	"ticket" text,
	"net_weight" numeric(10, 2),
	"final_disposition" numeric(10, 2),
	"amount_to_pay" numeric(10, 2) NOT NULL,
	"aliquot" numeric(5, 2) NOT NULL,
	"iss" numeric(10, 2) NOT NULL,
	"ir" numeric(10, 2) NOT NULL,
	"driver" text NOT NULL,
	"driver_id" integer,
	"tipo_medicao" text,
	"plate" text NOT NULL,
	"km_inicial" numeric(8, 2),
	"km_final" numeric(8, 2),
	"custo_viagem" numeric(10, 2),
	"price_per_ton" numeric(10, 2),
	"iss_rate" numeric(5, 2),
	"ir_rate" numeric(5, 2),
	"contract_id" integer,
	"observations" text,
	"status" "measurement_status" DEFAULT 'Em Aberto' NOT NULL,
	"user_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "permission_group_permissions" (
	"permission_group_id" integer NOT NULL,
	"permission_id" integer NOT NULL,
	CONSTRAINT "permission_group_permissions_permission_group_id_permission_id_pk" PRIMARY KEY("permission_group_id","permission_id")
);
--> statement-breakpoint
CREATE TABLE "permission_groups" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "permission_groups_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "permissions" (
	"id" serial PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"module" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "permissions_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "user_permission_groups" (
	"user_id" text NOT NULL,
	"permission_group_id" integer NOT NULL,
	CONSTRAINT "user_permission_groups_user_id_permission_group_id_pk" PRIMARY KEY("user_id","permission_group_id")
);
--> statement-breakpoint
CREATE TABLE "supplier_attachments" (
	"id" serial PRIMARY KEY NOT NULL,
	"supplier_id" integer NOT NULL,
	"filename" text NOT NULL,
	"original_filename" text NOT NULL,
	"file_path" text,
	"file_size" integer,
	"content_type" text,
	"uploaded_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "supplier_contract_attachments" (
	"id" serial PRIMARY KEY NOT NULL,
	"contract_id" integer NOT NULL,
	"filename" text NOT NULL,
	"original_filename" text NOT NULL,
	"file_path" text,
	"file_size" integer,
	"content_type" text,
	"uploaded_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "supplier_contracts" (
	"id" serial PRIMARY KEY NOT NULL,
	"supplier_id" integer NOT NULL,
	"contract_number" text,
	"title" text NOT NULL,
	"description" text,
	"contract_type" text,
	"contract_value" numeric(12, 2),
	"monthly_value" numeric(12, 2),
	"unit_type" text,
	"total_quantity" numeric(10, 2),
	"consumed_quantity" numeric(10, 2) DEFAULT '0',
	"start_date" timestamp with time zone NOT NULL,
	"end_date" timestamp with time zone NOT NULL,
	"status" "supplier_contract_status" DEFAULT 'Ativo' NOT NULL,
	"progress_percentage" integer DEFAULT 0,
	"payment_terms" text,
	"delivery_terms" text,
	"observations" text,
	"notification_count" integer DEFAULT 0,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "supplier_extra_contacts" (
	"id" serial PRIMARY KEY NOT NULL,
	"supplier_id" integer NOT NULL,
	"contact_type" "supplier_contact_type" NOT NULL,
	"value" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "suppliers" (
	"id" serial PRIMARY KEY NOT NULL,
	"tipo_pessoa" "tipo_pessoa",
	"razao_social" text,
	"nome_fantasia" text,
	"documento" text,
	"inscricao_estadual" text,
	"inscricao_municipal" text,
	"endereco" text,
	"numero" text,
	"complemento" text,
	"bairro" text,
	"cidade" text,
	"estado" text,
	"cep" text,
	"email" text,
	"telefone" text,
	"celular" text,
	"contato_responsavel" text,
	"banco" text,
	"agencia" text,
	"conta" text,
	"tipo_conta" "tipo_conta",
	"pix" text,
	"categoria" text,
	"observacoes" text,
	"status" "supplier_status" DEFAULT 'Ativo' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "suppliers_documento_unique" UNIQUE("documento")
);
--> statement-breakpoint
CREATE TABLE "activity_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"action" text NOT NULL,
	"entity" text NOT NULL,
	"entity_id" text,
	"details" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "comments" (
	"id" serial PRIMARY KEY NOT NULL,
	"text" text NOT NULL,
	"implement_id" integer,
	"vehicle_id" integer,
	"driver_id" integer,
	"supply_id" integer,
	"user_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "dashboard_client_locations" (
	"id" serial PRIMARY KEY NOT NULL,
	"state" text NOT NULL,
	"city" text NOT NULL,
	"client_count" integer DEFAULT 0 NOT NULL,
	"observations" text,
	"user_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "dashboard_contracts" (
	"id" serial PRIMARY KEY NOT NULL,
	"client_name" text NOT NULL,
	"contract_value" text NOT NULL,
	"monthly_value" text NOT NULL,
	"start_date" timestamp with time zone NOT NULL,
	"end_date" timestamp with time zone NOT NULL,
	"status" text DEFAULT 'Ativo' NOT NULL,
	"profit_percentage" text DEFAULT '0' NOT NULL,
	"description" text,
	"observations" text,
	"title" text,
	"total_quantity" numeric(10, 2) DEFAULT '0',
	"consumed_quantity" numeric(10, 2) DEFAULT '0',
	"progress_percentage" integer DEFAULT 0,
	"unit_price" numeric(10, 2) DEFAULT '0',
	"user_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "dashboard_routes" (
	"id" serial PRIMARY KEY NOT NULL,
	"origin" text NOT NULL,
	"destination" text NOT NULL,
	"company" text NOT NULL,
	"driver" text NOT NULL,
	"vehicle_plate" text NOT NULL,
	"weight_tons" text NOT NULL,
	"status" text DEFAULT 'Em andamento' NOT NULL,
	"estimated_duration" text,
	"observations" text,
	"user_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "dashboard_waste_types" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"quantity_tons" text NOT NULL,
	"collection_date" timestamp with time zone NOT NULL,
	"location" text NOT NULL,
	"client_name" text NOT NULL,
	"color_code" text,
	"observations" text,
	"user_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "system_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"action" text NOT NULL,
	"module" text NOT NULL,
	"description" text,
	"ip_address" text,
	"user_agent" text,
	"entity_type" text,
	"entity_id" integer,
	"old_values" jsonb,
	"new_values" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "auth_accounts" ADD CONSTRAINT "auth_accounts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "client_attachments" ADD CONSTRAINT "client_attachments_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "client_extra_contacts" ADD CONSTRAINT "client_extra_contacts_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contract_attachments" ADD CONSTRAINT "contract_attachments_contract_id_contracts_id_fk" FOREIGN KEY ("contract_id") REFERENCES "public"."contracts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contracts" ADD CONSTRAINT "contracts_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contracts" ADD CONSTRAINT "contracts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "account_attachments" ADD CONSTRAINT "account_attachments_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "installments" ADD CONSTRAINT "installments_transaction_id_transactions_id_fk" FOREIGN KEY ("transaction_id") REFERENCES "public"."transactions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transaction_attachments" ADD CONSTRAINT "transaction_attachments_transaction_id_transactions_id_fk" FOREIGN KEY ("transaction_id") REFERENCES "public"."transactions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_payment_method_id_payment_methods_id_fk" FOREIGN KEY ("payment_method_id") REFERENCES "public"."payment_methods"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_bank_account_id_bank_accounts_id_fk" FOREIGN KEY ("bank_account_id") REFERENCES "public"."bank_accounts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_cost_center_id_cost_centers_id_fk" FOREIGN KEY ("cost_center_id") REFERENCES "public"."cost_centers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "driver_attachments" ADD CONSTRAINT "driver_attachments_driver_id_drivers_id_fk" FOREIGN KEY ("driver_id") REFERENCES "public"."drivers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "implement_attachments" ADD CONSTRAINT "implement_attachments_implement_id_implements_id_fk" FOREIGN KEY ("implement_id") REFERENCES "public"."implements"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "implements" ADD CONSTRAINT "implements_veiculo_id_vehicles_id_fk" FOREIGN KEY ("veiculo_id") REFERENCES "public"."vehicles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "supply_attachments" ADD CONSTRAINT "supply_attachments_supply_id_supplies_id_fk" FOREIGN KEY ("supply_id") REFERENCES "public"."supplies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehicle_attachments" ADD CONSTRAINT "vehicle_attachments_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "incident_attachments" ADD CONSTRAINT "incident_attachments_incident_id_incidents_id_fk" FOREIGN KEY ("incident_id") REFERENCES "public"."incidents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "incidents" ADD CONSTRAINT "incidents_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "measurement_attachments" ADD CONSTRAINT "measurement_attachments_measurement_id_measurements_id_fk" FOREIGN KEY ("measurement_id") REFERENCES "public"."measurements"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "measurements" ADD CONSTRAINT "measurements_contract_id_contracts_id_fk" FOREIGN KEY ("contract_id") REFERENCES "public"."contracts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "measurements" ADD CONSTRAINT "measurements_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "permission_group_permissions" ADD CONSTRAINT "permission_group_permissions_permission_group_id_permission_groups_id_fk" FOREIGN KEY ("permission_group_id") REFERENCES "public"."permission_groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "permission_group_permissions" ADD CONSTRAINT "permission_group_permissions_permission_id_permissions_id_fk" FOREIGN KEY ("permission_id") REFERENCES "public"."permissions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_permission_groups" ADD CONSTRAINT "user_permission_groups_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_permission_groups" ADD CONSTRAINT "user_permission_groups_permission_group_id_permission_groups_id_fk" FOREIGN KEY ("permission_group_id") REFERENCES "public"."permission_groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "supplier_attachments" ADD CONSTRAINT "supplier_attachments_supplier_id_suppliers_id_fk" FOREIGN KEY ("supplier_id") REFERENCES "public"."suppliers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "supplier_contract_attachments" ADD CONSTRAINT "supplier_contract_attachments_contract_id_supplier_contracts_id_fk" FOREIGN KEY ("contract_id") REFERENCES "public"."supplier_contracts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "supplier_contracts" ADD CONSTRAINT "supplier_contracts_supplier_id_suppliers_id_fk" FOREIGN KEY ("supplier_id") REFERENCES "public"."suppliers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "supplier_extra_contacts" ADD CONSTRAINT "supplier_extra_contacts_supplier_id_suppliers_id_fk" FOREIGN KEY ("supplier_id") REFERENCES "public"."suppliers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comments" ADD CONSTRAINT "comments_implement_id_implements_id_fk" FOREIGN KEY ("implement_id") REFERENCES "public"."implements"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comments" ADD CONSTRAINT "comments_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comments" ADD CONSTRAINT "comments_driver_id_drivers_id_fk" FOREIGN KEY ("driver_id") REFERENCES "public"."drivers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comments" ADD CONSTRAINT "comments_supply_id_supplies_id_fk" FOREIGN KEY ("supply_id") REFERENCES "public"."supplies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comments" ADD CONSTRAINT "comments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dashboard_client_locations" ADD CONSTRAINT "dashboard_client_locations_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dashboard_contracts" ADD CONSTRAINT "dashboard_contracts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dashboard_routes" ADD CONSTRAINT "dashboard_routes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dashboard_waste_types" ADD CONSTRAINT "dashboard_waste_types_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "system_logs" ADD CONSTRAINT "system_logs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "auth_accounts_user_id_idx" ON "auth_accounts" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "auth_accounts_provider_idx" ON "auth_accounts" USING btree ("provider_id");--> statement-breakpoint
CREATE INDEX "sessions_user_id_idx" ON "sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "sessions_token_idx" ON "sessions" USING btree ("token");--> statement-breakpoint
CREATE INDEX "users_email_idx" ON "users" USING btree ("email");--> statement-breakpoint
CREATE INDEX "users_status_idx" ON "users" USING btree ("status");--> statement-breakpoint
CREATE INDEX "verification_identifier_idx" ON "verification" USING btree ("identifier");--> statement-breakpoint
CREATE INDEX "client_attachments_client_id_idx" ON "client_attachments" USING btree ("client_id");--> statement-breakpoint
CREATE INDEX "client_extra_contacts_client_id_idx" ON "client_extra_contacts" USING btree ("client_id");--> statement-breakpoint
CREATE INDEX "clients_cnpj_idx" ON "clients" USING btree ("cnpj");--> statement-breakpoint
CREATE INDEX "clients_razao_social_idx" ON "clients" USING btree ("razao_social");--> statement-breakpoint
CREATE INDEX "clients_status_idx" ON "clients" USING btree ("status");--> statement-breakpoint
CREATE INDEX "contract_attachments_contract_id_idx" ON "contract_attachments" USING btree ("contract_id");--> statement-breakpoint
CREATE INDEX "contracts_contract_number_idx" ON "contracts" USING btree ("contract_number");--> statement-breakpoint
CREATE INDEX "contracts_client_id_idx" ON "contracts" USING btree ("client_id");--> statement-breakpoint
CREATE INDEX "contracts_status_idx" ON "contracts" USING btree ("status");--> statement-breakpoint
CREATE INDEX "contracts_start_date_idx" ON "contracts" USING btree ("start_date");--> statement-breakpoint
CREATE INDEX "contracts_end_date_idx" ON "contracts" USING btree ("end_date");--> statement-breakpoint
CREATE INDEX "contracts_user_id_idx" ON "contracts" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "account_attachments_account_id_idx" ON "account_attachments" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "account_categories_name_idx" ON "account_categories" USING btree ("name");--> statement-breakpoint
CREATE INDEX "accounts_due_date_idx" ON "accounts" USING btree ("due_date");--> statement-breakpoint
CREATE INDEX "accounts_account_type_idx" ON "accounts" USING btree ("account_type");--> statement-breakpoint
CREATE INDEX "accounts_status_idx" ON "accounts" USING btree ("status");--> statement-breakpoint
CREATE INDEX "accounts_user_id_idx" ON "accounts" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "bank_accounts_bank_name_idx" ON "bank_accounts" USING btree ("bank_name");--> statement-breakpoint
CREATE INDEX "bank_accounts_is_active_idx" ON "bank_accounts" USING btree ("is_active");--> statement-breakpoint
CREATE INDEX "cost_centers_code_idx" ON "cost_centers" USING btree ("code");--> statement-breakpoint
CREATE INDEX "cost_centers_name_idx" ON "cost_centers" USING btree ("name");--> statement-breakpoint
CREATE INDEX "installments_transaction_id_idx" ON "installments" USING btree ("transaction_id");--> statement-breakpoint
CREATE INDEX "installments_due_date_idx" ON "installments" USING btree ("due_date");--> statement-breakpoint
CREATE INDEX "installments_status_idx" ON "installments" USING btree ("status");--> statement-breakpoint
CREATE INDEX "installments_transaction_number_idx" ON "installments" USING btree ("transaction_id","installment_number");--> statement-breakpoint
CREATE INDEX "payment_methods_name_idx" ON "payment_methods" USING btree ("name");--> statement-breakpoint
CREATE INDEX "transaction_attachments_transaction_id_idx" ON "transaction_attachments" USING btree ("transaction_id");--> statement-breakpoint
CREATE INDEX "transactions_transaction_type_idx" ON "transactions" USING btree ("transaction_type");--> statement-breakpoint
CREATE INDEX "transactions_transaction_date_idx" ON "transactions" USING btree ("transaction_date");--> statement-breakpoint
CREATE INDEX "transactions_status_idx" ON "transactions" USING btree ("status");--> statement-breakpoint
CREATE INDEX "transactions_user_id_idx" ON "transactions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "transactions_payment_method_id_idx" ON "transactions" USING btree ("payment_method_id");--> statement-breakpoint
CREATE INDEX "transactions_bank_account_id_idx" ON "transactions" USING btree ("bank_account_id");--> statement-breakpoint
CREATE INDEX "transactions_cost_center_id_idx" ON "transactions" USING btree ("cost_center_id");--> statement-breakpoint
CREATE INDEX "driver_attachments_driver_id_idx" ON "driver_attachments" USING btree ("driver_id");--> statement-breakpoint
CREATE INDEX "drivers_cpf_idx" ON "drivers" USING btree ("cpf");--> statement-breakpoint
CREATE INDEX "drivers_email_idx" ON "drivers" USING btree ("email");--> statement-breakpoint
CREATE INDEX "drivers_status_idx" ON "drivers" USING btree ("status");--> statement-breakpoint
CREATE INDEX "implement_attachments_implement_id_idx" ON "implement_attachments" USING btree ("implement_id");--> statement-breakpoint
CREATE INDEX "implements_chassi_idx" ON "implements" USING btree ("chassi");--> statement-breakpoint
CREATE INDEX "implements_placa_idx" ON "implements" USING btree ("placa");--> statement-breakpoint
CREATE INDEX "implements_veiculo_id_idx" ON "implements" USING btree ("veiculo_id");--> statement-breakpoint
CREATE INDEX "implements_status_idx" ON "implements" USING btree ("status");--> statement-breakpoint
CREATE INDEX "supplies_placa_idx" ON "supplies" USING btree ("placa");--> statement-breakpoint
CREATE INDEX "supplies_data_hora_idx" ON "supplies" USING btree ("data_hora");--> statement-breakpoint
CREATE INDEX "supplies_status_idx" ON "supplies" USING btree ("status");--> statement-breakpoint
CREATE INDEX "supply_attachments_supply_id_idx" ON "supply_attachments" USING btree ("supply_id");--> statement-breakpoint
CREATE INDEX "vehicle_attachments_vehicle_id_idx" ON "vehicle_attachments" USING btree ("vehicle_id");--> statement-breakpoint
CREATE INDEX "vehicles_placa_idx" ON "vehicles" USING btree ("placa");--> statement-breakpoint
CREATE INDEX "vehicles_chassi_idx" ON "vehicles" USING btree ("chassi");--> statement-breakpoint
CREATE INDEX "vehicles_status_idx" ON "vehicles" USING btree ("status");--> statement-breakpoint
CREATE INDEX "incident_attachments_incident_id_idx" ON "incident_attachments" USING btree ("incident_id");--> statement-breakpoint
CREATE INDEX "incidents_incident_type_idx" ON "incidents" USING btree ("incident_type");--> statement-breakpoint
CREATE INDEX "incidents_status_idx" ON "incidents" USING btree ("status");--> statement-breakpoint
CREATE INDEX "incidents_user_id_idx" ON "incidents" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "incidents_date_idx" ON "incidents" USING btree ("date");--> statement-breakpoint
CREATE INDEX "measurement_attachments_measurement_id_idx" ON "measurement_attachments" USING btree ("measurement_id");--> statement-breakpoint
CREATE INDEX "measurements_contract_id_idx" ON "measurements" USING btree ("contract_id");--> statement-breakpoint
CREATE INDEX "measurements_user_id_idx" ON "measurements" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "measurements_driver_id_idx" ON "measurements" USING btree ("driver_id");--> statement-breakpoint
CREATE INDEX "measurements_status_idx" ON "measurements" USING btree ("status");--> statement-breakpoint
CREATE INDEX "measurements_contract_date_idx" ON "measurements" USING btree ("contract_date");--> statement-breakpoint
CREATE INDEX "measurements_plate_idx" ON "measurements" USING btree ("plate");--> statement-breakpoint
CREATE INDEX "pgp_permission_group_id_idx" ON "permission_group_permissions" USING btree ("permission_group_id");--> statement-breakpoint
CREATE INDEX "pgp_permission_id_idx" ON "permission_group_permissions" USING btree ("permission_id");--> statement-breakpoint
CREATE INDEX "permission_groups_name_idx" ON "permission_groups" USING btree ("name");--> statement-breakpoint
CREATE INDEX "permissions_code_idx" ON "permissions" USING btree ("code");--> statement-breakpoint
CREATE INDEX "permissions_module_idx" ON "permissions" USING btree ("module");--> statement-breakpoint
CREATE INDEX "upg_user_id_idx" ON "user_permission_groups" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "upg_permission_group_id_idx" ON "user_permission_groups" USING btree ("permission_group_id");--> statement-breakpoint
CREATE INDEX "supplier_attachments_supplier_id_idx" ON "supplier_attachments" USING btree ("supplier_id");--> statement-breakpoint
CREATE INDEX "supplier_contract_attachments_contract_id_idx" ON "supplier_contract_attachments" USING btree ("contract_id");--> statement-breakpoint
CREATE INDEX "supplier_contracts_supplier_id_idx" ON "supplier_contracts" USING btree ("supplier_id");--> statement-breakpoint
CREATE INDEX "supplier_contracts_status_idx" ON "supplier_contracts" USING btree ("status");--> statement-breakpoint
CREATE INDEX "supplier_contracts_start_date_idx" ON "supplier_contracts" USING btree ("start_date");--> statement-breakpoint
CREATE INDEX "supplier_contracts_end_date_idx" ON "supplier_contracts" USING btree ("end_date");--> statement-breakpoint
CREATE INDEX "supplier_extra_contacts_supplier_id_idx" ON "supplier_extra_contacts" USING btree ("supplier_id");--> statement-breakpoint
CREATE INDEX "suppliers_documento_idx" ON "suppliers" USING btree ("documento");--> statement-breakpoint
CREATE INDEX "suppliers_razao_social_idx" ON "suppliers" USING btree ("razao_social");--> statement-breakpoint
CREATE INDEX "suppliers_status_idx" ON "suppliers" USING btree ("status");--> statement-breakpoint
CREATE INDEX "activity_logs_action_idx" ON "activity_logs" USING btree ("action");--> statement-breakpoint
CREATE INDEX "activity_logs_entity_idx" ON "activity_logs" USING btree ("entity");--> statement-breakpoint
CREATE INDEX "activity_logs_created_at_idx" ON "activity_logs" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "comments_user_id_idx" ON "comments" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "comments_implement_id_idx" ON "comments" USING btree ("implement_id");--> statement-breakpoint
CREATE INDEX "comments_vehicle_id_idx" ON "comments" USING btree ("vehicle_id");--> statement-breakpoint
CREATE INDEX "comments_driver_id_idx" ON "comments" USING btree ("driver_id");--> statement-breakpoint
CREATE INDEX "comments_supply_id_idx" ON "comments" USING btree ("supply_id");--> statement-breakpoint
CREATE INDEX "dashboard_client_locations_user_id_idx" ON "dashboard_client_locations" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "dashboard_client_locations_state_idx" ON "dashboard_client_locations" USING btree ("state");--> statement-breakpoint
CREATE INDEX "dashboard_contracts_user_id_idx" ON "dashboard_contracts" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "dashboard_contracts_status_idx" ON "dashboard_contracts" USING btree ("status");--> statement-breakpoint
CREATE INDEX "dashboard_routes_user_id_idx" ON "dashboard_routes" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "dashboard_routes_status_idx" ON "dashboard_routes" USING btree ("status");--> statement-breakpoint
CREATE INDEX "dashboard_waste_types_user_id_idx" ON "dashboard_waste_types" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "dashboard_waste_types_collection_date_idx" ON "dashboard_waste_types" USING btree ("collection_date");--> statement-breakpoint
CREATE INDEX "system_logs_user_id_idx" ON "system_logs" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "system_logs_action_idx" ON "system_logs" USING btree ("action");--> statement-breakpoint
CREATE INDEX "system_logs_module_idx" ON "system_logs" USING btree ("module");--> statement-breakpoint
CREATE INDEX "system_logs_entity_type_idx" ON "system_logs" USING btree ("entity_type");--> statement-breakpoint
CREATE INDEX "system_logs_created_at_idx" ON "system_logs" USING btree ("created_at");