import { randomInt, randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { criarApp } from "../../casca/app.js";
import { criarBanco } from "../../casca/banco.js";
import {
  agendamentos,
  barbearias,
  fichasDeClientes,
  contasDeClientes,
} from "../../casca/esquema.js";
import { criarRepositorio } from "../../casca/repositorio.js";
import { criarBarbeariaDeTeste } from "./apoio.js";
import { assinar, comSessao, liberarConta, SEM_LOGIN, verificarToken } from "./sessao.js";

const urlDoBanco = process.env.DATABASE_URL;
if (!urlDoBanco) throw new Error("Defina DATABASE_URL (veja .env.example)");

const banco = criarBanco(urlDoBanco);
const repositorio = criarRepositorio(banco);
// Sabado; o proximo dia util e 2026-12-01 (terca-feira), dentro dos 7 dias (RF-035).
const app = criarApp({
  banco,
  repositorio,
  verificarToken,
  urlDoLogin: SEM_LOGIN,
  relogio: () => new Date("2026-11-28T12:00:00Z"),
});

afterAll(() => banco.encerrar());

const novoTelefone = () => `119${String(randomInt(1e8)).padStart(8, "0")}`;

// Uma conta com nome e telefone gravados, isto e, com perfil cliente (RF-071).
async function novoCliente(telefone = novoTelefone()) {
  const email = `${randomUUID()}@cliente.example`;
  const token = await assinar(randomUUID(), { email });
  await comSessao(app, token).inject({
    method: "POST",
    url: "/api/clientes",
    payload: { nome: "Ana", telefone },
  });
  return token;
}

const pedir = (token: string, url: string, query?: Record<string, string>) =>
  comSessao(app, token).inject({ method: "GET", url, query });

// O cliente escolhe a barbearia e ve o que agendar nela (RF-074).
describe("autoagendamento: escolha do horario", () => {
  it("lista as barbearias pelo nome, em ordem alfabetica", async () => {
    const [alfa, zeta] = [randomUUID(), randomUUID()];
    await banco.db.insert(barbearias).values([
      { id: zeta, nome: `Zeta ${zeta}` },
      { id: alfa, nome: `Alfa ${alfa}` },
    ]);

    const resposta = await pedir(await novoCliente(), "/api/barbearias");

    expect(resposta.statusCode).toBe(200);
    const ids = (resposta.json().barbearias as { id: string; nome: string }[]).map((b) => b.id);
    expect(ids.indexOf(alfa)).toBeGreaterThanOrEqual(0);
    expect(ids.indexOf(alfa)).toBeLessThan(ids.indexOf(zeta));
  });

  it("mostra os servicos, os profissionais e os dias da barbearia escolhida", async () => {
    const barbearia = await criarBarbeariaDeTeste(banco);

    const resposta = await pedir(await novoCliente(), `/api/barbearias/${barbearia.id}/catalogo`);

    expect(resposta.statusCode).toBe(200);
    const { dias, servicos } = resposta.json();
    expect(dias).toContain("2026-12-01");
    expect(servicos).toContainEqual({
      id: barbearia.barba,
      nome: "Barba",
      duracaoMinutos: 30,
      precoCentavos: 3500,
      profissionais: [{ id: barbearia.marcos, nome: "Marcos" }],
    });
  });

  it("mostra os horarios livres do profissional no dia", async () => {
    const barbearia = await criarBarbeariaDeTeste(banco);

    const resposta = await pedir(await novoCliente(), `/api/barbearias/${barbearia.id}/horarios`, {
      servicoId: barbearia.corte,
      profissionalId: barbearia.rafael,
      data: "2026-12-01",
    });

    expect(resposta.statusCode).toBe(200);
    expect(resposta.json().horarios).toContain("09:00");
  });

  it("recusa o profissional que nao faz o servico", async () => {
    const barbearia = await criarBarbeariaDeTeste(banco);

    const resposta = await pedir(await novoCliente(), `/api/barbearias/${barbearia.id}/horarios`, {
      servicoId: barbearia.barba,
      profissionalId: barbearia.rafael,
      data: "2026-12-01",
    });

    expect(resposta.statusCode).toBe(422);
    expect(resposta.json()).toEqual({ erro: "profissional-nao-realiza-servico" });
  });

  it("responde 404 para barbearia que nao existe", async () => {
    const resposta = await pedir(await novoCliente(), `/api/barbearias/${randomUUID()}/catalogo`);

    expect(resposta.statusCode).toBe(404);
    expect(resposta.json()).toEqual({ erro: "barbearia-nao-encontrada" });
  });

  // So o perfil cliente usa estas rotas (decisao de 03/12/2026 na issue #56).
  it("recusa a equipe e a conta sem nome e telefone", async () => {
    const barbearia = await criarBarbeariaDeTeste(banco);
    const equipe = await liberarConta(repositorio, barbearia.id);
    const semDados = await assinar(randomUUID(), { email: `${randomUUID()}@cliente.example` });

    const daEquipe = await pedir(equipe.token, "/api/barbearias");
    const deSemDados = await pedir(semDados, "/api/barbearias");
    const semLogin = await app.inject({ method: "GET", url: "/api/barbearias" });

    expect(daEquipe.statusCode).toBe(403);
    expect(deSemDados.statusCode).toBe(403);
    expect(semLogin.statusCode).toBe(401);
  });
});

// O cliente agenda para si e a conta se liga ao cadastro da barbearia (RF-074, RF-075).
describe("autoagendamento: agendar", () => {
  const agendar = (token: string, barbeariaId: string, payload: object) =>
    comSessao(app, token).inject({
      method: "POST",
      url: `/api/barbearias/${barbeariaId}/agendamentos`,
      payload,
    });
  const cadastroDoTelefone = async (barbeariaId: string, telefone: string) => {
    const [cadastro] = await banco.db
      .select()
      .from(fichasDeClientes)
      .where(eq(fichasDeClientes.telefone, telefone));
    expect(cadastro?.barbeariaId).toBe(barbeariaId);
    return cadastro!;
  };
  const contaDoTelefone = async (telefone: string) =>
    (await banco.db.select().from(contasDeClientes).where(eq(contasDeClientes.telefone, telefone)))[0]!;

  it("usa o cadastro do balcao com o mesmo telefone, sem trocar o nome, e liga a conta", async () => {
    const barbearia = await criarBarbeariaDeTeste(banco);
    const telefone = novoTelefone();
    await banco.db
      .insert(fichasDeClientes)
      .values({ barbeariaId: barbearia.id, nome: "Ana do balcao", telefone });
    const token = await novoCliente(telefone);

    const resposta = await agendar(token, barbearia.id, {
      servicoId: barbearia.corte,
      profissionalId: barbearia.rafael,
      inicio: "2026-12-01T09:00",
    });

    expect(resposta.statusCode).toBe(201);
    const cadastro = await cadastroDoTelefone(barbearia.id, telefone);
    expect(cadastro.nome).toBe("Ana do balcao");
    expect(cadastro.contaDeClienteId).toBe((await contaDoTelefone(telefone)).id);
    const [agendamento] = await banco.db
      .select()
      .from(agendamentos)
      .where(eq(agendamentos.id, resposta.json().id));
    expect(agendamento).toMatchObject({ fichaId: cadastro.id, nomeDoAtendido: null });
    expect(await barbearia.contarCadastros()).toBe(1);
  });

  it("cria um cadastro ligado a conta quando a barbearia nao a conhece", async () => {
    const barbearia = await criarBarbeariaDeTeste(banco);
    const telefone = novoTelefone();

    const resposta = await agendar(await novoCliente(telefone), barbearia.id, {
      servicoId: barbearia.corte,
      profissionalId: barbearia.rafael,
      inicio: "2026-12-01T09:00",
    });

    expect(resposta.statusCode).toBe(201);
    const cadastro = await cadastroDoTelefone(barbearia.id, telefone);
    expect(cadastro.nome).toBe("Ana");
    expect(cadastro.contaDeClienteId).toBe((await contaDoTelefone(telefone)).id);
  });

  it("recusa o horario que se sobrepoe a outro agendamento do cliente (RF-047)", async () => {
    const barbearia = await criarBarbeariaDeTeste(banco);
    const token = await novoCliente();
    await agendar(token, barbearia.id, {
      servicoId: barbearia.corte,
      profissionalId: barbearia.rafael,
      inicio: "2026-12-01T09:00",
    });

    const resposta = await agendar(token, barbearia.id, {
      servicoId: barbearia.barba,
      profissionalId: barbearia.marcos,
      inicio: "2026-12-01T09:15",
    });

    expect(resposta.statusCode).toBe(422);
    expect(resposta.json()).toEqual({ erro: "cliente-ocupado" });
  });

  const corte = (barbearia: { corte: string; rafael: string }) => ({
    servicoId: barbearia.corte,
    profissionalId: barbearia.rafael,
    inicio: "2026-12-01T09:00",
  });
  const paraPedro = { paraDependente: true, nomeDoDependente: "Pedro" };

  it("agenda um dependente no mesmo horario do titular, na ficha dele (RF-048, RF-060)", async () => {
    const barbearia = await criarBarbeariaDeTeste(banco);
    const telefone = novoTelefone();
    const token = await novoCliente(telefone);
    await agendar(token, barbearia.id, corte(barbearia));

    const resposta = await agendar(token, barbearia.id, {
      servicoId: barbearia.barba,
      profissionalId: barbearia.marcos,
      inicio: "2026-12-01T09:00",
      ...paraPedro,
    });

    expect(resposta.statusCode).toBe(201);
    const cadastro = await cadastroDoTelefone(barbearia.id, telefone);
    const [agendamento] = await banco.db
      .select()
      .from(agendamentos)
      .where(eq(agendamentos.id, resposta.json().id));
    expect(agendamento).toMatchObject({ fichaId: cadastro.id, nomeDoAtendido: "Pedro" });
  });

  it("recusa o dependente sem nome", async () => {
    const barbearia = await criarBarbeariaDeTeste(banco);

    const resposta = await agendar(await novoCliente(), barbearia.id, {
      ...corte(barbearia),
      paraDependente: true,
      nomeDoDependente: "  ",
    });

    expect(resposta.statusCode).toBe(422);
    expect(resposta.json()).toEqual({ erro: "nome-do-dependente-obrigatorio" });
  });
});

// Area do cliente: proximos e historico numa barbearia (RF-053, RF-056, RF-057; issue #72).
describe("area do cliente: consulta", () => {
  const meus = (token: string, barbeariaId: string) =>
    pedir(token, `/api/barbearias/${barbeariaId}/meus-agendamentos`);
  // O balcao agenda para o telefone, como titular ou para um dependente.
  const peloBalcao = async (barbeariaId: string, payload: object) => {
    const dono = await liberarConta(repositorio, barbeariaId);
    const pedido = { nome: "Ana do balcao", paraDependente: false, nomeDoDependente: "", ...payload };
    const resposta = await comSessao(app, dono.token).inject({
      method: "POST",
      url: "/api/agendamentos",
      payload: pedido,
    });
    expect(resposta.statusCode).toBe(201);
  };

  it("mostra os agendamentos do telefone da conta, do balcao e de dependentes, so da barbearia", async () => {
    const [barbearia, outra] = [await criarBarbeariaDeTeste(banco), await criarBarbeariaDeTeste(banco)];
    const telefone = novoTelefone();
    const servico = (b: typeof barbearia) => ({ servicoId: b.corte, profissionalId: b.rafael });
    await peloBalcao(barbearia.id, { telefone, ...servico(barbearia), inicio: "2026-12-01T10:00" });
    await peloBalcao(barbearia.id, {
      telefone,
      servicoId: barbearia.barba,
      profissionalId: barbearia.marcos,
      inicio: "2026-12-01T09:00",
      paraDependente: true,
      nomeDoDependente: "Pedro",
    });
    await peloBalcao(outra.id, { telefone, ...servico(outra), inicio: "2026-12-01T10:00" });
    const [cadastro] = await banco.db
      .select()
      .from(fichasDeClientes)
      .where(eq(fichasDeClientes.barbeariaId, barbearia.id));
    await banco.db.insert(agendamentos).values({
      barbeariaId: barbearia.id,
      fichaId: cadastro!.id,
      ...servico(barbearia),
      inicio: new Date("2026-11-20T13:00:00Z"),
      fim: new Date("2026-11-20T13:45:00Z"),
      precoCentavos: 5000,
      situacao: "falta",
    });

    const resposta = await meus(await novoCliente(telefone), barbearia.id);

    expect(resposta.statusCode).toBe(200);
    const { proximos, historico } = resposta.json();
    expect(proximos).toMatchObject([
      { servico: "Barba", profissional: "Marcos", dependente: "Pedro", podeCancelar: true },
      {
        servico: "Corte",
        profissional: "Rafael",
        precoCentavos: 5000,
        situacao: "agendado",
        dependente: null,
        fuso: "America/Sao_Paulo",
        podeCancelar: true,
      },
    ]);
    expect(historico).toMatchObject([{ servico: "Corte", situacao: "falta" }]);
  });

  it("responde as listas vazias para quem ainda nao tem agendamentos ali", async () => {
    const barbearia = await criarBarbeariaDeTeste(banco);

    const resposta = await meus(await novoCliente(), barbearia.id);

    expect(resposta.json()).toEqual({ proximos: [], historico: [] });
  });
});

// Area do cliente: o cliente cancela antes do inicio e a agenda mostra quem cancelou
// (RF-058, RF-059; issue #72).
describe("area do cliente: cancelamento", () => {
  type Barbearia = Awaited<ReturnType<typeof criarBarbeariaDeTeste>>;
  const reservar = async (token: string, barbearia: Barbearia, inicio = "2026-12-01T09:00") => {
    const resposta = await comSessao(app, token).inject({
      method: "POST",
      url: `/api/barbearias/${barbearia.id}/agendamentos`,
      payload: { servicoId: barbearia.corte, profissionalId: barbearia.rafael, inicio },
    });
    return resposta.json().id as string;
  };
  const cancelar = (token: string, barbeariaId: string, id: string) =>
    comSessao(app, token).inject({
      method: "POST",
      url: `/api/barbearias/${barbeariaId}/agendamentos/${id}/cancelamento`,
    });
  const naAgenda = async (token: string, id: string) =>
    (
      (await pedir(token, "/api/agendamentos", { data: "2026-12-01" })).json().agendamentos as {
        id: string;
      }[]
    ).find((a) => a.id === id);

  it("cancela antes do inicio, libera o horario e a agenda mostra quem cancelou", async () => {
    const barbearia = await criarBarbeariaDeTeste(banco);
    const dono = await liberarConta(repositorio, barbearia.id);
    const token = await novoCliente();
    const id = await reservar(token, barbearia);

    const resposta = await cancelar(token, barbearia.id, id);

    expect(resposta.statusCode).toBe(204);
    expect(await naAgenda(dono.token, id)).toMatchObject({
      situacao: "cancelado",
      canceladoPor: "cliente",
    });
    const livres = await pedir(token, `/api/barbearias/${barbearia.id}/horarios`, {
      servicoId: barbearia.corte,
      profissionalId: barbearia.rafael,
      data: "2026-12-01",
    });
    expect(livres.json().horarios).toContain("09:00");

    // Se a barbearia desfizer e cancelar de novo, o cancelamento passa a ser dela.
    for (const situacao of ["agendado", "cancelado"]) {
      await comSessao(app, dono.token).inject({
        method: "POST",
        url: `/api/agendamentos/${id}/situacao`,
        payload: { situacao },
      });
    }
    expect(await naAgenda(dono.token, id)).toMatchObject({ canceladoPor: "barbearia" });
  });

  it("recusa o agendamento de outro cadastro e o que ja comecou", async () => {
    const barbearia = await criarBarbeariaDeTeste(banco);
    const telefone = novoTelefone();
    const token = await novoCliente(telefone);
    const deOutro = await reservar(await novoCliente(), barbearia);
    await reservar(token, barbearia, "2026-12-01T10:00");
    const [cadastro] = await banco.db
      .select()
      .from(fichasDeClientes)
      .where(eq(fichasDeClientes.telefone, telefone));
    const [comecou] = await banco.db
      .insert(agendamentos)
      .values({
        barbeariaId: barbearia.id,
        fichaId: cadastro!.id,
        servicoId: barbearia.barba,
        profissionalId: barbearia.marcos,
        inicio: new Date("2026-11-28T11:30:00Z"),
        fim: new Date("2026-11-28T12:00:01Z"),
        precoCentavos: 3500,
      })
      .returning();

    const outro = await cancelar(token, barbearia.id, deOutro);
    const iniciado = await cancelar(token, barbearia.id, comecou!.id);

    expect(outro.statusCode).toBe(404);
    expect(iniciado.statusCode).toBe(422);
    expect(iniciado.json()).toEqual({ erro: "mudanca-nao-permitida" });
  });
});

describe("barbearia favorita (RF-054)", () => {
  const favoritar = (token: string, barbeariaId: string | null) =>
    comSessao(app, token).inject({ method: "PUT", url: "/api/favorita", payload: { barbeariaId } });
  const favoritaDe = async (token: string) => (await pedir(token, "/api/barbearias")).json().favoritaId;

  it("guarda uma unica favorita, que pode ser trocada e removida", async () => {
    const [primeira, segunda] = [await criarBarbeariaDeTeste(banco), await criarBarbeariaDeTeste(banco)];
    const token = await novoCliente();
    expect(await favoritaDe(token)).toBeNull();

    expect((await favoritar(token, primeira.id)).statusCode).toBe(204);
    // Abrir outra barbearia nao muda a favorita.
    await pedir(token, `/api/barbearias/${segunda.id}/catalogo`);
    expect(await favoritaDe(token)).toBe(primeira.id);

    await favoritar(token, segunda.id);
    expect(await favoritaDe(token)).toBe(segunda.id);
    await favoritar(token, null);
    expect(await favoritaDe(token)).toBeNull();
  });

  it("recusa a barbearia que nao existe e a entrada malformada", async () => {
    const token = await novoCliente();

    expect((await favoritar(token, randomUUID())).statusCode).toBe(404);
    expect((await favoritar(token, "alfa")).statusCode).toBe(400);
    expect(await favoritaDe(token)).toBeNull();
  });

  it("recusa a equipe", async () => {
    const barbearia = await criarBarbeariaDeTeste(banco);
    const equipe = await liberarConta(repositorio, barbearia.id);

    expect((await favoritar(equipe.token, barbearia.id)).statusCode).toBe(403);
  });
});
