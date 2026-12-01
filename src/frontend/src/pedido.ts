import type { Sessao } from "./sessao.js";

export type PerdaDeAcesso = "expirada" | "sem-acesso";

type Conexao = { sessao: Sessao; aoPerder: (motivo: PerdaDeAcesso) => void };

let conexao: Conexao | null = null;

// A partir daqui, os pedidos levam o token. Sem conexao, seguem sem identificacao.
export function conectar(nova: Conexao | null) {
  conexao = nova;
}

export async function pedir(url: string, opcoes: RequestInit = {}) {
  const atual = conexao;
  if (!atual) return fetch(url, opcoes);

  // Avisa uma unica vez, mesmo com varios pedidos recusados juntos.
  const perder = (motivo: PerdaDeAcesso) => {
    if (conexao !== atual) return;
    conexao = null;
    atual.aoPerder(motivo);
  };

  const token = await atual.sessao.token();
  if (!token) {
    perder("expirada");
    throw new Error("Sem sessao");
  }
  const resposta = await fetch(url, {
    ...opcoes,
    headers: { ...opcoes.headers, authorization: `Bearer ${token}` },
  });
  if (resposta.status === 401) perder("expirada");
  if (resposta.status === 403) {
    const corpo = (await resposta.clone().json()) as { erro?: string };
    if (corpo.erro === "sem-acesso") perder("sem-acesso");
  }
  return resposta;
}
