import { z } from "zod";
import { criarApp } from "./app.js";
import { criarBanco } from "./banco.js";
import { BARBEARIA_INICIAL } from "./dados-iniciais.js";
import { criarRepositorio } from "./repositorio.js";

const ambiente = z
  .object({
    DATABASE_URL: z.url(),
    PORT: z.coerce.number().int().positive().default(3000),
  })
  .parse(process.env);

const banco = criarBanco(ambiente.DATABASE_URL);
const app = criarApp({
  banco,
  repositorio: criarRepositorio(banco),
  barbeariaAtual: () => BARBEARIA_INICIAL,
  relogio: () => new Date(),
});

await app.listen({ host: "127.0.0.1", port: ambiente.PORT });
console.log(`API em http://127.0.0.1:${ambiente.PORT}`);
