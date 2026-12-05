import { describe, expect, it } from "vitest";
import { aoEncerrarCobranca, aplicarPagamento, decidirAssinatura } from "../../nucleo/assinatura.js";

const plano = { nome: "Familia", precoCentavos: 15000 };

describe("decidirAssinatura (RF-080)", () => {
  it("aceita com o preco atual do plano", () => {
    expect(decidirAssinatura(plano, [])).toEqual({ ok: true, plano });
    expect(decidirAssinatura(plano, ["cancelada"])).toEqual({ ok: true, plano });
  });

  it("recusa o plano que a barbearia nao tem", () => {
    expect(decidirAssinatura(null, [])).toEqual({ ok: false, erro: "plano-nao-encontrado" });
  });

  it.each(["pendente", "ativa", "em-atraso"] as const)("recusa com uma %s", (situacao) => {
    expect(decidirAssinatura(plano, ["cancelada", situacao])).toEqual({
      ok: false,
      erro: "assinatura-em-andamento",
    });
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
