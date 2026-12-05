import { diaNoFuso } from "./horario.js";
import type { Situacao } from "./situacao.js";

// O valor que o pedido leva no lugar do profissional (RF-025).
export const SEM_PREFERENCIA = "sem-preferencia";

export const CRITERIOS = ["menos-atendimentos", "aleatorio"] as const;
export type Criterio = (typeof CRITERIOS)[number];

// "sorteio" vem de fora: o nucleo nao sorteia.
export type Candidato = { id: string; atendimentos: number; sorteio: number };

// Quem tentar primeiro. O destaque, quando ha, vem antes de todos (RF-027); os demais
// seguem o criterio, e com menos atendimentos o sorteio decide o empate (RF-028).
export function ordemDeAtribuicao(
  candidatos: Candidato[],
  criterio: Criterio,
  destaque: string | null = null,
) {
  const porMenos = criterio === "menos-atendimentos";
  const comum = (c: Candidato) => Number(c.id !== destaque);
  return [...candidatos]
    .sort(
      (a, b) =>
        comum(a) - comum(b) ||
        (porMenos ? a.atendimentos - b.atendimentos : 0) ||
        a.sorteio - b.sorteio,
    )
    .map((c) => c.id);
}

// Os agendados e concluidos de cada profissional no mes do horario escolhido; cancelado e
// falta nao contam (RD-026).
export function atendimentosNoMes(
  agendamentos: { profissionalId: string; inicio: Date; situacao: Situacao }[],
  inicio: Date,
  fuso: string,
) {
  const dia = diaNoFuso(fuso);
  const mes = (instante: Date) => dia(instante).slice(0, 7);
  const contagem = new Map<string, number>();
  for (const a of agendamentos) {
    if (a.situacao === "cancelado" || a.situacao === "falta") continue;
    if (mes(a.inicio) !== mes(inicio)) continue;
    contagem.set(a.profissionalId, (contagem.get(a.profissionalId) ?? 0) + 1);
  }
  return contagem;
}
