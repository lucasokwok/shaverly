import { describe, expect, it } from "vitest";
import { equipeParaEscolha } from "../../nucleo/escolha.js";

const rotulos = (...nomes: string[]) =>
  equipeParaEscolha(nomes.map((nome) => ({ id: nome, nome, foto: null })), null).map((b) => b.rotulo);

describe("escolha do profissional pela foto (RD-026)", () => {
  it("mostra o primeiro nome", () => {
    expect(rotulos("Rafael Lima", "  Marcos  Souza ")).toEqual(["Rafael", "Marcos"]);
  });

  it("mostra o nome completo quando o primeiro se repete na barbearia", () => {
    expect(rotulos("João Silva", "joão Souza", "Ana Lima")).toEqual([
      "João Silva", "joão Souza", "Ana",
    ]);
  });

  it("marca o destaque e leva a foto", () => {
    const equipe = equipeParaEscolha(
      [{ id: "a", nome: "Ana", foto: "data:x" }, { id: "b", nome: "Bia", foto: null }],
      "b",
    );

    expect(equipe).toEqual([
      { id: "a", rotulo: "Ana", foto: "data:x", destaque: false },
      { id: "b", rotulo: "Bia", foto: null, destaque: true },
    ]);
  });
});
