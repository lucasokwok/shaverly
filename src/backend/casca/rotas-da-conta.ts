import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { lerDadosDoCliente } from "../nucleo/cliente.js";
import { lerTelefone } from "../nucleo/telefone.js";
import type { Repositorio } from "./repositorio.js";

const dadosDoCliente = z.object({ nome: z.string().max(120), telefone: z.string().max(30) });

// Rotas de qualquer conta logada: a equipe pela liberacao, o cliente pela conta de cliente.
export function registrarRotasDaConta(
  app: FastifyInstance,
  { repositorio }: { repositorio: Repositorio },
) {
  app.get("/api/sessao", async ({ conta }) => {
    const acesso = await repositorio.acessoDaConta(conta.contaId);
    if (acesso) {
      const { perfil, profissionalId } = acesso;
      const { barbearia, profissional } = await repositorio.nomesDoAcesso(acesso);
      // O balcao nao e um profissional: o nome dele so existe na conta de login.
      return { perfil, profissionalId, nome: profissional ?? conta.nome, barbearia };
    }
    const cliente = await repositorio.clienteDaConta(conta.contaId);
    if (cliente) return { perfil: "cliente", nome: cliente.nome };
    // Conta do login sem nome e telefone: a tela pede os dados antes de tudo (RF-072).
    // Inclui quem perdeu a liberacao da equipe, que pode virar cliente (RD-019).
    return { perfil: "sem-dados" };
  });

  // Nome e telefone da conta recem-criada no servico de login (RF-071, RF-072).
  app.post("/api/clientes", async ({ conta, body }, reply) => {
    const entrada = dadosDoCliente.safeParse(body);
    if (!entrada.success) return reply.code(400).send({ erro: "entrada-invalida" });
    // Equipe usando a mesma conta como cliente fica para depois (RD-019).
    if (await repositorio.acessoDaConta(conta.contaId)) {
      return reply.code(403).send({ erro: "conta-da-equipe" });
    }
    // O e-mail vem do token, nunca do formulario: ele liga a conta aos cadastros (RF-075).
    if (!conta.email) return reply.code(400).send({ erro: "token-sem-email" });
    const dados = lerDadosDoCliente(entrada.data);
    if (!dados.ok) return reply.code(400).send({ erro: dados.erro });

    // O e-mail convidado para barbeiro nao vira cliente (RD-026).
    if (await repositorio.conviteDoEmail(conta.email)) {
      return reply.code(409).send({ erro: "ja-cadastrado" });
    }

    const { nome, telefone } = dados;
    const criada = await repositorio.criarCliente({ ...conta, email: conta.email, nome, telefone });
    // Resposta generica, para nao revelar se o e-mail ou o telefone tem conta (RD-019).
    if (!criada) return reply.code(409).send({ erro: "ja-cadastrado" });
    return reply.code(201).send({ perfil: "cliente", nome });
  });
}

const conferencia = z.object({ telefone: z.string().max(30) });

// Rota aberta: confere o telefone antes de criar a conta no login (RF-072). O e-mail
// repetido e recusado pelo proprio servico de login (RD-020).
// A resposta e generica, como a do cadastro (risco aceito na RD-019).
export function registrarConferenciaDeConta(
  app: FastifyInstance,
  { repositorio }: { repositorio: Repositorio },
) {
  app.post("/api/clientes/conferencia", async ({ body }, reply) => {
    const entrada = conferencia.safeParse(body);
    if (!entrada.success) return reply.code(400).send({ erro: "entrada-invalida" });
    const telefone = lerTelefone(entrada.data.telefone);
    if (telefone.tipo !== "valido") return reply.code(400).send({ erro: "telefone-invalido" });

    if (await repositorio.telefoneEmUso(telefone.telefone)) {
      return reply.code(409).send({ erro: "ja-cadastrado" });
    }
    return reply.code(204).send();
  });
}
