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
