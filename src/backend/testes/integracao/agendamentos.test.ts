import { afterAll, describe, expect, it } from "vitest";
import { criarApp } from "../../casca/app.js";
import { criarBanco } from "../../casca/banco.js";
import { criarRepositorio } from "../../casca/repositorio.js";
import { criarBarbeariaDeTeste } from "./apoio.js";

const urlDoBanco = process.env.DATABASE_URL;
if (!urlDoBanco) throw new Error("Defina DATABASE_URL (veja .env.example)");

const banco = criarBanco(urlDoBanco);
const agora = new Date("2026-11-28T12:00:00Z");

afterAll(() => banco.encerrar());

// Cada teste usa a sua propria barbearia, sem limpar o banco.
async function preparar() {
  const barbearia = await criarBarbeariaDeTeste(banco);
  const app = criarApp({
    banco,
    repositorio: criarRepositorio(banco),
    barbeariaAtual: () => barbearia.id,
    relogio: () => agora,
  });

  const pedido = {
    telefone: "(11) 99999-0000",
    nome: "Carlos",
    paraDependente: false,
    nomeDoDependente: "",
    servicoId: barbearia.corte,
    profissionalId: barbearia.rafael,
    inicio: "2026-12-01T14:30",
  };

  return {
    barbearia,
    app,
    pedido,
    agendar: (mudancas: Partial<typeof pedido> = {}) =>
      app.inject({ method: "POST", url: "/api/agendamentos", payload: { ...pedido, ...mudancas } }),
    listar: async () =>
      (await app.inject({ method: "GET", url: "/api/agendamentos" })).json().agendamentos,
    buscarCadastro: (telefone: string) =>
      app.inject({ method: "GET", url: "/api/cadastro", query: { telefone } }),
  };
}

describe("GET /api/catalogo", () => {
  it("lista os servicos com os profissionais vinculados", async () => {
    const { app, barbearia } = await preparar();

    const resposta = await app.inject({ method: "GET", url: "/api/catalogo" });

    expect(resposta.json()).toEqual({
      dias: [28, 29, 30]
        .map((d) => `2026-11-${d}`)
        .concat([1, 2, 3, 4, 5].map((d) => `2026-12-0${d}`)),
      servicos: [
        {
          id: barbearia.barba,
          nome: "Barba",
          duracaoMinutos: 30,
          precoCentavos: 3500,
          profissionais: [{ id: barbearia.marcos, nome: "Marcos" }],
        },
        {
          id: barbearia.corte,
          nome: "Corte",
          duracaoMinutos: 45,
          precoCentavos: 5000,
          profissionais: [
            { id: barbearia.marcos, nome: "Marcos" },
            { id: barbearia.rafael, nome: "Rafael" },
          ],
        },
      ],
    });
  });
});

describe("POST /api/agendamentos", () => {
  it("grava o agendamento e o mostra na lista", async () => {
    const { agendar, listar } = await preparar();

    expect((await agendar()).statusCode).toBe(201);

    expect(await listar()).toEqual([
      {
        id: expect.any(String),
        inicio: "2026-12-01T17:30:00.000Z",
        fim: "2026-12-01T18:15:00.000Z",
        fuso: "America/Sao_Paulo",
        precoCentavos: 5000,
        servico: "Corte",
        profissional: "Rafael",
        atendido: "Carlos",
        responsavel: null,
        telefone: "11999990000",
      },
    ]);
  });

  it("reutiliza o cadastro do telefone sem sobrescrever o nome", async () => {
    const { agendar, listar, buscarCadastro } = await preparar();
    await agendar();

    await agendar({ telefone: "11999990000", nome: "Outro", inicio: "2026-12-02T10:00" });

    expect((await buscarCadastro("11 99999-0000")).json()).toEqual({
      cadastro: { nome: "Carlos" },
    });
    expect((await listar()).map((a: { atendido: string }) => a.atendido)).toEqual([
      "Carlos",
      "Carlos",
    ]);
  });

  it("cria um unico cadastro em pedidos simultaneos", async () => {
    const { agendar, listar } = await preparar();

    const respostas = await Promise.all([
      agendar({ nome: "Ana" }),
      agendar({ nome: "Bia", inicio: "2026-12-01T16:00" }),
    ]);

    expect(respostas.map((r) => r.statusCode)).toEqual([201, 201]);
    const [primeiro, segundo] = await listar();
    expect(primeiro.atendido).toBe(segundo.atendido);
  });

  it("identifica o dependente e o responsavel", async () => {
    const { agendar, listar } = await preparar();

    await agendar({ paraDependente: true, nomeDoDependente: "Pedro" });

    expect(await listar()).toMatchObject([{ atendido: "Pedro", responsavel: "Carlos" }]);
  });

  it("agenda sem telefone e sem criar cadastro", async () => {
    const { agendar, listar, barbearia } = await preparar();

    expect((await agendar({ telefone: "", nome: "Ana" })).statusCode).toBe(201);

    expect(await listar()).toMatchObject([{ atendido: "Ana", telefone: null }]);
    expect(await barbearia.contarCadastros()).toBe(0);
  });

  it.each([
    ["telefone incompleto", { telefone: "9999" }, "telefone-invalido"],
    ["inicio no passado", { inicio: "2026-11-20T10:00" }, "inicio-no-passado"],
  ])("recusa %s sem gravar nada", async (_caso, mudancas, erro) => {
    const { agendar, listar, barbearia } = await preparar();

    const resposta = await agendar(mudancas);

    expect(resposta.statusCode).toBe(422);
    expect(resposta.json()).toEqual({ erro });
    expect(await listar()).toEqual([]);
    expect(await barbearia.contarCadastros()).toBe(0);
  });

  it("recusa profissional sem vinculo com o servico", async () => {
    const { agendar, barbearia } = await preparar();

    const resposta = await agendar({ servicoId: barbearia.barba });

    expect(resposta.json()).toEqual({ erro: "profissional-nao-realiza-servico" });
  });

  it.each([
    ["sem servico", { servicoId: undefined }],
    ["identificador invalido", { profissionalId: "1" }],
    ["nome longo demais", { nome: "a".repeat(121) }],
  ])("responde 400 para entrada %s", async (_caso, mudancas) => {
    const { app, pedido } = await preparar();

    const resposta = await app.inject({
      method: "POST",
      url: "/api/agendamentos",
      payload: { ...pedido, ...mudancas },
    });

    expect(resposta.statusCode).toBe(400);
    expect(resposta.json()).toEqual({ erro: "entrada-invalida" });
  });
});

describe("disponibilidade e conflito", () => {
  const horarios = async (cenario: Awaited<ReturnType<typeof preparar>>, extra = {}) =>
    cenario.app.inject({
      method: "GET",
      url: "/api/horarios",
      query: {
        servicoId: cenario.barbearia.corte,
        profissionalId: cenario.barbearia.rafael,
        data: "2026-12-01",
        ...extra,
      },
    });

  it("oferece os horarios sem os ocupados", async () => {
    const cenario = await preparar();
    await cenario.agendar({ inicio: "2026-12-01T09:45" });

    const { horarios: livres } = (await horarios(cenario)).json();

    // 09:00 termina as 09:45; o proximo livre comeca as 10:30.
    expect(livres.slice(0, 3)).toEqual(["09:00", "10:30", "10:45"]);
    expect(livres.at(-1)).toBe("17:15");
  });

  it.each([
    ["horario ocupado", "2026-12-01T14:45", "horario-ocupado"],
    ["fora do expediente", "2026-12-01T12:00", "fora-do-expediente"],
    ["alem de 7 dias", "2026-12-07T14:30", "inicio-alem-do-limite"],
  ])("recusa %s", async (_caso, inicio, erro) => {
    const { agendar, listar } = await preparar();
    await agendar();

    const resposta = await agendar({ inicio, telefone: "", nome: "Ana" });

    expect(resposta.json()).toEqual({ erro });
    expect(await listar()).toHaveLength(1);
  });

  it("grava apenas um de dois pedidos simultaneos para o mesmo horario", async () => {
    // Repete para provocar as disputas entre a consulta e a gravacao, inclusive o
    // deadlock do PostgreSQL, que so aparece em parte das execucoes.
    for (let tentativa = 0; tentativa < 150; tentativa++) {
      const { agendar, listar, barbearia } = await preparar();

      const respostas = await Promise.all([
        agendar({ telefone: "11911111111" }),
        agendar({ telefone: "11922222222" }),
      ]);

      expect(respostas.map((r) => r.statusCode).sort()).toEqual([201, 422]);
      expect(respostas.map((r) => r.json().erro)).toContain("horario-ocupado");
      expect(await listar()).toHaveLength(1);
      // O pedido recusado nao deixa um cadastro para tras.
      expect(await barbearia.contarCadastros()).toBe(1);
    }
  }, 60_000);

  it("aceita o mesmo horario com outro profissional", async () => {
    const { agendar, barbearia } = await preparar();
    await agendar();

    const resposta = await agendar({ profissionalId: barbearia.marcos });

    expect(resposta.statusCode).toBe(201);
  });

  it("nao mostra horarios para profissional de outra barbearia", async () => {
    const minha = await preparar();
    const outra = await preparar();

    const resposta = await horarios(minha, { profissionalId: outra.barbearia.rafael });

    expect(resposta.statusCode).toBe(422);
    expect(resposta.json()).toEqual({ erro: "profissional-nao-realiza-servico" });
  });

  it("responde 400 para consulta incompleta", async () => {
    const resposta = await horarios(await preparar(), { data: "amanha" });

    expect(resposta.statusCode).toBe(400);
  });
});

describe("isolamento entre barbearias", () => {
  it("recusa servico e profissional de outra barbearia", async () => {
    const minha = await preparar();
    const outra = await preparar();

    const comServico = await minha.agendar({ servicoId: outra.barbearia.corte });
    const comProfissional = await minha.agendar({ profissionalId: outra.barbearia.rafael });

    expect(comServico.json()).toEqual({ erro: "servico-nao-encontrado" });
    expect(comProfissional.json()).toEqual({ erro: "profissional-nao-realiza-servico" });
  });

  it("nao mostra agenda nem cadastro de outra barbearia", async () => {
    const minha = await preparar();
    const outra = await preparar();
    await outra.agendar();

    expect(await minha.listar()).toEqual([]);
    expect((await minha.buscarCadastro("11999990000")).json()).toEqual({ cadastro: null });
  });

  it("ignora uma barbearia informada pelo navegador", async () => {
    const minha = await preparar();
    const outra = await preparar();

    await minha.app.inject({
      method: "POST",
      url: "/api/agendamentos",
      payload: { ...minha.pedido, barbeariaId: outra.barbearia.id },
    });

    expect(await outra.listar()).toEqual([]);
    expect(await minha.listar()).toHaveLength(1);
  });
});

describe("GET /api/agendamentos", () => {
  it("mostra apenas os que ainda nao terminaram, em ordem de inicio", async () => {
    const { agendar, listar, app, barbearia } = await preparar();
    await agendar({ inicio: "2026-12-03T09:00" });
    await agendar({ inicio: "2026-12-02T09:00" });
    const depois = criarApp({
      banco,
      repositorio: criarRepositorio(banco),
      barbeariaAtual: () => barbearia.id,
      relogio: () => new Date("2026-12-02T13:00:00Z"),
    });

    expect((await listar()).map((a: { inicio: string }) => a.inicio)).toEqual([
      "2026-12-02T12:00:00.000Z",
      "2026-12-03T12:00:00.000Z",
    ]);
    const restantes = await depois.inject({ method: "GET", url: "/api/agendamentos" });
    expect(restantes.json().agendamentos).toHaveLength(1);
    await app.close();
  });
});

describe("GET /api/cadastro", () => {
  it("responde 422 para telefone invalido", async () => {
    const { buscarCadastro } = await preparar();

    const resposta = await buscarCadastro("123");

    expect(resposta.statusCode).toBe(422);
    expect(resposta.json()).toEqual({ erro: "telefone-invalido" });
  });
});
