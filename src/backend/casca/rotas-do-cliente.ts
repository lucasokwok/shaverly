import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { cancelarPeloCliente, separarAgendamentos } from "../nucleo/area-do-cliente.js";
import { diasAgendaveis } from "../nucleo/disponibilidade.js";
import type { GatewayDePagamento } from "../nucleo/gateway-de-pagamento.js";
import { registrarRotasDeAssinatura } from "./rotas-de-assinatura.js";
import {
  agendar,
  profissionalDoPedido,
  consultarHorarios,
  consultarPrevisao,
  consultaDeHorarios,
  consultaDePrevisao,
  type DependenciasDeAgendamento,
} from "./rotas-de-agendamento.js";

const barbeariaNaUrl = z.object({ barbeariaId: z.uuid() });
const favorita = z.object({ barbeariaId: z.uuid().nullable() });
const agendamentoNaUrl = barbeariaNaUrl.extend({ id: z.uuid() });
const pedidoDoCliente = z.object({
  servicoId: z.uuid(),
  profissionalId: profissionalDoPedido,
  inicio: z.string().max(30),
  paraDependente: z.boolean().default(false),
  nomeDoDependente: z.string().max(120).default(""),
});

// Autoagendamento: o cliente escolhe a barbearia e ve o que agendar nela (RF-074).
// A barbearia vem da URL, nao de uma liberacao; o cliente so ve o catalogo e os horarios livres.
export function registrarRotasDoCliente(
  app: FastifyInstance,
  { repositorio, relogio, gateway }: DependenciasDeAgendamento & { gateway: GatewayDePagamento | null },
) {
  app.get("/api/barbearias", async (request) => ({
    barbearias: await repositorio.listarBarbearias(),
    favoritaId: request.cliente.barbeariaFavoritaId,
  }));

  // A favorita e da propria conta; null a remove (RF-054).
  app.put("/api/favorita", async (request, reply) => {
    const entrada = favorita.safeParse(request.body);
    if (!entrada.success) return reply.code(400).send({ erro: "entrada-invalida" });
    const { barbeariaId } = entrada.data;
    if (barbeariaId && !(await repositorio.barbeariaExiste(barbeariaId))) {
      return reply.code(404).send({ erro: "barbearia-nao-encontrada" });
    }
    await repositorio.definirFavorita(request.cliente.id, barbeariaId);
    return reply.code(204).send();
  });

  // Confere a barbearia da URL antes das rotas abaixo.
  app.register(async (daBarbearia) => {
    daBarbearia.addHook("preHandler", async (request, reply) => {
      const url = barbeariaNaUrl.safeParse(request.params);
      if (!url.success || !(await repositorio.barbeariaExiste(url.data.barbeariaId))) {
        return reply.code(404).send({ erro: "barbearia-nao-encontrada" });
      }
      await repositorio.cancelarSemPagamento(url.data.barbeariaId, relogio());
    });

    registrarRotasDeAssinatura(daBarbearia, { repositorio, gateway, relogio });

    daBarbearia.get("/api/barbearias/:barbeariaId/catalogo", async (request) => {
      const { barbeariaId } = barbeariaNaUrl.parse(request.params);
      const { fuso } = await repositorio.configuracao(barbeariaId);
      return {
        dias: diasAgendaveis(relogio(), fuso),
        // O servico que ninguem realiza nao e oferecido (RD-024).
        servicos: (await repositorio.catalogo(barbeariaId)).filter((s) => s.profissionais.length > 0),
        equipe: await repositorio.equipe(barbeariaId),
      };
    });

    daBarbearia.get("/api/barbearias/:barbeariaId/planos", async (request) => {
      const { barbeariaId } = barbeariaNaUrl.parse(request.params);
      // O desativado nao e oferecido (RF-078).
      const todos = await repositorio.planos(barbeariaId);
      return { planos: todos.filter((p) => !p.desativado) };
    });

    daBarbearia.get("/api/barbearias/:barbeariaId/horarios", async (request, reply) => {
      const consulta = consultaDeHorarios.safeParse(request.query);
      if (!consulta.success) return reply.code(400).send({ erro: "entrada-invalida" });

      const { barbeariaId } = barbeariaNaUrl.parse(request.params);
      const resultado = await consultarHorarios(repositorio, barbeariaId, consulta.data, relogio());
      if ("erro" in resultado) return reply.code(422).send(resultado);
      return resultado;
    });

    // O saldo da assinatura do proprio cliente (RF-085).
    daBarbearia.get("/api/barbearias/:barbeariaId/saldo", async (request) => {
      const { barbeariaId } = barbeariaNaUrl.parse(request.params);
      const { telefone } = request.cliente;
      return { saldo: await repositorio.saldoDoPlano(barbeariaId, telefone, relogio()) };
    });

    // O aviso antes de confirmar, sobre a assinatura do proprio cliente (RF-085).
    daBarbearia.get("/api/barbearias/:barbeariaId/previsao", async (request, reply) => {
      const consulta = consultaDePrevisao.safeParse(request.query);
      if (!consulta.success) return reply.code(400).send({ erro: "entrada-invalida" });

      const { barbeariaId } = barbeariaNaUrl.parse(request.params);
      const { telefone } = request.cliente;
      const resultado = await consultarPrevisao(
        repositorio,
        barbeariaId,
        telefone,
        consulta.data,
        relogio(),
      );
      if ("erro" in resultado) return reply.code(422).send(resultado);
      return resultado;
    });

    // Proximos e historico do cliente nesta barbearia, pelo telefone da conta (RF-053; #72).
    daBarbearia.get("/api/barbearias/:barbeariaId/meus-agendamentos", async (request) => {
      const { barbeariaId } = barbeariaNaUrl.parse(request.params);
      const doTelefone = await repositorio.agendamentosDoTelefone(
        barbeariaId,
        request.cliente.telefone,
      );
      const { proximos, historico } = separarAgendamentos(doTelefone, relogio());
      // Cada item mostra o que a RF-057 pede, e nada do cadastro alem do dependente.
      const item = (a: (typeof historico)[number]) => ({
        id: a.id,
        inicio: a.inicio,
        fuso: a.fuso,
        situacao: a.situacao,
        servico: a.servico,
        profissional: a.profissional,
        precoCentavos: a.precoCentavos,
        peloPlano: a.peloPlano,
        naoPago: a.naoPago,
        pagarAte: a.pagarAte,
        canceladoPor: a.canceladoPor,
        dependente: a.responsavel === null ? null : a.atendido,
      });
      return {
        proximos: proximos.map((a) => ({ ...item(a), podeCancelar: a.podeCancelar })),
        historico: historico.map(item),
      };
    });

    // O cliente cancela os proprios agendamentos e os dos dependentes antes do inicio
    // (RF-058). O de outro cadastro nao e encontrado.
    daBarbearia.post(
      "/api/barbearias/:barbeariaId/agendamentos/:id/cancelamento",
      async (request, reply) => {
        const alvo = agendamentoNaUrl.safeParse(request.params);
        if (!alvo.success) return reply.code(400).send({ erro: "entrada-invalida" });

        const { barbeariaId, id } = alvo.data;
        const doCliente = await repositorio.agendamentosDoTelefone(
          barbeariaId,
          request.cliente.telefone,
        );
        if (!doCliente.some((a) => a.id === id)) {
          return reply.code(404).send({ erro: "agendamento-nao-encontrado" });
        }
        const agora = relogio();
        const resultado = await repositorio.alterarSituacao(
          barbeariaId,
          id,
          (atual) => cancelarPeloCliente(atual, agora),
          undefined,
          "cliente",
        );
        if (resultado === "alterado") return reply.code(204).send();
        return reply.code(422).send({ erro: resultado });
      },
    );

    // O cliente agenda para si ou para um dependente, na ficha do telefone da conta
    // (RF-060, RF-074).
    daBarbearia.post("/api/barbearias/:barbeariaId/agendamentos", async (request, reply) => {
      const entrada = pedidoDoCliente.safeParse(request.body);
      if (!entrada.success) return reply.code(400).send({ erro: "entrada-invalida" });

      const { barbeariaId } = barbeariaNaUrl.parse(request.params);
      const { id, nome, telefone } = request.cliente;
      const pedido = { ...entrada.data, nome, telefone };
      const gravado = await agendar(repositorio, barbeariaId, pedido, relogio(), id);
      // Para o cliente, a reserva do titular e a dele mesmo.
      if (!gravado.ok && gravado.erro === "titular-ocupado") {
        return reply.code(422).send({ erro: "cliente-ocupado" });
      }
      if (!gravado.ok) return reply.code(422).send({ erro: gravado.erro });
      return reply.code(201).send({ ...gravado, ok: undefined });
    });
  });
}
