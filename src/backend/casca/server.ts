import { z } from "zod";
import { criarApp } from "./app.js";
import { criarBanco } from "./banco.js";

const ambiente = z
  .object({
    DATABASE_URL: z.url(),
    PORT: z.coerce.number().int().positive().default(3000),
  })
  .parse(process.env);

const app = criarApp({ banco: criarBanco(ambiente.DATABASE_URL) });

await app.listen({ host: "127.0.0.1", port: ambiente.PORT });
console.log(`API em http://127.0.0.1:${ambiente.PORT}`);
