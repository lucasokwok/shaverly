import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "./App.js";
import type { Sessao } from "./sessao.js";

const SEM_ACESSO = "E-mail ou senha inválidos, ou conta sem acesso.";

// A camada de sessao e substituida: guarda apenas se ha alguem conectado.
function sessaoFalsa({ conectado = false, senhaCerta = "segredo" } = {}) {
  const estado = { conectado, saidas: 0 };
  const sessao = {
    entrar: vi.fn(async (_email: string, senha: string) => {
      estado.conectado = senha === senhaCerta;
      return estado.conectado;
    }),
    sair: vi.fn(async () => {
      estado.conectado = false;
      estado.saidas++;
    }),
    token: vi.fn(async () => (estado.conectado ? "um-token" : null)),
  } satisfies Sessao;
  return { sessao, estado };
}

const atendimento = {
  id: "00000000-0000-4000-8000-000000000099",
  inicio: "2026-12-01T17:30:00.000Z",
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
  saude = () => Response.json({ status: "ok", banco: "conectado" }),
  // A resposta das rotas protegidas, quando diferente do sucesso.
  recusa = null as { status: number; erro: string } | null,
} = {}) {
  const servidor = { recusa, pedidos: [] as { url: string; autorizacao: string | null }[] };
  vi.stubGlobal("fetch", async (url: string, opcoes?: RequestInit) => {
    if (url === "/api/saude") return saude();
    const autorizacao = new Headers(opcoes?.headers).get("authorization");
    servidor.pedidos.push({ url, autorizacao });
    if (servidor.recusa) {
      return Response.json({ erro: servidor.recusa.erro }, { status: servidor.recusa.status });
    }
    if (url === "/api/sessao") return Response.json({ perfil, profissionalId: null });
    if (url === "/api/catalogo") return Response.json({ dias: [], servicos: [] });
    return Response.json({ data: "2026-12-01", agendamentos: [atendimento] });
  });
  return servidor;
}

const preencher = (rotulo: string, valor: string) =>
  fireEvent.change(screen.getByLabelText(rotulo), { target: { value: valor } });
const clicar = (nome: string) => fireEvent.click(screen.getByRole("button", { name: nome }));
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
    ["Sistema no ar.", () => Response.json({ status: "ok", banco: "conectado" })],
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

  it("encerra a sessao de uma conta sem liberacao, com a mesma mensagem", async () => {
    apiResponde({ recusa: { status: 403, erro: "sem-acesso" } });
    const { sessao, estado } = sessaoFalsa();
    render(<App sessao={sessao} />);

    await entrarCom("segredo");

    expect(await screen.findByText(SEM_ACESSO)).toBeTruthy();
    expect(estado).toEqual({ conectado: false, saidas: 1 });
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
    const mudarDeDia = () => preencher("Dia da agenda", "2026-12-02");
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

    expect(titulo("Novo agendamento")).toBeTruthy();
    expect(titulo("Histórico do cliente")).toBeTruthy();
  });

  it("barbeiro ve somente a agenda, com o telefone", async () => {
    const servidor = apiResponde({ perfil: "barbeiro" });
    render(<App sessao={sessaoFalsa({ conectado: true }).sessao} />);

    expect(await screen.findByText(/11999990000/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Cancelar" })).toBeTruthy();
    expect(titulo("Novo agendamento")).toBeNull();
    expect(titulo("Histórico do cliente")).toBeNull();
    expect(servidor.pedidos.map((p) => p.url)).not.toContain("/api/catalogo");
  });
});
