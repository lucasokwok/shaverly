import { afterAll, describe, expect, it } from "vitest";
import { criarApp } from "../../casca/app.js";
import { criarBanco } from "../../casca/banco.js";
import { agendamentos } from "../../casca/esquema.js";
import { criarRepositorio } from "../../casca/repositorio.js";
import { criarBarbeariaDeTeste } from "./apoio.js";
import { comSessao, liberarConta, SEM_LOGIN, verificarToken } from "./sessao.js";

const urlDoBanco = process.env.DATABASE_URL;
if (!urlDoBanco) throw new Error("Defina DATABASE_URL (veja .env.example)");

const banco = criarBanco(urlDoBanco);
const agora = new Date("2026-11-28T12:00:00Z");

afterAll(() => banco.encerrar());

// Cada teste usa a sua propria barbearia, sem limpar o banco.
async function preparar() {
  const barbearia = await criarBarbeariaDeTeste(banco);
  let momento = agora;
  const repositorio = criarRepositorio(banco);
  const { token } = await liberarConta(repositorio, barbearia.id);
  const app = comSessao(
    criarApp({
      banco,
      repositorio,
      relogio: () => momento,
      verificarToken,
      urlDoLogin: SEM_LOGIN,
    }),
    token,
  );
  const agenda = async (data?: string) =>
    (
      await app.inject({ method: "GET", url: "/api/agendamentos", query: data ? { data } : {} })
    ).json();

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
    // O relogio da barbearia, em horario de Sao Paulo.
    avancarPara: (local: string) => {
      momento = new Date(`${local}:00-03:00`);
    },
    agenda,
    listar: async (data = "2026-12-01") => (await agenda(data)).agendamentos,
    alterar: (id: string, situacao: string) =>
      app.inject({
        method: "POST",
        url: `/api/agendamentos/${id}/situacao`,
        payload: { situacao },
      }),
    historico: (telefone: string) =>
      app.inject({ method: "GET", url: "/api/historico", query: { telefone } }),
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
      equipe: [
        { id: barbearia.marcos, rotulo: "Marcos", foto: null, destaque: false },
        { id: barbearia.rafael, rotulo: "Rafael", foto: null, destaque: false },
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
        situacao: "agendado",
        canceladoPor: null,
        peloPlano: false,
        naoPago: false,
        mudancas: ["cancelado"],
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
    expect(await listar("2026-12-02")).toMatchObject([{ atendido: "Carlos" }]);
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

    const resposta = await agendar({ profissionalId: barbearia.marcos, telefone: "11911111111" });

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

describe("reservas simultaneas do mesmo cliente", () => {
  const dependente = { paraDependente: true, nomeDoDependente: "Pedro" };

  // Corte do titular com Rafael, das 14:30 as 15:15.
  async function comTitular() {
    const cenario = await preparar();
    const { id } = (await cenario.agendar()).json();
    const comMarcos = (mudancas: Partial<typeof cenario.pedido> = {}) =>
      cenario.agendar({ profissionalId: cenario.barbearia.marcos, ...mudancas });
    const conflito = (consulta: Record<string, string> = {}) =>
      cenario.app.inject({
        method: "GET",
        url: "/api/conflito",
        query: {
          telefone: "11999990000",
          servicoId: cenario.barbearia.corte,
          profissionalId: cenario.barbearia.marcos,
          inicio: "2026-12-01T15:00",
          ...consulta,
        },
      });
    return { ...cenario, id: id as string, comMarcos, conflito };
  }

  it("recusa o titular com outro profissional no mesmo periodo", async () => {
    const { comMarcos, listar } = await comTitular();

    const resposta = await comMarcos({ inicio: "2026-12-01T15:00" });

    expect(resposta.statusCode).toBe(422);
    expect(resposta.json()).toEqual({ erro: "titular-ocupado" });
    expect(await listar()).toHaveLength(1);
  });

  it("aceita dependentes no mesmo horario, ate quatro reservas", async () => {
    const { agendar, listar, barbearia, comMarcos } = await comTitular();
    expect((await comMarcos(dependente)).statusCode).toBe(201);
    for (let n = 0; n < 2; n++) {
      const profissionalId = await barbearia.novoProfissional();
      expect((await agendar({ ...dependente, profissionalId })).statusCode).toBe(201);
    }
    const quinto = await barbearia.novoProfissional();

    const resposta = await agendar({ ...dependente, profissionalId: quinto });

    expect(resposta.json()).toEqual({ erro: "limite-de-reservas" });
    expect(await listar()).toHaveLength(4);
  });

  it("nao passa de quatro reservas em pedidos simultaneos", async () => {
    for (let tentativa = 0; tentativa < 20; tentativa++) {
      const { agendar, listar, barbearia } = await preparar();
      const profissionais = [barbearia.rafael, barbearia.marcos];
      while (profissionais.length < 6) profissionais.push(await barbearia.novoProfissional());

      const respostas = await Promise.all(
        profissionais.map((profissionalId) => agendar({ ...dependente, profissionalId })),
      );

      expect(respostas.filter((r) => r.statusCode === 201)).toHaveLength(4);
      expect(await listar()).toHaveLength(4);
    }
  }, 60_000);

  it("nao conta reservas canceladas e recusa reativa-las em conflito", async () => {
    const { id, alterar, comMarcos, listar } = await comTitular();
    await alterar(id, "cancelado");
    expect((await comMarcos()).statusCode).toBe(201);

    const resposta = await alterar(id, "agendado");

    expect(resposta.statusCode).toBe(422);
    expect(resposta.json()).toEqual({ erro: "titular-ocupado" });
    expect(await listar()).toHaveLength(2);
  });

  it("nao mistura cadastros de barbearias diferentes", async () => {
    await comTitular();
    const outra = await preparar();

    expect((await outra.agendar()).statusCode).toBe(201);
  });

  it("grava apenas uma de duas reservas simultaneas do titular", async () => {
    for (let tentativa = 0; tentativa < 50; tentativa++) {
      const { agendar, listar, barbearia } = await preparar();

      const respostas = await Promise.all([
        agendar(),
        agendar({ profissionalId: barbearia.marcos }),
      ]);

      expect(respostas.map((r) => r.statusCode).sort()).toEqual([201, 422]);
      expect(respostas.map((r) => r.json().erro)).toContain("titular-ocupado");
      expect(await listar()).toHaveLength(1);
    }
  }, 60_000);

  it("aceita apenas um entre reativar e agendar o titular ao mesmo tempo", async () => {
    for (let tentativa = 0; tentativa < 50; tentativa++) {
      const { id, alterar, comMarcos } = await comTitular();
      await alterar(id, "cancelado");

      const respostas = await Promise.all([alterar(id, "agendado"), comMarcos()]);

      expect(respostas.filter((r) => r.statusCode === 422)).toHaveLength(1);
    }
  }, 60_000);

  it("informa a reserva do titular em conflito", async () => {
    const { conflito } = await comTitular();

    expect((await conflito()).json()).toEqual({
      recusa: "titular-ocupado",
      reserva: {
        servico: "Corte",
        profissional: "Rafael",
        inicio: "2026-12-01T17:30:00.000Z",
        fim: "2026-12-01T18:15:00.000Z",
        fuso: "America/Sao_Paulo",
      },
    });
    expect((await conflito({ inicio: "2026-12-01T15:15" })).json()).toEqual({ recusa: null });
    expect((await conflito({ telefone: "11911111111" })).json()).toEqual({ recusa: null });
  });

  it("nao informa reserva de outra barbearia", async () => {
    await comTitular();
    const outra = await comTitular();
    await outra.alterar(outra.id, "cancelado");

    expect((await outra.conflito()).json()).toEqual({ recusa: null });
  });

  it.each([
    [{ telefone: "123" }, 422, "telefone-invalido"],
    [{ inicio: "amanha" }, 422, "inicio-invalido"],
    [{ servicoId: "1" }, 400, "entrada-invalida"],
  ])("recusa a consulta de conflito %j", async (consulta, codigo, erro) => {
    const { conflito } = await comTitular();

    const resposta = await conflito(consulta);

    expect(resposta.statusCode).toBe(codigo);
    expect(resposta.json()).toEqual({ erro });
  });
});

describe("GET /api/agendamentos", () => {
  it("mostra o dia pedido, em ordem de inicio", async () => {
    const { agendar, listar } = await preparar();
    await agendar({ inicio: "2026-12-01T16:00" });
    await agendar({ inicio: "2026-12-01T09:00" });
    await agendar({ inicio: "2026-12-02T09:00" });

    expect((await listar()).map((a: { inicio: string }) => a.inicio)).toEqual([
      "2026-12-01T12:00:00.000Z",
      "2026-12-01T19:00:00.000Z",
    ]);
  });

  it("traz o fim de cada agendamento, para a grade da agenda (RD-028)", async () => {
    const { agendar, listar } = await preparar();
    await agendar({ inicio: "2026-12-01T09:00" });

    // O corte do cenario dura 45 minutos.
    expect(await listar()).toMatchObject([
      { inicio: "2026-12-01T12:00:00.000Z", fim: "2026-12-01T12:45:00.000Z" },
    ]);
  });

  it("abre em hoje, no fuso da barbearia, e mantem os que ja passaram", async () => {
    const { agendar, agenda, avancarPara } = await preparar();
    await agendar();
    // 02:30 do dia 2 em UTC.
    avancarPara("2026-12-01T23:30");

    expect(await agenda()).toMatchObject({
      data: "2026-12-01",
      agendamentos: [{ situacao: "concluido", mudancas: ["falta", "cancelado"] }],
    });
  });

  it("responde 400 para data invalida", async () => {
    const { app } = await preparar();

    const resposta = await app.inject({ method: "GET", url: "/api/agendamentos?data=hoje" });

    expect(resposta.statusCode).toBe(400);
  });
});

describe("POST /api/agendamentos/:id/situacao", () => {
  // Um corte das 14:30 as 15:15.
  async function comAgendamento() {
    const cenario = await preparar();
    const { id } = (await cenario.agendar()).json();
    const livres = async () =>
      (
        await cenario.app.inject({
          method: "GET",
          url: "/api/horarios",
          query: {
            servicoId: cenario.barbearia.corte,
            profissionalId: cenario.barbearia.rafael,
            data: "2026-12-01",
          },
        })
      ).json().horarios as string[];
    return { ...cenario, id: id as string, livres };
  }

  it("libera o horario cancelado e guarda o registro", async () => {
    const { id, alterar, listar, agendar, livres } = await comAgendamento();
    expect(await livres()).not.toContain("14:30");

    expect((await alterar(id, "cancelado")).statusCode).toBe(204);

    expect(await livres()).toContain("14:30");
    expect((await agendar({ telefone: "", nome: "Ana" })).statusCode).toBe(201);
    expect((await listar()).map((a: { situacao: string }) => a.situacao).sort()).toEqual([
      "agendado",
      "cancelado",
    ]);
  });

  it.each(["falta", "cancelado", "concluido"])(
    "libera o tempo restante com %s durante o horario",
    async (situacao) => {
      const { id, alterar, agendar, livres, avancarPara } = await comAgendamento();
      avancarPara("2026-12-01T14:35");
      expect(await livres()).not.toContain("14:45");

      expect((await alterar(id, situacao)).statusCode).toBe(204);

      expect(await livres()).toContain("14:45");
      expect((await agendar({ inicio: "2026-12-01T14:45" })).statusCode).toBe(201);
    },
  );

  it("desfaz um cancelamento antes do fim", async () => {
    const { id, alterar, listar, livres } = await comAgendamento();
    await alterar(id, "cancelado");

    expect((await alterar(id, "agendado")).statusCode).toBe(204);

    expect(await listar()).toMatchObject([{ situacao: "agendado" }]);
    expect(await livres()).not.toContain("14:30");
  });

  it("volta para concluido mantendo o tempo ja liberado e vendido", async () => {
    const { id, alterar, agendar, listar, avancarPara } = await comAgendamento();
    avancarPara("2026-12-01T14:35");
    await alterar(id, "concluido");
    await agendar({ telefone: "", nome: "Ana", inicio: "2026-12-01T14:45" });
    avancarPara("2026-12-01T16:00");
    await alterar(id, "falta");

    expect((await alterar(id, "concluido")).statusCode).toBe(204);

    expect(await listar()).toMatchObject([{ situacao: "concluido" }, { atendido: "Ana" }]);
  });

  it.each(["falta", "concluido"])("desfaz %s registrado por engano", async (situacao) => {
    const { id, alterar, listar, avancarPara } = await comAgendamento();
    avancarPara("2026-12-01T14:35");
    await alterar(id, situacao);

    expect((await alterar(id, "agendado")).statusCode).toBe(204);

    expect(await listar()).toMatchObject([{ situacao: "agendado" }]);
  });

  it("troca o resultado dias depois", async () => {
    const { id, alterar, listar, avancarPara } = await comAgendamento();
    avancarPara("2026-12-05T10:00");

    await alterar(id, "falta");
    expect(await listar()).toMatchObject([{ situacao: "falta" }]);
    await alterar(id, "concluido");
    expect(await listar()).toMatchObject([{ situacao: "concluido" }]);
  });

  it.each([
    ["reativar", "2026-11-28T10:00", "cancelado", "agendado"],
    ["concluir", "2026-12-01T16:00", "falta", "concluido"],
    ["desfazer a falta", "2026-12-01T14:40", "falta", "agendado"],
  ])("recusa %s quando o horario ja foi ocupado", async (_caso, momento, antes, depois) => {
    const { id, alterar, agendar, listar, avancarPara } = await comAgendamento();
    if (antes === "falta") avancarPara("2026-12-01T14:35");
    await alterar(id, antes);
    await agendar({ telefone: "", nome: "Ana", inicio: "2026-12-01T14:45" });
    avancarPara(momento);

    const resposta = await alterar(id, depois);

    expect(resposta.statusCode).toBe(422);
    expect(resposta.json()).toEqual({ erro: "horario-ocupado" });
    expect(await listar()).toMatchObject([{ situacao: antes }, { situacao: expect.any(String) }]);
  });

  it("recusa falta antes do inicio sem alterar nada", async () => {
    const { id, alterar, listar } = await comAgendamento();

    const resposta = await alterar(id, "falta");

    expect(resposta.statusCode).toBe(422);
    expect(resposta.json()).toEqual({ erro: "mudanca-nao-permitida" });
    expect(await listar()).toMatchObject([{ situacao: "agendado" }]);
  });

  it("nao permite alterar agendamento de outra barbearia", async () => {
    const outra = await comAgendamento();
    const minha = await preparar();

    const resposta = await minha.alterar(outra.id, "cancelado");

    expect(resposta.statusCode).toBe(404);
    expect(await outra.listar()).toMatchObject([{ situacao: "agendado" }]);
  });

  it.each([
    ["situacao desconhecida", undefined, "remarcado"],
    ["identificador invalido", "1", "cancelado"],
  ])("responde 400 para %s", async (_caso, outroId, situacao) => {
    const { id, alterar } = await comAgendamento();

    expect((await alterar(outroId ?? id, situacao)).statusCode).toBe(400);
  });

  it("aceita apenas um entre reativar e agendar o mesmo horario ao mesmo tempo", async () => {
    for (let tentativa = 0; tentativa < 50; tentativa++) {
      const { id, alterar, agendar, listar } = await comAgendamento();
      await alterar(id, "cancelado");

      const respostas = await Promise.all([
        alterar(id, "agendado"),
        agendar({ telefone: "", nome: "Ana" }),
      ]);

      expect(respostas.filter((r) => r.statusCode === 422)).toHaveLength(1);
      const ativos = (await listar()).filter((a: { situacao: string }) => a.situacao === "agendado");
      expect(ativos).toHaveLength(1);
    }
  }, 60_000);
});

describe("GET /api/historico", () => {
  it("mostra concluidos, faltas e cancelados do responsavel e dos dependentes", async () => {
    const { agendar, alterar, historico, avancarPara } = await preparar();
    await agendar({ inicio: "2026-12-01T09:00" });
    await agendar({
      inicio: "2026-12-01T10:00",
      paraDependente: true,
      nomeDoDependente: "Pedro",
    });
    const cancelado = (await agendar({ inicio: "2026-12-03T09:00" })).json().id;
    await agendar({ inicio: "2026-12-04T09:00" });
    await alterar(cancelado, "cancelado");
    avancarPara("2026-12-01T12:00");

    const resposta = await historico("(11) 99999-0000");

    // Do mais recente para o mais antigo, sem o que ainda esta por vir.
    expect(resposta.json()).toMatchObject({
      cadastro: { nome: "Carlos" },
      agendamentos: [
        { inicio: "2026-12-03T12:00:00.000Z", situacao: "cancelado", dependente: null },
        {
          inicio: "2026-12-01T13:00:00.000Z",
          situacao: "concluido",
          dependente: "Pedro",
          servico: "Corte",
          profissional: "Rafael",
          precoCentavos: 5000,
          fuso: "America/Sao_Paulo",
        },
        { inicio: "2026-12-01T12:00:00.000Z", situacao: "concluido", dependente: null },
      ],
    });
    expect(resposta.json().agendamentos).toHaveLength(3);
  });

  it("nao mostra o historico de outra barbearia", async () => {
    const outra = await preparar();
    await outra.agendar();
    outra.avancarPara("2026-12-02T09:00");
    const minha = await preparar();
    minha.avancarPara("2026-12-02T09:00");

    const resposta = await minha.historico("11999990000");

    expect(resposta.json()).toEqual({ cadastro: null, agendamentos: [] });
  });

  it.each(["", "123"])("responde 422 para o telefone '%s'", async (telefone) => {
    const { historico } = await preparar();

    const resposta = await historico(telefone);

    expect(resposta.statusCode).toBe(422);
    expect(resposta.json()).toEqual({ erro: "telefone-invalido" });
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

describe("restricoes dos agendamentos no banco", () => {
  it("recusa quem cancelou em um agendamento nao cancelado", async () => {
    const { barbearia } = await preparar();

    const gravacao = banco.db.insert(agendamentos).values({
      barbeariaId: barbearia.id,
      nomeDoAtendido: "Carlos",
      servicoId: barbearia.corte,
      profissionalId: barbearia.rafael,
      inicio: new Date("2026-12-01T17:30:00Z"),
      fim: new Date("2026-12-01T18:15:00Z"),
      precoCentavos: 5000,
      canceladoPor: "cliente",
    });

    await expect(gravacao).rejects.toMatchObject({
      cause: { constraint: "agendamentos_cancelado_por_so_no_cancelado" },
    });
  });
});
