import {
  alterarSituacao,
  situacaoAtual,
  type DecisaoDeSituacao,
  type Registro,
  type Situacao,
} from "./situacao.js";

type DoCliente = { inicio: Date; fim: Date; situacao: Situacao };

// Proximos e historico do cliente numa barbearia (RF-053; issue #72).
// Proximos: agendados que nao terminaram, do mais cedo ao mais tarde; cancelaveis so antes
// do inicio (RF-058). Historico: os demais, com o concluido presumido, do mais recente ao
// mais antigo.
export function separarAgendamentos<T extends DoCliente>(agendamentos: T[], agora: Date) {
  const lidos = agendamentos.map((a) => ({ ...a, situacao: situacaoAtual(a, agora) }));
  const porInicio = (a: DoCliente, b: DoCliente) => a.inicio.getTime() - b.inicio.getTime();

  const proximos = lidos
    .filter((a) => a.situacao === "agendado")
    .sort(porInicio)
    .map((a) => ({ ...a, podeCancelar: agora < a.inicio }));
  const historico = lidos.filter((a) => a.situacao !== "agendado").sort((a, b) => porInicio(b, a));
  return { proximos, historico };
}

// O cliente cancela o agendado so antes do inicio e nao desfaz (RF-058).
export function cancelarPeloCliente(registro: Registro, agora: Date): DecisaoDeSituacao {
  if (situacaoAtual(registro, agora) !== "agendado" || agora >= registro.inicio) {
    return { ok: false, erro: "mudanca-nao-permitida" };
  }
  return alterarSituacao(registro, "cancelado", agora);
}
