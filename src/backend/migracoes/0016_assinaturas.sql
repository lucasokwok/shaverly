CREATE TABLE "assinaturas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"barbearia_id" uuid NOT NULL,
	"ficha_id" uuid NOT NULL,
	"plano_id" uuid NOT NULL,
	"preco_centavos" integer NOT NULL,
	"situacao" text DEFAULT 'pendente' NOT NULL,
	"referencia_no_gateway" text,
	"url_de_pagamento" text,
	CONSTRAINT "assinaturas_referencia_unica" UNIQUE("referencia_no_gateway"),
	CONSTRAINT "assinaturas_situacao_valida" CHECK ("assinaturas"."situacao" in ('pendente', 'ativa', 'em-atraso', 'cancelada'))
);
--> statement-breakpoint
ALTER TABLE "assinaturas" ADD CONSTRAINT "assinaturas_barbearia_id_barbearias_id_fk" FOREIGN KEY ("barbearia_id") REFERENCES "public"."barbearias"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assinaturas" ADD CONSTRAINT "assinaturas_ficha" FOREIGN KEY ("barbearia_id","ficha_id") REFERENCES "public"."fichas_de_clientes"("barbearia_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assinaturas" ADD CONSTRAINT "assinaturas_plano" FOREIGN KEY ("barbearia_id","plano_id") REFERENCES "public"."planos"("barbearia_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "assinaturas_uma_em_andamento" ON "assinaturas" USING btree ("barbearia_id","ficha_id") WHERE "assinaturas"."situacao" <> 'cancelada';