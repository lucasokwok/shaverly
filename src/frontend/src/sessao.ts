import { z } from "zod";

// O que a tela precisa do servico de login, acessado pelo repasse do backend (ADR 0007).
export type Sessao = {
  // false quando o e-mail ou a senha sao recusados.
  entrar(email: string, senha: string): Promise<boolean>;
  sair(): Promise<void>;
  // Cria a conta no servico de login e entra; false quando o e-mail ja tem conta.
  cadastrar(nome: string, email: string, senha: string): Promise<boolean>;
  // O token para a API, ou null quando nao ha sessao.
  token(): Promise<string | null>;
};

const resposta = z.object({ token: z.string() });
const dados = z.object({ exp: z.number() });
// Um token a menos de um minuto do fim e trocado antes de ser usado.
const MARGEM_MS = 60_000;

function validoAte(token: string) {
  try {
    const carga = token.split(".")[1]!.replaceAll("-", "+").replaceAll("_", "/");
    return dados.parse(JSON.parse(atob(carga))).exp * 1000 - MARGEM_MS;
  } catch {
    return 0;
  }
}

const enviar = (caminho: string, corpo: object) =>
  fetch(`/api/auth/${caminho}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(corpo),
  });

export function criarSessao(): Sessao {
  // O token fica somente na memoria; a sessao fica no cookie, fora do alcance da tela.
  let guardado: { token: string; ate: number } | null = null;
  let pendente: Promise<string | null> | null = null;

  const esquecer = () => {
    guardado = null;
    pendente = null;
  };

  async function buscar() {
    const retorno = await fetch("/api/auth/token");
    if (retorno.status === 401) return null;
    if (!retorno.ok) throw new Error(`Login respondeu ${retorno.status}`);
    const { token } = resposta.parse(await retorno.json());
    guardado = { token, ate: validoAte(token) };
    return token;
  }

  return {
    async entrar(email, senha) {
      esquecer();
      const retorno = await enviar("sign-in/email", { email, password: senha });
      if (retorno.status === 400 || retorno.status === 401) return false;
      if (!retorno.ok) throw new Error(`Login respondeu ${retorno.status}`);
      return true;
    },

    async cadastrar(nome, email, senha) {
      esquecer();
      const retorno = await enviar("sign-up/email", { name: nome, email, password: senha });
      // O servico de login responde 422 ao e-mail repetido (docs/architecture/login.md).
      if (retorno.status === 422) return false;
      if (!retorno.ok) throw new Error(`Login respondeu ${retorno.status}`);
      return true;
    },

    async sair() {
      const retorno = await enviar("sign-out", {});
      if (!retorno.ok) throw new Error(`Login respondeu ${retorno.status}`);
      esquecer();
    },

    token() {
      if (guardado && Date.now() < guardado.ate) return Promise.resolve(guardado.token);
      // Pedidos simultaneos compartilham a mesma busca.
      pendente ??= buscar().finally(() => {
        pendente = null;
      });
      return pendente;
    },
  };
}
