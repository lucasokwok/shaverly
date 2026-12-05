import { randomInt, randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { criarApp } from "../../casca/app.js";
import { criarBanco } from "../../casca/banco.js";
import { criarRepositorio } from "../../casca/repositorio.js";
import { criarBarbeariaDeTeste } from "./apoio.js";
import { assinar, comSessao, liberarConta, SEM_LOGIN, verificarToken } from "./sessao.js";

const urlDoBanco = process.env.DATABASE_URL;
if (!urlDoBanco) throw new Error("Defina DATABASE_URL (veja .env.example)");

const banco = criarBanco(urlDoBanco);
const repositorio = criarRepositorio(banco);
const app = criarApp({
  banco,
  repositorio,
  verificarToken,
  urlDoLogin: SEM_LOGIN,
  relogio: () => new Date("2026-11-28T12:00:00Z"),
});
afterAll(() => banco.encerrar());

async function cenario() {
  const barbearia = await criarBarbeariaDeTeste(banco);
  const dono = comSessao(app, (await liberarConta(repositorio, barbearia.id)).token);
  const listar = async () => (await dono.inject({ method: "GET", url: "/api/servicos" })).json();
  const doServico = async (id: string) =>
    (await listar()).servicos.find((s: { id: string }) => s.id === id);
  const configurar = (id: string, payload: object, conta = dono) =>
    conta.inject({ method: "PUT", url: `/api/servicos/${id}`, payload });
  return { barbearia, dono, listar, doServico, configurar };
}

const configuracao = (profissionais: string[]) => ({
  comissaoAvulso: 40,
  comissaoPlano: 20,
  profissionais,
});

describe("servicos do dono: comissoes e barbeiros (RD-024)", () => {
  it("lista os servicos com as comissoes zeradas e os profissionais da barbearia", async () => {
    const { barbearia, listar } = await cenario();

    const { servicos, profissionais } = await listar();

    expect(profissionais.map((p: { nome: string }) => p.nome)).toEqual(["Marcos", "Rafael"]);
    expect(servicos[0]).toEqual({
      id: barbearia.barba,
      nome: "Barba",
      duracaoMinutos: 30,
      precoCentavos: 3500,
      comissaoAvulso: 0,
      comissaoPlano: 0,
      profissionais: [barbearia.marcos],
    });
  });

  it("grava as comissoes e troca os barbeiros", async () => {
    const { barbearia, doServico, configurar } = await cenario();

    const resposta = await configurar(barbearia.barba, configuracao([barbearia.rafael]));

    expect(resposta.statusCode).toBe(204);
    expect(await doServico(barbearia.barba)).toMatchObject(configuracao([barbearia.rafael]));
  });

  it("o servico sem barbeiro some do agendamento do cliente, e o ja marcado fica", async () => {
    const { barbearia, dono, configurar } = await cenario();
    const marcado = await dono.inject({
      method: "POST",
      url: "/api/agendamentos",
      payload: {
        telefone: "",
        nome: "Joao",
        paraDependente: false,
        nomeDoDependente: "",
        servicoId: barbearia.barba,
        profissionalId: barbearia.marcos,
        inicio: "2026-11-30T10:00",
      },
    });
    expect(marcado.statusCode).toBe(201);

    await configurar(barbearia.barba, configuracao([]));

    const conta = comSessao(app, await assinar(randomUUID(), { email: `${randomUUID()}@cliente.example` }));
    const telefone = `119${String(randomInt(1e8)).padStart(8, "0")}`;
    await conta.inject({ method: "POST", url: "/api/clientes", payload: { nome: "Ana", telefone } });
    const { servicos } = (
      await conta.inject({ method: "GET", url: `/api/barbearias/${barbearia.id}/catalogo` })
    ).json();
    expect(servicos.map((s: { nome: string }) => s.nome)).toEqual(["Corte"]);
    const { agendamentos } = (
      await dono.inject({ method: "GET", url: "/api/agendamentos", query: { data: "2026-11-30" } })
    ).json();
    expect(agendamentos).toMatchObject([{ servico: "Barba", situacao: "agendado" }]);
  });

  it("nao altera o servico de outra barbearia nem aceita profissional dela", async () => {
    const minha = await cenario();
    const outra = await cenario();

    const alheio = await minha.configurar(outra.barbearia.corte, configuracao([]));
    const deFora = await minha.configurar(minha.barbearia.corte, configuracao([outra.barbearia.rafael]));

    expect(alheio.statusCode).toBe(404);
    expect(deFora.json()).toEqual({ erro: "profissional-nao-encontrado" });
    expect(await outra.doServico(outra.barbearia.corte)).toMatchObject({ comissaoAvulso: 0 });
  });

  it("recusa a entrada malformada", async () => {
    const { barbearia, configurar } = await cenario();

    const resposta = await configurar(barbearia.corte, { comissaoAvulso: "dez" });

    expect(resposta.statusCode).toBe(400);
  });

  it.each(["subconta", "barbeiro"] as const)("recusa o perfil %s", async (perfil) => {
    const { barbearia, configurar } = await cenario();
    const profissionalId = perfil === "barbeiro" ? barbearia.rafael : null;
    const { token } = await liberarConta(repositorio, barbearia.id, perfil, profissionalId);
    const conta = comSessao(app, token);

    expect((await configurar(barbearia.corte, configuracao([]), conta)).statusCode).toBe(403);
    expect((await conta.inject({ method: "GET", url: "/api/servicos" })).statusCode).toBe(403);
  });
});
