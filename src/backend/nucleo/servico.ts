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
