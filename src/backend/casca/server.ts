import { z } from "zod";
import { criarAppDoSistema } from "./sistema.js";

const { PORT } = z
  .object({ PORT: z.coerce.number().int().positive().default(3000) })
  .parse(process.env);

const { app } = criarAppDoSistema(process.env);

await app.listen({ host: "127.0.0.1", port: PORT });
console.log(`API em http://127.0.0.1:${PORT}`);
