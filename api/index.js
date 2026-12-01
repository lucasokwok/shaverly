// Funcao da Vercel: atende /api/* com a mesma API do servidor local (ADR 0008).
// Importa o resultado de `npm run build`, pois a Vercel nao compila o TypeScript do backend.
import { criarAppDoSistema } from "../src/backend/dist/casca/sistema.js";

const { app } = criarAppDoSistema(process.env);

export default async function atender(requisicao, resposta) {
  await app.ready();
  app.server.emit("request", requisicao, resposta);
}
