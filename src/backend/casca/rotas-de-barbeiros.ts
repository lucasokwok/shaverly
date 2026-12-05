import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { ESCALA_PADRAO, escalaDe, lerBarbeiro } from "../nucleo/barbeiro.js";
import type { Repositorio } from "./repositorio.js";

const barbeiroNaUrl = z.object({ id: z.uuid() });
// As regras da escala sao do nucleo; os tetos so limitam a entrada.
const escala = z
  .array(
    z.object({
      dia: z.number(),
      turnos: z.array(z.object({ inicio: z.string().max(5), fim: z.string().max(5) })).max(10),
    }),
  )
  .max(14);
const nome = z.string().max(120);

// Os barbeiros da barbearia e a escala de cada um, somente para o dono (RD-026).
export function registrarRotasDeBarbeiros(
  app: FastifyInstance,
  { repositorio }: { repositorio: Repositorio },
) {
  const doDono = { config: { acao: "gerir-barbeiros" as const } };

  app.get("/api/barbeiros", doDono, async (request) => {
    const barbeiros = await repositorio.barbeiros(request.acesso.barbeariaId);
    return {
      barbeiros: barbeiros.map(({ periodos, ...b }) => ({ ...b, escala: escalaDe(periodos) })),
      // Com ela o quadro do barbeiro novo vem preenchido.
      escalaPadrao: ESCALA_PADRAO,
    };
  });

  app.post("/api/barbeiros", doDono, async (request, reply) => {
    const entrada = z.object({ nome, escala: escala.default(ESCALA_PADRAO) }).safeParse(request.body);
    if (!entrada.success) return reply.code(400).send({ erro: "entrada-invalida" });

    const resultado = await repositorio.salvarBarbeiro(request.acesso.barbeariaId, null, (outros) =>
      lerBarbeiro(entrada.data, outros),
    );
    if (!resultado.ok) return reply.code(422).send({ erro: resultado.erro });
    return reply.code(201).send({ id: resultado.id });
  });

  app.put("/api/barbeiros/:id", doDono, async (request, reply) => {
    const alvo = barbeiroNaUrl.safeParse(request.params);
    const entrada = z.object({ nome, escala }).safeParse(request.body);
    if (!alvo.success || !entrada.success) {
      return reply.code(400).send({ erro: "entrada-invalida" });
    }

    const { barbeariaId } = request.acesso;
    const resultado = await repositorio.salvarBarbeiro(barbeariaId, alvo.data.id, (outros) =>
      lerBarbeiro(entrada.data, outros),
    );
    if (resultado.ok) return reply.code(204).send();
    const codigo = resultado.erro === "profissional-nao-encontrado" ? 404 : 422;
    return reply.code(codigo).send({ erro: resultado.erro });
  });
}
