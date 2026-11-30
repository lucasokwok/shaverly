import type { Situacao } from "./api.js";

export const situacoes: Record<Situacao, string> = {
  agendado: "Agendado",
  concluido: "Concluído",
  falta: "Falta",
  cancelado: "Cancelado",
};

// O botao que desfaz cada situacao, levando de volta a agendado.
const desfazer: Record<Situacao, string> = {
  agendado: "",
  concluido: "Desfazer conclusão",
  falta: "Desfazer falta",
  cancelado: "Desfazer cancelamento",
};

// O botao que leva o agendamento a cada situacao.
const acoes: Record<Exclude<Situacao, "agendado">, string> = {
  concluido: "Concluir",
  falta: "Registrar falta",
  cancelado: "Cancelar",
};

export const rotuloDaMudanca = (atual: Situacao, nova: Situacao) =>
  nova === "agendado" ? desfazer[atual] : acoes[nova];

export const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function quando({ inicio, fuso }: { inicio: string; fuso: string }) {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: fuso,
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(inicio));
}

export function hora(instante: string, fuso: string) {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: fuso, timeStyle: "short" }).format(
    new Date(instante),
  );
}
