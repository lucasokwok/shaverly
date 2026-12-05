import { diasAgendaveis } from "./disponibilidade.js";
import { situacaoAtual, type Registro } from "./situacao.js";

// Hoje e os 6 dias seguintes, como "AAAA-MM-DD" no fuso (RD-026).
export function diasDaSemana(agora: Date, fuso: string) {
  return diasAgendaveis(agora, fuso).slice(0, 7);
}

// So o que ainda esta marcado: o que passou do fim ja e presumido concluido (RD-015).
export function aindaAgendados<T extends Pick<Registro, "situacao" | "fim">>(
  agendamentos: T[],
  agora: Date,
) {
  return agendamentos.filter((a) => situacaoAtual(a, agora) === "agendado");
}
