import { describe, expect, it } from "vitest";
import { gerarClientes } from "../../nucleo/clientes-da-apresentacao.js";

describe("clientes da apresentacao", () => {
  const clientes = gerarClientes(120, 3);

  it("e o mesmo para a mesma semente", () => {
    expect(gerarClientes(120, 3)).toEqual(clientes);
    expect(gerarClientes(120, 4)).not.toEqual(clientes);
  });

  it("nao repete nome nem telefone", () => {
    expect(new Set(clientes.map((c) => c.nome)).size).toBe(120);
    expect(new Set(clientes.map((c) => c.telefone)).size).toBe(120);
  });

  it("tem nomes de pessoa, com nome e sobrenome, e nada de teste", () => {
    for (const { nome } of clientes) {
      expect(nome.split(" ").length).toBeGreaterThanOrEqual(2);
      expect(nome).not.toMatch(/teste|fulano|exemplo/i);
    }
  });

  it("usa celulares de Sao Paulo na faixa reservada, longe dos das contas reais da demo", () => {
    for (const { telefone } of clientes) expect(telefone).toMatch(/^11970\d{6}$/);
  });
});
