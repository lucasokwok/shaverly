import { sobrepoe, type Intervalo } from "./disponibilidade.js";
import { intervaloOcupado, type Registro } from "./situacao.js";

export const LIMITE_DE_RESERVAS_SIMULTANEAS = 4;

// Horario ocupado por um agendamento de um cadastro de cliente.
export type Reserva = Intervalo & { titular: boolean };

export type RecusaDoCadastro = "titular-ocupado" | "limite-de-reservas";

export function reservaDoTitular<R extends Reserva>(periodo: Intervalo, reservas: R[]) {
  return reservas.find((r) => r.titular && sobrepoe(periodo, r)) ?? null;
}

// outras sao as demais reservas do mesmo cadastro (RD-016).
export function recusaDoCadastro(nova: Reserva, outras: Reserva[]): RecusaDoCadastro | null {
  const juntas = outras.filter((outra) => sobrepoe(nova, outra));
  // A quantidade simultanea so aumenta no inicio de alguma reserva.
  const instantes = [nova.inicio, ...juntas.map((r) => r.inicio).filter((i) => i > nova.inicio)];
  const lotado = instantes.some(
    (instante) =>
      juntas.filter((r) => r.inicio <= instante && instante < r.fim).length >=
      LIMITE_DE_RESERVAS_SIMULTANEAS,
  );
  if (lotado) return "limite-de-reservas";
  if (nova.titular && reservaDoTitular(nova, juntas)) return "titular-ocupado";
  return null;
}

// So confere a mudanca que passa a ocupar um tempo que o agendamento nao ocupava.
export function recusaDaMudanca(
  antes: Registro,
  depois: Registro,
  titular: boolean,
  outras: Reserva[],
): RecusaDoCadastro | null {
  const novo = intervaloOcupado(depois);
  if (!novo) return null;
  const anterior = intervaloOcupado(antes);
  if (anterior && novo.fim <= anterior.fim) return null;
  return recusaDoCadastro({ ...novo, titular }, outras);
}
