import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { lerConfiguracaoDoServico } from "../nucleo/servico.js";
import type { Repositorio } from "./repositorio.js";

const servicoNaUrl = z.object({ id: z.uuid() });
// A faixa das porcentagens e regra do nucleo.
const pedido = z.object({
  comissaoAvulso: z.number(),
  comissaoPlano: z.number(),
  profissionais: z.array(z.uuid()).max(100),
});

// Os servicos da barbearia do dono: comissoes e quem realiza cada um (RD-024).
export function registrarRotasDeServicos(
  app: FastifyInstance,
  { repositorio }: { repositorio: Repositorio },
) {
  const doDono = { config: { acao: "gerir-servicos" as const } };

  app.get("/api/servicos", doDono, async (request) =>
    repositorio.servicosDaBarbearia(request.acesso.barbeariaId),
  );

  app.put("/api/servicos/:id", doDono, async (request, reply) => {
    const alvo = servicoNaUrl.safeParse(request.params);
    const entrada = pedido.safeParse(request.body);
    if (!alvo.success || !entrada.success) {
      return reply.code(400).send({ erro: "entrada-invalida" });
    }

    const { barbeariaId } = request.acesso;
    const { profissionais } = await repositorio.servicosDaBarbearia(barbeariaId);
    const decisao = lerConfiguracaoDoServico(entrada.data, profissionais.map((p) => p.id));
    if (!decisao.ok) return reply.code(422).send({ erro: decisao.erro });
    if (!(await repositorio.configurarServico(barbeariaId, alvo.data.id, decisao.configuracao))) {
      return reply.code(404).send({ erro: "servico-nao-encontrado" });
    }
    return reply.code(204).send();
  });
}
