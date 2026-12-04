import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { decidirAssinatura } from "../nucleo/assinatura.js";
import type { GatewayDePagamento } from "../nucleo/gateway-de-pagamento.js";
import type { Repositorio } from "./repositorio.js";

const barbeariaNaUrl = z.object({ barbeariaId: z.uuid() });
const pedido = z.object({ planoId: z.uuid() });

type Dependencias = { repositorio: Repositorio; gateway: GatewayDePagamento | null };

// A assinatura do proprio cliente na barbearia (RF-080). Registrar no escopo que confere a barbearia.
export function registrarRotasDeAssinatura(
  app: FastifyInstance,
  { repositorio, gateway }: Dependencias,
) {
  app.get("/api/barbearias/:barbeariaId/assinatura", async (request) => {
    const { barbeariaId } = barbeariaNaUrl.parse(request.params);
    const { telefone } = request.cliente;
    return { assinatura: await repositorio.assinaturaEmAndamento(barbeariaId, telefone) };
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
    );
    if (!criada.ok) return reply.code(422).send({ erro: criada.erro });

    // A pendente e gravada antes, para que um pedido simultaneo nao inicie outra cobranca.
    try {
      const { id, nome, precoCentavos } = criada;
      const cobranca = await gateway.iniciarAssinatura({
        assinaturaId: id,
        nomeDoPlano: nome,
        precoCentavos,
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
