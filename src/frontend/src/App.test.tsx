import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "./App.js";
import type { Sessao } from "./sessao.js";

const SEM_ACESSO = "E-mail ou senha inválidos, ou conta sem acesso.";
const EMAIL_USADO = "usado@cliente.example";
const TELEFONE_USADO = "11900000000";

// A camada de sessao e substituida: guarda apenas se ha alguem conectado.
function sessaoFalsa({ conectado = false, senhaCerta = "segredo" } = {}) {
  const senhas = new Set([senhaCerta, "segredo123"]);
  const estado = { conectado, saidas: 0 };
  const sessao = {
    entrar: vi.fn(async (_email: string, senha: string) => {
      estado.conectado = senhas.has(senha);
      return estado.conectado;
    }),
    sair: vi.fn(async () => {
      estado.conectado = false;
      estado.saidas++;
    }),
    token: vi.fn(async () => (estado.conectado ? "um-token" : null)),
    // false quando o e-mail ja tem conta no servico de login.
    cadastrar: vi.fn(async (_nome: string, email: string) => email !== EMAIL_USADO),
  } satisfies Sessao;
  return { sessao, estado };
}

const atendimento = {
  id: "00000000-0000-4000-8000-000000000099",
  inicio: "2026-12-01T17:30:00.000Z",
  fim: "2026-12-01T18:15:00.000Z",
  fuso: "America/Sao_Paulo",
  precoCentavos: 5000,
  servico: "Corte",
  profissional: "Rafael",
  atendido: "Pedro",
  responsavel: null,
  telefone: "11999990000",
  situacao: "agendado",
  mudancas: ["cancelado"],
};

// A rede e a fronteira do frontend, por isso apenas o fetch e substituido.
function apiResponde({
  perfil = "dono",
  // O nome de quem e da equipe, se a conta tiver.
  nomeDaEquipe = "Rafael Alves" as string | null,
  saude = () => Response.json({ status: "ok", banco: "conectado" }),
  // A resposta das rotas protegidas, quando diferente do sucesso.
  recusa = null as { status: number; erro: string } | null,
  // O nome gravado na conta de cliente, se houver.
  cliente = null as string | null,
  // A resposta da conferencia antes de criar a conta, quando diferente da regra.
  conferencia = null as (() => Response) | null,
  // A recusa do aceite de um convite de barbeiro.
  aceite = null as string | null,
} = {}) {
  const servidor = {
    recusa,
    cliente,
    pedidos: [] as { url: string; autorizacao: string | null; corpo?: unknown }[],
  };
  vi.stubGlobal("fetch", async (url: string, opcoes?: RequestInit) => {
    if (url === "/api/saude") return saude();
    const autorizacao = new Headers(opcoes?.headers).get("authorization");
    const corpo = opcoes?.body ? (JSON.parse(String(opcoes.body)) as unknown) : undefined;
    servidor.pedidos.push({ url, autorizacao, corpo });
    if (url === "/api/convites/aceite") {
      if (aceite) return Response.json({ erro: aceite }, { status: 422 });
      return Response.json({ perfil: "barbeiro" }, { status: 201 });
    }
    if (url === "/api/clientes/conferencia") {
      if (conferencia) return conferencia();
      const usado = (corpo as { telefone: string }).telefone === TELEFONE_USADO;
      if (usado) return Response.json({ erro: "ja-cadastrado" }, { status: 409 });
      return new Response(null, { status: 204 });
    }
    if (servidor.recusa) {
      return Response.json({ erro: servidor.recusa.erro }, { status: servidor.recusa.status });
    }
    if (url === "/api/clientes") {
      const { nome, telefone } = corpo as { nome: string; telefone: string };
      if (telefone === TELEFONE_USADO) {
        return Response.json({ erro: "ja-cadastrado" }, { status: 409 });
      }
      servidor.cliente = nome;
      return Response.json({ perfil: "cliente", nome }, { status: 201 });
    }
    if (url === "/api/sessao" && servidor.cliente) {
      return Response.json({ perfil: "cliente", nome: servidor.cliente });
    }
    if (url === "/api/sessao" && perfil === "sem-dados") return Response.json({ perfil });
    if (url === "/api/sessao") {
      const barbearia = "Barbearia Alfa";
      return Response.json({ perfil, profissionalId: null, nome: nomeDaEquipe, barbearia });
    }
    if (url === "/api/catalogo") return Response.json({ dias: [], servicos: [] });
    if (url === "/api/agenda-da-semana") return Response.json({ dias: [] });
    if (url === "/api/planos") return Response.json({ planos: [] });
    if (url === "/api/assinantes") return Response.json({ assinantes: [] });
    if (url === "/api/barbeiros") return Response.json({ barbeiros: [], escalaPadrao: [] });
    if (url === "/api/sem-preferencia") return Response.json({ criterio: "aleatorio" });
    if (url === "/api/servicos") return Response.json({ servicos: [], profissionais: [] });
    if (url === "/api/barbearias") {
      return Response.json({ barbearias: [{ id: "alfa", nome: "Barbearia Alfa" }] });
    }
    return Response.json({ data: "2026-12-01", agendamentos: [atendimento] });
  });
  return servidor;
}

const preencher = (rotulo: string, valor: string) =>
  fireEvent.change(screen.getByLabelText(rotulo), { target: { value: valor } });
const clicar = (nome: string) => fireEvent.click(screen.getByRole("button", { name: nome }));
const noMenu = (nome: string) => screen.queryByRole("button", { name: nome });
const titulo = (nome: string) => screen.queryByRole("heading", { name: nome });

async function entrarCom(senha: string) {
  await screen.findByRole("button", { name: "Entrar" });
  preencher("E-mail", "dono@shaverly.example");
  preencher("Senha", senha);
  clicar("Entrar");
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("situacao do sistema", () => {
  it.each([
    [
      "Banco de dados indisponível.",
      () => Response.json({ status: "degradado", banco: "indisponivel" }, { status: 503 }),
    ],
    [
      "Não foi possível falar com o servidor.",
      () => {
        throw new TypeError("falha de rede");
      },
    ],
  ])("mostra: %s", async (mensagem, saude) => {
    apiResponde({ saude });
    render(<App sessao={sessaoFalsa().sessao} />);

    expect(await screen.findByText(mensagem)).toBeTruthy();
  });

  it("nao mostra aviso com o sistema no ar", async () => {
    apiResponde({ saude: () => Response.json({ status: "ok", banco: "conectado" }) });
    render(<App sessao={sessaoFalsa().sessao} />);

    await screen.findByRole("button", { name: "Entrar" });
    expect(screen.getByRole("status").textContent).toBe("");
  });
});

describe("entrar e sair", () => {
  it("pede o login sem consultar dados da barbearia", async () => {
    const servidor = apiResponde();
    render(<App sessao={sessaoFalsa().sessao} />);

    expect(await screen.findByRole("button", { name: "Entrar" })).toBeTruthy();
    expect(titulo("Agenda")).toBeNull();
    expect(servidor.pedidos).toEqual([]);
  });

  it("entra e envia o token em todos os pedidos", async () => {
    const servidor = apiResponde();
    const { sessao } = sessaoFalsa();
    render(<App sessao={sessao} />);

    await entrarCom("segredo");

    expect(await screen.findByText(/Pedro/)).toBeTruthy();
    expect(sessao.entrar).toHaveBeenCalledWith("dono@shaverly.example", "segredo");
    expect(new Set(servidor.pedidos.map((p) => p.autorizacao))).toEqual(
      new Set(["Bearer um-token"]),
    );
  });

  it("continua conectado ao reabrir", async () => {
    apiResponde();
    render(<App sessao={sessaoFalsa({ conectado: true }).sessao} />);

    expect(await screen.findByText(/Pedro/)).toBeTruthy();
    expect(screen.queryByLabelText("Senha")).toBeNull();
  });

  it("mostra a mensagem generica com a senha errada", async () => {
    apiResponde();
    render(<App sessao={sessaoFalsa().sessao} />);

    await entrarCom("errada");

    expect(await screen.findByText(SEM_ACESSO)).toBeTruthy();
    expect(titulo("Agenda")).toBeNull();
  });


  it("sai e volta ao login", async () => {
    apiResponde();
    const { sessao, estado } = sessaoFalsa({ conectado: true });
    render(<App sessao={sessao} />);
    await screen.findByText(/Pedro/);

    clicar("Sair");

    expect(await screen.findByRole("button", { name: "Entrar" })).toBeTruthy();
    expect(estado.saidas).toBe(1);
    expect(screen.queryByText(/Pedro/)).toBeNull();
  });

  it("avisa e continua conectado quando nao consegue sair", async () => {
    apiResponde();
    const { sessao } = sessaoFalsa({ conectado: true });
    sessao.sair.mockRejectedValue(new Error("fora do ar"));
    render(<App sessao={sessao} />);
    await screen.findByText(/Pedro/);

    clicar("Sair");

    expect(await screen.findByText("Não foi possível sair. Tente de novo.")).toBeTruthy();
    expect(titulo("Agenda")).toBeTruthy();
  });

  it("avisa quando o login esta fora do ar", async () => {
    apiResponde();
    const { sessao } = sessaoFalsa();
    sessao.entrar.mockRejectedValue(new Error("fora do ar"));
    render(<App sessao={sessao} />);

    await entrarCom("segredo");

    expect(await screen.findByText("Não foi possível entrar. Tente de novo.")).toBeTruthy();
  });

  it("permite tentar de novo quando a sessao nao pode ser conferida", async () => {
    const servidor = apiResponde({ recusa: { status: 503, erro: "login-indisponivel" } });
    render(<App sessao={sessaoFalsa({ conectado: true }).sessao} />);
    await screen.findByText("Não foi possível conferir o seu acesso.");

    servidor.recusa = null;
    clicar("Tentar de novo");

    expect(await screen.findByText(/Pedro/)).toBeTruthy();
  });
});

describe("durante o uso", () => {
  async function conectado() {
    const servidor = apiResponde();
    const falsa = sessaoFalsa({ conectado: true });
    render(<App sessao={falsa.sessao} />);
    await screen.findByText(/Pedro/);
    const mudarDeDia = () => preencher("Dia da agenda", "02/12/2026");
    return { servidor, mudarDeDia, ...falsa };
  }

  it("volta ao login quando a sessao expira", async () => {
    const { estado, mudarDeDia } = await conectado();

    estado.conectado = false;
    mudarDeDia();

    expect(await screen.findByText("Sua sessão expirou. Entre novamente.")).toBeTruthy();
    expect(titulo("Agenda")).toBeNull();
  });

  it("volta ao login quando o servidor recusa o token", async () => {
    const { servidor, mudarDeDia } = await conectado();

    servidor.recusa = { status: 401, erro: "sessao-invalida" };
    mudarDeDia();

    expect(await screen.findByText("Sua sessão expirou. Entre novamente.")).toBeTruthy();
  });

  it("sai com a mensagem generica quando a liberacao e retirada", async () => {
    const { servidor, estado, mudarDeDia } = await conectado();

    servidor.recusa = { status: 403, erro: "sem-acesso" };
    mudarDeDia();

    expect(await screen.findByText(SEM_ACESSO)).toBeTruthy();
    expect(estado.saidas).toBe(1);
  });
});

describe("perfis", () => {
  it.each(["dono", "subconta"])("%s agenda, ve a agenda e consulta o historico", async (perfil) => {
    apiResponde({ perfil });
    render(<App sessao={sessaoFalsa({ conectado: true }).sessao} />);
    await screen.findByText(/Pedro/);

    clicar("Novo agendamento");
    expect(titulo("Novo agendamento")).toBeTruthy();
    clicar("Histórico");
    expect(titulo("Histórico do cliente")).toBeTruthy();
  });

  it.each([
    ["dono", true],
    ["subconta", false],
    ["barbeiro", false],
  ])("%s ve os planos: %s", async (perfil, ve) => {
    apiResponde({ perfil });
    render(<App sessao={sessaoFalsa({ conectado: true }).sessao} />);
    await screen.findByText(/Pedro/);

    expect(noMenu("Planos") !== null).toBe(ve);
  });

  it("barbeiro ve somente a agenda, com o telefone", async () => {
    const servidor = apiResponde({ perfil: "barbeiro" });
    render(<App sessao={sessaoFalsa({ conectado: true }).sessao} />);

    expect(await screen.findByText(/11999990000/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Cancelar" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Novo agendamento" })).toBeNull();
    expect(noMenu("Histórico")).toBeNull();
    expect(noMenu("Próximos 7 dias")).toBeTruthy();
    expect(servidor.pedidos.map((p) => p.url)).not.toContain("/api/catalogo");
  });
});

describe("quem entrou", () => {
  it.each([
    ["dono", "Rafael Alves", "Rafael Alves · dono"],
    ["subconta", "Recepção", "Recepção · subconta"],
    ["barbeiro", "Lucas Martins", "Lucas Martins · barbeiro"],
    ["subconta", null, "subconta"],
  ])("%s com o nome %s ve o nome, o perfil e a barbearia", async (perfil, nome, texto) => {
    apiResponde({ perfil, nomeDaEquipe: nome });
    render(<App sessao={sessaoFalsa({ conectado: true }).sessao} />);

    expect(await screen.findByText(texto)).toBeTruthy();
    expect(screen.getByText("Barbearia Alfa")).toBeTruthy();
  });
});

describe("conta de cliente", () => {
  async function criarConta(dados: Partial<Record<string, string>> = {}) {
    await screen.findByRole("button", { name: "Criar conta de cliente" });
    clicar("Criar conta de cliente");
    const campos = {
      "Nome completo": "Ana Souza",
      "E-mail": "ana@cliente.example",
      Telefone: "(11) 97777-0000",
      Senha: "segredo123",
      ...dados,
    };
    for (const [rotulo, valor] of Object.entries(campos)) preencher(rotulo, valor ?? "");
    clicar("Criar conta");
  }

  it("cria a conta e abre a tela do cliente, sem a agenda da equipe", async () => {
    const { sessao } = sessaoFalsa();
    const servidor = apiResponde({ perfil: "sem-dados" });
    render(<App sessao={sessao} />);

    await criarConta();

    expect(await screen.findByText("Ana Souza · cliente")).toBeTruthy();
    expect(sessao.cadastrar).toHaveBeenCalledWith("Ana Souza", "ana@cliente.example", "segredo123");
    expect(servidor.pedidos).toContainEqual({
      url: "/api/clientes",
      autorizacao: "Bearer um-token",
      corpo: { nome: "Ana Souza", telefone: "(11) 97777-0000" },
    });
    expect(titulo("Agenda")).toBeNull();
    // O cliente escolhe onde agendar (RF-073, RF-074).
    expect(await screen.findByRole("button", { name: "Barbearia Alfa" })).toBeTruthy();
    expect(servidor.pedidos.map((p) => p.url)).toContain("/api/barbearias");
  });

  it.each([
    ["o e-mail", { "E-mail": EMAIL_USADO }],
    ["o telefone", { Telefone: TELEFONE_USADO }],
  ])("avisa sem dizer qual quando %s ja tem conta", async (_caso, dados) => {
    const { sessao } = sessaoFalsa();
    apiResponde({ perfil: "sem-dados" });
    render(<App sessao={sessao} />);

    await criarConta(dados);

    expect(await screen.findByText("E-mail ou telefone já cadastrado.")).toBeTruthy();
  });

  it("confere o telefone antes de criar a conta no login", async () => {
    const { sessao } = sessaoFalsa();
    apiResponde({ perfil: "sem-dados" });
    render(<App sessao={sessao} />);

    await criarConta({ Telefone: "9999-0000" });

    expect(await screen.findByText("Informe o telefone com DDD, com 10 ou 11 dígitos.")).toBeTruthy();
    expect(sessao.cadastrar).not.toHaveBeenCalled();
  });

  it("confere so o telefone, sem login, antes de criar a conta (RD-020)", async () => {
    const { sessao } = sessaoFalsa();
    const servidor = apiResponde({ perfil: "sem-dados" });
    render(<App sessao={sessao} />);

    await criarConta({ Telefone: TELEFONE_USADO });

    expect(await screen.findByText("E-mail ou telefone já cadastrado.")).toBeTruthy();
    expect(sessao.cadastrar).not.toHaveBeenCalled();
    expect(servidor.pedidos).toContainEqual({
      url: "/api/clientes/conferencia",
      autorizacao: null,
      corpo: { telefone: TELEFONE_USADO },
    });
  });

  it.each([
    ["o servidor falha", () => Response.json({}, { status: 500 })],
    [
      "a rede falha",
      () => {
        throw new TypeError("falha de rede");
      },
    ],
  ])("nao cria a conta quando %s na conferencia", async (_caso, conferencia) => {
    const { sessao } = sessaoFalsa();
    apiResponde({ perfil: "sem-dados", conferencia });
    render(<App sessao={sessao} />);

    await criarConta();

    expect(await screen.findByText("Não foi possível conferir os dados. Tente de novo.")).toBeTruthy();
    expect(sessao.cadastrar).not.toHaveBeenCalled();
  });

  it("volta ao login sem criar a conta", async () => {
    const { sessao } = sessaoFalsa();
    apiResponde();
    render(<App sessao={sessao} />);

    await screen.findByRole("button", { name: "Criar conta de cliente" });
    clicar("Criar conta de cliente");
    clicar("Voltar ao login");

    expect(await screen.findByRole("button", { name: "Entrar" })).toBeTruthy();
  });
});

// Conta do login sem nome e telefone gravados (RF-072, altera a RF-067).
describe("completar o cadastro", () => {
  async function completar(telefone: string) {
    await screen.findByRole("heading", { name: "Complete seu cadastro" });
    preencher("Nome completo", "Ana Souza");
    preencher("Telefone", telefone);
    clicar("Salvar");
  }

  it("pede nome e telefone antes de tudo e abre a área do cliente", async () => {
    const servidor = apiResponde({ perfil: "sem-dados" });
    render(<App sessao={sessaoFalsa({ conectado: true }).sessao} />);

    await completar("(11) 97777-0000");

    expect(await screen.findByText("Ana Souza · cliente")).toBeTruthy();
    expect(servidor.pedidos).toContainEqual({
      url: "/api/clientes",
      autorizacao: "Bearer um-token",
      corpo: { nome: "Ana Souza", telefone: "(11) 97777-0000" },
    });
    expect(titulo("Agenda")).toBeNull();
  });

  it("avisa quando o telefone já tem conta e continua na tela", async () => {
    apiResponde({ perfil: "sem-dados" });
    render(<App sessao={sessaoFalsa({ conectado: true }).sessao} />);

    await completar(TELEFONE_USADO);

    expect(await screen.findByText("E-mail ou telefone já cadastrado.")).toBeTruthy();
    expect(titulo("Complete seu cadastro")).toBeTruthy();
  });

  it("permite sair sem completar", async () => {
    apiResponde({ perfil: "sem-dados" });
    const { sessao, estado } = sessaoFalsa({ conectado: true });
    render(<App sessao={sessao} />);
    await screen.findByRole("heading", { name: "Complete seu cadastro" });

    clicar("Sair");

    expect(await screen.findByRole("button", { name: "Entrar" })).toBeTruthy();
    expect(estado.saidas).toBe(1);
  });
});

describe("barbeiro convidado (RD-026)", () => {
  async function aceitarCom(senha: string) {
    await screen.findByRole("button", { name: "Entrar" });
    clicar("Sou barbeiro convidado");
    preencher("E-mail", "joana@exemplo.com");
    preencher("Senha", senha);
    clicar("Criar conta de barbeiro");
  }

  it("cria a conta so com e-mail e senha e entra como barbeiro", async () => {
    const servidor = apiResponde({ perfil: "barbeiro" });
    const { sessao } = sessaoFalsa();
    render(<App sessao={sessao} />);

    await aceitarCom("segredo123");

    expect(await screen.findByRole("button", { name: "Sair" })).toBeTruthy();
    expect(screen.queryByLabelText("Telefone")).toBeNull();
    expect(sessao.cadastrar).not.toHaveBeenCalled();
    expect(sessao.entrar).toHaveBeenCalledWith("joana@exemplo.com", "segredo123");
    expect(servidor.pedidos.find((p) => p.url === "/api/convites/aceite")).toMatchObject({
      autorizacao: null,
      corpo: { email: "joana@exemplo.com", senha: "segredo123" },
    });
  });

  it("mostra a recusa sem entrar, e volta ao login", async () => {
    apiResponde({ aceite: "convite-nao-aceito" });
    const { sessao } = sessaoFalsa();
    render(<App sessao={sessao} />);

    await aceitarCom("segredo123");

    expect(
      await screen.findByText("Não foi possível aceitar o convite. Confira o e-mail com a barbearia."),
    ).toBeTruthy();
    expect(sessao.entrar).not.toHaveBeenCalled();
    clicar("Voltar ao login");
    expect(screen.getByRole("button", { name: "Entrar" })).toBeTruthy();
  });
});
