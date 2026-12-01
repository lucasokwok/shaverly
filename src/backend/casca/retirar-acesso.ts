import { z } from "zod";
import { criarBanco } from "./banco.js";
import { criarRepositorio } from "./repositorio.js";

const { DATABASE_URL } = z.object({ DATABASE_URL: z.url() }).parse(process.env);
const email = z.email().safeParse(process.argv[2]);
if (!email.success) {
  console.error("Uso: npm run contas:retirar -- email@shaverly.example");
  process.exit(1);
}

const banco = criarBanco(DATABASE_URL);
const retirada = await criarRepositorio(banco).retirarLiberacao(email.data);
await banco.encerrar();

console.log(retirada ? "Liberacao retirada." : "Nao havia liberacao para este e-mail.");
if (!retirada) process.exitCode = 1;
