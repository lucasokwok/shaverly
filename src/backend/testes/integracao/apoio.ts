import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import type { Banco } from "../../casca/banco.js";
import {
  barbearias,
  cadastrosDeClientes,
  profissionais,
  servicos,
  vinculos,
} from "../../casca/esquema.js";

export async function criarBarbeariaDeTeste({ db }: Banco) {
  const [id, corte, barba, rafael, marcos] = [1, 2, 3, 4, 5].map(() => randomUUID()) as [
    string,
    string,
    string,
    string,
    string,
  ];

  await db.insert(barbearias).values({ id, nome: "Barbearia de teste" });
  await db.insert(servicos).values([
    { id: corte, barbeariaId: id, nome: "Corte", duracaoMinutos: 45, precoCentavos: 5000 },
    { id: barba, barbeariaId: id, nome: "Barba", duracaoMinutos: 30, precoCentavos: 3500 },
  ]);
  await db.insert(profissionais).values([
    { id: rafael, barbeariaId: id, nome: "Rafael" },
    { id: marcos, barbeariaId: id, nome: "Marcos" },
  ]);
  await db.insert(vinculos).values([
    { barbeariaId: id, servicoId: corte, profissionalId: rafael },
    { barbeariaId: id, servicoId: corte, profissionalId: marcos },
    { barbeariaId: id, servicoId: barba, profissionalId: marcos },
  ]);

  return {
    id,
    corte,
    barba,
    rafael,
    marcos,
    contarCadastros: () =>
      db.$count(cadastrosDeClientes, eq(cadastrosDeClientes.barbeariaId, id)),
  };
}
