import { describe, expect, it } from "vitest";
import { lerConfiguracaoDoServico } from "../../nucleo/servico.js";
import { PERFIS, permite } from "../../nucleo/permissao.js";

const daBarbearia = ["rafael", "marcos"];
const ler = (pedido: Partial<Parameters<typeof lerConfiguracaoDoServico>[0]> = {}) =>
  lerConfiguracaoDoServico(
    { comissaoAvulso: 40, comissaoPlano: 20, profissionais: ["rafael"], ...pedido },
    daBarbearia,
  );

describe("comissoes e barbeiros de um servico (RD-024)", () => {
  it("aceita as duas porcentagens, de 0 a 100, e os barbeiros sem repetir", () => {
    expect(ler({ comissaoAvulso: 0, comissaoPlano: 100, profissionais: ["marcos", "marcos"] })).toEqual({
      ok: true,
      configuracao: { comissaoAvulso: 0, comissaoPlano: 100, profissionais: ["marcos"] },
    });
  });

  it("aceita o servico sem nenhum barbeiro", () => {
    expect(ler({ profissionais: [] }).ok).toBe(true);
  });

  it.each([-1, 101, 12.5])("recusa a porcentagem %s", (valor) => {
    const recusa = { ok: false, erro: "comissao-invalida" };
    expect(ler({ comissaoAvulso: valor })).toEqual(recusa);
    expect(ler({ comissaoPlano: valor })).toEqual(recusa);
  });

  it("recusa o profissional que a barbearia nao tem", () => {
    expect(ler({ profissionais: ["rafael", "de-outra"] })).toEqual({
      ok: false,
      erro: "profissional-nao-encontrado",
    });
  });

  it("somente o dono gere os servicos", () => {
    expect(PERFIS.filter((perfil) => permite(perfil, "gerir-servicos"))).toEqual(["dono"]);
  });
});
