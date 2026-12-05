import type { FastifyInstance, FastifyRequest } from "fastify";
import { z } from "zod";
import { aoEncerrarCobranca, aplicarPagamento, decidirAssinatura } from "../nucleo/assinatura.js";
import type { GatewayDePagamento } from "../nucleo/gateway-de-pagamento.js";
import type { Repositorio } from "./repositorio.js";

const barbeariaNaUrl = z.object({ barbeariaId: z.uuid() });
const pedido = z.object({ planoId: z.uuid() });
const assinaturaNaUrl = barbeariaNaUrl.extend({ id: z.uuid() });
const simulacao = z.object({ resultado: z.enum(["confirmado", "recusado"]) });

type Dependencias = {
  repositorio: Repositorio;
  gateway: GatewayDePagamento | null;
  relogio: () => Date;
};

// A assinatura do proprio cliente na barbearia (RF-080). Registrar no escopo que confere a barbearia.
export function registrarRotasDeAssinatura(
  app: FastifyInstance,
  { repositorio, gateway, relogio }: Dependencias,
) {
  // A assinatura da URL, somente se for do proprio cliente naquela barbearia.
  async function doCliente(request: FastifyRequest) {
    const alvo = assinaturaNaUrl.safeParse(request.params);
    if (!alvo.success) return null;
    const { barbeariaId, id } = alvo.data;
    const { telefone } = request.cliente;
    return (await repositorio.assinaturaDoCliente(barbeariaId, telefone, id)) ? alvo.data : null;
  }
  const naoEncontrada = { erro: "assinatura-nao-encontrada" };

  // Faz o papel do evento do gateway falso (RD-023). Com um gateway real, a rota nao existe.
  app.post("/api/barbearias/:barbeariaId/assinaturas/:id/simulacao", async (request, reply) => {
    const simular = gateway?.simularPagamento;
    const alvo = simular && (await doCliente(request));
    if (!alvo) return reply.code(404).send(naoEncontrada);
    const entrada = simulacao.safeParse(request.body);
    if (!entrada.success) return reply.code(400).send({ erro: "entrada-invalida" });

    const evento = simular(entrada.data.resultado, relogio());
    await repositorio.mudarAssinatura(
      alvo.barbeariaId,
      alvo.id,
      (atual) => aplicarPagamento(atual, evento),
      relogio(),
    );
    return reply.code(204).send();
  });

  // O cliente desiste da pendente para tentar de novo (RF-082).
  app.post("/api/barbearias/:barbeariaId/assinaturas/:id/abandono", async (request, reply) => {
    const alvo = await doCliente(request);
    if (!alvo) return reply.code(404).send(naoEncontrada);
    if (!gateway) return reply.code(503).send({ erro: "pagamento-indisponivel" });

    let abandonada: boolean;
    try {
      abandonada = await repositorio.abandonarAssinatura(alvo.barbeariaId, alvo.id, (referencia) =>
        gateway.cancelarAssinatura(referencia),
      );
    } catch (erro) {
      // Sem o cancelamento no gateway, a pendente continua: ela ainda poderia ser paga.
      console.error("Gateway de pagamento falhou:", (erro as Error).message);
      return reply.code(502).send({ erro: "pagamento-indisponivel" });
    }
    if (!abandonada) return reply.code(422).send({ erro: "assinatura-nao-pendente" });
    return reply.code(204).send();
  });

  // O cliente cancela a propria assinatura ja paga (RF-087).
  app.post("/api/barbearias/:barbeariaId/assinaturas/:id/cancelamento", async (request, reply) => {
    const alvo = await doCliente(request);
    if (!alvo) return reply.code(404).send(naoEncontrada);
    if (!gateway) return reply.code(503).send({ erro: "pagamento-indisponivel" });

    try {
      const resultado = await repositorio.cancelarAssinatura(
        alvo.barbeariaId,
        alvo.id,
        relogio(),
        (referencia) => gateway.encerrarAssinatura(referencia),
      );
      if (!resultado.ok) return reply.code(422).send({ erro: resultado.erro });
    } catch (erro) {
      // Sem parar a cobranca no gateway, a assinatura continua como estava.
      console.error("Cancelamento falhou:", (erro as Error).message);
      return reply.code(502).send({ erro: "pagamento-indisponivel" });
    }
    return reply.code(204).send();
  });

  app.get("/api/barbearias/:barbeariaId/assinatura", async (request) => {
    const { barbeariaId } = barbeariaNaUrl.parse(request.params);
    const { telefone } = request.cliente;
    return { assinatura: await repositorio.assinaturaEmAndamento(barbeariaId, telefone, relogio()) };
  });

  app.post("/api/barbearias/:barbeariaId/assinaturas", async (request, reply) => {
    const entrada = pedido.safeParse(request.body);
    if (!entrada.success) return reply.code(400).send({ erro: "entrada-invalida" });
    const indisponivel = { erro: "pagamento-indisponivel" };
    if (!gateway) return reply.code(503).send(indisponivel);

    const { barbeariaId } = barbeariaNaUrl.parse(request.params);
    const criada = await repositorio.criarAssinatura(
      barbeariaId,
      entrada.data.planoId,
      request.cliente,
      decidirAssinatura,
      relogio(),
    );
    if (!criada.ok) return reply.code(422).send({ erro: criada.erro });

    // A pendente e gravada antes, para que um pedido simultaneo nao inicie outra cobranca.
    try {
      const { id, nome, precoCentavos } = criada;
      const cobranca = await gateway.iniciarAssinatura({
        assinaturaId: id,
        nomeDoPlano: nome,
        precoCentavos,
        carteira: await repositorio.carteiraDaBarbearia(barbeariaId),
      });
      await repositorio.guardarCobranca(barbeariaId, id, cobranca);
      return reply.code(201).send({ id, urlDePagamento: cobranca.urlDePagamento });
    } catch (erro) {
      console.error("Gateway de pagamento falhou:", (erro as Error).message);
      await repositorio.descartarAssinatura(barbeariaId, criada.id);
      return reply.code(502).send(indisponivel);
    }
  });
}

// Os avisos do gateway. Rota publica: quem autentica a origem e o adapter (RF-018).
export function registrarAvisosDoGateway(
  app: FastifyInstance,
  { repositorio, gateway, relogio }: Dependencias,
) {
  app.post("/api/gateway/eventos", async (request, reply) => {
    if (!gateway?.interpretarEvento) return reply.code(404).send({ erro: "sem-avisos" });
    const aviso = gateway.interpretarEvento(request.headers, request.body);
    if (aviso.tipo === "nao-autorizado") return reply.code(401).send({ erro: "nao-autorizado" });

    // O que nao interessa tambem e aceito: recusas repetidas pausam a fila do gateway.
    if (aviso.tipo !== "ignorado") {
      const alvo = await repositorio.assinaturaDaReferencia(aviso.referencia);
      if (alvo) {
        await repositorio.mudarAssinatura(
          alvo.barbeariaId,
          alvo.id,
          (atual) =>
            aviso.tipo === "encerrada"
              ? aoEncerrarCobranca(atual)
              : aplicarPagamento(atual, aviso.evento),
          relogio(),
        );
      }
    }
    return { recebido: true };
  });
}
