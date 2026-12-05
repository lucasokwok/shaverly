import { randomInt, randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { criarApp } from "../../casca/app.js";
import { criarBanco } from "../../casca/banco.js";
import { criarGatewayFalso } from "../../casca/gateway-falso.js";
import { criarRepositorio } from "../../casca/repositorio.js";
import { criarBarbeariaDeTeste } from "./apoio.js";
import { assinar, comSessao, liberarConta, SEM_LOGIN, verificarToken } from "./sessao.js";

const urlDoBanco = process.env.DATABASE_URL;
if (!urlDoBanco) throw new Error("Defina DATABASE_URL (veja .env.example)");

const banco = criarBanco(urlDoBanco);
const repositorio = criarRepositorio(banco);
afterAll(() => banco.encerrar());

// Um cliente assinante de um plano com um corte para o titular e um para os dependentes,
// pago em 28/11 (sabado).
async function cenario(resultado = "confirmado") {
  let momento = new Date("2026-11-28T12:00:00Z");
  const app = criarApp({
    banco,
    repositorio,
    verificarToken,
    gateway: criarGatewayFalso(),
    urlDoLogin: SEM_LOGIN,
    relogio: () => momento,
  });
  const barbearia = await criarBarbeariaDeTeste(banco);
  const planoId = await repositorio.criarPlano(barbearia.id, {
    nome: "Familia",
    descricao: "",
    precoCentavos: 15000,
    servicos: [{ servicoId: barbearia.corte, cotaTitular: 1, cotaDependentes: 1 }],
  });
  const telefone = `119${String(randomInt(1e8)).padStart(8, "0")}`;
  const email = `${randomUUID()}@cliente.example`;
  const cliente = comSessao(app, await assinar(randomUUID(), { email }));
  const equipe = comSessao(app, (await liberarConta(repositorio, barbearia.id)).token);
  await cliente.inject({ method: "POST", url: "/api/clientes", payload: { nome: "Ana", telefone } });
  const base = `/api/barbearias/${barbearia.id}`;
  const { id } = (
    await cliente.inject({ method: "POST", url: `${base}/assinaturas`, payload: { planoId } })
  ).json();
  await cliente.inject({
    method: "POST",
    url: `${base}/assinaturas/${id}/simulacao`,
    payload: { resultado },
  });

  const pedido = (inicio: string, dependente = "", profissionalId = barbearia.rafael) => ({
    servicoId: barbearia.corte,
    profissionalId,
    inicio,
    paraDependente: dependente !== "",
    nomeDoDependente: dependente,
  });
  const criado = async (resposta: ReturnType<typeof cliente.inject>) => {
    const r = await resposta;
    expect(r.statusCode).toBe(201);
    return r.json().id as string;
  };
  const doDia = async (data: string) =>
    (await equipe.inject({ method: "GET", url: "/api/agendamentos", query: { data } })).json()
      .agendamentos as { id: string; peloPlano: boolean }[];

  return {
    barbearia,
    pedido,
    peloCliente: (...args: Parameters<typeof pedido>) =>
      criado(cliente.inject({ method: "POST", url: `${base}/agendamentos`, payload: pedido(...args) })),
    noBalcao: (inicio: string) =>
      criado(
        equipe.inject({
          method: "POST",
          url: "/api/agendamentos",
          payload: { ...pedido(inicio), telefone, nome: "Ana" },
        }),
      ),
    alterar: (agendamento: string, situacao: string) =>
      equipe.inject({
        method: "POST",
        url: `/api/agendamentos/${agendamento}/situacao`,
        payload: { situacao },
      }),
    avancarPara: (local: string) => {
      momento = new Date(`${local}:00-03:00`);
    },
    peloPlano: async (data: string) => (await doDia(data)).map((a) => a.peloPlano),
    historico: async () =>
      (await equipe.inject({ method: "GET", url: "/api/historico", query: { telefone } })).json(),
    meus: async () =>
      (await cliente.inject({ method: "GET", url: `${base}/meus-agendamentos` })).json(),
  };
}

describe("consumo das cotas ao agendar (RF-084, RF-085)", () => {
  it("marca pelo plano enquanto ha saldo, no balcao e pelo cliente", async () => {
    const { noBalcao, peloCliente, peloPlano, meus } = await cenario();

    await noBalcao("2026-11-30T10:00");
    await peloCliente("2026-12-01T10:00");
    await peloCliente("2026-12-02T10:00", "Bia");

    expect(await peloPlano("2026-11-30")).toEqual([true]);
    expect(await peloPlano("2026-12-01")).toEqual([false]);
    expect(await peloPlano("2026-12-02")).toEqual([true]);
    expect((await meus()).proximos.map((a: { peloPlano: boolean }) => a.peloPlano)).toEqual([
      true,
      false,
      true,
    ]);
  });

  it("cancelar devolve o uso, sem promover o avulso", async () => {
    const { peloCliente, alterar, peloPlano } = await cenario();
    const primeiro = await peloCliente("2026-11-30T10:00");
    await peloCliente("2026-12-01T10:00");

    await alterar(primeiro, "cancelado");
    await peloCliente("2026-12-02T10:00");

    expect(await peloPlano("2026-12-01")).toEqual([false]);
    expect(await peloPlano("2026-12-02")).toEqual([true]);
  });

  it("a falta consome o uso", async () => {
    const { peloCliente, alterar, avancarPara, peloPlano, historico } = await cenario();
    const primeiro = await peloCliente("2026-11-30T10:00");
    avancarPara("2026-11-30T10:30");
    expect((await alterar(primeiro, "falta")).statusCode).toBe(204);

    await peloCliente("2026-12-01T10:00");

    expect(await peloPlano("2026-12-01")).toEqual([false]);
    expect((await historico()).agendamentos).toMatchObject([{ situacao: "falta", peloPlano: true }]);
  });

  it("recusa o desfazer sem saldo e mantem cancelado", async () => {
    const { peloCliente, alterar, peloPlano, historico } = await cenario();
    const primeiro = await peloCliente("2026-11-30T10:00");
    await alterar(primeiro, "cancelado");
    const segundo = await peloCliente("2026-12-01T10:00");

    const recusado = await alterar(primeiro, "agendado");

    expect(recusado.statusCode).toBe(422);
    expect(recusado.json()).toEqual({ erro: "sem-saldo-no-plano" });
    expect((await historico()).agendamentos).toMatchObject([{ situacao: "cancelado" }]);

    await alterar(segundo, "cancelado");
    expect((await alterar(primeiro, "agendado")).statusCode).toBe(204);
    expect(await peloPlano("2026-11-30")).toEqual([true]);
  });

  it("desfaz o cancelamento de um avulso sem conferir o plano", async () => {
    const { peloCliente, alterar } = await cenario();
    await peloCliente("2026-11-30T10:00");
    const avulso = await peloCliente("2026-12-01T10:00");
    await alterar(avulso, "cancelado");

    expect((await alterar(avulso, "agendado")).statusCode).toBe(204);
  });

  it("pedidos simultaneos nao passam da cota", async () => {
    const { barbearia, peloCliente, peloPlano } = await cenario();
    const profissionais = [barbearia.rafael, barbearia.marcos, await barbearia.novoProfissional()];

    await Promise.all(profissionais.map((p, n) => peloCliente("2026-11-30T10:00", `Filho ${n}`, p)));

    expect((await peloPlano("2026-11-30")).filter(Boolean)).toHaveLength(1);
  });

  it("agenda avulso com a assinatura pendente", async () => {
    const { peloCliente, peloPlano } = await cenario("recusado");

    await peloCliente("2026-11-30T10:00");

    expect(await peloPlano("2026-11-30")).toEqual([false]);
  });
});
