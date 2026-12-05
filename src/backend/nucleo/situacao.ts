import type { Intervalo } from "./disponibilidade.js";

export const SITUACOES = ["agendado", "concluido", "falta", "cancelado"] as const;
export type Situacao = (typeof SITUACOES)[number];

// Quem cancelou (RF-059). Os dois ultimos sao cancelamentos pelo sistema (RF-086, RF-087).
export const CANCELADO_POR = ["barbearia", "cliente", "falta-de-pagamento", "fim-da-assinatura"] as const;
export type CanceladoPor = (typeof CANCELADO_POR)[number];

export type Registro = Intervalo & {
  situacao: Situacao;
  situacaoAlteradaEm: Date | null;
  // Quando o atendimento terminou, se concluido antes do fim.
  terminadoEm: Date | null;
  canceladoPor?: CanceladoPor | null;
};

export type DecisaoDeSituacao =
  | { ok: true; situacao: Situacao; situacaoAlteradaEm: Date; terminadoEm: Date | null }
  | { ok: false; erro: "mudanca-nao-permitida" };

// Sem intervencao da barbearia, o atendimento que passou do fim e presumido concluido (RD-015).
export function situacaoAtual(
  { situacao, fim }: Pick<Registro, "situacao" | "fim">,
  agora: Date,
): Situacao {
  return situacao === "agendado" && agora >= fim ? "concluido" : situacao;
}

export function mudancasPermitidas(registro: Registro, agora: Date): Situacao[] {
  // Ninguem desfaz um cancelamento pelo sistema (RF-086, RF-087).
  const { canceladoPor } = registro;
  if (canceladoPor === "falta-de-pagamento" || canceladoPor === "fim-da-assinatura") return [];
  const atual = situacaoAtual(registro, agora);
  return SITUACOES.filter((nova) => {
    if (nova === atual) return false;
    // Desfazer, voltando a agendado, so antes do fim.
    if (nova === "agendado") return agora < registro.fim;
    if (nova === "cancelado") return true;
    // Concluido e falta, a partir do inicio.
    return agora >= registro.inicio;
  });
}

export function alterarSituacao(registro: Registro, nova: Situacao, agora: Date): DecisaoDeSituacao {
  if (!mudancasPermitidas(registro, agora).includes(nova)) {
    return { ok: false, erro: "mudanca-nao-permitida" };
  }
  const terminadoEm = termino(registro, nova, agora);
  return { ok: true, situacao: nova, situacaoAlteradaEm: agora, terminadoEm };
}

// O termino antecipado e lembrado nas trocas de resultado, para voltar a concluido sem
// reocupar o tempo liberado. Voltar a agendado o descarta.
function termino({ fim, terminadoEm }: Registro, nova: Situacao, agora: Date): Date | null {
  if (nova === "agendado") return null;
  if (terminadoEm) return terminadoEm;
  return nova === "concluido" && agora < fim ? agora : null;
}

// Cancelamento e falta liberam o horario; concluir antes do fim libera o restante.
// A restricao do banco repete esta regra (ADR 0006).
export function intervaloOcupado(registro: Registro): Intervalo | null {
  const { inicio, situacao, terminadoEm } = registro;
  if (situacao === "cancelado" || situacao === "falta") return null;
  const fim = (situacao === "concluido" && terminadoEm) || registro.fim;
  return fim > inicio ? { inicio, fim } : null;
}
