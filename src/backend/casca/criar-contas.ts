import { z } from "zod";
import { urlDoLogin } from "./ambiente.js";
import { criarBanco } from "./banco.js";
import { criarContas } from "./contas.js";
import { BARBEARIA_INICIAL, MARCOS, RAFAEL, SEGUNDA_BARBEARIA } from "./dados-iniciais.js";
import { criarRepositorio } from "./repositorio.js";

const senha = z.string().min(8);
const ambiente = z
  .object({
    DATABASE_URL: z.url(),
    NEON_AUTH_URL: urlDoLogin,
    SENHA_DONO: senha,
    SENHA_SUBCONTA: senha,
    SENHA_BARBEIRO: senha,
    SENHA_DONO_SEGUNDA: senha,
  })
  .parse(process.env);

const banco = criarBanco(ambiente.DATABASE_URL);
const resultados = await criarContas({
  urlDoLogin: ambiente.NEON_AUTH_URL,
  repositorio: criarRepositorio(banco),
  contas: [
    {
      email: "dono@shaverly.example",
      senha: ambiente.SENHA_DONO,
      nome: "Dono",
      barbeariaId: BARBEARIA_INICIAL,
      perfil: "dono",
      // O dono tambem corta (RF-063).
      profissionalId: MARCOS,
    },
    {
      email: "balcao@shaverly.example",
      senha: ambiente.SENHA_SUBCONTA,
      nome: "Balcão",
      barbeariaId: BARBEARIA_INICIAL,
      perfil: "subconta",
      profissionalId: null,
    },
    {
      email: "barbeiro@shaverly.example",
      senha: ambiente.SENHA_BARBEIRO,
      nome: "Rafael",
      barbeariaId: BARBEARIA_INICIAL,
      perfil: "barbeiro",
      profissionalId: RAFAEL,
    },
    {
      email: "dono.segunda@shaverly.example",
      senha: ambiente.SENHA_DONO_SEGUNDA,
      nome: "Dono da segunda barbearia",
      barbeariaId: SEGUNDA_BARBEARIA,
      perfil: "dono",
      profissionalId: null,
    },
  ],
});
await banco.encerrar();

console.table(resultados);
if (resultados.some((r) => r.resultado !== "liberada")) process.exitCode = 1;
