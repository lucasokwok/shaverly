import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { lerPeriodo, PERIODOS, resumirDesempenho, valorPorDia } from "../nucleo/desempenho.js";
import { diasAgendaveis } from "../nucleo/disponibilidade.js";
import { profissionalDoRecorte } from "../nucleo/permissao.js";
import type { Repositorio } from "./repositorio.js";

const consulta = z.object({
  periodo: z.enum(PERIODOS).default("mes"),
  de: z.iso.date().optional(),
  ate: z.iso.date().optional(),
});

// Atendimentos e comissoes por profissional; o barbeiro ve so os proprios (RD-024).
export function registrarRotasDeDesempenho(
  app: FastifyInstance,
  { repositorio, relogio }: { repositorio: Repositorio; relogio: () => Date },
) {
  app.get("/api/desempenho", { config: { acao: "ver-desempenho" } }, async (request, reply) => {
    const entrada = consulta.safeParse(request.query);
    if (!entrada.success) return reply.code(400).send({ erro: "entrada-invalida" });

    const { barbeariaId } = request.acesso;
    const agora = relogio();
    const { fuso } = await repositorio.configuracao(barbeariaId);
    // O primeiro dia agendavel e hoje, no fuso da barbearia.
    const periodo = lerPeriodo(entrada.data, diasAgendaveis(agora, fuso)[0]!);
    if (!periodo.ok) return reply.code(422).send({ erro: periodo.erro });

    const { de, ate } = periodo;
    const recorte = profissionalDoRecorte(request.acesso);
    const atendimentos = await repositorio.atendimentos(barbeariaId, de, ate, agora, recorte);
    return { de, ate, ...resumirDesempenho(atendimentos), dias: valorPorDia(atendimentos, de, ate) };
  });
}
