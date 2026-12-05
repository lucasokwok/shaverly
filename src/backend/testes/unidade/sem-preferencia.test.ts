import { describe, expect, it } from "vitest";
import { atendimentosNoMes, ordemDeAtribuicao } from "../../nucleo/sem-preferencia.js";

const candidato = (id: string, atendimentos: number, sorteio: number) => ({ id, atendimentos, sorteio });

describe("ordem de atribuicao sem preferencia (RF-028)", () => {
  const todos = [candidato("rafael", 3, 0.1), candidato("marcos", 1, 0.9), candidato("joana", 1, 0.5)];

  it("menos atendimentos vem primeiro, com sorteio no empate", () => {
    expect(ordemDeAtribuicao(todos, "menos-atendimentos")).toEqual(["joana", "marcos", "rafael"]);
  });

  it("no aleatorio vale somente o sorteio", () => {
    expect(ordemDeAtribuicao(todos, "aleatorio")).toEqual(["rafael", "joana", "marcos"]);
  });
});

describe("contagem do criterio (RD-011)", () => {
  const fuso = "America/Sao_Paulo";
  const em = (instante: string) => new Date(`${instante}-03:00`);
  const de = (profissionalId: string, inicio: string, situacao: "agendado" | "concluido" | "falta" | "cancelado" = "agendado") => ({
    profissionalId,
    inicio: em(inicio),
    situacao,
  });

  it("conta agendados e concluidos no mes do horario, no fuso da barbearia", () => {
    const contagem = atendimentosNoMes(
      [
        de("rafael", "2026-12-01T09:00:00"),
        de("rafael", "2026-12-31T23:30:00", "concluido"),
        de("rafael", "2026-12-05T09:00:00", "falta"),
        de("rafael", "2026-12-05T10:00:00", "cancelado"),
        de("rafael", "2026-11-30T09:00:00"),
        de("marcos", "2027-01-01T09:00:00"),
      ],
      em("2026-12-15T10:00:00"),
      fuso,
    );

    expect(contagem.get("rafael")).toBe(2);
    expect(contagem.get("marcos")).toBeUndefined();
  });
});

describe("destaque (RF-026, RD-026)", () => {
  const todos = [candidato("rafael", 3, 0.1), candidato("marcos", 1, 0.9)];

  it("o destaque vem primeiro, e os demais seguem o criterio", () => {
    expect(ordemDeAtribuicao(todos, "menos-atendimentos", "rafael")).toEqual(["rafael", "marcos"]);
    expect(ordemDeAtribuicao(todos, "menos-atendimentos", "de-outro-servico")).toEqual(["marcos", "rafael"]);
    expect(ordemDeAtribuicao(todos, "menos-atendimentos", null)).toEqual(["marcos", "rafael"]);
  });
});
