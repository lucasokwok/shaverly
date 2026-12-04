// Quantas vezes por ciclo um servico do plano pode ser usado (RF-079).
export type ServicoDoPlano = { servicoId: string; cotaTitular: number; cotaDependentes: number };

export type PedidoDePlano = {
  nome: string;
  descricao: string;
  precoCentavos: number;
  servicos: ServicoDoPlano[];
};

export type ErroDePlano =
  | "nome-obrigatorio"
  | "preco-invalido"
  | "plano-sem-servicos"
  | "servico-repetido"
  | "servico-nao-encontrado";

export type DecisaoDePlano = { ok: true; plano: PedidoDePlano } | { ok: false; erro: ErroDePlano };

const recusar = (erro: ErroDePlano): DecisaoDePlano => ({ ok: false, erro });

// Recebe as cotas ja como inteiros nao negativos e os servicos da barbearia do dono.
export function lerPlano(pedido: PedidoDePlano, servicosDaBarbearia: string[]): DecisaoDePlano {
  const nome = pedido.nome.trim();
  if (!nome) return recusar("nome-obrigatorio");
  if (pedido.precoCentavos <= 0) return recusar("preco-invalido");

  const ids = pedido.servicos.map((s) => s.servicoId);
  if (new Set(ids).size !== ids.length) return recusar("servico-repetido");
  if (!ids.every((id) => servicosDaBarbearia.includes(id))) {
    return recusar("servico-nao-encontrado");
  }
  // Zero para os dois nao inclui o servico.
  const servicos = pedido.servicos.filter((s) => s.cotaTitular > 0 || s.cotaDependentes > 0);
  if (servicos.length === 0) return recusar("plano-sem-servicos");

  const descricao = pedido.descricao.trim();
  return { ok: true, plano: { nome, descricao, precoCentavos: pedido.precoCentavos, servicos } };
}
