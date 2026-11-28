-- Quem foi concluido antes do fim ocupa o horario so ate o termino (RD-015, ADR 0006).
UPDATE "agendamentos" SET "terminado_em" = "situacao_alterada_em"
  WHERE "situacao" = 'concluido' AND "situacao_alterada_em" < "fim";--> statement-breakpoint
ALTER TABLE "agendamentos" DROP CONSTRAINT "agendamentos_sem_sobreposicao";--> statement-breakpoint
ALTER TABLE "agendamentos" ADD CONSTRAINT "agendamentos_sem_sobreposicao"
  EXCLUDE USING gist (
    "profissional_id" WITH =,
    tstzrange(
      "inicio",
      CASE WHEN "situacao" = 'concluido' THEN COALESCE("terminado_em", "fim") ELSE "fim" END,
      '[)'
    ) WITH &&
  ) WHERE ("situacao" IN ('agendado', 'concluido'));
