CREATE TABLE "agendamentos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"barbearia_id" uuid NOT NULL,
	"cadastro_id" uuid,
	"nome_do_atendido" text,
	"profissional_id" uuid NOT NULL,
	"servico_id" uuid NOT NULL,
	"inicio" timestamp with time zone NOT NULL,
	"fim" timestamp with time zone NOT NULL,
	"preco_centavos" integer NOT NULL,
	CONSTRAINT "agendamentos_atendido_identificado" CHECK ("agendamentos"."cadastro_id" is not null or "agendamentos"."nome_do_atendido" is not null),
	CONSTRAINT "agendamentos_fim_depois_do_inicio" CHECK ("agendamentos"."fim" > "agendamentos"."inicio")
);
--> statement-breakpoint
CREATE TABLE "barbearias" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nome" text NOT NULL,
	"fuso" text DEFAULT 'America/Sao_Paulo' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cadastros_de_clientes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"barbearia_id" uuid NOT NULL,
	"nome" text NOT NULL,
	"telefone" text NOT NULL,
	CONSTRAINT "cadastros_telefone_unico" UNIQUE("barbearia_id","telefone"),
	CONSTRAINT "cadastros_da_barbearia" UNIQUE("barbearia_id","id")
);
--> statement-breakpoint
CREATE TABLE "profissionais" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"barbearia_id" uuid NOT NULL,
	"nome" text NOT NULL,
	CONSTRAINT "profissionais_da_barbearia" UNIQUE("barbearia_id","id")
);
--> statement-breakpoint
CREATE TABLE "servicos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"barbearia_id" uuid NOT NULL,
	"nome" text NOT NULL,
	"duracao_minutos" integer NOT NULL,
	"preco_centavos" integer NOT NULL,
	CONSTRAINT "servicos_da_barbearia" UNIQUE("barbearia_id","id"),
	CONSTRAINT "servicos_duracao_positiva" CHECK ("servicos"."duracao_minutos" > 0),
	CONSTRAINT "servicos_preco_nao_negativo" CHECK ("servicos"."preco_centavos" >= 0)
);
--> statement-breakpoint
CREATE TABLE "profissionais_servicos" (
	"barbearia_id" uuid NOT NULL,
	"profissional_id" uuid NOT NULL,
	"servico_id" uuid NOT NULL,
	CONSTRAINT "profissionais_servicos_profissional_id_servico_id_pk" PRIMARY KEY("profissional_id","servico_id")
);
--> statement-breakpoint
ALTER TABLE "agendamentos" ADD CONSTRAINT "agendamentos_barbearia_id_barbearias_id_fk" FOREIGN KEY ("barbearia_id") REFERENCES "public"."barbearias"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agendamentos" ADD CONSTRAINT "agendamentos_cadastro" FOREIGN KEY ("barbearia_id","cadastro_id") REFERENCES "public"."cadastros_de_clientes"("barbearia_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agendamentos" ADD CONSTRAINT "agendamentos_profissional" FOREIGN KEY ("barbearia_id","profissional_id") REFERENCES "public"."profissionais"("barbearia_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agendamentos" ADD CONSTRAINT "agendamentos_servico" FOREIGN KEY ("barbearia_id","servico_id") REFERENCES "public"."servicos"("barbearia_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cadastros_de_clientes" ADD CONSTRAINT "cadastros_de_clientes_barbearia_id_barbearias_id_fk" FOREIGN KEY ("barbearia_id") REFERENCES "public"."barbearias"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profissionais" ADD CONSTRAINT "profissionais_barbearia_id_barbearias_id_fk" FOREIGN KEY ("barbearia_id") REFERENCES "public"."barbearias"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "servicos" ADD CONSTRAINT "servicos_barbearia_id_barbearias_id_fk" FOREIGN KEY ("barbearia_id") REFERENCES "public"."barbearias"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profissionais_servicos" ADD CONSTRAINT "profissionais_servicos_barbearia_id_barbearias_id_fk" FOREIGN KEY ("barbearia_id") REFERENCES "public"."barbearias"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profissionais_servicos" ADD CONSTRAINT "vinculos_profissional" FOREIGN KEY ("barbearia_id","profissional_id") REFERENCES "public"."profissionais"("barbearia_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profissionais_servicos" ADD CONSTRAINT "vinculos_servico" FOREIGN KEY ("barbearia_id","servico_id") REFERENCES "public"."servicos"("barbearia_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "agendamentos_agenda" ON "agendamentos" USING btree ("barbearia_id","inicio");