import { lerTelefone } from "./telefone.js";

export type DadosDoCliente =
  | { ok: true; nome: string; telefone: string }
  | { ok: false; erro: "nome-vazio" | "telefone-invalido" };

// Nome e telefone da conta de cliente, ambos obrigatorios (RF-071).
export function lerDadosDoCliente(informado: { nome: string; telefone: string }): DadosDoCliente {
  const nome = informado.nome.trim();
  if (nome === "") return { ok: false, erro: "nome-vazio" };
  const telefone = lerTelefone(informado.telefone);
  if (telefone.tipo !== "valido") return { ok: false, erro: "telefone-invalido" };
  return { ok: true, nome, telefone: telefone.telefone };
}

export type Conferencia =
  | { ok: true; email: string; telefone: string }
  | { ok: false; erro: "telefone-invalido" };

// E-mail e telefone conferidos antes de criar a conta no login (RF-072).
// O e-mail e comparado sem maiusculas, como no servico de login.
export function lerConferencia(informado: { email: string; telefone: string }): Conferencia {
  const telefone = lerTelefone(informado.telefone);
  if (telefone.tipo !== "valido") return { ok: false, erro: "telefone-invalido" };
  return { ok: true, email: informado.email.trim().toLowerCase(), telefone: telefone.telefone };
}
