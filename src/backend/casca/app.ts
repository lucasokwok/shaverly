import Fastify from "fastify";
import type { GatewayDePagamento } from "../nucleo/gateway-de-pagamento.js";
import { avaliarSaude } from "../nucleo/saude.js";
import { exigirAcesso, exigirCliente, exigirLogin, type DependenciasDeAcesso } from "./acesso.js";
import type { Banco } from "./banco.js";
import { registrarAvisosDoGateway } from "./rotas-de-assinatura.js";
import { registrarRepasseDoLogin } from "./repasse.js";
import { registrarConferenciaDeConta, registrarRotasDaConta } from "./rotas-da-conta.js";
import { registrarRotasDoCliente } from "./rotas-do-cliente.js";
import { registrarRotasDePlanos } from "./rotas-de-planos.js";
import { registrarRotasDeServicos } from "./rotas-de-servicos.js";
import { registrarRotasDeDesempenho } from "./rotas-de-desempenho.js";
import { registrarRotasDoFinanceiro } from "./rotas-do-financeiro.js";
import { registrarRotasDeBarbeiros } from "./rotas-de-barbeiros.js";
import { registrarRotasDaContaDoBalcao } from "./rotas-da-conta-do-balcao.js";
import { registrarAceiteDeConvite } from "./rotas-de-convites.js";
import {
  registrarRotasDeAgendamento,
  type DependenciasDeAgendamento,
} from "./rotas-de-agendamento.js";

// Sem gateway, nao se assina.
type Dependencias = { banco: Banco; urlDoLogin: string; gateway?: GatewayDePagamento | null } &
  DependenciasDeAcesso &
  DependenciasDeAgendamento;

export function criarApp({
  banco,
  urlDoLogin,
  repositorio,
  verificarToken,
  relogio,
  gateway = null,
}: Dependencias) {
  const app = Fastify();

  app.get("/api/saude", async (_request, reply) => {
    const saude = avaliarSaude({ bancoRespondeu: await banco.responde() });
    return reply.code(saude.status === "ok" ? 200 : 503).send(saude);
  });

  registrarRepasseDoLogin(app, urlDoLogin, async (email) =>
    Boolean(await repositorio.conviteDoEmail(email)),
  );
  registrarAceiteDeConvite(app, { repositorio, urlDoLogin });
  registrarConferenciaDeConta(app, { repositorio });
  registrarAvisosDoGateway(app, { repositorio, gateway, relogio });

  // Rotas de qualquer conta logada.
  app.register(async (conta) => {
    exigirLogin(conta, verificarToken);
    registrarRotasDaConta(conta, { repositorio });
  });

  // Rotas do cliente: exigem a conta de cliente, sem liberacao da equipe.
  app.register(async (cliente) => {
    exigirCliente(cliente, { repositorio, verificarToken });
    registrarRotasDoCliente(cliente, { repositorio, relogio, gateway });
  });

  // Rotas da equipe: exigem sessao valida e liberacao de acesso.
  app.register(async (equipe) => {
    exigirAcesso(equipe, { repositorio, verificarToken });
    equipe.addHook("preHandler", (request) =>
      repositorio.cancelarSemPagamento(request.acesso.barbeariaId, relogio()),
    );
    registrarRotasDeAgendamento(equipe, { repositorio, relogio });
    registrarRotasDePlanos(equipe, { repositorio, relogio });
    registrarRotasDeServicos(equipe, { repositorio });
    registrarRotasDeDesempenho(equipe, { repositorio, relogio });
    registrarRotasDoFinanceiro(equipe, { repositorio, relogio });
    registrarRotasDeBarbeiros(equipe, { repositorio });
    registrarRotasDaContaDoBalcao(equipe, { repositorio, urlDoLogin });
  });

  return app;
}
