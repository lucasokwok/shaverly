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
// Segunda, 30/11, 09:00 em Sao Paulo.
const app = criarApp({
  banco,
  repositorio,
  verificarToken,
  urlDoLogin: SEM_LOGIN,
  relogio: () => new Date("2026-11-30T12:00:00Z"),
});
afterAll(() => banco.encerrar());

async function cenario() {
  const barbearia = await criarBarbeariaDeTeste(banco);
  const dono = comSessao(app, (await liberarConta(repositorio, barbearia.id)).token);
  const conta = await liberarConta(repositorio, barbearia.id, "barbeiro", barbearia.rafael);
  const barbeiro = comSessao(app, conta.token);
  const marcar = async (inicio: string, nome: string, profissionalId = barbearia.rafael) => {
    const resposta = await dono.inject({
      method: "POST",
      url: "/api/agendamentos",
      payload: {
        telefone: "", nome, paraDependente: false, nomeDoDependente: "",
        servicoId: barbearia.corte, profissionalId, inicio,
      },
    });
    expect(resposta.statusCode).toBe(201);
    return resposta.json().id as string;
  };
  const semana = () => barbeiro.inject({ method: "GET", url: "/api/agenda-da-semana" });
  return { barbearia, dono, marcar, semana };
}

describe("agenda de 7 dias do barbeiro (RD-026)", () => {
  it("traz os 7 dias, so com os proprios agendados", async () => {
    const { barbearia, dono, marcar, semana } = await cenario();
    await marcar("2026-11-30T10:00", "Hoje");
    await marcar("2026-12-04T10:00", "Sexta");
    await marcar("2026-12-07T10:00", "Oitavo dia");
    await marcar("2026-12-01T10:00", "De outro", barbearia.marcos);
    const cancelado = await marcar("2026-12-01T11:00", "Cancelado");
    await dono.inject({
      method: "POST",
      url: `/api/agendamentos/${cancelado}/situacao`,
      payload: { situacao: "cancelado" },
    });

    const resposta = await semana();

    expect(resposta.statusCode).toBe(200);
    const dias = resposta.json().dias as { data: string; agendamentos: { atendido: string }[] }[];
    expect(dias.map((d) => [d.data, d.agendamentos.map((a) => a.atendido)])).toEqual([
      ["2026-11-30", ["Hoje"]],
      ["2026-12-01", []],
      ["2026-12-02", []],
      ["2026-12-03", []],
      ["2026-12-04", ["Sexta"]],
      ["2026-12-05", []],
      ["2026-12-06", []],
    ]);
    expect(Object.keys(dias[0]!.agendamentos[0]!).sort()).toEqual([
      "atendido", "fim", "fuso", "id", "inicio", "naoPago", "peloPlano", "responsavel", "servico",
      "telefone",
    ]);
  });

  it("recusa o dono, mesmo ligado a um profissional, e a subconta", async () => {
    const { barbearia } = await cenario();
    for (const [perfil, profissionalId] of [["dono", barbearia.marcos], ["subconta", null]] as const) {
      const conta = await liberarConta(repositorio, barbearia.id, perfil, profissionalId);

      const resposta = await comSessao(app, conta.token).inject({
        method: "GET",
        url: "/api/agenda-da-semana",
      });

      expect(resposta.statusCode).toBe(403);
    }
  });
});
