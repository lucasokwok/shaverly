-- So agendados e concluidos ocupam o horario; concluir antes do fim libera o restante.
-- Repete a regra de intervaloOcupado, no nucleo (RD-015, ADR 0006).
ALTER TABLE "agendamentos" DROP CONSTRAINT "agendamentos_sem_sobreposicao";--> statement-breakpoint
ALTER TABLE "agendamentos" ADD CONSTRAINT "agendamentos_sem_sobreposicao"
  EXCLUDE USING gist (
    "profissional_id" WITH =,
    tstzrange(
      "inicio",
      CASE WHEN "situacao" = 'concluido' THEN LEAST("fim", "situacao_alterada_em") ELSE "fim" END,
      '[)'
    ) WITH &&
  ) WHERE ("situacao" IN ('agendado', 'concluido'));
