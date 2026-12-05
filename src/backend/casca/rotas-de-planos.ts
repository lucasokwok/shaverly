import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { lerPlano } from "../nucleo/plano.js";
import type { Repositorio } from "./repositorio.js";

// Os tetos so protegem o banco de valores absurdos.
const cota = z.int().min(0).max(1000);
const pedidoDePlano = z.object({
  nome: z.string().max(120),
  descricao: z.string().max(500).default(""),
  precoCentavos: z.int().max(100_000_000),
  servicos: z
    .array(z.object({ servicoId: z.uuid(), cotaTitular: cota, cotaDependentes: cota }))
    .max(100),
});

const planoNaUrl = z.object({ id: z.uuid() });

// Planos da barbearia do dono (RF-078).
export function registrarRotasDePlanos(
  app: FastifyInstance,
  { repositorio, relogio }: { repositorio: Repositorio; relogio: () => Date },
) {
  // Somente consulta, e somente o dono (RF-088).
  app.get("/api/assinantes", { config: { acao: "ver-assinantes" } }, async (request) => ({
    assinantes: await repositorio.assinantes(request.acesso.barbeariaId, relogio()),
  }));

  app.get("/api/planos", { config: { acao: "gerir-planos" } }, async (request) => ({
    planos: await repositorio.planos(request.acesso.barbeariaId),
  }));

  // O plano nao e editado nem excluido: sai de venda e volta como era.
  for (const [caminho, desativado] of [["desativacao", true], ["reativacao", false]] as const) {
    const url = `/api/planos/:id/${caminho}`;
    app.post(url, { config: { acao: "gerir-planos" } }, async (request, reply) => {
      const alvo = planoNaUrl.safeParse(request.params);
      if (!alvo.success) return reply.code(400).send({ erro: "entrada-invalida" });

      const { barbeariaId } = request.acesso;
      if (!(await repositorio.desativarPlano(barbeariaId, alvo.data.id, desativado))) {
        return reply.code(404).send({ erro: "plano-nao-encontrado" });
      }
      return reply.code(204).send();
    });
  }

  app.post("/api/planos", { config: { acao: "gerir-planos" } }, async (request, reply) => {
    const entrada = pedidoDePlano.safeParse(request.body);
    if (!entrada.success) return reply.code(400).send({ erro: "entrada-invalida" });

    const { barbeariaId } = request.acesso;
    const catalogo = await repositorio.catalogo(barbeariaId);
    const decisao = lerPlano(entrada.data, catalogo.map((s) => s.id));
    if (!decisao.ok) return reply.code(422).send({ erro: decisao.erro });
    return reply.code(201).send({ id: await repositorio.criarPlano(barbeariaId, decisao.plano) });
  });
}
