import { describe, expect, it } from "vitest";
import { aindaAgendados, diasDaSemana } from "../../nucleo/semana.js";

describe("agenda de 7 dias (RD-026)", () => {
  it("vai de hoje, no fuso da barbearia, aos 6 dias seguintes", () => {
    // 01:00 em UTC ainda e o dia 30/11 em Sao Paulo.
    const dias = diasDaSemana(new Date("2026-12-01T01:00:00Z"), "America/Sao_Paulo");

    expect(dias).toEqual([
      "2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03",
      "2026-12-04", "2026-12-05", "2026-12-06",
    ]);
  });

  it("fica so com os agendados, sem os presumidos concluidos", () => {
    const agora = new Date("2026-11-30T12:00:00Z");
    const emAndamento = new Date("2026-11-30T12:30:00Z");

    const restantes = aindaAgendados(
      [
        { id: "em-andamento", situacao: "agendado", fim: emAndamento },
        { id: "terminado", situacao: "agendado", fim: agora },
        { id: "concluido", situacao: "concluido", fim: emAndamento },
        { id: "falta", situacao: "falta", fim: emAndamento },
        { id: "cancelado", situacao: "cancelado", fim: emAndamento },
      ],
      agora,
    );

    expect(restantes.map((a) => a.id)).toEqual(["em-andamento"]);
  });
});
