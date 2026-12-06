import { SENHA_MINIMA } from "./convite.js";

// O dono gera a unica subconta da barbearia, a do balcao (RF-062, RD-027).
const DOMINIO = "shaverly.com.br";
const NOME_MAXIMO = 40;

// Sem os que se confundem na leitura: 0 O 1 l I.
const ALFABETO =
  "ABCDEFGHJKLMNPQRSTUVWXYZ" + "abcdefghijkmnopqrstuvwxyz" + "23456789";
export const SENHA_DO_BALCAO = SENHA_MINIMA;

// O nome da barbearia em minusculas, sem acento, so letras e numeros, ate 40 caracteres.
function nomeNoEmail(nome: string) {
  const limpo = nome
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .slice(0, NOME_MAXIMO);
  return limpo || "barbearia";
}

// O comeco comum a todos os e-mails possiveis da barbearia: so letras, numeros e ponto.
export const prefixoDoBalcao = (nome: string) => `balcao.${nomeNoEmail(nome)}`;

// A primeira tentativa nao leva numero; da segunda em diante, o numero da tentativa.
export function emailDoBalcao(nome: string, tentativa: number) {
  const numero = tentativa > 1 ? String(tentativa) : "";
  return `${prefixoDoBalcao(nome)}${numero}@${DOMINIO}`;
}

// O primeiro e-mail que ninguem usa, sem diferenciar maiusculas.
export function escolherEmail(nome: string, usados: ReadonlySet<string>) {
  const emUso = new Set([...usados].map((email) => email.toLowerCase()));
  for (let tentativa = 1; ; tentativa++) {
    const email = emailDoBalcao(nome, tentativa);
    if (!emUso.has(email)) return email;
  }
}

// `sortear(limite)` devolve um inteiro de 0 a limite - 1; quem chama traz a aleatoriedade.
export function gerarSenha(sortear: (limite: number) => number) {
  return Array.from({ length: SENHA_DO_BALCAO }, () => ALFABETO[sortear(ALFABETO.length)]).join("");
}

export function decidirGeracao({ temSubconta }: { temSubconta: boolean }) {
  if (temSubconta) return { ok: false as const, erro: "conta-do-balcao-ja-existe" as const };
  return { ok: true as const };
}
