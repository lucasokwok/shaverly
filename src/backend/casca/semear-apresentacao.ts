import { readFileSync } from "node:fs";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { conferirDados, DADOS_DA_APRESENTACAO } from "../nucleo/dados-da-apresentacao.js";
import { urlDoLogin } from "./ambiente.js";
import { criarBanco } from "./banco.js";
import { criarContas } from "./contas.js";
import {
  barbearias,
  expedientes,
  planos,
  profissionais,
  servicos,
  servicosDosPlanos,
  vinculos,
} from "./esquema.js";
import { criarRepositorio } from "./repositorio.js";

const ambiente = z
  .object({ DATABASE_URL: z.url(), NEON_AUTH_URL: urlDoLogin })
  .parse(process.env);

// As senhas ficam fora do repositorio, que e publico: {"e-mail": "senha"}.
const arquivoDeSenhas = new URL(
  "../../../docs/apresentacao/credenciais-demo.local.json",
  import.meta.url,
);
const senhas = z.record(z.string(), z.string().min(8)).parse(
  JSON.parse(readFileSync(arquivoDeSenhas, "utf8")),
);

const problemas = conferirDados(DADOS_DA_APRESENTACAO);
if (problemas.length > 0) throw new Error(`Dados da apresentacao invalidos: ${problemas.join("; ")}`);

// Ids fixos fora da faixa dos dados iniciais, para rodar de novo sem duplicar.
const uuid = (n: number) => `00000000-0000-4000-8000-${String(9_000_000 + n).padStart(12, "0")}`;

const banco = criarBanco(ambiente.DATABASE_URL);
const { db } = banco;
const contas = [];

for (const [i, b] of DADOS_DA_APRESENTACAO.entries()) {
  const barbeariaId = uuid((i + 1) * 1000);
  const equipe = new Map(b.profissionais.map((p, j) => [p.nome, uuid((i + 1) * 1000 + 10 + j)]));
  const catalogo = new Map(b.servicos.map((s, k) => [s.nome, uuid((i + 1) * 1000 + 100 + k)]));

  await db.insert(barbearias).values({ id: barbeariaId, nome: b.nome }).onConflictDoNothing();
  await db
    .insert(profissionais)
    .values([...equipe].map(([nome, id]) => ({ id, barbeariaId, nome })))
    .onConflictDoNothing();
  await db
    .insert(servicos)
    .values(
      b.servicos.map((s) => ({
        id: catalogo.get(s.nome)!,
        barbeariaId,
        nome: s.nome,
        duracaoMinutos: s.duracaoMinutos,
        precoCentavos: s.precoCentavos,
        comissaoAvulso: 40,
        comissaoPlano: 30,
      })),
    )
    .onConflictDoNothing();
  await db
    .insert(vinculos)
    .values(
      b.servicos.flatMap((s) =>
        (s.profissionais.length > 0 ? s.profissionais : [...equipe.keys()]).map((nome) => ({
          barbeariaId,
          profissionalId: equipe.get(nome)!,
          servicoId: catalogo.get(s.nome)!,
        })),
      ),
    )
    .onConflictDoNothing();

  // Segunda a sexta com almoco e sabado de manha; Thiago nao trabalha aos sabados.
  const periodos = (nome: string) => [
    ...[1, 2, 3, 4, 5].flatMap((dia) => [
      { dia, de: 9 * 60, ate: 12 * 60 },
      { dia, de: 13 * 60, ate: 19 * 60 },
    ]),
    ...(nome === "Thiago Lima" ? [] : [{ dia: 6, de: 9 * 60, ate: 14 * 60 }]),
  ];
  await db
    .insert(expedientes)
    .values(
      [...equipe].flatMap(([nome, profissionalId]) =>
        periodos(nome).map(({ dia, de, ate }) => ({
          barbeariaId,
          profissionalId,
          diaDaSemana: dia,
          inicioMinutos: de,
          fimMinutos: ate,
        })),
      ),
    )
    .onConflictDoNothing();

  for (const [k, plano] of b.planos.entries()) {
    const planoId = uuid((i + 1) * 1000 + 200 + k);
    await db
      .insert(planos)
      .values({
        id: planoId,
        barbeariaId,
        nome: plano.nome,
        descricao: plano.descricao,
        precoCentavos: plano.precoCentavos,
      })
      .onConflictDoNothing();
    await db
      .insert(servicosDosPlanos)
      .values(
        plano.servicos.map((s) => ({
          barbeariaId,
          planoId,
          servicoId: catalogo.get(s.servico)!,
          cotaTitular: s.titular,
          cotaDependentes: s.dependentes,
        })),
      )
      .onConflictDoNothing();
  }

  // Sem a variavel, a carteira ja gravada fica como esta.
  const carteira = process.env[b.carteira];
  const destaqueId = b.destaque ? equipe.get(b.destaque) : undefined;
  if (carteira || destaqueId) {
    await db
      .update(barbearias)
      .set({
        ...(carteira && { carteiraNoGateway: carteira }),
        ...(destaqueId && { destaqueId, priorizarDestaque: true }),
      })
      .where(eq(barbearias.id, barbeariaId));
  }

  const senha = senhas[b.dono.email];
  if (!senha) throw new Error(`Falta a senha de ${b.dono.email} no arquivo de credenciais.`);
  contas.push({
    email: b.dono.email,
    senha,
    nome: b.dono.nome,
    barbeariaId,
    perfil: "dono" as const,
    // O dono tambem corta (RF-063).
    profissionalId: equipe.get(b.dono.nome)!,
  });
}

const resultados = await criarContas({
  urlDoLogin: ambiente.NEON_AUTH_URL,
  repositorio: criarRepositorio(banco),
  contas,
});
await banco.encerrar();

console.table(resultados);
if (resultados.some((r) => r.resultado !== "liberada")) process.exitCode = 1;
