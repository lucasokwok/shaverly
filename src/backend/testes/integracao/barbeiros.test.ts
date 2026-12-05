import { afterAll, describe, expect, it } from "vitest";
import { criarApp } from "../../casca/app.js";
import { criarBanco } from "../../casca/banco.js";
import { criarRepositorio } from "../../casca/repositorio.js";
import { criarBarbeariaDeTeste } from "./apoio.js";
import { comSessao, liberarConta, SEM_LOGIN, verificarToken } from "./sessao.js";

const urlDoBanco = process.env.DATABASE_URL;
if (!urlDoBanco) throw new Error("Defina DATABASE_URL (veja .env.example)");

const banco = criarBanco(urlDoBanco);
const repositorio = criarRepositorio(banco);
// Sabado, 28/11.
const app = criarApp({
  banco,
  repositorio,
  verificarToken,
  urlDoLogin: SEM_LOGIN,
  relogio: () => new Date("2026-11-28T12:00:00Z"),
});
afterAll(() => banco.encerrar());

const segunda = (inicio: string, fim: string) => [{ dia: 1, turnos: [{ inicio, fim }] }];

async function cenario() {
  const barbearia = await criarBarbeariaDeTeste(banco);
  const dono = comSessao(app, (await liberarConta(repositorio, barbearia.id)).token);
  const lista = async () =>
    (await dono.inject({ method: "GET", url: "/api/barbeiros" })).json().barbeiros as {
      id: string;
      nome: string;
      escala: { dia: number; turnos: object[] }[];
    }[];
  const criar = (payload: object) => dono.inject({ method: "POST", url: "/api/barbeiros", payload });
  const mudar = (id: string, payload: object, conta = dono) =>
    conta.inject({ method: "PUT", url: `/api/barbeiros/${id}`, payload });
  const darCorte = (profissionalId: string) =>
    dono.inject({
      method: "PUT",
      url: `/api/servicos/${barbearia.corte}`,
      payload: { comissaoAvulso: 0, comissaoPlano: 0, profissionais: [profissionalId] },
    });
  const horarios = async (profissionalId: string) =>
    (
      await dono.inject({
        method: "GET",
        url: "/api/horarios",
        query: { servicoId: barbearia.corte, profissionalId, data: "2026-11-30" },
      })
    ).json().horarios as string[];
  return { barbearia, dono, lista, criar, mudar, darCorte, horarios };
}

describe("barbeiros do dono (RD-026)", () => {
  it("lista os da barbearia, por nome, com a escala", async () => {
    const { lista } = await cenario();

    const barbeiros = await lista();

    expect(barbeiros.map((b) => b.nome)).toEqual(["Marcos", "Rafael"]);
    expect(barbeiros[0]!.escala[0]).toEqual({
      dia: 1,
      turnos: [{ inicio: "09:00", fim: "12:00" }, { inicio: "13:00", fim: "18:00" }],
    });
  });

  it("cria com o horario padrao, e ele atende depois de ganhar um servico", async () => {
    const { criar, lista, darCorte, horarios } = await cenario();

    const resposta = await criar({ nome: "Joana" });

    expect(resposta.statusCode).toBe(201);
    const { id } = resposta.json();
    expect((await lista()).find((b) => b.id === id)!.escala.map((d) => d.dia)).toEqual([1, 2, 3, 4, 5, 6]);
    await darCorte(id);
    expect(await horarios(id)).toContain("09:00");
  });

  it("muda a escala e o nome, sem cancelar o ja marcado", async () => {
    const { barbearia, dono, mudar, horarios } = await cenario();
    await dono.inject({
      method: "POST",
      url: "/api/agendamentos",
      payload: {
        telefone: "", nome: "Joao", paraDependente: false, nomeDoDependente: "",
        servicoId: barbearia.corte, profissionalId: barbearia.rafael, inicio: "2026-11-30T09:00",
      },
    });

    const resposta = await mudar(barbearia.rafael, { nome: "Rafael Lima", escala: segunda("14:00", "16:00") });

    expect(resposta.statusCode).toBe(204);
    expect(await horarios(barbearia.rafael)).toEqual(["14:00", "14:15", "14:30", "14:45", "15:00", "15:15"]);
    const { agendamentos } = (
      await dono.inject({ method: "GET", url: "/api/agendamentos", query: { data: "2026-11-30" } })
    ).json();
    expect(agendamentos).toMatchObject([{ profissional: "Rafael Lima", situacao: "agendado" }]);
  });

  it("recusa o nome repetido, inclusive em pedidos simultaneos", async () => {
    const { criar, lista, mudar, barbearia } = await cenario();

    expect((await criar({ nome: " rafael " })).json()).toEqual({ erro: "barbeiro-repetido" });
    const juntos = await Promise.all([1, 2, 3].map(() => criar({ nome: "Joana" })));

    expect(juntos.map((r) => r.statusCode).sort()).toEqual([201, 422, 422]);
    expect(await lista()).toHaveLength(3);
    expect((await mudar(barbearia.rafael, { nome: "Marcos", escala: [] })).json()).toEqual({ erro: "barbeiro-repetido" });
    // O proprio nome pode ser mantido.
    expect((await mudar(barbearia.rafael, { nome: "RAFAEL", escala: [] })).statusCode).toBe(204);
  });

  it("recusa a escala invalida sem gravar, e a entrada malformada", async () => {
    const { barbearia, mudar, lista } = await cenario();

    const invalida = await mudar(barbearia.rafael, { nome: "Outro", escala: segunda("18:00", "09:00") });

    expect(invalida.json()).toEqual({ erro: "escala-invalida" });
    expect((await lista()).map((b) => b.nome)).toContain("Rafael");
    expect((await mudar(barbearia.rafael, { nome: 1 })).statusCode).toBe(400);
  });

  it("nao altera o de outra barbearia, e recusa quem nao e dono", async () => {
    const minha = await cenario();
    const outra = await cenario();
    const { token } = await liberarConta(repositorio, minha.barbearia.id, "subconta");
    const dados = { nome: "Intruso", escala: [] };

    expect((await minha.mudar(outra.barbearia.rafael, dados)).statusCode).toBe(404);
    expect((await minha.mudar(minha.barbearia.rafael, dados, comSessao(app, token))).statusCode).toBe(403);
    expect((await outra.lista()).map((b) => b.nome)).toEqual(["Marcos", "Rafael"]);
  });
});
