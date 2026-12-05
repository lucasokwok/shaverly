CREATE TABLE "pagamentos_de_assinaturas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"barbearia_id" uuid NOT NULL,
	"assinatura_id" uuid NOT NULL,
	"valor_centavos" integer NOT NULL,
	"ciclo_inicio" timestamp with time zone NOT NULL,
	CONSTRAINT "pagamentos_um_por_ciclo" UNIQUE("assinatura_id","ciclo_inicio"),
	CONSTRAINT "pagamentos_valor_positivo" CHECK ("pagamentos_de_assinaturas"."valor_centavos" > 0)
);
--> statement-breakpoint
ALTER TABLE "pagamentos_de_assinaturas" ADD CONSTRAINT "pagamentos_de_assinaturas_barbearia_id_barbearias_id_fk" FOREIGN KEY ("barbearia_id") REFERENCES "public"."barbearias"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pagamentos_de_assinaturas" ADD CONSTRAINT "pagamentos_assinatura" FOREIGN KEY ("barbearia_id","assinatura_id") REFERENCES "public"."assinaturas"("barbearia_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
-- As assinaturas que ja existem ganham o pagamento do ultimo ciclo pago (RD-025). As
-- renovacoes anteriores a ele nao foram guardadas.
INSERT INTO "pagamentos_de_assinaturas" ("barbearia_id", "assinatura_id", "valor_centavos", "ciclo_inicio")
SELECT "barbearia_id", "id", "preco_centavos", "ciclo_inicio" FROM "assinaturas" WHERE "ciclo_inicio" IS NOT NULL;
