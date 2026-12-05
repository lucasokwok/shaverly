import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { ESCALA_PADRAO, escalaDe, lerBarbeiro } from "../nucleo/barbeiro.js";
import { decidirConvite } from "../nucleo/convite.js";
import { lerFoto } from "../nucleo/foto.js";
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

  // A foto do barbeiro, ja reduzida pelo navegador (RD-026).
  app.put("/api/barbeiros/:id/foto", doDono, async (request, reply) => {
    const alvo = barbeiroNaUrl.safeParse(request.params);
    const entrada = z.object({ foto: z.string() }).safeParse(request.body);
    if (!alvo.success || !entrada.success) {
      return reply.code(400).send({ erro: "entrada-invalida" });
    }

    const lida = lerFoto(entrada.data.foto);
    if (!lida.ok) return reply.code(422).send({ erro: lida.erro });
    const { barbeariaId } = request.acesso;
    if (!(await repositorio.salvarFoto(barbeariaId, alvo.data.id, entrada.data.foto))) {
      return reply.code(404).send({ erro: "profissional-nao-encontrado" });
    }
    return reply.code(204).send();
  });

  app.delete("/api/barbeiros/:id/foto", doDono, async (request, reply) => {
    const alvo = barbeiroNaUrl.safeParse(request.params);
    if (!alvo.success) return reply.code(400).send({ erro: "entrada-invalida" });
    if (!(await repositorio.salvarFoto(request.acesso.barbeariaId, alvo.data.id, null))) {
      return reply.code(404).send({ erro: "profissional-nao-encontrado" });
    }
    return reply.code(204).send();
  });

  // O e-mail com que o barbeiro vai criar a conta. O sistema nao envia nada (RD-026).
  app.put("/api/barbeiros/:id/convite", doDono, async (request, reply) => {
    const alvo = barbeiroNaUrl.safeParse(request.params);
    const entrada = z.object({ email: z.string().max(200) }).safeParse(request.body);
    if (!alvo.success || !entrada.success) {
      return reply.code(400).send({ erro: "entrada-invalida" });
    }

    const { email } = entrada.data;
    const resultado = await repositorio.convidar(
      request.acesso.barbeariaId,
      alvo.data.id,
      email,
      (fatos) => decidirConvite({ email, ...fatos }),
    );
    if (resultado.ok) return reply.code(204).send();
    const codigo = resultado.erro === "profissional-nao-encontrado" ? 404 : 422;
    return reply.code(codigo).send({ erro: resultado.erro });
  });

  app.delete("/api/barbeiros/:id/convite", doDono, async (request, reply) => {
    const alvo = barbeiroNaUrl.safeParse(request.params);
    if (!alvo.success) return reply.code(400).send({ erro: "entrada-invalida" });
    await repositorio.cancelarConvite(request.acesso.barbeariaId, alvo.data.id);
    return reply.code(204).send();
  });
}
