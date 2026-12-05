import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { CRITERIOS } from "../nucleo/sem-preferencia.js";
import { lerConfiguracaoDoServico, lerServico } from "../nucleo/servico.js";
import type { Repositorio } from "./repositorio.js";

const servicoNaUrl = z.object({ id: z.uuid() });
// As faixas sao regra do nucleo; os tetos so protegem o banco de valores absurdos.
const dados = z.object({
  nome: z.string().max(120),
  duracaoMinutos: z.number(),
  precoCentavos: z.number().max(100_000_000),
});
const pedido = z.object({
  // Sem eles, nome, duracao e preco ficam como estao.
  dados: dados.optional(),
  comissaoAvulso: z.number(),
  comissaoPlano: z.number(),
  profissionais: z.array(z.uuid()).max(100),
});

// Cada campo ausente fica como esta.
const semPreferencia = z.object({
  criterio: z.enum(CRITERIOS).optional(),
  priorizarDestaque: z.boolean().optional(),
  destaqueId: z.uuid().nullable().optional(),
});

// Os servicos da barbearia do dono: comissoes e quem realiza cada um (RD-024).
export function registrarRotasDeServicos(
  app: FastifyInstance,
  { repositorio }: { repositorio: Repositorio },
) {
  const doDono = { config: { acao: "gerir-servicos" as const } };

  // Como escolher o profissional de quem marca sem preferencia, e quem e o destaque
  // (RF-026, RF-028).
  app.get("/api/sem-preferencia", doDono, async (request) => {
    const { barbeariaId } = request.acesso;
    const { profissionais } = await repositorio.servicosDaBarbearia(barbeariaId);
    return { ...(await repositorio.semPreferencia(barbeariaId)), profissionais };
  });

  app.put("/api/sem-preferencia", doDono, async (request, reply) => {
    const entrada = semPreferencia.safeParse(request.body);
    if (!entrada.success) return reply.code(400).send({ erro: "entrada-invalida" });

    const { barbeariaId } = request.acesso;
    const { destaqueId } = entrada.data;
    const { profissionais } = await repositorio.servicosDaBarbearia(barbeariaId);
    if (destaqueId && !profissionais.some((p) => p.id === destaqueId)) {
      return reply.code(422).send({ erro: "profissional-nao-encontrado" });
    }
    await repositorio.definirSemPreferencia(barbeariaId, entrada.data);
    return reply.code(204).send();
  });

  app.get("/api/servicos", doDono, async (request) =>
    repositorio.servicosDaBarbearia(request.acesso.barbeariaId),
  );

  app.post("/api/servicos", doDono, async (request, reply) => {
    const entrada = dados.safeParse(request.body);
    if (!entrada.success) return reply.code(400).send({ erro: "entrada-invalida" });

    const { barbeariaId } = request.acesso;
    const { servicos } = await repositorio.servicosDaBarbearia(barbeariaId);
    const decisao = lerServico(entrada.data, servicos.map((s) => s.nome));
    if (!decisao.ok) return reply.code(422).send({ erro: decisao.erro });
    const id = await repositorio.criarServico(barbeariaId, decisao.servico);
    if (!id) return reply.code(422).send({ erro: "nome-repetido" });
    return reply.code(201).send({ id });
  });

  app.put("/api/servicos/:id", doDono, async (request, reply) => {
    const alvo = servicoNaUrl.safeParse(request.params);
    const entrada = pedido.safeParse(request.body);
    if (!alvo.success || !entrada.success) {
      return reply.code(400).send({ erro: "entrada-invalida" });
    }

    const { barbeariaId } = request.acesso;
    const { id } = alvo.data;
    const { profissionais, servicos } = await repositorio.servicosDaBarbearia(barbeariaId);
    const { dados: novos, ...configuracao } = entrada.data;
    const decisao = lerConfiguracaoDoServico(configuracao, profissionais.map((p) => p.id));
    if (!decisao.ok) return reply.code(422).send({ erro: decisao.erro });
    const outros = servicos.filter((s) => s.id !== id).map((s) => s.nome);
    const lido = novos && lerServico(novos, outros);
    if (lido && !lido.ok) return reply.code(422).send({ erro: lido.erro });

    const mudancas = { ...decisao.configuracao, ...lido?.servico };
    const resultado = await repositorio.configurarServico(barbeariaId, id, mudancas);
    if (resultado === "nome-repetido") return reply.code(422).send({ erro: resultado });
    if (!resultado) return reply.code(404).send({ erro: "servico-nao-encontrado" });
    return reply.code(204).send();
  });
}
