import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  foreignKey,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
  type PgTableExtraConfigValue,
} from "drizzle-orm/pg-core";
import { SITUACOES_DA_ASSINATURA } from "../nucleo/assinatura.js";
import { CRITERIOS } from "../nucleo/sem-preferencia.js";
import { PERFIS } from "../nucleo/permissao.js";
import { CANCELADO_POR, SITUACOES } from "../nucleo/situacao.js";

// As chaves estrangeiras compostas com barbearia_id impedem, no proprio banco,
// ligar registros de barbearias diferentes (RD-005).
const id = () => uuid("id").primaryKey().defaultRandom();
const daBarbearia = () =>
  uuid("barbearia_id")
    .notNull()
    .references(() => barbearias.id);

export const barbearias = pgTable("barbearias", {
  id: id(),
  nome: text("nome").notNull(),
  fuso: text("fuso").notNull().default("America/Sao_Paulo"),
  // De quantos em quantos minutos os horarios sao oferecidos (RD-014).
  intervaloMinutos: integer("intervalo_minutos").notNull().default(15),
  // Recebe o split; vazia, a barbearia nao vende assinaturas por um gateway real (RD-023).
  carteiraNoGateway: text("carteira_no_gateway"),
  // Como escolher o profissional de quem marca sem preferencia (RF-028).
  criterioSemPreferencia: text("criterio_sem_preferencia", { enum: CRITERIOS })
    .notNull()
    .default("menos-atendimentos"),
  // O profissional destaque, ate o dono trocar, e se ele passa na frente no sem
  // preferencia (RF-026, RD-026).
  destaqueId: uuid("destaque_id"),
  priorizarDestaque: boolean("priorizar_destaque").notNull().default(false),
}, (t): PgTableExtraConfigValue[] => [
  foreignKey({
    name: "barbearias_destaque",
    columns: [t.id, t.destaqueId],
    foreignColumns: [profissionais.barbeariaId, profissionais.id],
  }),
  check("barbearias_intervalo_positivo", sql`${t.intervaloMinutos} > 0`),
  check("barbearias_criterio_valido", sql`${t.criterioSemPreferencia} in ('menos-atendimentos', 'aleatorio')`),
]);

export const profissionais = pgTable(
  "profissionais",
  {
    id: id(),
    barbeariaId: daBarbearia(),
    nome: text("nome").notNull(),
    // Endereco "data:" com a imagem ja reduzida (RD-026).
    foto: text("foto"),
  },
  (t) => [unique("profissionais_da_barbearia").on(t.barbeariaId, t.id)],
);

export const servicos = pgTable(
  "servicos",
  {
    id: id(),
    barbeariaId: daBarbearia(),
    nome: text("nome").notNull(),
    duracaoMinutos: integer("duracao_minutos").notNull(),
    precoCentavos: integer("preco_centavos").notNull(),
    // Porcentagens do barbeiro no atendimento avulso e no pelo plano (RD-024).
    comissaoAvulso: integer("comissao_avulso").notNull().default(0),
    comissaoPlano: integer("comissao_plano").notNull().default(0),
  },
  (t) => [
    unique("servicos_da_barbearia").on(t.barbeariaId, t.id),
    // O nome nao se repete na barbearia, tambem em pedidos simultaneos (RD-024).
    uniqueIndex("servicos_nome_unico").on(t.barbeariaId, sql`lower(btrim(${t.nome}))`),
    check("servicos_comissao_avulso_valida", sql`${t.comissaoAvulso} between 0 and 100`),
    check("servicos_comissao_plano_valida", sql`${t.comissaoPlano} between 0 and 100`),
    check("servicos_duracao_positiva", sql`${t.duracaoMinutos} > 0`),
    check("servicos_preco_nao_negativo", sql`${t.precoCentavos} >= 0`),
  ],
);

export const vinculos = pgTable(
  "profissionais_servicos",
  {
    barbeariaId: daBarbearia(),
    profissionalId: uuid("profissional_id").notNull(),
    servicoId: uuid("servico_id").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.profissionalId, t.servicoId] }),
    foreignKey({
      name: "vinculos_profissional",
      columns: [t.barbeariaId, t.profissionalId],
      foreignColumns: [profissionais.barbeariaId, profissionais.id],
    }),
    foreignKey({
      name: "vinculos_servico",
      columns: [t.barbeariaId, t.servicoId],
      foreignColumns: [servicos.barbeariaId, servicos.id],
    }),
  ],
);

export const expedientes = pgTable(
  "expedientes",
  {
    barbeariaId: daBarbearia(),
    profissionalId: uuid("profissional_id").notNull(),
    // 0 e domingo.
    diaDaSemana: integer("dia_da_semana").notNull(),
    // Minutos desde a meia-noite, no fuso da barbearia.
    inicioMinutos: integer("inicio_minutos").notNull(),
    fimMinutos: integer("fim_minutos").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.profissionalId, t.diaDaSemana, t.inicioMinutos] }),
    foreignKey({
      name: "expedientes_profissional",
      columns: [t.barbeariaId, t.profissionalId],
      foreignColumns: [profissionais.barbeariaId, profissionais.id],
    }),
    check("expedientes_dia_valido", sql`${t.diaDaSemana} between 0 and 6`),
    check(
      "expedientes_periodo_valido",
      sql`${t.inicioMinutos} >= 0 and ${t.inicioMinutos} < ${t.fimMinutos} and ${t.fimMinutos} <= 1440`,
    ),
  ],
);

// Acesso da equipe: qual login trabalha em qual barbearia, e com que perfil.
// A conta e a senha ficam no servico de login (ADR 0007).
export const acessosDaEquipe = pgTable(
  "acessos_da_equipe",
  {
    // Identificador da conta no servico de login. Cada conta tem uma unica barbearia.
    contaId: text("conta_id").primaryKey(),
    email: text("email").notNull().unique("acessos_equipe_email_unico"),
    barbeariaId: daBarbearia(),
    perfil: text("perfil", { enum: PERFIS }).notNull(),
    profissionalId: uuid("profissional_id"),
  },
  (t) => [
    foreignKey({
      name: "acessos_equipe_profissional",
      columns: [t.barbeariaId, t.profissionalId],
      foreignColumns: [profissionais.barbeariaId, profissionais.id],
    }),
    check("acessos_equipe_perfil_valido", sql`${t.perfil} in ('dono', 'subconta', 'barbeiro')`),
    check(
      "acessos_equipe_barbeiro_com_profissional",
      sql`${t.perfil} <> 'barbeiro' or ${t.profissionalId} is not null`,
    ),
  ],
);

// Dados de cliente de um login, um por pessoa no sistema todo. E-mail e senha ficam no
// servico de login; nome e telefone, aqui. O email e copia do que veio no token.
// A chave propria (id) liga estes dados aos cadastros nas barbearias. O conta_id aponta
// para o servico de login e pode mudar sem desfazer essas ligacoes (RF-071).
export const contasDeClientes = pgTable("contas_de_clientes", {
  id: id(),
  contaId: text("conta_id").notNull().unique("contas_de_clientes_conta_unica"),
  nome: text("nome").notNull(),
  email: text("email").notNull().unique("contas_de_clientes_email_unico"),
  telefone: text("telefone").notNull().unique("contas_de_clientes_telefone_unico"),
  // No maximo uma, aberta automaticamente no login (RF-054).
  barbeariaFavoritaId: uuid("barbearia_favorita_id").references(() => barbearias.id),
});

// A pessoa atendida em uma barbearia, com ou sem login. Uma ficha por barbearia (RD-006).
export const fichasDeClientes = pgTable(
  "fichas_de_clientes",
  {
    id: id(),
    barbeariaId: daBarbearia(),
    nome: text("nome").notNull(),
    telefone: text("telefone").notNull(),
    // A conta de cliente ligada a este cadastro no primeiro autoagendamento (RF-075).
    contaDeClienteId: uuid("conta_de_cliente_id").references(() => contasDeClientes.id),
  },
  (t) => [
    unique("fichas_telefone_unico").on(t.barbeariaId, t.telefone),
    unique("fichas_conta_unica").on(t.barbeariaId, t.contaDeClienteId),
    unique("fichas_da_barbearia").on(t.barbeariaId, t.id),
  ],
);

export const agendamentos = pgTable(
  "agendamentos",
  {
    id: id(),
    barbeariaId: daBarbearia(),
    fichaId: uuid("ficha_id"),
    // Preenchido para dependente ou agendamento sem telefone.
    nomeDoAtendido: text("nome_do_atendido"),
    // Preenchida no agendamento pelo plano; vazia no avulso (RF-085).
    assinaturaId: uuid("assinatura_id"),
    profissionalId: uuid("profissional_id").notNull(),
    servicoId: uuid("servico_id").notNull(),
    inicio: timestamp("inicio", { withTimezone: true }).notNull(),
    fim: timestamp("fim", { withTimezone: true }).notNull(),
    precoCentavos: integer("preco_centavos").notNull(),
    // "concluido" tambem e presumido na leitura depois do fim (RD-015).
    situacao: text("situacao", { enum: SITUACOES }).notNull().default("agendado"),
    // Momento da ultima alteracao feita pela barbearia.
    situacaoAlteradaEm: timestamp("situacao_alterada_em", { withTimezone: true }),
    // Quem cancelou, quando cancelado (RF-059). Uma tabela de situacoes fica para depois (#72).
    canceladoPor: text("cancelado_por", { enum: CANCELADO_POR }),
    // Quando o atendimento terminou, se concluido antes do fim.
    terminadoEm: timestamp("terminado_em", { withTimezone: true }),
  },
  (t) => [
    foreignKey({
      name: "agendamentos_ficha",
      columns: [t.barbeariaId, t.fichaId],
      foreignColumns: [fichasDeClientes.barbeariaId, fichasDeClientes.id],
    }),
    foreignKey({
      name: "agendamentos_assinatura",
      columns: [t.barbeariaId, t.assinaturaId],
      foreignColumns: [assinaturas.barbeariaId, assinaturas.id],
    }),
    // Nao referencia o vinculo: desfazer um vinculo no futuro nao pode apagar o historico.
    foreignKey({
      name: "agendamentos_profissional",
      columns: [t.barbeariaId, t.profissionalId],
      foreignColumns: [profissionais.barbeariaId, profissionais.id],
    }),
    foreignKey({
      name: "agendamentos_servico",
      columns: [t.barbeariaId, t.servicoId],
      foreignColumns: [servicos.barbeariaId, servicos.id],
    }),
    check(
      "agendamentos_atendido_identificado",
      sql`${t.fichaId} is not null or ${t.nomeDoAtendido} is not null`,
    ),
    check("agendamentos_fim_depois_do_inicio", sql`${t.fim} > ${t.inicio}`),
    check(
      "agendamentos_cancelado_por_valido",
      sql`${t.canceladoPor} in ('barbearia', 'cliente', 'falta-de-pagamento', 'fim-da-assinatura')`,
    ),
    check(
      "agendamentos_cancelado_por_so_no_cancelado",
      sql`${t.canceladoPor} is null or ${t.situacao} = 'cancelado'`,
    ),
    check(
      "agendamentos_situacao_valida",
      sql`${t.situacao} in ('agendado', 'concluido', 'falta', 'cancelado')`,
    ),
    check(
      "agendamentos_conclusao_a_partir_do_inicio",
      sql`${t.situacao} <> 'concluido' or (${t.situacaoAlteradaEm} is not null and ${t.situacaoAlteradaEm} >= ${t.inicio})`,
    ),
    check(
      "agendamentos_termino_dentro_do_horario",
      sql`${t.terminadoEm} is null or (${t.terminadoEm} >= ${t.inicio} and ${t.terminadoEm} < ${t.fim})`,
    ),
    index("agendamentos_agenda").on(t.barbeariaId, t.inicio),
    // Reservas e historico de um cadastro.
    index("agendamentos_da_ficha").on(t.barbeariaId, t.fichaId),
  ],
);

// Oferta mensal criada pela barbearia (RF-078).
export const planos = pgTable(
  "planos",
  {
    id: id(),
    barbeariaId: daBarbearia(),
    nome: text("nome").notNull(),
    descricao: text("descricao").notNull(),
    precoCentavos: integer("preco_centavos").notNull(),
    // Fora de venda, sem afetar quem ja assinou (RF-078).
    desativado: boolean("desativado").notNull().default(false),
  },
  (t) => [
    unique("planos_da_barbearia").on(t.barbeariaId, t.id),
    check("planos_preco_positivo", sql`${t.precoCentavos} > 0`),
  ],
);

// Servicos inclusos no plano, com as cotas por ciclo (RF-079).
export const servicosDosPlanos = pgTable(
  "planos_servicos",
  {
    barbeariaId: daBarbearia(),
    planoId: uuid("plano_id").notNull(),
    servicoId: uuid("servico_id").notNull(),
    cotaTitular: integer("cota_titular").notNull(),
    cotaDependentes: integer("cota_dependentes").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.planoId, t.servicoId] }),
    foreignKey({
      name: "planos_servicos_plano",
      columns: [t.barbeariaId, t.planoId],
      foreignColumns: [planos.barbeariaId, planos.id],
    }),
    foreignKey({
      name: "planos_servicos_servico",
      columns: [t.barbeariaId, t.servicoId],
      foreignColumns: [servicos.barbeariaId, servicos.id],
    }),
    check(
      "planos_servicos_cotas_validas",
      sql`${t.cotaTitular} >= 0 and ${t.cotaDependentes} >= 0 and ${t.cotaTitular} + ${t.cotaDependentes} > 0`,
    ),
  ],
);

// Vinculo da ficha com um plano, cobrado pelo gateway (RF-080, RF-082).
export const assinaturas = pgTable(
  "assinaturas",
  {
    id: id(),
    barbeariaId: daBarbearia(),
    fichaId: uuid("ficha_id").notNull(),
    planoId: uuid("plano_id").notNull(),
    // O preco do momento da contratacao.
    precoCentavos: integer("preco_centavos").notNull(),
    situacao: text("situacao", { enum: SITUACOES_DA_ASSINATURA }).notNull().default("pendente"),
    // Vazios somente enquanto o gateway nao responde.
    referenciaNoGateway: text("referencia_no_gateway").unique("assinaturas_referencia_unica"),
    urlDePagamento: text("url_de_pagamento"),
    // Do ultimo pagamento confirmado ate a proxima cobranca (RF-083).
    cicloInicio: timestamp("ciclo_inicio", { withTimezone: true }),
    cicloFim: timestamp("ciclo_fim", { withTimezone: true }),
    // Quando passou a em atraso pela ultima vez (RF-086).
    emAtrasoDesde: timestamp("em_atraso_desde", { withTimezone: true }),
  },
  (t) => [
    unique("assinaturas_da_barbearia").on(t.barbeariaId, t.id),
    foreignKey({
      name: "assinaturas_ficha",
      columns: [t.barbeariaId, t.fichaId],
      foreignColumns: [fichasDeClientes.barbeariaId, fichasDeClientes.id],
    }),
    foreignKey({
      name: "assinaturas_plano",
      columns: [t.barbeariaId, t.planoId],
      foreignColumns: [planos.barbeariaId, planos.id],
    }),
    uniqueIndex("assinaturas_uma_em_andamento")
      .on(t.barbeariaId, t.fichaId)
      .where(sql`${t.situacao} <> 'cancelada'`),
    check(
      "assinaturas_situacao_valida",
      sql`${t.situacao} in ('pendente', 'ativa', 'em-atraso', 'cancelada')`,
    ),
  ],
);

// As mensalidades confirmadas pelo gateway, uma por ciclo pago (RD-025).
export const pagamentosDeAssinaturas = pgTable(
  "pagamentos_de_assinaturas",
  {
    id: id(),
    barbeariaId: daBarbearia(),
    assinaturaId: uuid("assinatura_id").notNull(),
    valorCentavos: integer("valor_centavos").notNull(),
    cicloInicio: timestamp("ciclo_inicio", { withTimezone: true }).notNull(),
  },
  (t) => [
    unique("pagamentos_um_por_ciclo").on(t.assinaturaId, t.cicloInicio),
    foreignKey({
      name: "pagamentos_assinatura",
      columns: [t.barbeariaId, t.assinaturaId],
      foreignColumns: [assinaturas.barbeariaId, assinaturas.id],
    }),
    check("pagamentos_valor_positivo", sql`${t.valorCentavos} > 0`),
  ],
);

// O e-mail com que um barbeiro ainda vai criar a conta (RD-026).
export const convitesDeBarbeiros = pgTable(
  "convites_de_barbeiros",
  {
    barbeariaId: daBarbearia(),
    profissionalId: uuid("profissional_id").notNull(),
    // Em minusculas, e unico no sistema todo.
    email: text("email").notNull().unique("convites_email_unico"),
  },
  (t) => [
    primaryKey({ columns: [t.barbeariaId, t.profissionalId] }),
    foreignKey({
      name: "convites_profissional",
      columns: [t.barbeariaId, t.profissionalId],
      foreignColumns: [profissionais.barbeariaId, profissionais.id],
    }),
  ],
);
