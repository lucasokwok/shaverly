export type ConfiguracaoDoServico = {
  // Porcentagens sobre o preco do atendimento avulso e do pelo plano (RD-024).
  comissaoAvulso: number;
  comissaoPlano: number;
  // Quem realiza o servico. Sem ninguem, ele nao aparece para agendar.
  profissionais: string[];
};

const porcentagem = (valor: number) => Number.isInteger(valor) && valor >= 0 && valor <= 100;

export function lerConfiguracaoDoServico(
  pedido: ConfiguracaoDoServico,
  daBarbearia: string[],
) {
  const recusar = (erro: "comissao-invalida" | "profissional-nao-encontrado") => ({
    ok: false as const,
    erro,
  });
  const { comissaoAvulso, comissaoPlano } = pedido;
  if (!porcentagem(comissaoAvulso) || !porcentagem(comissaoPlano)) {
    return recusar("comissao-invalida");
  }
  const profissionais = [...new Set(pedido.profissionais)];
  if (!profissionais.every((p) => daBarbearia.includes(p))) {
    return recusar("profissional-nao-encontrado");
  }
  return { ok: true as const, configuracao: { comissaoAvulso, comissaoPlano, profissionais } };
}

export type DadosDoServico = { nome: string; duracaoMinutos: number; precoCentavos: number };

// "Corte", "corte" e " Corte " sao o mesmo nome, de servico ou de barbeiro (RD-024, RD-026).
export const nomeComparavel = (nome: string) => nome.trim().toLocaleLowerCase("pt-BR");

// Nome, duracao e preco de um servico novo ou editado. "outrosNomes" sao os dos demais
// servicos da barbearia.
export function lerServico(
  { nome, duracaoMinutos, precoCentavos }: DadosDoServico,
  outrosNomes: string[],
) {
  const recusar = (
    erro: "nome-obrigatorio" | "nome-repetido" | "duracao-invalida" | "preco-invalido",
  ) => ({ ok: false as const, erro });
  if (!nomeComparavel(nome)) return recusar("nome-obrigatorio");
  if (outrosNomes.some((outro) => nomeComparavel(outro) === nomeComparavel(nome))) {
    return recusar("nome-repetido");
  }
  if (!Number.isInteger(duracaoMinutos) || duracaoMinutos < 1 || duracaoMinutos > 480) {
    return recusar("duracao-invalida");
  }
  if (!Number.isInteger(precoCentavos) || precoCentavos <= 0) return recusar("preco-invalido");
  return { ok: true as const, servico: { nome: nome.trim(), duracaoMinutos, precoCentavos } };
}
