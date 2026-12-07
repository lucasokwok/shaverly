import { randomInt, randomUUID } from "node:crypto";
import { asc, eq } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { criarApp } from "../../casca/app.js";
import { criarBanco } from "../../casca/banco.js";
import { pagamentosDeAssinaturas } from "../../casca/esquema.js";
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
async function cenario(resultado = "confirmado", gateway = criarGatewayFalso()) {
  let momento = new Date("2026-11-28T12:00:00Z");
  const app = criarApp({
    banco,
    repositorio,
    verificarToken,
    gateway,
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
  const simular = (resultado: string) =>
    cliente.inject({
      method: "POST",
      url: `${base}/assinaturas/${id}/simulacao`,
      payload: { resultado },
    });
  await simular(resultado);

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
      .agendamentos as {
      id: string;
      peloPlano: boolean;
      naoPago: boolean;
      situacao: string;
      canceladoPor: string | null;
      mudancas: string[];
    }[];

  return {
    barbearia,
    app,
    equipe,
    pedido,
    prever: async (inicio: string, dependente = false) => {
      const query = { servicoId: barbearia.corte, inicio, paraDependente: String(dependente) };
      const doCliente = await cliente.inject({ method: "GET", url: `${base}/previsao`, query });
      const noBalcao = await equipe.inject({
        method: "GET",
        url: "/api/previsao",
        query: { ...query, telefone },
      });
      return [doCliente.json(), noBalcao.json()];
    },
    daEquipe: (url: string) => equipe.inject({ method: "GET", url }),
    telefone,
    saldos: async () => [
      (await cliente.inject({ method: "GET", url: `${base}/saldo` })).json(),
      (await equipe.inject({ method: "GET", url: "/api/saldo", query: { telefone } })).json(),
    ],
    agendar: async (inicio: string) =>
      (await cliente.inject({ method: "POST", url: `${base}/agendamentos`, payload: pedido(inicio) })).json(),
    simular,
    assinaturaId: id as string,
    cancelar: (qual: string = id) =>
      cliente.inject({ method: "POST", url: `${base}/assinaturas/${qual}/cancelamento` }),
    consultar: async () =>
      (await cliente.inject({ method: "GET", url: `${base}/assinatura` })).json().assinatura,
    assinarDeNovo: () =>
      cliente.inject({ method: "POST", url: `${base}/assinaturas`, payload: { planoId } }),
    doDia,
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

describe("cancelamento por falta de pagamento (RF-086)", () => {
  // Em 23/12, marca no ciclo pago (24/12) e no seguinte, a partir de 28/12 (segunda).
  async function marcados() {
    const c = await cenario();
    c.avancarPara("2026-12-23T09:00");
    await c.peloCliente("2026-12-24T10:00");
    const doTitular = await c.peloCliente("2026-12-28T10:00");
    await c.peloCliente("2026-12-29T10:00", "Bia");
    const situacao = async (data: string) => (await c.doDia(data))[0]!.situacao;
    return { ...c, doTitular, situacao };
  }

  it("cancela 2h antes, somente no ciclo nao pago, e nao deixa desfazer", async () => {
    const { simular, avancarPara, doDia, situacao, alterar, meus, historico } = await marcados();
    await simular("recusado");
    avancarPara("2026-12-28T07:59");
    expect(await situacao("2026-12-28")).toBe("agendado");

    avancarPara("2026-12-28T08:00");
    const [cancelado] = await doDia("2026-12-28");

    expect(cancelado).toMatchObject({
      situacao: "cancelado",
      canceladoPor: "falta-de-pagamento",
      mudancas: [],
    });
    expect((await alterar(cancelado!.id, "agendado")).statusCode).toBe(422);
    expect(await situacao("2026-12-29")).toBe("agendado");
    const doCliente = { canceladoPor: "falta-de-pagamento" };
    expect((await meus()).historico).toContainEqual(expect.objectContaining(doCliente));
    expect((await historico()).agendamentos).toContainEqual(expect.objectContaining(doCliente));

    await simular("confirmado");
    expect(await situacao("2026-12-28")).toBe("cancelado");
  });

  it("a confirmacao atrasada nao salva o que venceu sem ninguem consultar", async () => {
    const { simular, avancarPara, situacao } = await marcados();
    await simular("recusado");
    avancarPara("2026-12-28T11:00");

    await simular("confirmado");

    expect(await situacao("2026-12-28")).toBe("cancelado");
    expect(await situacao("2026-12-29")).toBe("agendado");
  });

  it("confirmado antes do limite, nada e cancelado", async () => {
    const { simular, avancarPara, situacao } = await marcados();
    await simular("recusado");
    await simular("confirmado");
    avancarPara("2026-12-28T09:00");

    expect(await situacao("2026-12-28")).toBe("agendado");
  });

  it("com o aviso a menos de 2h cancela na hora e libera o horario", async () => {
    const { simular, avancarPara, noBalcao, doDia, doTitular } = await marcados();
    avancarPara("2026-12-28T09:00");

    await simular("recusado");

    const novo = await noBalcao("2026-12-28T10:00");
    // Os dois comecam as 10:00, e a ordem entre eles nao e fixa.
    const noDia = await doDia("2026-12-28");
    expect(noDia.find((a) => a.id === doTitular)?.situacao).toBe("cancelado");
    expect(noDia.find((a) => a.id === novo)?.situacao).toBe("agendado");
  });

  it("com o aviso depois do inicio, o atendimento fica", async () => {
    const { simular, avancarPara, situacao } = await marcados();
    avancarPara("2026-12-28T10:15");

    await simular("recusado");

    expect(await situacao("2026-12-28")).toBe("agendado");
  });
});

describe("indicacao do nao pagamento (RF-086)", () => {
  it("avisa o cliente do limite, e o aviso some com o pagamento", async () => {
    const { peloCliente, simular, avancarPara, meus, doDia } = await cenario();
    avancarPara("2026-12-23T09:00");
    await peloCliente("2026-12-28T10:00");
    await simular("recusado");

    expect((await meus()).proximos).toMatchObject([
      { naoPago: false, pagarAte: "2026-12-28T11:00:00.000Z" },
    ]);
    // O limite e so do cliente.
    expect((await doDia("2026-12-28"))[0]).not.toHaveProperty("pagarAte");

    await simular("confirmado");
    expect((await meus()).proximos).toMatchObject([{ pagarAte: null }]);
  });

  it("marca como nao pago o que ja tinha comecado, ate o pagamento chegar", async () => {
    const { peloCliente, simular, avancarPara, meus, doDia, historico } = await cenario();
    avancarPara("2026-12-23T09:00");
    await peloCliente("2026-12-28T10:00");
    avancarPara("2026-12-28T11:00");
    await simular("recusado");
    const naoPago = { peloPlano: true, naoPago: true };

    expect(await doDia("2026-12-28")).toMatchObject([naoPago]);
    expect((await historico()).agendamentos).toMatchObject([naoPago]);
    expect((await meus()).historico).toMatchObject([naoPago]);

    await simular("confirmado");
    expect((await historico()).agendamentos).toMatchObject([{ peloPlano: true, naoPago: false }]);
  });
});

describe("aviso antes de confirmar (RF-085)", () => {
  it("preve para o cliente e para o balcao o que sera gravado", async () => {
    const { prever, peloCliente, simular } = await cenario();
    const preve = (previsao: string) => [{ previsao }, { previsao }];
    expect(await prever("2026-11-30T10:00")).toEqual(preve("pelo-plano"));

    await peloCliente("2026-11-30T10:00");

    expect(await prever("2026-12-01T10:00")).toEqual(preve("sem-saldo"));
    expect(await prever("2026-12-01T10:00", true)).toEqual(preve("pelo-plano"));
    await simular("recusado");
    expect(await prever("2026-12-01T10:00", true)).toEqual(preve("em-atraso"));
  });

  it("nao enxerga a assinatura de outra barbearia", async () => {
    const ana = await cenario();
    const outra = await cenario();
    const query = `servicoId=${ana.barbearia.corte}&inicio=2026-11-30T10:00&paraDependente=false`;

    const resposta = await outra.daEquipe(`/api/previsao?${query}&telefone=${ana.telefone}`);

    expect(resposta.json()).toEqual({ previsao: null });
  });

  it("a resposta do agendamento diz se saiu pelo plano", async () => {
    const { agendar } = await cenario();

    expect((await agendar("2026-11-30T10:00")).peloPlano).toBe(true);
    expect((await agendar("2026-12-01T10:00")).peloPlano).toBe(false);
  });
});

describe("saldo das cotas (RF-085)", () => {
  it("mostra ao cliente e ao balcao o que resta, com os nomes", async () => {
    const { saldos, peloCliente, simular } = await cenario();
    await peloCliente("2026-11-30T10:00");

    const esperado = {
      saldo: {
        plano: "Familia",
        emAtraso: false,
        ate: "2026-12-28T12:00:00.000Z",
        servicos: [
          { servico: "Corte", titular: { restantes: 0, total: 1 }, dependentes: { restantes: 1, total: 1 } },
        ],
      },
    };
    expect(await saldos()).toEqual([esperado, esperado]);

    await simular("recusado");
    const atrasado = { saldo: { plano: "Familia", emAtraso: true } };
    expect(await saldos()).toEqual([atrasado, atrasado]);
  });

  it("nao mostra o saldo de um cliente de outra barbearia", async () => {
    const ana = await cenario();
    const outra = await cenario();

    const resposta = await outra.daEquipe(`/api/saldo?telefone=${ana.telefone}`);

    expect(resposta.json()).toEqual({ saldo: null });
  });
});

describe("cancelamento da assinatura pelo cliente (RF-087)", () => {
  // Em 23/12, marca no ciclo pago (24/12) e no seguinte (28/12, com o ciclo ate 28/12).
  async function marcados(gateway = criarGatewayFalso()) {
    const c = await cenario("confirmado", gateway);
    c.avancarPara("2026-12-23T09:00");
    await c.peloCliente("2026-12-24T10:00");
    await c.peloCliente("2026-12-28T10:00");
    const doDia = async (data: string) => (await c.doDia(data))[0]!;
    return { ...c, noDia: doDia };
  }

  it("lista antes o que vai cair, e cancela somente isso, sem desfazer", async () => {
    const { consultar, cancelar, noDia, alterar } = await marcados();
    expect((await consultar()).aoCancelar).toMatchObject([
      { inicio: "2026-12-28T13:00:00.000Z", servico: "Corte", dependente: null },
    ]);

    expect((await cancelar()).statusCode).toBe(204);

    expect((await noDia("2026-12-24")).situacao).toBe("agendado");
    const caido = await noDia("2026-12-28");
    expect(caido).toMatchObject({ situacao: "cancelado", canceladoPor: "fim-da-assinatura", mudancas: [] });
    expect((await alterar(caido.id, "agendado")).statusCode).toBe(422);
    expect(await consultar()).toMatchObject({ situacao: "cancelada", aoCancelar: [] });
  });

  it("vale o saldo ate o fim do ciclo pago, e so depois se assina de novo", async () => {
    const { cancelar, consultar, peloCliente, peloPlano, saldos, assinarDeNovo, avancarPara } = await marcados();
    await cancelar();

    await peloCliente("2026-12-23T14:00", "Bia");

    expect(await peloPlano("2026-12-23")).toEqual([true]);
    expect((await saldos())[0].saldo).toMatchObject({ emAtraso: false, ate: "2026-12-28T12:00:00.000Z" });
    expect((await assinarDeNovo()).json()).toEqual({ erro: "ciclo-ainda-pago" });
    avancarPara("2026-12-28T09:00");
    expect(await consultar()).toBeNull();
    expect((await assinarDeNovo()).statusCode).toBe(201);
  });

  it("em atraso, mantem como nao pago o que ja aconteceu", async () => {
    const { cancelar, simular, avancarPara, noDia } = await marcados();
    avancarPara("2026-12-28T11:00");
    await simular("recusado");

    expect((await cancelar()).statusCode).toBe(204);

    expect(await noDia("2026-12-28")).toMatchObject({ naoPago: true });
  });

  it("nada muda se o gateway recusar", async () => {
    const recusa = { ...criarGatewayFalso(), encerrarAssinatura: () => Promise.reject(new Error("recusado")) };
    const { cancelar, consultar, noDia } = await marcados(recusa);

    const resposta = await cancelar();

    expect(resposta.statusCode).toBe(502);
    expect((await consultar()).situacao).toBe("ativa");
    expect((await noDia("2026-12-28")).situacao).toBe("agendado");
  });

  it("recusa a assinatura de outro cliente e a que nao esta paga", async () => {
    const ana = await cenario();
    const pendente = await cenario("recusado");

    expect((await pendente.cancelar(ana.assinaturaId)).statusCode).toBe(404);
    expect((await pendente.cancelar()).json()).toEqual({ erro: "assinatura-nao-cancelavel" });
  });
});

describe("lista de assinantes do dono (RF-088)", () => {
  const listar = { method: "GET" as const, url: "/api/assinantes" };

  it("mostra quem assina, com o preco pago, e segue o cancelamento ate o fim do ciclo", async () => {
    const { equipe, telefone, cancelar, avancarPara } = await cenario();
    const lista = async () => (await equipe.inject(listar)).json().assinantes;
    const ana = {
      nome: "Ana",
      telefone,
      plano: "Familia",
      precoCentavos: 15000,
      cicloFim: "2026-12-28T12:00:00.000Z",
    };
    expect(await lista()).toEqual([{ id: expect.any(String), ...ana, situacao: "ativa" }]);

    await cancelar();
    expect(await lista()).toMatchObject([{ situacao: "cancelada" }]);

    avancarPara("2026-12-28T09:00");
    expect(await lista()).toEqual([]);
  });

  it("nao mostra a pendente, nem assinantes de outra barbearia", async () => {
    const ana = await cenario();
    const pendente = await cenario("recusado");

    expect((await pendente.equipe.inject(listar)).json()).toEqual({ assinantes: [] });
    expect((await ana.equipe.inject(listar)).json().assinantes).toHaveLength(1);
  });

  it.each(["subconta", "barbeiro"] as const)("recusa o perfil %s", async (perfil) => {
    const { barbearia, app } = await cenario();
    const profissionalId = perfil === "barbeiro" ? barbearia.rafael : null;
    const { token } = await liberarConta(repositorio, barbearia.id, perfil, profissionalId);

    expect((await comSessao(app, token).inject(listar)).statusCode).toBe(403);
  });
});

describe("dashboard de comissoes (RD-024)", () => {
  // Um corte pelo plano em 30/11 e um avulso em 01/12, com 40% no avulso e 20% no plano.
  async function atendidos() {
    const c = await cenario();
    const { barbearia } = c;
    await repositorio.configurarServico(barbearia.id, barbearia.corte, {
      comissaoAvulso: 40,
      comissaoPlano: 20,
      profissionais: [barbearia.rafael, barbearia.marcos],
    });
    await c.peloCliente("2026-11-30T10:00");
    await c.peloCliente("2026-12-01T10:00");
    c.avancarPara("2026-12-01T12:00");
    const ver = async (query: string, conta = c.equipe) =>
      (await conta.inject({ method: "GET", url: `/api/desempenho?${query}` })).json();
    return { ...c, ver };
  }

  it("soma o periodo escolhido, no fuso da barbearia", async () => {
    const { ver } = await atendidos();

    expect(await ver("periodo=30")).toMatchObject({
      de: "2026-11-02",
      ate: "2026-12-01",
      linhas: [{ profissional: "Rafael", atendimentos: 2, valorCentavos: 10000, comissaoAvulsoCentavos: 2000, comissaoPlanoCentavos: 1000 }],
      total: { atendimentos: 2, comissaoCentavos: 3000 },
    });
    expect(await ver("periodo=mes")).toMatchObject({ de: "2026-12-01", total: { comissaoCentavos: 2000 } });
    expect(await ver("periodo=entre&de=2026-11-30&ate=2026-11-30")).toMatchObject({ total: { comissaoCentavos: 1000 } });
    expect(await ver("periodo=entre&de=2026-12-02&ate=2026-12-01")).toEqual({ erro: "periodo-invalido" });
  });

  it("traz o valor dos servicos de cada dia do periodo, com zero nos dias sem atendimento (RD-028)", async () => {
    const { ver } = await atendidos();

    expect((await ver("periodo=entre&de=2026-11-29&ate=2026-12-02")).dias).toEqual([
      { dia: "2026-11-29", valorCentavos: 0, atendimentos: 0 },
      { dia: "2026-11-30", valorCentavos: 5000, atendimentos: 1 },
      { dia: "2026-12-01", valorCentavos: 5000, atendimentos: 1 },
      { dia: "2026-12-02", valorCentavos: 0, atendimentos: 0 },
    ]);
  });

  it("nao conta a falta nem o que ainda nao terminou", async () => {
    const { ver, alterar, doDia, peloCliente } = await atendidos();
    await alterar((await doDia("2026-11-30"))[0]!.id, "falta");
    await peloCliente("2026-12-02T10:00");

    expect(await ver("periodo=mes")).toMatchObject({ total: { atendimentos: 1 } });
    expect(await ver("periodo=entre&de=2026-11-30&ate=2026-11-30")).toMatchObject({ linhas: [] });
  });

  it("o nao pago gera a comissao: a barbearia assume o prejuizo", async () => {
    const { ver, peloCliente, simular, avancarPara, alterar, doDia } = await atendidos();
    await alterar((await doDia("2026-11-30"))[0]!.id, "cancelado");
    avancarPara("2026-12-23T09:00");
    await peloCliente("2026-12-28T10:00");
    avancarPara("2026-12-28T11:00");
    await simular("recusado");

    expect(await ver("periodo=entre&de=2026-12-28&ate=2026-12-28")).toMatchObject({
      total: { atendimentos: 1, valorCentavos: 5000, comissaoPlanoCentavos: 1000 },
    });
  });

  it("o barbeiro ve so os proprios, a subconta nao ve, e outra barbearia nao aparece", async () => {
    const { ver, barbearia, app } = await atendidos();
    const entrar = async (perfil: "barbeiro" | "subconta", profissionalId: string | null) =>
      comSessao(app, (await liberarConta(repositorio, barbearia.id, perfil, profissionalId)).token);

    expect(await ver("periodo=30", await entrar("barbeiro", barbearia.marcos))).toMatchObject({ linhas: [] });
    expect(await ver("periodo=30", await entrar("barbeiro", barbearia.rafael))).toMatchObject({ total: { atendimentos: 2 } });
    // Os dias do barbeiro somam so o que ele fez.
    const dias = (resposta: { dias: { valorCentavos: number }[] }) => resposta.dias.reduce((t, d) => t + d.valorCentavos, 0);
    expect(dias(await ver("periodo=30", await entrar("barbeiro", barbearia.marcos)))).toBe(0);
    expect(dias(await ver("periodo=30", await entrar("barbeiro", barbearia.rafael)))).toBe(10000);
    expect(await ver("periodo=30", await entrar("subconta", null))).toEqual({ erro: "acao-nao-permitida" });
    const outra = await cenario();
    expect(await ver("periodo=30", outra.equipe)).toMatchObject({ linhas: [] });
  });
});

describe("pagamentos das mensalidades (RD-025)", () => {
  const pagos = async (barbeariaId: string) =>
    (
      await banco.db
        .select()
        .from(pagamentosDeAssinaturas)
        .where(eq(pagamentosDeAssinaturas.barbeariaId, barbeariaId))
        .orderBy(asc(pagamentosDeAssinaturas.cicloInicio))
    ).map((p) => [p.valorCentavos, p.cicloInicio.toISOString().slice(0, 10)]);

  it("grava cada ciclo confirmado uma vez, e nao grava a recusa", async () => {
    const { barbearia, simular, avancarPara } = await cenario();
    expect(await pagos(barbearia.id)).toEqual([[15000, "2026-11-28"]]);

    // A mesma confirmacao outra vez.
    await simular("confirmado");
    await simular("recusado");
    expect(await pagos(barbearia.id)).toHaveLength(1);

    avancarPara("2026-12-30T09:00");
    await simular("confirmado");
    expect(await pagos(barbearia.id)).toEqual([[15000, "2026-11-28"], [15000, "2026-12-30"]]);
  });

  it("nao grava nada para a assinatura que nunca foi paga", async () => {
    const { barbearia } = await cenario("recusado");
    expect(await pagos(barbearia.id)).toEqual([]);
  });
});

describe("API do financeiro (RD-025)", () => {
  const ver = async (conta: ReturnType<typeof comSessao>, query = "") =>
    (await conta.inject({ method: "GET", url: `/api/financeiro${query}` })).json();

  it("soma o mes atual por padrao, e o que falta receber", async () => {
    const { barbearia, equipe, peloCliente, avancarPara, simular } = await cenario();
    await repositorio.configurarServico(barbearia.id, barbearia.corte, {
      comissaoAvulso: 40,
      comissaoPlano: 20,
      profissionais: [barbearia.rafael],
    });
    // Um pelo plano e um avulso, ambos em dezembro, e um avulso ainda por vir.
    await peloCliente("2026-11-30T10:00");
    await peloCliente("2026-12-01T10:00");
    avancarPara("2026-12-01T12:00");
    await peloCliente("2026-12-02T10:00");

    expect(await ver(equipe)).toMatchObject({
      de: "2026-12-01",
      ate: "2026-12-31",
      recebido: { planoCentavos: 0, avulsoCentavos: 5000 },
      // A mensalidade de 28/12 e o avulso de 02/12.
      aReceber: { mensalidadesCentavos: 15000, avulsosCentavos: 5000, totalCentavos: 20000 },
      comissaoCentavos: 2000,
      comissaoPorBarbeiro: [{ profissional: "Rafael", comissaoCentavos: 2000 }],
    });
    expect(await ver(equipe, "?periodo=ano")).toMatchObject({
      recebido: { planoCentavos: 15000 },
      comissaoCentavos: 3000,
    });

    await simular("recusado");
    expect(await ver(equipe, "?periodo=entre&de=2025-01-01&ate=2025-01-31")).toMatchObject({
      emAtraso: { assinaturas: 1, totalCentavos: 15000 },
      recebido: { planoCentavos: 0 },
    });
  });

  it("recusa o periodo longo e a entrada malformada", async () => {
    const { equipe } = await cenario();

    expect(await ver(equipe, "?periodo=entre&de=2025-01-01&ate=2026-12-31")).toEqual({ erro: "periodo-longo" });
    expect(await ver(equipe, "?periodo=ano&ano=abc")).toEqual({ erro: "entrada-invalida" });
  });

  it("somente o dono, e so da propria barbearia", async () => {
    const { barbearia, app } = await cenario();
    for (const [perfil, profissionalId] of [["subconta", null], ["barbeiro", barbearia.rafael]] as const) {
      const { token } = await liberarConta(repositorio, barbearia.id, perfil, profissionalId);
      expect(await ver(comSessao(app, token))).toEqual({ erro: "acao-nao-permitida" });
    }
    const outra = await criarBarbeariaDeTeste(banco);
    const dono = comSessao(app, (await liberarConta(repositorio, outra.id)).token);
    expect(await ver(dono, "?periodo=ano")).toMatchObject({
      recebido: { planoCentavos: 0, avulsoCentavos: 0 },
      emAtraso: { assinaturas: 0 },
    });
  });
});
