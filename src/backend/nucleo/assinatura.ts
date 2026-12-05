// Situacoes de uma assinatura (RF-082).
export const SITUACOES_DA_ASSINATURA = ["pendente", "ativa", "em-atraso", "cancelada"] as const;
export type SituacaoDaAssinatura = (typeof SITUACOES_DA_ASSINATURA)[number];

export type ErroDeAssinatura = "plano-nao-encontrado" | "assinatura-em-andamento";

// O cliente tem no maximo uma assinatura nao cancelada em cada barbearia (RF-080).
export function decidirAssinatura<Plano>(plano: Plano | null, doCliente: SituacaoDaAssinatura[]) {
  const recusar = (erro: ErroDeAssinatura) => ({ ok: false as const, erro });
  if (!plano) return recusar("plano-nao-encontrado");
  if (doCliente.some((s) => s !== "cancelada")) return recusar("assinatura-em-andamento");
  return { ok: true as const, plano };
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
