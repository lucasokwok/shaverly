import { z } from "zod";
import type { Acesso } from "../nucleo/permissao.js";
import type { Repositorio } from "./repositorio.js";

export type ContaParaCriar = Acesso & { email: string; senha: string; nome: string };

// Origem confiavel do ambiente local; sem ela o Neon Auth recusa o pedido.
const ORIGEM = "http://localhost:5173";

const entrada = z.object({ user: z.object({ id: z.string().min(1) }) });

// Cria ou reaproveita cada conta no servico de login e libera o acesso no nosso banco.
// So e liberada a conta em que a senha informada entra, pois o cadastro e aberto.
export async function criarContas({
  urlDoLogin,
  repositorio,
  contas,
}: {
  urlDoLogin: string;
  repositorio: Repositorio;
  contas: ContaParaCriar[];
}) {
  // Sem resposta do servico (rede ou tempo esgotado), devolve null.
  const pedir = (caminho: string, dados: Record<string, string>) =>
    fetch(`${urlDoLogin}${caminho}`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: ORIGEM },
      body: JSON.stringify(dados),
      signal: AbortSignal.timeout(10_000),
    }).catch(() => null);

  const resultados: { email: string; resultado: string }[] = [];
  for (const { senha, nome, email, ...acesso } of contas) {
    let resposta = await pedir("/sign-in/email", { email, password: senha });
    // 401: a conta nao existe ou a senha e outra. So o cadastro distingue os dois.
    if (resposta?.status === 401) {
      resposta = await pedir("/sign-up/email", { email, password: senha, name: nome });
    }
    if (!resposta) {
      resultados.push({ email, resultado: "login-inacessivel" });
      continue;
    }
    if (!resposta.ok) {
      const resultado =
        resposta.status === 422 ? "senha-nao-confere" : `falha-no-login-${resposta.status}`;
      resultados.push({ email, resultado });
      continue;
    }
    const { user } = entrada.parse(await resposta.json());
    await repositorio.liberar({ ...acesso, email, contaId: user.id });
    resultados.push({ email, resultado: "liberada" });
  }
  return resultados;
}
