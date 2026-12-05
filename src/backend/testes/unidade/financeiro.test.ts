import { describe, expect, it } from "vitest";
import { lerPeriodoFinanceiro, resumirFinanceiro } from "../../nucleo/financeiro.js";
import { PERFIS, permite } from "../../nucleo/permissao.js";

const hoje = "2026-12-05";
const ler = (pedido: Parameters<typeof lerPeriodoFinanceiro>[0]) => lerPeriodoFinanceiro(pedido, hoje);

describe("periodo do financeiro (RD-025)", () => {
  it("o ano atual ou o escolhido vai de janeiro a dezembro", () => {
    expect(ler({ periodo: "ano" })).toEqual({ ok: true, de: "2026-01-01", ate: "2026-12-31" });
    expect(ler({ periodo: "ano", ano: 2025 })).toEqual({ ok: true, de: "2025-01-01", ate: "2025-12-31" });
  });

  it("os demais seguem o dashboard", () => {
    expect(ler({ periodo: "mes" })).toEqual({ ok: true, de: "2026-12-01", ate: "2026-12-31" });
    expect(ler({ periodo: "7" })).toEqual({ ok: true, de: "2026-11-29", ate: hoje });
  });

  it("entre datas aceita ate 366 dias", () => {
    expect(ler({ periodo: "entre", de: "2028-01-01", ate: "2028-12-31" }).ok).toBe(true);
    expect(ler({ periodo: "entre", de: "2026-01-01", ate: "2027-01-02" })).toEqual({ ok: false, erro: "periodo-longo" });
    expect(ler({ periodo: "entre", de: "2026-02-01", ate: "2026-01-01" })).toEqual({ ok: false, erro: "periodo-invalido" });
  });
});

describe("cards do financeiro (RD-025)", () => {
  const em = (dia: string) => new Date(`${dia}T15:00:00Z`);
  const periodo = { de: "2026-12-01", ate: "2026-12-31", fuso: "America/Sao_Paulo" };
  const atendimento = (peloPlano: boolean, profissional = "Rafael") => ({
    profissionalId: profissional,
    profissional,
    precoCentavos: 5000,
    peloPlano,
    comissaoAvulso: 40,
    comissaoPlano: 20,
  });
  const assinatura = (situacao: "ativa" | "em-atraso" | "pendente" | "cancelada", cicloFim: string) => ({
    situacao,
    precoCentavos: 8000,
    cicloFim: em(cicloFim),
  });

  it("separa recebidos, a receber, atraso e comissoes", () => {
    const resumo = resumirFinanceiro(periodo, {
      pagamentos: [
        { valorCentavos: 8000, cicloInicio: em("2026-12-04") },
        { valorCentavos: 8000, cicloInicio: em("2026-11-30") },
      ],
      concluidos: [atendimento(false), atendimento(true), atendimento(false, "Marcos")],
      avulsosMarcados: [3500, 1500],
      assinaturas: [
        assinatura("ativa", "2026-12-20"),
        // Fora do periodo, pendente e cancelada nao entram no "a receber".
        assinatura("ativa", "2027-01-04"),
        assinatura("pendente", "2026-12-20"),
        assinatura("cancelada", "2026-12-20"),
        // O atraso aparece mesmo com a data fora do periodo.
        assinatura("em-atraso", "2026-10-01"),
      ],
    });

    expect(resumo).toEqual({
      recebido: { planoCentavos: 8000, avulsoCentavos: 10000 },
      aReceber: { mensalidadesCentavos: 8000, avulsosCentavos: 5000, totalCentavos: 13000 },
      emAtraso: { assinaturas: 1, totalCentavos: 8000 },
      comissaoCentavos: 5000,
      comissaoPorBarbeiro: [
        { profissional: "Marcos", comissaoCentavos: 2000 },
        { profissional: "Rafael", comissaoCentavos: 3000 },
      ],
    });
  });

  it("somente o dono ve o financeiro", () => {
    expect(PERFIS.filter((perfil) => permite(perfil, "ver-financeiro"))).toEqual(["dono"]);
  });
});
