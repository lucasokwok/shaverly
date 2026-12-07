import { readFileSync } from "node:fs";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { gerarClientes } from "../nucleo/clientes-da-apresentacao.js";
import {
  conferirDados,
  DADOS_DA_APRESENTACAO,
  ULTIMO_DIA_DO_PASSADO,
} from "../nucleo/dados-da-apresentacao.js";
import { gerarAgenda, periodosDoDia } from "../nucleo/historico-da-apresentacao.js";
import { urlDoLogin } from "./ambiente.js";
import { criarBanco } from "./banco.js";
import { criarContas } from "./contas.js";
import {
  agendamentos,
  assinaturas,
  barbearias,
  expedientes,
  fichasDeClientes,
  pagamentosDeAssinaturas,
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

  // O mesmo expediente do gerador do historico; Thiago nao trabalha aos sabados.
  const periodos = (nome: string) =>
    [1, 2, 3, 4, 5, 6].flatMap((dia) =>
      periodosDoDia(dia, nome !== "Thiago Lima").map(({ de, ate }) => ({ dia, de, ate })),
    );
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

  // Clientes, assinantes e movimento ficticios (so as fichas, se nao houver "desde").
  const { historico } = b;
  const clientes = gerarClientes(historico.clientes, i + 1);
  const fichaIds = clientes.map((_, k) => uuid((i + 1) * 1000 + 300 + k));
  await db
    .insert(fichasDeClientes)
    .values(clientes.map((c, k) => ({ id: fichaIds[k]!, barbeariaId, ...c })))
    .onConflictDoNothing();

  const dia = (iso: string, somar = 0) => new Date(Date.parse(`${iso}T15:00:00Z`) + somar * 86_400_000);
  const planoPorNome = new Map(b.planos.map((p, k) => [p.nome, { ...p, id: uuid((i + 1) * 1000 + 200 + k) }]));
  const assinadas = new Map<string, { id: string; fim: Date; servicos: Set<string> }>();
  for (const [a, { plano, situacao }] of historico.assinantes.entries()) {
    const dados = planoPorNome.get(plano)!;
    // Quem assina e dos primeiros (os habituais); os ciclos de 30 dias vao ate hoje.
    const inicio =
      situacao === "ativa" ? dia(ULTIMO_DIA_DO_PASSADO, -(3 + a * 4)) : dia(situacao === "cancelada" ? "2026-10-20" : "2026-11-03");
    const fim = new Date(inicio.getTime() + 30 * 86_400_000);
    const id = uuid((i + 1) * 1000 + 700 + a);
    await db
      .insert(assinaturas)
      .values({
        id,
        barbeariaId,
        fichaId: fichaIds[a]!,
        planoId: dados.id,
        precoCentavos: dados.precoCentavos,
        situacao,
        cicloInicio: inicio,
        cicloFim: fim,
        emAtrasoDesde: situacao === "em-atraso" ? fim : null,
      })
      .onConflictDoNothing();
    const ciclos = situacao === "ativa" ? 3 : 2;
    await db
      .insert(pagamentosDeAssinaturas)
      .values(
        Array.from({ length: ciclos }, (_, c) => ({
          barbeariaId,
          assinaturaId: id,
          valorCentavos: dados.precoCentavos,
          cicloInicio: new Date(inicio.getTime() - c * 30 * 86_400_000),
        })),
      )
      .onConflictDoNothing();
    assinadas.set(fichaIds[a]!, {
      id,
      fim,
      servicos: new Set(dados.servicos.map((s) => catalogo.get(s.servico)!)),
    });
  }

  if (historico.desde) {
    const agenda = gerarAgenda({
      semente: i + 1,
      desde: historico.desde,
      ate: ULTIMO_DIA_DO_PASSADO,
      futuroAte: "2026-12-13",
      equipe: [...equipe].map(([nome, id]) => ({ id, trabalhaAosSabados: nome !== "Thiago Lima" })),
      servicos: b.servicos.map((s) => ({
        id: catalogo.get(s.nome)!,
        duracaoMinutos: s.duracaoMinutos,
        precoCentavos: s.precoCentavos,
        profissionais: (s.profissionais.length > 0 ? s.profissionais : [...equipe.keys()]).map(
          (nome) => equipe.get(nome)!,
        ),
      })),
      fichas: fichaIds,
      ocupacao: historico.ocupacao ?? 0.5,
    });
    const linhas = agenda.map((a, k) => {
      const plano = assinadas.get(a.fichaId);
      // Quem assina usa o plano nos servicos dele, enquanto o ciclo vale.
      const peloPlano =
        plano && a.situacao !== "cancelado" && plano.servicos.has(a.servicoId) && a.inicio <= plano.fim;
      return {
        ...a,
        id: uuid(1_000_000 * (i + 1) + k),
        barbeariaId,
        assinaturaId: peloPlano ? plano.id : null,
      };
    });
    for (let k = 0; k < linhas.length; k += 500) {
      await db.insert(agendamentos).values(linhas.slice(k, k + 500)).onConflictDoNothing();
    }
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
