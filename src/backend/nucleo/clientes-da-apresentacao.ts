import { sorteio } from "./historico-da-apresentacao.js";

const NOMES = [
  "Alexandre", "André", "Anderson", "Bruna", "Caio", "Carolina", "César", "Daniel", "Daniela",
  "Eduardo", "Elaine", "Fábio", "Felipe", "Fernando", "Gabriel", "Giovana", "Guilherme", "Helena",
  "Igor", "Isabela", "Jair", "Joana", "Jorge", "Júlia", "Juliano", "Kleber", "Leonardo", "Lívia",
  "Lucas", "Luciana", "Luiz", "Marcelo", "Mariana", "Mateus", "Michele", "Murilo", "Natália",
  "Nelson", "Paulo", "Patrícia", "Pedro", "Priscila", "Rodrigo", "Rogério", "Sandro", "Sérgio",
  "Simone", "Tiago", "Vanessa", "Victor", "Vinícius", "Wagner", "Yuri", "Adriano", "Beatriz",
  "Cristiano", "Diego", "Elias", "Flávio", "Heitor", "Ivan", "Leandro", "Márcio", "Otávio",
];

const SOBRENOMES = [
  "Almeida", "Alves", "Araujo", "Azevedo", "Barbosa", "Batista", "Borges", "Campos", "Cardoso",
  "Carvalho", "Castro", "Cavalcanti", "Correia", "Costa", "Dias", "Freitas", "Gomes", "Gonçalves",
  "Lopes", "Machado", "Medeiros", "Mendes", "Moraes", "Moreira", "Nascimento", "Nogueira",
  "Oliveira", "Pacheco", "Pinto", "Ramos", "Reis", "Rocha", "Santana", "Santos", "Silva", "Siqueira",
  "Teixeira", "Vieira", "Xavier", "Ferraz",
];

// Clientes ficticios com nomes que parecem reais. Os celulares ficam na faixa 11 970, que nenhuma
// conta real da demonstracao usa, e a mesma semente da sempre a mesma lista.
export function gerarClientes(quantidade: number, semente: number) {
  const sortear = sorteio(semente);
  const nomes = new Set<string>();
  const telefones = new Set<string>();
  while (nomes.size < quantidade) {
    nomes.add(
      `${NOMES[Math.floor(sortear() * NOMES.length)]} ${SOBRENOMES[Math.floor(sortear() * SOBRENOMES.length)]}`,
    );
  }
  while (telefones.size < quantidade) {
    telefones.add(`11970${String(Math.floor(sortear() * 1_000_000)).padStart(6, "0")}`);
  }
  const fones = [...telefones];
  return [...nomes].map((nome, i) => ({ nome, telefone: fones[i]! }));
}
