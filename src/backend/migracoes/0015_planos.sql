CREATE TABLE "planos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"barbearia_id" uuid NOT NULL,
	"nome" text NOT NULL,
	"descricao" text NOT NULL,
	"preco_centavos" integer NOT NULL,
	CONSTRAINT "planos_da_barbearia" UNIQUE("barbearia_id","id"),
	CONSTRAINT "planos_preco_positivo" CHECK ("planos"."preco_centavos" > 0)
);
--> statement-breakpoint
CREATE TABLE "planos_servicos" (
	"barbearia_id" uuid NOT NULL,
	"plano_id" uuid NOT NULL,
	"servico_id" uuid NOT NULL,
	"cota_titular" integer NOT NULL,
	"cota_dependentes" integer NOT NULL,
	CONSTRAINT "planos_servicos_plano_id_servico_id_pk" PRIMARY KEY("plano_id","servico_id"),
	CONSTRAINT "planos_servicos_cotas_validas" CHECK ("planos_servicos"."cota_titular" >= 0 and "planos_servicos"."cota_dependentes" >= 0 and "planos_servicos"."cota_titular" + "planos_servicos"."cota_dependentes" > 0)
);
--> statement-breakpoint
ALTER TABLE "planos" ADD CONSTRAINT "planos_barbearia_id_barbearias_id_fk" FOREIGN KEY ("barbearia_id") REFERENCES "public"."barbearias"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "planos_servicos" ADD CONSTRAINT "planos_servicos_barbearia_id_barbearias_id_fk" FOREIGN KEY ("barbearia_id") REFERENCES "public"."barbearias"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "planos_servicos" ADD CONSTRAINT "planos_servicos_plano" FOREIGN KEY ("barbearia_id","plano_id") REFERENCES "public"."planos"("barbearia_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "planos_servicos" ADD CONSTRAINT "planos_servicos_servico" FOREIGN KEY ("barbearia_id","servico_id") REFERENCES "public"."servicos"("barbearia_id","id") ON DELETE no action ON UPDATE no action;