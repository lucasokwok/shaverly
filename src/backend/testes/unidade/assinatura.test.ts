import { describe, expect, it } from "vitest";
import { aoEncerrarCobranca, aplicarPagamento, decidirAssinatura, decidirCancelamento, eAssinante, type SituacaoDaAssinatura } from "../../nucleo/assinatura.js";

const plano = { nome: "Familia", precoCentavos: 15000, desativado: false };

const fuso = "America/Sao_Paulo";
const agora = new Date("2026-12-05T12:00:00Z");
const sem = (situacao: SituacaoDaAssinatura, cicloFim: Date | null = null) => ({ situacao, cicloFim });

describe("decidirAssinatura (RF-080)", () => {
  const decide = (anteriores: ReturnType<typeof sem>[], p: typeof plano | null = plano) =>
    decidirAssinatura(p, anteriores, { fuso, agora });

  it("aceita com o preco atual do plano", () => {
    expect(decide([])).toEqual({ ok: true, plano });
    expect(decide([sem("cancelada"), sem("cancelada", new Date("2026-12-05T12:00:00Z"))])).toEqual({ ok: true, plano });
  });

  it("recusa o plano que a barbearia nao tem", () => {
    expect(decide([], null)).toEqual({ ok: false, erro: "plano-nao-encontrado" });
  });

  it("recusa o plano desativado (RF-078)", () => {
    expect(decide([], { ...plano, desativado: true })).toEqual({ ok: false, erro: "plano-desativado" });
  });

  it.each(["pendente", "ativa", "em-atraso"] as const)("recusa com uma %s", (situacao) => {
    expect(decide([sem("cancelada"), sem(situacao)])).toEqual({ ok: false, erro: "assinatura-em-andamento" });
  });

  it("recusa enquanto o ciclo pago da cancelada nao termina (RF-087)", () => {
    const paga = sem("cancelada", new Date("2026-12-06T12:00:00Z"));
    expect(decide([paga])).toEqual({ ok: false, erro: "ciclo-ainda-pago" });
  });
});

describe("decidirCancelamento (RF-087)", () => {
  it.each(["ativa", "em-atraso"] as const)("cancela a %s", (situacao) => {
    expect(decidirCancelamento({ situacao })).toEqual({ ok: true });
  });

  it.each(["pendente", "cancelada"] as const)("recusa a %s", (situacao) => {
    expect(decidirCancelamento({ situacao })).toEqual({ ok: false, erro: "assinatura-nao-cancelavel" });
  });
});

describe("aplicarPagamento (RF-082, RF-083)", () => {
  const dia = (d: string) => new Date(`${d}T12:00:00Z`);
  const pago = { resultado: "confirmado", em: dia("2026-12-04"), proximaCobranca: dia("2027-01-04") } as const;
  const recusado = { ...pago, resultado: "recusado" } as const;
  const ciclo = { cicloInicio: pago.em, cicloFim: pago.proximaCobranca };

  it.each(["pendente", "em-atraso"] as const)("o pagamento confirmado ativa a %s", (situacao) => {
    expect(aplicarPagamento({ situacao, cicloFim: null }, pago)).toEqual({ situacao: "ativa", ...ciclo });
  });

  it("renova o ciclo da ativa, e ignora o evento repetido ou antigo", () => {
    const anterior = { situacao: "ativa", cicloFim: dia("2026-12-04") } as const;

    expect(aplicarPagamento(anterior, pago)).toEqual({ situacao: "ativa", ...ciclo });
    expect(aplicarPagamento({ situacao: "ativa", cicloFim: ciclo.cicloFim }, pago)).toBeNull();
  });

  it("a recusa atrasa so a ativa", () => {
    expect(aplicarPagamento({ situacao: "ativa", cicloFim: null }, recusado)).toEqual({ situacao: "em-atraso" });
    expect(aplicarPagamento({ situacao: "pendente", cicloFim: null }, recusado)).toBeNull();
  });

  it("ignora a recusa de um ciclo que ja foi pago", () => {
    expect(aplicarPagamento({ situacao: "ativa", cicloFim: ciclo.cicloFim }, recusado)).toBeNull();
  });

  it("nada muda na cancelada", () => {
    expect(aplicarPagamento({ situacao: "cancelada", cicloFim: null }, pago)).toBeNull();
  });
});

describe("aoEncerrarCobranca (RF-082)", () => {
  it("cancela so a pendente", () => {
    expect(aoEncerrarCobranca({ situacao: "pendente" })).toEqual({ situacao: "cancelada" });
    expect(aoEncerrarCobranca({ situacao: "ativa" })).toBeNull();
  });
});

describe("quem aparece na lista de assinantes (RF-088)", () => {
  const entra = (situacao: SituacaoDaAssinatura, cicloFim: Date | null = null) =>
    eAssinante(sem(situacao, cicloFim), { fuso, agora });
  const depois = new Date("2026-12-20T12:00:00Z");

  it("entram a ativa, a em atraso e a cancelada com o ciclo pago em curso", () => {
    expect(entra("ativa", depois)).toBe(true);
    expect(entra("em-atraso", new Date("2026-12-01T12:00:00Z"))).toBe(true);
    expect(entra("cancelada", depois)).toBe(true);
  });

  it("nao entram a pendente, a desistencia nem a cancelada com o ciclo encerrado", () => {
    expect(entra("pendente")).toBe(false);
    expect(entra("cancelada")).toBe(false);
    expect(entra("cancelada", new Date("2026-12-05T12:00:00Z"))).toBe(false);
  });
});
