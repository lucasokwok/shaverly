// Chaves proprias dos testes: a conferencia do token roda de verdade (ADR 0007).
import { randomUUID } from "node:crypto";
import type { FastifyInstance, InjectOptions } from "fastify";
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from "jose";
import { criarVerificador } from "../../casca/autenticacao.js";
import type { Liberacao, Repositorio } from "../../casca/repositorio.js";
import type { Perfil } from "../../nucleo/permissao.js";

export const EMISSOR = "https://login.teste.example";
// Endereco sem servidor, para os testes que nao usam o repasse.
export const SEM_LOGIN = "http://127.0.0.1:1/auth";

const doSistema = await generateKeyPair("EdDSA");
export const chaves = createLocalJWKSet({
  keys: [{ ...(await exportJWK(doSistema.publicKey)), alg: "EdDSA" }],
});
export const verificarToken = criarVerificador({ chaves, emissor: EMISSOR, publico: EMISSOR });

// Validade em segundos a partir de agora, no relogio real.
export async function assinar(
  contaId: string,
  {
    chave = doSistema.privateKey,
    emissor = EMISSOR,
    publico = EMISSOR,
    validade = 900 as number | null,
    // O Neon Auth inclui o e-mail da conta no token.
    email = undefined as string | undefined,
    nome = undefined as string | undefined,
  } = {},
) {
  const token = new SignJWT({ ...(email && { email }), ...(nome && { name: nome }) })
    .setProtectedHeader({ alg: "EdDSA" })
    .setSubject(contaId)
    .setIssuer(emissor)
    .setAudience(publico);
  if (validade !== null) token.setExpirationTime(Math.floor(Date.now() / 1000) + validade);
  return token.sign(chave);
}

// Uma conta nova, liberada na barbearia com o perfil.
export async function liberarConta(
  repositorio: Repositorio,
  barbeariaId: string,
  perfil: Perfil = "dono",
  profissionalId: string | null = null,
) {
  const contaId = randomUUID();
  const email = `${contaId}@shaverly.example`;
  await repositorio.liberar({
    contaId,
    email,
    barbeariaId,
    perfil,
    profissionalId,
  } as Liberacao);
  return { contaId, email, token: await assinar(contaId) };
}

export function comSessao(app: FastifyInstance, token: string) {
  return {
    inject: (pedido: InjectOptions) =>
      app.inject({ ...pedido, headers: { authorization: `Bearer ${token}` } }),
  };
}
