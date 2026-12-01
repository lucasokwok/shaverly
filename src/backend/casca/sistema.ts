import { z } from "zod";
import { criarApp } from "./app.js";
import { verificadorDoNeonAuth } from "./autenticacao.js";
import { urlDoLogin } from "./ambiente.js";
import { criarBanco } from "./banco.js";
import { criarRepositorio } from "./repositorio.js";

const ambiente = z.object({ DATABASE_URL: z.url(), NEON_AUTH_URL: urlDoLogin });

// A API completa, com banco e login vindos do ambiente. Usada pelo servidor local
// e pela funcao da Vercel, para os dois rodarem o mesmo codigo.
export function criarAppDoSistema(variaveis: Record<string, string | undefined>) {
  const { DATABASE_URL, NEON_AUTH_URL } = ambiente.parse(variaveis);
  const banco = criarBanco(DATABASE_URL);
  const app = criarApp({
    banco,
    repositorio: criarRepositorio(banco),
    relogio: () => new Date(),
    verificarToken: verificadorDoNeonAuth(NEON_AUTH_URL),
    urlDoLogin: NEON_AUTH_URL,
  });
  return { app, encerrar: () => banco.encerrar() };
}
