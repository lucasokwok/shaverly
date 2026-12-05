import { nomeComparavel } from "./servico.js";

const primeiro = (nome: string) => nome.trim().split(/\s+/)[0]!;

// Como cada barbeiro aparece na escolha: o primeiro nome, ou o completo se o primeiro se
// repetir em toda a barbearia, a foto e a marca do destaque (RD-026).
export function equipeParaEscolha(
  barbeiros: { id: string; nome: string; foto: string | null }[],
  destaqueId: string | null,
) {
  const primeiros = barbeiros.map((b) => nomeComparavel(primeiro(b.nome)));
  return barbeiros.map(({ id, nome, foto }, n) => ({
    id,
    rotulo: primeiros.indexOf(primeiros[n]!) === primeiros.lastIndexOf(primeiros[n]!)
      ? primeiro(nome)
      : nome.trim(),
    foto,
    destaque: id === destaqueId,
  }));
}
