ALTER TABLE "servicos" ADD COLUMN "comissao_avulso" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "servicos" ADD COLUMN "comissao_plano" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "servicos" ADD CONSTRAINT "servicos_comissao_avulso_valida" CHECK ("servicos"."comissao_avulso" between 0 and 100);--> statement-breakpoint
ALTER TABLE "servicos" ADD CONSTRAINT "servicos_comissao_plano_valida" CHECK ("servicos"."comissao_plano" between 0 and 100);