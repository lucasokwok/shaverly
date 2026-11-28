import { describe, expect, it } from "vitest";
import { diasAgendaveis, horariosLivres } from "../../nucleo/disponibilidade.js";

const fuso = "America/Sao_Paulo";
// 28/11/2026, sabado, 09:00 em Sao Paulo.
const agora = new Date("2026-11-28T12:00:00Z");
const tercaFeira = 2;

const base = {
  data: "2026-12-01",
  agora,
  fuso,
  intervaloMinutos: 15,
  duracaoMinutos: 45,
  expediente: [{ diaDaSemana: tercaFeira, inicioMinutos: 9 * 60, fimMinutos: 10 * 60 + 30 }],
  ocupados: [] as { inicio: Date; fim: Date }[],
};

const ocupado = (inicio: string, fim: string) => ({
  inicio: new Date(`2026-12-01T${inicio}:00-03:00`),
  fim: new Date(`2026-12-01T${fim}:00-03:00`),
});

describe("horariosLivres", () => {
  it("oferece inicios em que o atendimento cabe inteiro no periodo", () => {
    expect(horariosLivres(base)).toEqual(["09:00", "09:15", "09:30", "09:45"]);
  });

  it("parte do inicio de cada periodo, em ordem", () => {
    const expediente = [
      { diaDaSemana: tercaFeira, inicioMinutos: 13 * 60 + 10, fimMinutos: 14 * 60 },
      { diaDaSemana: tercaFeira, inicioMinutos: 9 * 60, fimMinutos: 9 * 60 + 45 },
    ];

    expect(horariosLivres({ ...base, expediente })).toEqual(["09:00", "13:10"]);
  });

  it("usa o intervalo da barbearia", () => {
    expect(horariosLivres({ ...base, intervaloMinutos: 30 })).toEqual(["09:00", "09:30"]);
  });

  it("retira sobreposicoes e permite comecar quando o anterior termina", () => {
    const expediente = [{ diaDaSemana: tercaFeira, inicioMinutos: 540, fimMinutos: 720 }];
    const livres = horariosLivres({ ...base, expediente, ocupados: [ocupado("10:00", "10:45")] });

    expect(livres).toEqual(["09:00", "09:15", "10:45", "11:00", "11:15"]);
  });

  it("nao oferece nada em dia de folga", () => {
    expect(horariosLivres({ ...base, data: "2026-12-02" })).toEqual([]);
  });

  it("hoje oferece apenas o que ainda nao comecou", () => {
    const expediente = [{ diaDaSemana: 6, inicioMinutos: 8 * 60 + 30, fimMinutos: 10 * 60 + 15 }];

    expect(horariosLivres({ ...base, data: "2026-11-28", expediente })).toEqual([
      "09:15",
      "09:30",
    ]);
  });

  it.each([
    ["no passado", "2026-11-24"],
    ["mais de 7 dias depois de hoje", "2026-12-08"],
    ["que nao existe", "2026-11-31"],
  ])("nao oferece nada em data %s", (_caso, data) => {
    expect(horariosLivres({ ...base, data })).toEqual([]);
  });

  it("aceita o setimo dia depois de hoje", () => {
    const expediente = [{ diaDaSemana: 6, inicioMinutos: 540, fimMinutos: 585 }];

    expect(horariosLivres({ ...base, data: "2026-12-05", expediente })).toEqual(["09:00"]);
  });
});

describe("diasAgendaveis", () => {
  it("vai de hoje ate 7 dias depois", () => {
    const dias = diasAgendaveis(agora, fuso);

    expect(dias).toHaveLength(8);
    expect(dias.at(0)).toBe("2026-11-28");
    expect(dias.at(-1)).toBe("2026-12-05");
  });

  it("considera o dia no fuso da barbearia", () => {
    // 23:00 do dia 28 em Sao Paulo, ja dia 29 em UTC.
    expect(diasAgendaveis(new Date("2026-11-29T02:00:00Z"), fuso).at(0)).toBe("2026-11-28");
  });
});
