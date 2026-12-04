import { describe, expect, it } from "vitest";
import { decidirAssinatura } from "../../nucleo/assinatura.js";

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
