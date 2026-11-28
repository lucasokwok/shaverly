-- Impede, mesmo em pedidos simultaneos, dois agendamentos sobrepostos do mesmo
-- profissional (RD-014, ADR 0006). O intervalo [) permite comecar quando o outro termina.
CREATE EXTENSION IF NOT EXISTS btree_gist;--> statement-breakpoint
ALTER TABLE "agendamentos" ADD CONSTRAINT "agendamentos_sem_sobreposicao"
  EXCLUDE USING gist ("profissional_id" WITH =, tstzrange("inicio", "fim", '[)') WITH &&);
