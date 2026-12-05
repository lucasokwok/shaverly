import { describe, expect, it } from "vitest";
import { lerConfiguracaoDoServico, lerServico } from "../../nucleo/servico.js";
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

describe("nome, duracao e preco de um servico (RD-024)", () => {
  const ler = (pedido: Partial<Parameters<typeof lerServico>[0]> = {}, outros = ["Corte", "Barba"]) =>
    lerServico({ nome: "Sobrancelha", duracaoMinutos: 15, precoCentavos: 2000, ...pedido }, outros);

  it("aceita, tirando os espacos das pontas do nome", () => {
    expect(ler({ nome: "  Sobrancelha " })).toEqual({
      ok: true,
      servico: { nome: "Sobrancelha", duracaoMinutos: 15, precoCentavos: 2000 },
    });
  });

  it.each(["corte", " CORTE ", "Corte"])("recusa o nome repetido %j", (nome) => {
    expect(ler({ nome })).toEqual({ ok: false, erro: "nome-repetido" });
  });

  it("recusa o nome vazio", () => {
    expect(ler({ nome: "   " })).toEqual({ ok: false, erro: "nome-obrigatorio" });
  });

  it.each([0, 481, 30.5])("recusa a duracao %s", (duracaoMinutos) => {
    expect(ler({ duracaoMinutos })).toEqual({ ok: false, erro: "duracao-invalida" });
  });

  it("aceita de 1 a 480 minutos", () => {
    expect(ler({ duracaoMinutos: 1 }).ok && ler({ duracaoMinutos: 480 }).ok).toBe(true);
  });

  it.each([0, -1, 10.5])("recusa o preco %s", (precoCentavos) => {
    expect(ler({ precoCentavos })).toEqual({ ok: false, erro: "preco-invalido" });
  });
});
