import { describe, expect, it } from "vitest";
import { recusaDaMudanca, recusaDoCadastro, type Reserva } from "../../nucleo/reservas.js";
import type { Registro } from "../../nucleo/situacao.js";

const as = (hora: string) => new Date(`2026-12-01T${hora}:00Z`);
const reserva = (inicio: string, fim: string, titular = false): Reserva => ({
  inicio: as(inicio),
  fim: as(fim),
  titular,
});
const dependentes = (quantos: number) =>
  Array.from({ length: quantos }, () => reserva("10:00", "11:00"));

describe("reservas do mesmo cadastro", () => {
  it.each([
    ["titular sem outra reserva", reserva("10:00", "11:00", true), []],
    [
      "titular quando a outra termina",
      reserva("11:00", "12:00", true),
      [reserva("10:00", "11:00", true)],
    ],
    ["titular junto de dependentes", reserva("10:00", "11:00", true), dependentes(3)],
    [
      "dependente junto do titular",
      reserva("10:00", "11:00"),
      [reserva("10:00", "11:00", true)],
    ],
    ["a quarta no mesmo instante", reserva("10:00", "11:00"), dependentes(3)],
    [
      // Quatro reservas em sequencia nunca somam mais de uma por instante.
      "uma longa sobre varias em sequencia",
      reserva("10:00", "12:00"),
      [
        reserva("10:00", "10:30"),
        reserva("10:30", "11:00"),
        reserva("11:00", "11:30"),
        reserva("11:30", "12:00"),
      ],
    ],
  ])("aceita %s", (_caso, nova, outras) => {
    expect(recusaDoCadastro(nova, outras)).toBeNull();
  });

  it.each([
    [
      "titular com sobreposicao parcial",
      reserva("10:30", "11:30", true),
      [reserva("10:00", "11:00", true)],
      "titular-ocupado",
    ],
    ["a quinta no mesmo instante", reserva("10:00", "11:00"), dependentes(4), "limite-de-reservas"],
    [
      "a quinta em um trecho no meio",
      reserva("09:00", "12:00"),
      dependentes(4),
      "limite-de-reservas",
    ],
    [
      "o limite antes da regra do titular",
      reserva("10:00", "11:00", true),
      [reserva("10:00", "11:00", true), ...dependentes(3)],
      "limite-de-reservas",
    ],
  ])("recusa %s", (_caso, nova, outras, erro) => {
    expect(recusaDoCadastro(nova, outras)).toBe(erro);
  });
});

describe("mudanca de situacao e reservas do cadastro", () => {
  const registro = (situacao: Registro["situacao"], terminadoEm: Date | null = null): Registro => ({
    inicio: as("10:00"),
    fim: as("11:00"),
    situacao,
    situacaoAlteradaEm: null,
    terminadoEm,
  });
  const outra = [reserva("10:30", "11:30", true)];

  it.each([
    ["reativar um cancelado", registro("cancelado"), registro("agendado")],
    ["reativar uma falta", registro("falta"), registro("concluido")],
    ["estender um concluido antecipado", registro("concluido", as("10:15")), registro("agendado")],
  ])("recusa %s que sobrepoe o titular", (_caso, antes, depois) => {
    expect(recusaDaMudanca(antes, depois, true, outra)).toBe("titular-ocupado");
  });

  it.each([
    ["cancelar", registro("agendado"), registro("cancelado")],
    // Reservas anteriores a regra permanecem: nao ocupar mais tempo e sempre permitido.
    ["concluir", registro("agendado"), registro("concluido")],
    ["concluir antes do fim", registro("agendado"), registro("concluido", as("10:45"))],
  ])("aceita %s", (_caso, antes, depois) => {
    expect(recusaDaMudanca(antes, depois, true, outra)).toBeNull();
  });
});
