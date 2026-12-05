ALTER TABLE "agendamentos" DROP CONSTRAINT "agendamentos_cancelado_por_valido";--> statement-breakpoint
ALTER TABLE "assinaturas" ADD COLUMN "em_atraso_desde" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "agendamentos" ADD CONSTRAINT "agendamentos_cancelado_por_valido" CHECK ("agendamentos"."cancelado_por" in ('barbearia', 'cliente', 'falta-de-pagamento'));