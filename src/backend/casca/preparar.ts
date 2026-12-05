import { z } from "zod";
import { criarBanco } from "./banco.js";
import { semear } from "./dados-iniciais.js";
import { migrar } from "./migrar.js";

const { DATABASE_URL } = z.object({ DATABASE_URL: z.url() }).parse(process.env);

const banco = criarBanco(DATABASE_URL);
await migrar(banco);
await semear(banco, process.env.CARTEIRA_ASAAS_BARBEARIA);
await banco.encerrar();
console.log("Banco migrado e com os dados iniciais.");
