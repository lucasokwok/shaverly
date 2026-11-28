import type { Intervalo } from "./disponibilidade.js";

export const SITUACOES = ["agendado", "concluido", "falta", "cancelado"] as const;
export type Situacao = (typeof SITUACOES)[number];

export type Registro = Intervalo & {
  situacao: Situacao;
  situacaoAlteradaEm: Date | null;
};

export type DecisaoDeSituacao =
  | { ok: true; situacao: Situacao; situacaoAlteradaEm: Date }
  | { ok: false; erro: "mudanca-nao-permitida" };

// Sem intervencao da barbearia, o atendimento que passou do fim e presumido concluido (RD-015).
export function situacaoAtual({ situacao, fim }: Registro, agora: Date): Situacao {
  return situacao === "agendado" && agora >= fim ? "concluido" : situacao;
}

export function mudancasPermitidas(registro: Registro, agora: Date): Situacao[] {
  const atual = situacaoAtual(registro, agora);
  return SITUACOES.filter((nova) => {
    if (nova === atual) return false;
    // Desfazer um cancelamento so antes do fim.
    if (nova === "agendado") return atual === "cancelado" && agora < registro.fim;
    if (nova === "cancelado") return true;
    // Concluido e falta, a partir do inicio.
    return agora >= registro.inicio;
  });
}

export function alterarSituacao(registro: Registro, nova: Situacao, agora: Date): DecisaoDeSituacao {
  if (!mudancasPermitidas(registro, agora).includes(nova)) {
    return { ok: false, erro: "mudanca-nao-permitida" };
  }
  return { ok: true, situacao: nova, situacaoAlteradaEm: agora };
}

// Cancelamento e falta liberam o horario; concluir antes do fim libera o restante.
// A restricao do banco repete esta regra (ADR 0006).
export function intervaloOcupado(registro: Registro): Intervalo | null {
  const { inicio, situacao, situacaoAlteradaEm } = registro;
  if (situacao === "cancelado" || situacao === "falta") return null;
  const concluidoAntes =
    situacao === "concluido" && situacaoAlteradaEm !== null && situacaoAlteradaEm < registro.fim;
  const fim = concluidoAntes ? situacaoAlteradaEm : registro.fim;
  return fim > inicio ? { inicio, fim } : null;
}
