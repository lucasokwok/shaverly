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
