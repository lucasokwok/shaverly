import type { AgendamentoDoCliente, MinhaAssinatura, Situacao } from "./api.js";

export const situacoes: Record<Situacao, string> = {
  agendado: "Agendado",
  concluido: "Concluído",
  falta: "Falta",
  cancelado: "Cancelado",
};

export const situacoesDaAssinatura: Record<MinhaAssinatura["situacao"], string> = {
  pendente: "Pendente",
  ativa: "Ativa",
  "em-atraso": "Em atraso",
  cancelada: "Cancelada",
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

// O mesmo lugar da tela mostra a recusa e o que deu certo.
export const tomDoAviso = (aviso: string) => (/salvo\.$/i.test(aviso) ? "sucesso" : undefined);

export const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

// Um dia agendavel, como "terça-feira, 01/12/2026".
export const diaPorExtenso = (dia: string) =>
  new Intl.DateTimeFormat("pt-BR", {
    timeZone: "UTC",
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(`${dia}T00:00:00Z`));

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

// Quem sera atendido e, se for dependente, de quem.
export const atendido = (a: { atendido: string; responsavel?: string | null }) =>
  a.atendido + (a.responsavel ? ` (dependente de ${a.responsavel})` : "");

// No agendamento pelo plano, o preco nao aparece (RF-085), salvo se ficou sem pagamento
// (RF-086).
export function valor(a: { precoCentavos: number; peloPlano: boolean; naoPago: boolean }) {
  const preco = moeda.format(a.precoCentavos / 100);
  if (a.naoPago) return `pelo plano · não pago · ${preco}`;
  return a.peloPlano ? "pelo plano" : preco;
}

// Os cancelamentos pelo sistema dizem o motivo (RF-086, RF-087).
export function situacaoLida(a: Pick<AgendamentoDoCliente, "situacao" | "canceladoPor">) {
  if (a.canceladoPor === "falta-de-pagamento") return "Cancelado por falta de pagamento";
  if (a.canceladoPor === "fim-da-assinatura") return "Cancelado pelo fim da assinatura";
  return situacoes[a.situacao];
}

// A opcao em que o sistema escolhe o profissional (RF-025).
export const SEM_PREFERENCIA = "sem-preferencia";
