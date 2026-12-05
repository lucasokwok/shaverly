import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { diasAgendaveis } from "../nucleo/disponibilidade.js";
import {
  lerPeriodoFinanceiro,
  PERIODOS_DO_FINANCEIRO,
  resumirFinanceiro,
} from "../nucleo/financeiro.js";
import type { Repositorio } from "./repositorio.js";

const consulta = z.object({
  periodo: z.enum(PERIODOS_DO_FINANCEIRO).default("mes"),
  de: z.iso.date().optional(),
  ate: z.iso.date().optional(),
  ano: z.coerce.number().int().min(2000).max(2100).optional(),
});

// Recebidos, a receber, atraso e comissoes da barbearia, somente para o dono (RD-025).
export function registrarRotasDoFinanceiro(
  app: FastifyInstance,
  { repositorio, relogio }: { repositorio: Repositorio; relogio: () => Date },
) {
  app.get("/api/financeiro", { config: { acao: "ver-financeiro" } }, async (request, reply) => {
    const entrada = consulta.safeParse(request.query);
    if (!entrada.success) return reply.code(400).send({ erro: "entrada-invalida" });

    const { barbeariaId } = request.acesso;
    const agora = relogio();
    const { fuso } = await repositorio.configuracao(barbeariaId);
    // O primeiro dia agendavel e hoje, no fuso da barbearia.
    const periodo = lerPeriodoFinanceiro(entrada.data, diasAgendaveis(agora, fuso)[0]!);
    if (!periodo.ok) return reply.code(422).send({ erro: periodo.erro });

    const { de, ate } = periodo;
    const dados = {
      ...(await repositorio.dadosDoFinanceiro(barbeariaId, de, ate, agora)),
      concluidos: await repositorio.atendimentos(barbeariaId, de, ate, agora),
    };
    return { de, ate, ...resumirFinanceiro({ de, ate, fuso }, dados) };
  });
}
