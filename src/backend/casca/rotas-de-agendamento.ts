import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { criarAgendamento } from "../nucleo/agendamento.js";
import { filtrarFichas } from "../nucleo/busca.js";
import { lerDadosDoCliente } from "../nucleo/cliente.js";
import { diasAgendaveis, horariosLivres } from "../nucleo/disponibilidade.js";
import {
  alterarSituacao,
  mudancasPermitidas,
  SITUACOES,
  situacaoAtual,
} from "../nucleo/situacao.js";
import { instanteNoFuso } from "../nucleo/horario.js";
import { atendimentosNoMes, ordemDeAtribuicao, SEM_PREFERENCIA } from "../nucleo/sem-preferencia.js";
import { profissionalDoRecorte } from "../nucleo/permissao.js";
import { recusaDoCadastro, reservaDoTitular } from "../nucleo/reservas.js";
import { lerTelefone } from "../nucleo/telefone.js";
import { aindaAgendados, diasDaSemana } from "../nucleo/semana.js";
import type { Repositorio } from "./repositorio.js";

export type DependenciasDeAgendamento = {
  repositorio: Repositorio;
  relogio: () => Date;
};

const texto = z.string().max(120);
// Um profissional, ou a escolha do sistema (RF-025).
export const profissionalDoPedido = z.union([z.uuid(), z.literal(SEM_PREFERENCIA)]);
const pedidoDeAgendamento = z.object({
  telefone: z.string().max(30),
  nome: texto,
  paraDependente: z.boolean(),
  nomeDoDependente: texto,
  servicoId: z.uuid(),
  profissionalId: profissionalDoPedido,
  inicio: z.string().max(30),
});

const consultaDeCadastro = z.object({ telefone: z.string().max(30) });
const novaFicha = z.object({ nome: z.string().max(120), telefone: z.string().max(30) });
const campoDaBusca = z.string().max(120).default("");
const buscaDeFichas = z.object({ nome: campoDaBusca, telefone: campoDaBusca, login: campoDaBusca });
export const consultaDeHorarios = z.object({
  servicoId: z.uuid(),
  profissionalId: profissionalDoPedido,
  data: z.iso.date(),
});

const consultaDeConflito = z.object({
  telefone: z.string().max(30),
  servicoId: z.uuid(),
  profissionalId: profissionalDoPedido,
  inicio: z.string().max(30),
});

export const consultaDePrevisao = z.object({
  servicoId: z.uuid(),
  inicio: z.string().max(30),
  paraDependente: z.enum(["true", "false"]),
});

const consultaDaAgenda = z.object({ data: z.iso.date().optional() });
const agendamentoNaUrl = z.object({ id: z.uuid() });
const pedidoDeSituacao = z.object({ situacao: z.enum(SITUACOES) });

// Horarios livres de um profissional num dia, para a equipe e para o cliente (RD-014).
export async function consultarHorarios(
  repositorio: Repositorio,
  barbeariaId: string,
  { servicoId, profissionalId, data }: z.infer<typeof consultaDeHorarios>,
  agora: Date,
) {
  const sem = profissionalId === SEM_PREFERENCIA;
  const { servico, profissionalRealizaServico } = await repositorio.servicoEVinculo(
    barbeariaId,
    servicoId,
    sem ? null : profissionalId,
  );
  if (!servico) return { erro: "servico-nao-encontrado" as const };
  const quem = sem
    ? (await repositorio.profissionaisDoServico(barbeariaId, servicoId)).map((p) => p.id)
    : profissionalRealizaServico
      ? [profissionalId]
      : [];
  if (quem.length === 0) return { erro: "profissional-nao-realiza-servico" as const };

  const configuracao = await repositorio.configuracao(barbeariaId);
  // Sem preferencia, vale o horario livre de qualquer um deles.
  const livres = await Promise.all(
    quem.map(async (id) =>
      horariosLivres({
        data,
        agora,
        duracaoMinutos: servico.duracaoMinutos,
        ...configuracao,
        ...(await repositorio.agendaDoProfissional(barbeariaId, id, agora)),
      }),
    ),
  );
  return { horarios: [...new Set(livres.flat())].sort() };
}

// Se o agendamento sairia pelo plano ou avulso, e por que, antes de confirmar (RF-085).
export async function consultarPrevisao(
  repositorio: Repositorio,
  barbeariaId: string,
  telefone: string,
  { servicoId, paraDependente, ...consulta }: z.infer<typeof consultaDePrevisao>,
  agora: Date,
) {
  const { fuso } = await repositorio.configuracao(barbeariaId);
  const inicio = instanteNoFuso(consulta.inicio, fuso);
  if (!inicio) return { erro: "inicio-invalido" as const };
  const novo = { servicoId, inicio, titular: paraDependente === "false" };
  return { previsao: await repositorio.previsaoDoPlano(barbeariaId, telefone, novo, agora) };
}

export function registrarRotasDeAgendamento(
  app: FastifyInstance,
  { repositorio, relogio }: DependenciasDeAgendamento,
) {
  app.get("/api/catalogo", { config: { acao: "agendar" } }, async (request) => {
    const { barbeariaId } = request.acesso;
    const { fuso } = await repositorio.configuracao(barbeariaId);
    return {
      dias: diasAgendaveis(relogio(), fuso),
      servicos: await repositorio.catalogo(barbeariaId),
      equipe: await repositorio.equipe(barbeariaId),
    };
  });

  app.get("/api/horarios", { config: { acao: "agendar" } }, async (request, reply) => {
    const consulta = consultaDeHorarios.safeParse(request.query);
    if (!consulta.success) return reply.code(400).send({ erro: "entrada-invalida" });

    const resultado = await consultarHorarios(
      repositorio,
      request.acesso.barbeariaId,
      consulta.data,
      relogio(),
    );
    if ("erro" in resultado) return reply.code(422).send(resultado);
    return resultado;
  });

  app.get("/api/cadastro", { config: { acao: "agendar" } }, async (request, reply) => {
    const consulta = consultaDeCadastro.safeParse(request.query);
    if (!consulta.success) return reply.code(400).send({ erro: "entrada-invalida" });

    const telefone = lerTelefone(consulta.data.telefone);
    if (telefone.tipo !== "valido") return reply.code(422).send({ erro: "telefone-invalido" });

    const { barbeariaId } = request.acesso;
    const nome = await repositorio.nomeDoCadastro(barbeariaId, telefone.telefone);
    return { cadastro: nome === null ? null : { nome } };
  });

  // Busca no balcao, somente nas fichas da barbearia (RF-076).
  app.get("/api/fichas", { config: { acao: "agendar" } }, async (request, reply) => {
    const consulta = buscaDeFichas.safeParse(request.query);
    if (!consulta.success) return reply.code(400).send({ erro: "entrada-invalida" });

    const fichas = await repositorio.fichas(request.acesso.barbeariaId);
    return { fichas: filtrarFichas(fichas, consulta.data) };
  });

  // Cliente novo no balcao: nome e telefone obrigatorios (RF-077, RD-022).
  app.post("/api/fichas", { config: { acao: "agendar" } }, async (request, reply) => {
    const entrada = novaFicha.safeParse(request.body);
    if (!entrada.success) return reply.code(400).send({ erro: "entrada-invalida" });
    const dados = lerDadosDoCliente(entrada.data);
    if (!dados.ok) return reply.code(422).send({ erro: dados.erro });

    const ficha = { nome: dados.nome, telefone: dados.telefone };
    const criada = await repositorio.criarFicha(request.acesso.barbeariaId, ficha);
    if (!criada) return reply.code(409).send({ erro: "telefone-ja-cadastrado" });
    return reply.code(201).send({ ficha });
  });

  // Avisa, antes de gravar, se o titular do telefone pode reservar o horario (RD-016).
  app.get("/api/conflito", { config: { acao: "agendar" } }, async (request, reply) => {
    const consulta = consultaDeConflito.safeParse(request.query);
    if (!consulta.success) return reply.code(400).send({ erro: "entrada-invalida" });

    const { servicoId, profissionalId } = consulta.data;
    const telefone = lerTelefone(consulta.data.telefone);
    if (telefone.tipo !== "valido") return reply.code(422).send({ erro: "telefone-invalido" });

    const { barbeariaId } = request.acesso;
    const { fuso } = await repositorio.configuracao(barbeariaId);
    const inicio = instanteNoFuso(consulta.data.inicio, fuso);
    if (!inicio) return reply.code(422).send({ erro: "inicio-invalido" });
    const escolhido = profissionalId === SEM_PREFERENCIA ? null : profissionalId;
    const { servico } = await repositorio.servicoEVinculo(barbeariaId, servicoId, escolhido);
    if (!servico) return reply.code(422).send({ erro: "servico-nao-encontrado" });

    const periodo = { inicio, fim: new Date(inicio.getTime() + servico.duracaoMinutos * 60_000) };
    const reservas = await repositorio.reservasDoTelefone(barbeariaId, telefone.telefone, inicio);
    const recusa = recusaDoCadastro({ ...periodo, titular: true }, reservas);
    if (recusa !== "titular-ocupado") return { recusa };

    const doTitular = reservaDoTitular(periodo, reservas)!;
    return { recusa, reserva: { ...doTitular, titular: undefined, fuso } };
  });

  // O saldo do cliente escolhido no balcao (RF-085).
  app.get("/api/saldo", { config: { acao: "agendar" } }, async (request, reply) => {
    const consulta = consultaDeCadastro.safeParse(request.query);
    if (!consulta.success) return reply.code(400).send({ erro: "entrada-invalida" });

    const telefone = lerTelefone(consulta.data.telefone);
    if (telefone.tipo !== "valido") return reply.code(422).send({ erro: "telefone-invalido" });

    const { barbeariaId } = request.acesso;
    return { saldo: await repositorio.saldoDoPlano(barbeariaId, telefone.telefone, relogio()) };
  });

  app.get("/api/previsao", { config: { acao: "agendar" } }, async (request, reply) => {
    const consulta = consultaDePrevisao.extend(consultaDeCadastro.shape).safeParse(request.query);
    if (!consulta.success) return reply.code(400).send({ erro: "entrada-invalida" });

    const telefone = lerTelefone(consulta.data.telefone);
    if (telefone.tipo !== "valido") return reply.code(422).send({ erro: "telefone-invalido" });

    const { barbeariaId } = request.acesso;
    const resultado = await consultarPrevisao(
      repositorio,
      barbeariaId,
      telefone.telefone,
      consulta.data,
      relogio(),
    );
    if ("erro" in resultado) return reply.code(422).send(resultado);
    return resultado;
  });

  app.get("/api/agendamentos", { config: { acao: "ver-agenda" } }, async (request, reply) => {
    const consulta = consultaDaAgenda.safeParse(request.query);
    if (!consulta.success) return reply.code(400).send({ erro: "entrada-invalida" });

    const { barbeariaId } = request.acesso;
    const agora = relogio();
    const { fuso } = await repositorio.configuracao(barbeariaId);
    // O primeiro dia agendavel e hoje, no fuso da barbearia.
    const data = consulta.data.data ?? diasAgendaveis(agora, fuso)[0]!;
    const recorte = profissionalDoRecorte(request.acesso);
    const doDia = await repositorio.doDia(barbeariaId, data, recorte);

    return {
      data,
      agendamentos: doDia.map((a) => ({
        ...a,
        // Os momentos das alteracoes ficam no servidor.
        situacaoAlteradaEm: undefined,
        terminadoEm: undefined,
        // O limite do pagamento e aviso para o cliente.
        pagarAte: undefined,
        situacao: situacaoAtual(a, agora),
        mudancas: mudancasPermitidas(a, agora),
      })),
    };
  });

  // Os proximos 7 dias do barbeiro, somente com os agendados (RD-026).
  const daSemana = { config: { acao: "ver-agenda-da-semana" as const } };
  app.get("/api/agenda-da-semana", daSemana, async (request) => {
    const { barbeariaId } = request.acesso;
    const agora = relogio();
    const { fuso } = await repositorio.configuracao(barbeariaId);
    const recorte = profissionalDoRecorte(request.acesso);
    const dias = await Promise.all(
      diasDaSemana(agora, fuso).map(async (data) => ({
        data,
        agendamentos: aindaAgendados(
          await repositorio.doDia(barbeariaId, data, recorte),
          agora,
        ).map((a) => ({
          id: a.id,
          inicio: a.inicio,
          fim: a.fim,
          fuso: a.fuso,
          servico: a.servico,
          atendido: a.atendido,
          responsavel: a.responsavel,
          telefone: a.telefone,
          peloPlano: a.peloPlano,
          naoPago: a.naoPago,
        })),
      })),
    );
    return { dias };
  });

  const aoAlterar = { config: { acao: "alterar-situacao" as const } };
  app.post("/api/agendamentos/:id/situacao", aoAlterar, async (request, reply) => {
    const alvo = agendamentoNaUrl.safeParse(request.params);
    const entrada = pedidoDeSituacao.safeParse(request.body);
    if (!alvo.success || !entrada.success) {
      return reply.code(400).send({ erro: "entrada-invalida" });
    }

    const agora = relogio();
    const resultado = await repositorio.alterarSituacao(
      request.acesso.barbeariaId,
      alvo.data.id,
      (atual) => alterarSituacao(atual, entrada.data.situacao, agora),
      profissionalDoRecorte(request.acesso),
    );
    if (resultado === "alterado") return reply.code(204).send();
    const codigo = resultado === "agendamento-nao-encontrado" ? 404 : 422;
    return reply.code(codigo).send({ erro: resultado });
  });

  app.get("/api/historico", { config: { acao: "consultar-historico" } }, async (request, reply) => {
    const consulta = consultaDeCadastro.safeParse(request.query);
    if (!consulta.success) return reply.code(400).send({ erro: "entrada-invalida" });

    const telefone = lerTelefone(consulta.data.telefone);
    if (telefone.tipo !== "valido") return reply.code(422).send({ erro: "telefone-invalido" });

    const { barbeariaId } = request.acesso;
    const agora = relogio();
    const nome = await repositorio.nomeDoCadastro(barbeariaId, telefone.telefone);
    const passados = await repositorio.historico(barbeariaId, telefone.telefone, agora);

    return {
      cadastro: nome === null ? null : { nome },
      agendamentos: passados.map((a) => ({
        id: a.id,
        inicio: a.inicio,
        fuso: a.fuso,
        situacao: situacaoAtual(a, agora),
        servico: a.servico,
        profissional: a.profissional,
        precoCentavos: a.precoCentavos,
        peloPlano: a.peloPlano,
        naoPago: a.naoPago,
        canceladoPor: a.canceladoPor,
        dependente: a.responsavel === null ? null : a.atendido,
      })),
    };
  });

  app.post("/api/agendamentos", { config: { acao: "agendar" } }, async (request, reply) => {
    const entrada = pedidoDeAgendamento.safeParse(request.body);
    if (!entrada.success) return reply.code(400).send({ erro: "entrada-invalida" });

    const gravado = await agendar(repositorio, request.acesso.barbeariaId, entrada.data, relogio());
    if (!gravado.ok) return reply.code(422).send({ erro: gravado.erro });
    // Sem preferencia, vai tambem quem foi atribuido (RF-025).
    return reply.code(201).send({ ...gravado, ok: undefined });
  });
}

// Com um profissional ou sem preferencia, para o balcao e para o cliente.
export async function agendar(
  repositorio: Repositorio,
  barbeariaId: string,
  pedido: z.infer<typeof pedidoDeAgendamento>,
  agora: Date,
  contaDeClienteId: string | null = null,
) {
  const com = (profissionalId: string) =>
    agendarCom(repositorio, barbeariaId, { ...pedido, profissionalId }, agora, contaDeClienteId);
  if (pedido.profissionalId !== SEM_PREFERENCIA) return com(pedido.profissionalId);

  const quem = await repositorio.profissionaisDoServico(barbeariaId, pedido.servicoId);
  const { fuso } = await repositorio.configuracao(barbeariaId);
  // O horario invalido e recusado adiante.
  const inicio = instanteNoFuso(pedido.inicio, fuso) ?? agora;
  const marcados = await repositorio.agendamentosAoRedor(barbeariaId, inicio);
  const contagem = atendimentosNoMes(marcados, inicio, fuso);
  const regra = await repositorio.semPreferencia(barbeariaId);
  const ordem = ordemDeAtribuicao(
    quem.map(({ id }) => ({ id, atendimentos: contagem.get(id) ?? 0, sorteio: Math.random() })),
    regra.criterio,
    regra.priorizarDestaque ? regra.destaqueId : null,
  );

  let recusa: "horario-ocupado" | "fora-do-expediente" | "profissional-nao-realiza-servico" =
    "profissional-nao-realiza-servico";
  // Quem nao puder, ou for ocupado por outro pedido, da a vez ao proximo.
  for (const id of ordem) {
    const gravado = await com(id);
    if (gravado.ok) {
      const { nome } = quem.find((p) => p.id === id)!;
      return { ...gravado, profissionalId: id, profissional: nome };
    }
    if (gravado.erro !== "horario-ocupado" && gravado.erro !== "fora-do-expediente") return gravado;
    if (recusa !== "horario-ocupado") recusa = gravado.erro;
  }
  return { ok: false as const, erro: recusa };
}

// Decide pelo nucleo e grava. No autoagendamento, a conta do cliente se liga ao cadastro
// do telefone (RF-075).
async function agendarCom(
  repositorio: Repositorio,
  barbeariaId: string,
  { servicoId, profissionalId, ...pedido }: z.infer<typeof pedidoDeAgendamento>,
  agora: Date,
  contaDeClienteId: string | null = null,
) {
  const telefone = lerTelefone(pedido.telefone);
  const doTelefone = telefone.tipo === "valido" ? telefone.telefone : null;
  const decisao = criarAgendamento(pedido, {
    agora,
    ...(await repositorio.configuracao(barbeariaId)),
    ...(await repositorio.agendaDoProfissional(barbeariaId, profissionalId, agora)),
    nomeDoCadastro: doTelefone ? await repositorio.nomeDoCadastro(barbeariaId, doTelefone) : null,
    reservasDoCadastro: doTelefone
      ? await repositorio.reservasDoTelefone(barbeariaId, doTelefone, agora)
      : [],
    ...(await repositorio.servicoEVinculo(barbeariaId, servicoId, profissionalId)),
  });
  if (!decisao.ok) return decisao;
  const ids = { servicoId, profissionalId };
  return repositorio.salvar(barbeariaId, ids, decisao, contaDeClienteId, agora);
}
