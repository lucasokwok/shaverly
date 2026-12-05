import { eq } from "drizzle-orm";
import type { Banco } from "./banco.js";
import { barbearias, expedientes, profissionais, servicos, vinculos } from "./esquema.js";

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

// Todos os dados sao ficticios. A segunda barbearia demonstra o isolamento (RD-018).
export const BARBEARIA_INICIAL = uuid(1);
export const SEGUNDA_BARBEARIA = uuid(2);
export const RAFAEL = uuid(11);
export const MARCOS = uuid(12);

export async function semear({ db }: Banco, carteiraNoGateway?: string) {
  const barbeariaId = BARBEARIA_INICIAL;
  const [rafael, marcos, joana] = [RAFAEL, MARCOS, uuid(13)];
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

  // Segunda a sexta com intervalo de almoco; no sabado, apenas Rafael e Marcos.
  const manha = [9 * 60, 12 * 60];
  const tarde = [13 * 60, 18 * 60];
  const sabado = [9 * 60, 13 * 60];
  const jornadas = [rafael, marcos, joana].flatMap((profissionalId) => [
    ...[1, 2, 3, 4, 5].flatMap((dia) => [
      { profissionalId, dia, periodo: manha },
      { profissionalId, dia, periodo: tarde },
    ]),
    ...(profissionalId === joana ? [] : [{ profissionalId, dia: 6, periodo: sabado }]),
  ]);
  await db
    .insert(expedientes)
    .values(
      jornadas.map(({ profissionalId, dia, periodo }) => ({
        barbeariaId,
        profissionalId: profissionalId!,
        diaDaSemana: dia,
        inicioMinutos: periodo[0]!,
        fimMinutos: periodo[1]!,
      })),
    )
    .onConflictDoNothing();

  await semearSegundaBarbearia(db);

  // Sem a variavel, a carteira ja gravada fica como esta.
  if (carteiraNoGateway) {
    await db.update(barbearias).set({ carteiraNoGateway }).where(eq(barbearias.id, barbeariaId));
  }
}

async function semearSegundaBarbearia(db: Banco["db"]) {
  const barbeariaId = SEGUNDA_BARBEARIA;
  const [pedro, corte] = [uuid(31), uuid(41)];

  await db
    .insert(barbearias)
    .values({ id: barbeariaId, nome: "Segunda Barbearia Exemplo" })
    .onConflictDoNothing();
  await db
    .insert(profissionais)
    .values({ id: pedro, barbeariaId, nome: "Pedro" })
    .onConflictDoNothing();
  await db
    .insert(servicos)
    .values({ id: corte, barbeariaId, nome: "Corte", duracaoMinutos: 30, precoCentavos: 4000 })
    .onConflictDoNothing();
  await db
    .insert(vinculos)
    .values({ barbeariaId, profissionalId: pedro, servicoId: corte })
    .onConflictDoNothing();
  await db
    .insert(expedientes)
    .values(
      [1, 2, 3, 4, 5].map((diaDaSemana) => ({
        barbeariaId,
        profissionalId: pedro,
        diaDaSemana,
        inicioMinutos: 9 * 60,
        fimMinutos: 18 * 60,
      })),
    )
    .onConflictDoNothing();
}
