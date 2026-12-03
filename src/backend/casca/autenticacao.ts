import { createRemoteJWKSet, errors, jwtVerify, type JWTVerifyGetKey } from "jose";

// A conta do token e o e-mail que o servico de login informa nele.
export type ContaDoToken = { contaId: string; email: string | null };
// Devolve a conta do token, ou null se o token nao for aceito.
export type VerificadorDeToken = (token: string) => Promise<ContaDoToken | null>;

export function criarVerificador({
  chaves,
  emissor,
  publico,
}: {
  chaves: JWTVerifyGetKey;
  emissor: string;
  publico: string;
}): VerificadorDeToken {
  return async (token) => {
    try {
      const { payload } = await jwtVerify(token, chaves, {
        issuer: emissor,
        audience: publico,
        algorithms: ["EdDSA"],
        requiredClaims: ["sub", "exp"],
      });
      const email = typeof payload.email === "string" ? payload.email.toLowerCase() : null;
      return { contaId: payload.sub!, email };
    } catch (erro) {
      // Falha ao ler as chaves publicas nao e um token recusado.
      const doToken =
        erro instanceof errors.JOSEError &&
        !(erro instanceof errors.JWKSTimeout) &&
        erro.code !== errors.JOSEError.code;
      if (doToken) return null;
      throw erro;
    }
  };
}

// Emissor e publico do Neon Auth sao a origem do seu endereco.
export function verificadorDoNeonAuth(urlDoLogin: string) {
  const { origin } = new URL(urlDoLogin);
  const chaves = createRemoteJWKSet(new URL(`${urlDoLogin}/.well-known/jwks.json`));
  return criarVerificador({ chaves, emissor: origin, publico: origin });
}
