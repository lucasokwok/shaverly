import { describe, expect, it } from "vitest";
import { ESCALA_PADRAO, escalaDe, lerBarbeiro, type Turno } from "../../nucleo/barbeiro.js";
import { PERFIS, permite } from "../../nucleo/permissao.js";

const dia = (d: number, ...turnos: [string, string][]) => ({
  dia: d,
  turnos: turnos.map(([inicio, fim]): Turno => ({ inicio, fim })),
});
const ler = (nome: string, escala = ESCALA_PADRAO, outros = ["Rafael", "Marcos"]) =>
  lerBarbeiro({ nome, escala }, outros);

describe("barbeiro e escala (RD-026)", () => {
  it("aceita, tirando os espacos do nome, com os periodos em minutos", () => {
    expect(ler("  Joana ", [dia(1, ["09:00", "12:00"], ["13:30", "18:00"]), dia(2)])).toEqual({
      ok: true,
      barbeiro: {
        nome: "Joana",
        periodos: [
          { diaDaSemana: 1, inicioMinutos: 540, fimMinutos: 720 },
          { diaDaSemana: 1, inicioMinutos: 810, fimMinutos: 1080 },
        ],
      },
    });
  });

  it("aceita sem nenhum dia", () => {
    expect(ler("Joana", [])).toMatchObject({ ok: true, barbeiro: { periodos: [] } });
  });

  it.each(["rafael", " RAFAEL "])("recusa o nome repetido %j", (nome) => {
    expect(ler(nome)).toEqual({ ok: false, erro: "barbeiro-repetido" });
  });

  it("aceita o primeiro nome igual com sobrenome diferente", () => {
    expect(ler("Rafael Souza").ok).toBe(true);
  });

  it("recusa o nome vazio", () => {
    expect(ler("  ")).toEqual({ ok: false, erro: "nome-obrigatorio" });
  });

  it.each([
    ["fim antes do inicio", [dia(1, ["12:00", "09:00"])]],
    ["fim igual ao inicio", [dia(1, ["09:00", "09:00"])]],
    ["segundo turno sobreposto", [dia(1, ["09:00", "12:00"], ["11:00", "18:00"])]],
    ["segundo turno colado", [dia(1, ["09:00", "12:00"], ["12:00", "18:00"])]],
    ["tres turnos", [dia(1, ["08:00", "09:00"], ["10:00", "11:00"], ["12:00", "13:00"])]],
    ["horario inexistente", [dia(1, ["25:00", "26:00"])]],
    ["dia repetido", [dia(1, ["09:00", "12:00"]), dia(1, ["13:00", "18:00"])]],
    ["dia inexistente", [dia(7, ["09:00", "12:00"])]],
  ])("recusa a escala com %s", (_caso, escala) => {
    expect(ler("Joana", escala)).toEqual({ ok: false, erro: "escala-invalida" });
  });

  it("o horario padrao e de segunda a sabado", () => {
    expect(ESCALA_PADRAO.map((d) => d.dia)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(ESCALA_PADRAO[5]!.turnos).toEqual([{ inicio: "09:00", fim: "13:00" }]);
  });

  it("remonta a escala a partir dos periodos gravados", () => {
    const periodos = [
      { diaDaSemana: 2, inicioMinutos: 780, fimMinutos: 1080 },
      { diaDaSemana: 2, inicioMinutos: 540, fimMinutos: 720 },
    ];
    expect(escalaDe(periodos)).toEqual([dia(2, ["09:00", "12:00"], ["13:00", "18:00"])]);
  });

  it("somente o dono gere os barbeiros", () => {
    expect(PERFIS.filter((perfil) => permite(perfil, "gerir-barbeiros"))).toEqual(["dono"]);
  });
});
