import type { Banco } from "./banco.js";
import { barbearias, profissionais, servicos, vinculos } from "./esquema.js";

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

// Barbearia unica ate existir login (RD-012). Todos os dados sao ficticios.
export const BARBEARIA_INICIAL = uuid(1);

export async function semear({ db }: Banco) {
  const barbeariaId = BARBEARIA_INICIAL;
  const [rafael, marcos, joana] = [uuid(11), uuid(12), uuid(13)];
  const [corte, barba, combo] = [uuid(21), uuid(22), uuid(23)];

  await db
    .insert(barbearias)
    .values({ id: barbeariaId, nome: "Barbearia Exemplo" })
    .onConflictDoNothing();
  await db
    .insert(profissionais)
    .values([
      { id: rafael, barbeariaId, nome: "Rafael" },
      { id: marcos, barbeariaId, nome: "Marcos" },
      { id: joana, barbeariaId, nome: "Joana" },
    ])
    .onConflictDoNothing();
  await db
    .insert(servicos)
    .values([
      { id: corte, barbeariaId, nome: "Corte", duracaoMinutos: 45, precoCentavos: 5000 },
      { id: barba, barbeariaId, nome: "Barba", duracaoMinutos: 30, precoCentavos: 3500 },
      { id: combo, barbeariaId, nome: "Corte + barba", duracaoMinutos: 75, precoCentavos: 7500 },
    ])
    .onConflictDoNothing();
  await db
    .insert(vinculos)
    .values(
      [
        [rafael, corte],
        [rafael, barba],
        [rafael, combo],
        [marcos, barba],
        [joana, corte],
      ].map(([profissionalId, servicoId]) => ({
        barbeariaId,
        profissionalId: profissionalId!,
        servicoId: servicoId!,
      })),
    )
    .onConflictDoNothing();
}
