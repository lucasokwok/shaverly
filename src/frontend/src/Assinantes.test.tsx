import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Assinantes } from "./Assinantes.js";

const assinante = (nome: string, precoCentavos: number, situacao: string, cicloFim: string) => ({
  id: nome,
  nome,
  telefone: "11999990000",
  plano: "Família",
  precoCentavos,
  situacao,
  cicloFim,
});
const assinantes = [
  assinante("Ana", 9000, "cancelada", "2026-12-20T15:00:00.000Z"),
  assinante("Bruno", 12000, "ativa", "2027-01-05T15:00:00.000Z"),
  assinante("Carla", 6000, "em-atraso", "2026-12-03T15:00:00.000Z"),
  assinante("Duda", 6000, "ativa", "2026-12-10T15:00:00.000Z"),
];

// A rede e a fronteira do frontend, por isso apenas o fetch e substituido.
const apiResponde = (lista: object[]) =>
  vi.stubGlobal("fetch", async () => Response.json({ assinantes: lista }));
// Sem o cabecalho.
const linhas = () =>
  (screen.getAllByRole("row").slice(1) as HTMLTableRowElement[]).map((linha) =>
    Array.from(linha.cells, (c) => c.textContent!.replace(/\s+/g, " ")).join(" · "),
  );
const nomes = () => linhas().map((l) => l.split(" ·")[0]);
const ordenarPor = (valor: string) =>
  fireEvent.change(screen.getByLabelText("Ordenar por"), { target: { value: valor } });

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("assinantes do dono (RF-088)", () => {
  it("mostra cada assinante com o preco pago, a situacao e a data", async () => {
    apiResponde(assinantes);
    render(<Assinantes />);
    await screen.findByText("Ana");

    expect(linhas()[0]).toBe(
      "Ana · 11999990000 · Família · R$ 90,00 · Cancelada · saldo até 20/12/2026",
    );
    expect(linhas()[1]).toBe(
      "Bruno · 11999990000 · Família · R$ 120,00 · Ativa · ciclo até 05/01/2027",
    );
  });

  it.each([
    ["nome", ["Ana", "Bruno", "Carla", "Duda"]],
    ["vencimento", ["Carla", "Duda", "Ana", "Bruno"]],
    ["situacao", ["Carla", "Bruno", "Duda", "Ana"]],
    ["plano", ["Carla", "Duda", "Ana", "Bruno"]],
  ])("ordena por %s, com o nome no empate", async (ordem, esperado) => {
    apiResponde(assinantes);
    render(<Assinantes />);
    await screen.findByText("Ana");

    ordenarPor("plano");
    ordenarPor(ordem);

    expect(nomes()).toEqual(esperado);
  });

  it("avisa quando nao ha assinante", async () => {
    apiResponde([]);
    render(<Assinantes />);

    expect(await screen.findByText("Nenhum assinante.")).toBeTruthy();
  });
});
