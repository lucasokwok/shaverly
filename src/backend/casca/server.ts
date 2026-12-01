import { z } from "zod";
import { criarApp } from "./app.js";
import { verificadorDoNeonAuth } from "./autenticacao.js";
import { criarBanco } from "./banco.js";
import { urlDoLogin } from "./ambiente.js";
import { criarRepositorio } from "./repositorio.js";

const ambiente = z
  .object({
    DATABASE_URL: z.url(),
    NEON_AUTH_URL: urlDoLogin,
    PORT: z.coerce.number().int().positive().default(3000),
  })
  .parse(process.env);

const banco = criarBanco(ambiente.DATABASE_URL);
const app = criarApp({
  banco,
  repositorio: criarRepositorio(banco),
  relogio: () => new Date(),
  verificarToken: verificadorDoNeonAuth(ambiente.NEON_AUTH_URL),
  urlDoLogin: ambiente.NEON_AUTH_URL,
});

await app.listen({ host: "127.0.0.1", port: ambiente.PORT });
console.log(`API em http://127.0.0.1:${ambiente.PORT}`);
