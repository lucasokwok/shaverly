import type { Situacao } from "./api.js";

export const situacoes: Record<Situacao, string> = {
  agendado: "Agendado",
  concluido: "Concluído",
  falta: "Falta",
  cancelado: "Cancelado",
};

// O botao que leva o agendamento a cada situacao.
export const acoes: Record<Situacao, string> = {
  agendado: "Desfazer cancelamento",
  concluido: "Concluir",
  falta: "Registrar falta",
  cancelado: "Cancelar",
};

export const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function quando({ inicio, fuso }: { inicio: string; fuso: string }) {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: fuso,
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(inicio));
}
