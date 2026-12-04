import { describe, expect, it } from "vitest";
import { lerPlano } from "../../nucleo/plano.js";

const valido = {
  nome: " Família ",
  descricao: " ",
  precoCentavos: 15000,
  servicos: [
    { servicoId: "corte", cotaTitular: 3, cotaDependentes: 3 },
    { servicoId: "barba", cotaTitular: 0, cotaDependentes: 0 },
  ],
};
const daBarbearia = ["corte", "barba"];

describe("lerPlano (RF-078, RF-079)", () => {
  it("aceita o plano, sem os servicos zerados e com a descricao opcional", () => {
    expect(lerPlano(valido, daBarbearia)).toEqual({
      ok: true,
      plano: {
        nome: "Família",
        descricao: "",
        precoCentavos: 15000,
        servicos: [{ servicoId: "corte", cotaTitular: 3, cotaDependentes: 3 }],
      },
    });
  });

  it("aceita o servico que so os dependentes usam", () => {
    const servicos = [{ servicoId: "corte", cotaTitular: 0, cotaDependentes: 2 }];

    expect(lerPlano({ ...valido, servicos }, daBarbearia).ok).toBe(true);
  });

  const item = (servicoId: string, cotaTitular: number) => ({
    servicoId,
    cotaTitular,
    cotaDependentes: 0,
  });

  it.each([
    ["nome-obrigatorio", { nome: "  " }],
    ["preco-invalido", { precoCentavos: 0 }],
    ["plano-sem-servicos", { servicos: [] }],
    ["plano-sem-servicos", { servicos: [item("corte", 0)] }],
    ["servico-repetido", { servicos: [item("corte", 1), item("corte", 2)] }],
    ["servico-nao-encontrado", { servicos: [item("de-outra", 1)] }],
  ])("recusa com %s", (erro, mudanca) => {
    expect(lerPlano({ ...valido, ...mudanca }, daBarbearia)).toEqual({ ok: false, erro });
  });
});
