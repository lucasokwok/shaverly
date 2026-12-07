import { describe, expect, it } from "vitest";
import { lerPeriodo, resumirDesempenho, valorPorDia, type Atendimento } from "../../nucleo/desempenho.js";
import { PERFIS, permite } from "../../nucleo/permissao.js";

describe("periodo do dashboard (RD-024)", () => {
  const ler = (periodo: "mes" | "7" | "15" | "30" | "entre", hoje = "2026-12-05", de?: string, ate?: string) =>
    lerPeriodo({ periodo, de, ate }, hoje);

  it("o mes atual vai do primeiro ao ultimo dia", () => {
    expect(ler("mes")).toEqual({ ok: true, de: "2026-12-01", ate: "2026-12-31" });
    expect(ler("mes", "2027-02-10")).toEqual({ ok: true, de: "2027-02-01", ate: "2027-02-28" });
  });

  it.each([
    ["7", "2026-11-29"],
    ["15", "2026-11-21"],
    ["30", "2026-11-06"],
  ] as const)("os ultimos %s dias contam hoje", (periodo, de) => {
    expect(ler(periodo)).toEqual({ ok: true, de, ate: "2026-12-05" });
  });

  it("entre datas inclui as duas, e recusa faltando ou invertidas", () => {
    const recusa = { ok: false, erro: "periodo-invalido" };
    expect(ler("entre", "2026-12-05", "2026-11-01", "2026-11-01")).toEqual({ ok: true, de: "2026-11-01", ate: "2026-11-01" });
    expect(ler("entre", "2026-12-05", "2026-11-02", "2026-11-01")).toEqual(recusa);
    expect(ler("entre", "2026-12-05", "2026-11-02")).toEqual(recusa);
  });
});

describe("atendimentos e comissoes por profissional (RD-024)", () => {
  const atendimento = (mudancas: Partial<Atendimento> = {}): Atendimento => ({
    profissionalId: "r",
    profissional: "Rafael",
    precoCentavos: 5000,
    peloPlano: false,
    comissaoAvulso: 40,
    comissaoPlano: 25,
    ...mudancas,
  });

  it("soma cada profissional com a porcentagem do tipo, e o total, por nome", () => {
    const resumo = resumirDesempenho([
      atendimento(),
      atendimento({ peloPlano: true }),
      atendimento({ profissionalId: "m", profissional: "Marcos", precoCentavos: 3333 }),
    ]);

    expect(resumo.linhas).toEqual([
      { profissional: "Marcos", atendimentos: 1, valorCentavos: 3333, comissaoAvulsoCentavos: 1333, comissaoPlanoCentavos: 0, comissaoCentavos: 1333 },
      { profissional: "Rafael", atendimentos: 2, valorCentavos: 10000, comissaoAvulsoCentavos: 2000, comissaoPlanoCentavos: 1250, comissaoCentavos: 3250 },
    ]);
    expect(resumo.total).toEqual({ atendimentos: 3, valorCentavos: 13333, comissaoAvulsoCentavos: 3333, comissaoPlanoCentavos: 1250, comissaoCentavos: 4583 });
  });

  it("sem atendimentos, nao ha linhas", () => {
    expect(resumirDesempenho([])).toMatchObject({ linhas: [], total: { atendimentos: 0 } });
  });

  it("o dono e o barbeiro veem o desempenho", () => {
    expect(PERFIS.filter((perfil) => permite(perfil, "ver-desempenho"))).toEqual(["dono", "barbeiro"]);
  });
});

describe("valor dos servicos por dia (RD-028)", () => {
  const feito = (dia: string, precoCentavos: number) => ({ dia, precoCentavos });

  it("soma cada dia e traz os dias sem atendimento com zero, do primeiro ao ultimo dia", () => {
    const atendimentos = [feito("2026-12-04", 4000), feito("2026-12-02", 5000), feito("2026-12-02", 3500)];

    expect(valorPorDia(atendimentos, "2026-12-01", "2026-12-05")).toEqual([
      { dia: "2026-12-01", valorCentavos: 0, atendimentos: 0 },
      { dia: "2026-12-02", valorCentavos: 8500, atendimentos: 2 },
      { dia: "2026-12-03", valorCentavos: 0, atendimentos: 0 },
      { dia: "2026-12-04", valorCentavos: 4000, atendimentos: 1 },
      { dia: "2026-12-05", valorCentavos: 0, atendimentos: 0 },
    ]);
  });

  it("atravessa a virada do mes e do ano", () => {
    expect(valorPorDia([feito("2027-01-01", 100)], "2026-12-30", "2027-01-01")).toEqual([
      { dia: "2026-12-30", valorCentavos: 0, atendimentos: 0 },
      { dia: "2026-12-31", valorCentavos: 0, atendimentos: 0 },
      { dia: "2027-01-01", valorCentavos: 100, atendimentos: 1 },
    ]);
  });

  it("um periodo de um dia so tem esse dia", () => {
    expect(valorPorDia([], "2026-12-01", "2026-12-01")).toEqual([{ dia: "2026-12-01", valorCentavos: 0, atendimentos: 0 }]);
  });
});
