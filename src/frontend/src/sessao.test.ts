import { afterEach, describe, expect, it, vi } from "vitest";
import { criarSessao } from "./sessao.js";

// Um token com a validade em segundos a partir de agora. A assinatura e conferida no backend.
const token = (validade: number, nome = "a") =>
  `cabecalho.${btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + validade, nome }))}.x`;

function servico(responder: (url: string) => Response) {
  const pedidos: { url: string; opcoes?: RequestInit }[] = [];
  vi.stubGlobal("fetch", async (url: string, opcoes?: RequestInit) => {
    pedidos.push({ url, opcoes });
    return responder(url);
  });
  return pedidos;
}

afterEach(() => vi.unstubAllGlobals());

describe("entrar", () => {
  it("envia o e-mail e a senha pelo repasse", async () => {
    const pedidos = servico(() => Response.json({}));

    expect(await criarSessao().entrar("dono@shaverly.example", "segredo")).toBe(true);

    expect(pedidos[0]!.url).toBe("/api/auth/sign-in/email");
    expect(JSON.parse(String(pedidos[0]!.opcoes!.body))).toEqual({
      email: "dono@shaverly.example",
      password: "segredo",
    });
  });

  it.each([400, 401])("recusa as credenciais com %s", async (status) => {
    servico(() => Response.json({}, { status }));

    expect(await criarSessao().entrar("a@shaverly.example", "errada")).toBe(false);
  });

  it.each([403, 429, 502])("falha quando o servico responde %s", async (status) => {
    servico(() => Response.json({}, { status }));

    await expect(criarSessao().entrar("a@shaverly.example", "x")).rejects.toThrow();
  });
});

describe("cadastrar", () => {
  it("cria a conta pelo repasse, com o nome", async () => {
    const pedidos = servico(() => Response.json({}));

    expect(await criarSessao().cadastrar("Ana", "ana@cliente.example", "segredo123")).toBe(true);

    expect(pedidos[0]!.url).toBe("/api/auth/sign-up/email");
    expect(JSON.parse(String(pedidos[0]!.opcoes!.body))).toEqual({
      name: "Ana",
      email: "ana@cliente.example",
      password: "segredo123",
    });
  });

  it("devolve false para o e-mail que ja tem conta (422)", async () => {
    servico(() => Response.json({}, { status: 422 }));

    expect(await criarSessao().cadastrar("Ana", "ana@cliente.example", "segredo123")).toBe(false);
  });

  it("falha nas demais recusas, como a senha curta", async () => {
    servico(() => Response.json({}, { status: 400 }));

    await expect(criarSessao().cadastrar("Ana", "a@cliente.example", "curta")).rejects.toThrow();
  });
});

describe("token", () => {
  it("reaproveita o token enquanto vale, inclusive em pedidos simultaneos", async () => {
    const emitido = token(900);
    const pedidos = servico(() => Response.json({ token: emitido }));
    const sessao = criarSessao();

    expect(await Promise.all([sessao.token(), sessao.token()])).toEqual([emitido, emitido]);
    expect(await sessao.token()).toBe(emitido);

    expect(pedidos.map((p) => p.url)).toEqual(["/api/auth/token"]);
  });

  it("busca outro quando falta menos de um minuto", async () => {
    const pedidos = servico(() => Response.json({ token: token(50) }));
    const sessao = criarSessao();

    await sessao.token();
    await sessao.token();

    expect(pedidos).toHaveLength(2);
  });

  it("devolve null sem sessao", async () => {
    servico(() => Response.json({}, { status: 401 }));

    expect(await criarSessao().token()).toBeNull();
  });

  it("falha sem confundir indisponibilidade com falta de sessao, e tenta de novo", async () => {
    let status = 502;
    const emitido = token(900);
    servico(() => Response.json({ token: emitido }, { status }));
    const sessao = criarSessao();

    await expect(sessao.token()).rejects.toThrow();
    status = 200;

    expect(await sessao.token()).toBe(emitido);
  });
});

describe("sair", () => {
  it("encerra a sessao e esquece o token", async () => {
    const pedidos = servico(() => Response.json({ token: token(900) }));
    const sessao = criarSessao();
    await sessao.token();

    await sessao.sair();
    await sessao.token();

    expect(pedidos.map((p) => p.url)).toEqual([
      "/api/auth/token",
      "/api/auth/sign-out",
      "/api/auth/token",
    ]);
  });

  it("falha quando a sessao nao foi encerrada", async () => {
    servico(() => Response.json({}, { status: 502 }));

    await expect(criarSessao().sair()).rejects.toThrow();
  });
});
