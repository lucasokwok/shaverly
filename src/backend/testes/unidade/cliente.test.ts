import { describe, expect, it } from "vitest";
import { lerConferencia, lerDadosDoCliente } from "../../nucleo/cliente.js";

// Conferencia antes de criar a conta no login (RF-072).
describe("lerConferencia", () => {
  it("compara o e-mail sem maiusculas nem espacos e o telefone so pelos digitos", () => {
    expect(lerConferencia({ email: " Ana@Cliente.Example ", telefone: "(11) 97777-0000" })).toEqual({
      ok: true,
      email: "ana@cliente.example",
      telefone: "11977770000",
    });
  });

  it("recusa o telefone invalido", () => {
    expect(lerConferencia({ email: "ana@cliente.example", telefone: "9999-0000" })).toEqual({
      ok: false,
      erro: "telefone-invalido",
    });
  });
});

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
