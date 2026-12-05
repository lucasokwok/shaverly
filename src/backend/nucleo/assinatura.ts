import { diaNoFuso } from "./horario.js";

// Situacoes de uma assinatura (RF-082).
export const SITUACOES_DA_ASSINATURA = ["pendente", "ativa", "em-atraso", "cancelada"] as const;
export type SituacaoDaAssinatura = (typeof SITUACOES_DA_ASSINATURA)[number];

export type ErroDeAssinatura =
  | "plano-nao-encontrado"
  | "plano-desativado"
  | "assinatura-em-andamento"
  | "ciclo-ainda-pago";

type Vigencia = { situacao: SituacaoDaAssinatura; cicloFim: Date | null };
type Momento = { fuso: string; agora: Date };

// A cancelada ainda vale ate a vespera do fim do ciclo pago (RF-087).
export function vigente({ situacao, cicloFim }: Vigencia, { fuso, agora }: Momento) {
  const dia = diaNoFuso(fuso);
  return situacao !== "cancelada" || (cicloFim !== null && dia(agora) < dia(cicloFim));
}

// Quem o dono ve na lista: ja pagou, e a assinatura ainda vale (RF-088).
export function eAssinante(assinatura: Vigencia, momento: Momento) {
  return assinatura.situacao !== "pendente" && vigente(assinatura, momento);
}

// O cliente tem no maximo uma assinatura vigente em cada barbearia (RF-080, RF-087).
export function decidirAssinatura<Plano extends { desativado: boolean }>(
  plano: Plano | null,
  doCliente: Vigencia[],
  momento: Momento,
) {
  const recusar = (erro: ErroDeAssinatura) => ({ ok: false as const, erro });
  if (!plano) return recusar("plano-nao-encontrado");
  // O plano desativado nao aceita novas assinaturas; as existentes continuam (RF-078).
  if (plano.desativado) return recusar("plano-desativado");
  if (doCliente.some((a) => a.situacao !== "cancelada")) return recusar("assinatura-em-andamento");
  if (doCliente.some((a) => vigente(a, momento))) return recusar("ciclo-ainda-pago");
  return { ok: true as const, plano };
}

// O cliente cancela quando quiser a assinatura ja paga (RF-087). A pendente e abandonada.
export function decidirCancelamento({ situacao }: { situacao: SituacaoDaAssinatura }) {
  if (situacao === "ativa" || situacao === "em-atraso") return { ok: true as const };
  return { ok: false as const, erro: "assinatura-nao-cancelavel" as const };
}

// O que o gateway informa sobre uma cobranca (RF-018).
export type EventoDePagamento = {
  resultado: "confirmado" | "recusado";
  // O ciclo que a cobranca paga: comeca em "em" e vai ate a proxima.
  em: Date;
  proximaCobranca: Date;
};

type CicloAtual = {
  situacao: SituacaoDaAssinatura;
  cicloFim: Date | null;
};

// Devolve o que muda, ou null quando o evento nao muda nada: repetido, antigo, recusa de
// quem ainda nao foi ativo ou assinatura cancelada (RF-082, RF-083).
export function aplicarPagamento(atual: CicloAtual, evento: EventoDePagamento) {
  if (atual.situacao === "cancelada") return null;
  // O ciclo desta cobranca, ou um posterior, ja foi pago.
  if (atual.cicloFim && evento.proximaCobranca <= atual.cicloFim) return null;
  if (evento.resultado === "recusado") {
    return atual.situacao === "ativa" ? { situacao: "em-atraso" as const } : null;
  }
  const { em: cicloInicio, proximaCobranca: cicloFim } = evento;
  return { situacao: "ativa" as const, cicloInicio, cicloFim };
}

// A pagina de pagamento venceu ou foi cancelada sem pagamento (RF-082).
export function aoEncerrarCobranca({ situacao }: { situacao: SituacaoDaAssinatura }) {
  return situacao === "pendente" ? { situacao: "cancelada" as const } : null;
}
