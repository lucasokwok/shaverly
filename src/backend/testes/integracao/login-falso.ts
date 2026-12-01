// Um servidor local no lugar do Neon Auth.
import { createServer, type IncomingMessage, type OutgoingHttpHeaders } from "node:http";
import type { AddressInfo } from "node:net";

export type PedidoRecebido = {
  metodo: string;
  caminho: string;
  cabecalhos: IncomingMessage["headers"];
  corpo: string;
};

type Resposta = { status?: number; cabecalhos?: OutgoingHttpHeaders; corpo?: unknown };

export async function criarLoginFalso(responder: (pedido: PedidoRecebido) => Resposta) {
  const pedidos: PedidoRecebido[] = [];
  const servidor = createServer(async (entrada, saida) => {
    const partes: Buffer[] = [];
    for await (const parte of entrada) partes.push(parte as Buffer);
    const pedido = {
      metodo: entrada.method!,
      caminho: entrada.url!,
      cabecalhos: entrada.headers,
      corpo: Buffer.concat(partes).toString(),
    };
    pedidos.push(pedido);
    const { status = 200, cabecalhos = {}, corpo = {} } = responder(pedido);
    saida.writeHead(status, { "content-type": "application/json", ...cabecalhos });
    saida.end(JSON.stringify(corpo));
  });
  await new Promise<void>((pronto) => servidor.listen(0, "127.0.0.1", pronto));
  const { port } = servidor.address() as AddressInfo;

  return {
    url: `http://127.0.0.1:${port}/banco/auth`,
    pedidos,
    encerrar: () => new Promise((pronto) => servidor.close(pronto)),
  };
}

// Contas em memoria, com as respostas observadas no Neon Auth (docs/architecture/login.md).
export function contasEmMemoria(existentes: Record<string, string> = {}) {
  const senhas = new Map(Object.entries(existentes));
  const usuario = (email: string) => ({ corpo: { user: { id: `id-de-${email}` } } });

  return ({ caminho, corpo }: PedidoRecebido): Resposta => {
    const { email, password } = JSON.parse(corpo) as { email: string; password: string };
    if (caminho.endsWith("/sign-in/email")) {
      return senhas.get(email) === password ? usuario(email) : { status: 401 };
    }
    if (senhas.has(email)) return { status: 422 };
    senhas.set(email, password);
    return usuario(email);
  };
}
