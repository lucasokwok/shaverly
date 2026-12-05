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
// Sabado, 28/11.
const app = criarApp({
  banco,
  repositorio,
  verificarToken,
  urlDoLogin: SEM_LOGIN,
  relogio: () => new Date("2026-11-28T12:00:00Z"),
});
afterAll(() => banco.encerrar());

const SEM = "sem-preferencia";

async function cenario() {
  const barbearia = await criarBarbeariaDeTeste(banco);
  const dono = comSessao(app, (await liberarConta(repositorio, barbearia.id)).token);
  const marcar = (inicio: string, profissionalId = SEM, servicoId = barbearia.corte) =>
    dono.inject({
      method: "POST",
      url: "/api/agendamentos",
      payload: {
        telefone: "", nome: "Joao", paraDependente: false, nomeDoDependente: "",
        servicoId, profissionalId, inicio,
      },
    });
  const quem = async (inicio: string) => (await marcar(inicio)).json().profissional;
  const horarios = async (data: string, servicoId = barbearia.corte) =>
    (
      await dono.inject({
        method: "GET",
        url: "/api/horarios",
        query: { servicoId, profissionalId: SEM, data },
      })
    ).json().horarios as string[];
  const mudar = (id: string, situacao: string) =>
    dono.inject({ method: "POST", url: `/api/agendamentos/${id}/situacao`, payload: { situacao } });
  return { barbearia, dono, marcar, quem, horarios, mudar };
}

describe("agendamento sem preferencia (RF-025, RF-028)", () => {
  it("mostra os horarios livres de qualquer profissional do servico", async () => {
    const { barbearia, marcar, horarios } = await cenario();
    await marcar("2026-11-30T10:00", barbearia.rafael);
    expect(await horarios("2026-11-30")).toContain("10:00");

    await marcar("2026-11-30T10:00", barbearia.marcos);

    expect(await horarios("2026-11-30")).not.toContain("10:00");
    expect(await horarios("2026-11-30", barbearia.barba)).not.toContain("10:00");
  });

  it("atribui quem tem menos atendimentos no mes do horario, e diz quem foi", async () => {
    const { barbearia, marcar, quem } = await cenario();
    await marcar("2026-11-30T09:00", barbearia.rafael);

    expect(await quem("2026-11-30T14:00")).toBe("Marcos");
    // Dezembro e outro mes.
    await marcar("2026-12-01T09:00", barbearia.marcos);
    expect(await quem("2026-12-01T14:00")).toBe("Rafael");
  });

  it("o cancelado nao conta", async () => {
    const { barbearia, marcar, quem, mudar } = await cenario();
    const { id } = (await marcar("2026-11-30T09:00", barbearia.rafael)).json();
    await marcar("2026-11-30T11:00", barbearia.rafael);
    await marcar("2026-11-30T15:00", barbearia.marcos);
    await mudar(id, "cancelado");
    await marcar("2026-11-30T16:00", barbearia.marcos);

    expect(await quem("2026-11-30T14:00")).toBe("Rafael");
  });

  it("passa ao proximo livre, e recusa quando ninguem sobra", async () => {
    const { barbearia, marcar, quem } = await cenario();
    await marcar("2026-11-30T09:00", barbearia.marcos);
    await marcar("2026-11-30T10:00", barbearia.rafael);

    expect(await quem("2026-11-30T10:00")).toBe("Marcos");
    expect((await marcar("2026-11-30T10:00")).json()).toEqual({ erro: "horario-ocupado" });
  });

  it("pedidos simultaneos no mesmo horario pegam profissionais diferentes", async () => {
    const { marcar } = await cenario();

    const respostas = await Promise.all([1, 2, 3].map(() => marcar("2026-11-30T10:00")));

    expect(respostas.map((r) => r.statusCode).sort()).toEqual([201, 201, 422]);
    expect(new Set(respostas.filter((r) => r.statusCode === 201).map((r) => r.json().profissional)).size).toBe(2);
  });

  it("agenda tambem com o criterio aleatorio", async () => {
    const { dono, quem } = await cenario();
    await dono.inject({ method: "PUT", url: "/api/sem-preferencia", payload: { criterio: "aleatorio" } });

    expect(["Rafael", "Marcos"]).toContain(await quem("2026-11-30T10:00"));
  });

  it("vale no autoagendamento, so entre os da barbearia", async () => {
    const { barbearia } = await cenario();
    const conta = comSessao(app, await assinar(randomUUID(), { email: `${randomUUID()}@cliente.example` }));
    const telefone = `119${String(randomInt(1e8)).padStart(8, "0")}`;
    await conta.inject({ method: "POST", url: "/api/clientes", payload: { nome: "Ana", telefone } });
    const base = `/api/barbearias/${barbearia.id}`;

    const livres = await conta.inject({
      method: "GET",
      url: `${base}/horarios`,
      query: { servicoId: barbearia.barba, profissionalId: SEM, data: "2026-11-30" },
    });
    const gravado = await conta.inject({
      method: "POST",
      url: `${base}/agendamentos`,
      payload: { servicoId: barbearia.barba, profissionalId: SEM, inicio: "2026-11-30T10:00" },
    });

    expect(livres.json().horarios).toContain("10:00");
    expect(gravado.json()).toMatchObject({ profissional: "Marcos", profissionalId: barbearia.marcos });
  });
});

describe("destaque (RF-027, RD-026)", () => {
  async function comDestaque(priorizarDestaque: boolean, destaque: "marcos" | "rafael" = "marcos") {
    const c = await cenario();
    const configurar = (payload: object) =>
      c.dono.inject({ method: "PUT", url: "/api/sem-preferencia", payload });
    await configurar({ priorizarDestaque, destaqueId: c.barbearia[destaque] });
    // O Marcos fica com mais atendimentos em novembro e em dezembro.
    await c.marcar("2026-11-30T09:00", c.barbearia.marcos);
    await c.marcar("2026-12-01T09:00", c.barbearia.marcos);
    const ler = async () => (await c.dono.inject({ method: "GET", url: "/api/sem-preferencia" })).json();
    return { ...c, configurar, ler };
  }

  it("comeca desligado e sem destaque, com os barbeiros para escolher", async () => {
    const { dono, barbearia } = await cenario();

    const resposta = await dono.inject({ method: "GET", url: "/api/sem-preferencia" });

    expect(resposta.json()).toEqual({
      criterio: "menos-atendimentos",
      priorizarDestaque: false,
      destaqueId: null,
      profissionais: [
        { id: barbearia.marcos, nome: "Marcos" },
        { id: barbearia.rafael, nome: "Rafael" },
      ],
    });
  });

  it("sem a prioridade vale o criterio", async () => {
    const { quem } = await comDestaque(false);
    expect(await quem("2026-11-30T14:00")).toBe("Rafael");
  });

  it("com a prioridade o destaque livre recebe, em qualquer mes, ate ser trocado", async () => {
    const { quem } = await comDestaque(true);

    expect(await quem("2026-11-30T14:00")).toBe("Marcos");
    expect(await quem("2026-12-01T14:00")).toBe("Marcos");
  });

  it("o destaque ocupado ou que nao faz o servico da a vez", async () => {
    const { quem, marcar, barbearia } = await comDestaque(true, "rafael");
    await marcar("2026-11-30T14:00", barbearia.rafael);

    expect(await quem("2026-11-30T14:00")).toBe("Marcos");
    // A barba so o Marcos faz.
    expect((await marcar("2026-11-30T16:00", "sem-preferencia", barbearia.barba)).json().profissional).toBe("Marcos");
  });

  it("troca so o que vem no pedido, volta a nenhum e recusa o de outra barbearia", async () => {
    const { configurar, ler, barbearia } = await comDestaque(true);
    const outra = await cenario();

    expect((await configurar({ destaqueId: outra.barbearia.rafael })).json()).toEqual({
      erro: "profissional-nao-encontrado",
    });
    expect((await configurar({ criterio: "aleatorio" })).statusCode).toBe(204);
    expect(await ler()).toMatchObject({ priorizarDestaque: true, destaqueId: barbearia.marcos });
    expect((await configurar({ destaqueId: null })).statusCode).toBe(204);
    expect(await ler()).toMatchObject({ criterio: "aleatorio", destaqueId: null });
  });
});
