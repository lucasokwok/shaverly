import { describe, expect, it } from "vitest";
import { lerTelefone } from "../../nucleo/telefone.js";

describe("lerTelefone", () => {
  it.each([
    ["(11) 99999-0000", "11999990000"],
    ["11999990000", "11999990000"],
    ["11 3333-4444", "1133334444"],
  ])("guarda so os digitos de %s", (informado, esperado) => {
    expect(lerTelefone(informado)).toEqual({ tipo: "valido", telefone: esperado });
  });

  it.each(["", "   "])("considera ausente o texto vazio", (informado) => {
    expect(lerTelefone(informado)).toEqual({ tipo: "ausente" });
  });

  it.each([
    "99999-0000",
    "119999900001",
    "+55 11 99999-0000",
    "11 9999a-0000",
    "11.99999.0000",
    "()-",
  ])("recusa %s", (informado) => {
    expect(lerTelefone(informado)).toEqual({ tipo: "invalido" });
  });
});
