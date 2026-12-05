import { z } from "zod";
import { criarApp } from "./app.js";
import { verificadorDoNeonAuth } from "./autenticacao.js";
import { urlDoLogin } from "./ambiente.js";
import { criarBanco } from "./banco.js";
import { criarGatewayAsaas } from "./gateway-asaas.js";
import { criarGatewayFalso } from "./gateway-falso.js";
import { criarRepositorio } from "./repositorio.js";

const ambiente = z.object({
  DATABASE_URL: z.url(),
  NEON_AUTH_URL: urlDoLogin,
  // Sem a variavel, nao se assina. O falso so entra quando pedido (RD-023).
  GATEWAY_DE_PAGAMENTO: z.enum(["falso", "asaas", ""]).optional(),
});

const doAsaas = z.object({
  ASAAS_API_KEY: z.string().startsWith("$aact_hmlg_", "Use somente uma chave de sandbox"),
  URL_DO_SITE: z.url(),
  // O Asaas exige 32 caracteres ou mais.
  ASAAS_WEBHOOK_TOKEN: z.string().min(32),
  // A parte do Shaverly em cada cobranca (RF-081).
  TAXA_SHAVERLY_PERCENTUAL: z.coerce.number().min(0).max(100).default(10),
});

function escolherGateway(variaveis: Record<string, string | undefined>, relogio: () => Date) {
  const { GATEWAY_DE_PAGAMENTO } = ambiente.parse(variaveis);
  if (GATEWAY_DE_PAGAMENTO === "falso") return criarGatewayFalso();
  if (GATEWAY_DE_PAGAMENTO !== "asaas") return null;
  const asaas = doAsaas.parse(variaveis);
  return criarGatewayAsaas({
    chave: asaas.ASAAS_API_KEY,
    urlDoSite: asaas.URL_DO_SITE,
    taxaPercentual: asaas.TAXA_SHAVERLY_PERCENTUAL,
    senhaDoWebhook: asaas.ASAAS_WEBHOOK_TOKEN,
    relogio,
  });
}

// A API completa, com banco e login vindos do ambiente. Usada pelo servidor local
// e pela funcao da Vercel, para os dois rodarem o mesmo codigo.
export function criarAppDoSistema(variaveis: Record<string, string | undefined>) {
  const { DATABASE_URL, NEON_AUTH_URL } = ambiente.parse(variaveis);
  const relogio = () => new Date();
  const gateway = escolherGateway(variaveis, relogio);
  const banco = criarBanco(DATABASE_URL);
  const app = criarApp({
    banco,
    repositorio: criarRepositorio(banco),
    relogio,
    verificarToken: verificadorDoNeonAuth(NEON_AUTH_URL),
    urlDoLogin: NEON_AUTH_URL,
    gateway,
  });
  return { app, encerrar: () => banco.encerrar() };
}
