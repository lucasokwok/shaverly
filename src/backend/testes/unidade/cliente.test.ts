import { describe, expect, it } from "vitest";
import { lerDadosDoCliente } from "../../nucleo/cliente.js";

describe("lerDadosDoCliente", () => {
  it("aceita nome e telefone validos, guardando so os digitos", () => {
    expect(lerDadosDoCliente({ nome: "  Ana Souza ", telefone: "(11) 97777-0000" })).toEqual({
      ok: true,
      nome: "Ana Souza",
      telefone: "11977770000",
    });
  });

  it.each(["", "   "])("recusa o nome vazio", (nome) => {
    expect(lerDadosDoCliente({ nome, telefone: "11977770000" })).toEqual({
      ok: false,
      erro: "nome-vazio",
    });
  });

  // Na conta de cliente o telefone e obrigatorio (RF-071).
  it.each(["", "99999-0000"])("recusa o telefone ausente ou invalido: %s", (telefone) => {
    expect(lerDadosDoCliente({ nome: "Ana", telefone })).toEqual({
      ok: false,
      erro: "telefone-invalido",
    });
  });
});
