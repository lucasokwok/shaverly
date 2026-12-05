import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SemPreferencia } from "./SemPreferencia.js";

// A rede e a fronteira do frontend, por isso apenas o fetch e substituido.
function apiResponde() {
  let criterio = "menos-atendimentos";
  const enviados: unknown[] = [];
  vi.stubGlobal("fetch", async (_url: string, opcoes?: RequestInit) => {
    if (opcoes?.method !== "PUT") return Response.json({ criterio });
    const corpo = JSON.parse(String(opcoes.body)) as { criterio: string };
    enviados.push(corpo);
    criterio = corpo.criterio;
    return new Response(null, { status: 204 });
  });
  return enviados;
}

const marcado = (rotulo: string) => (screen.getByLabelText(rotulo) as HTMLInputElement).checked;

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("criterio do sem preferencia (RF-028)", () => {
  it("mostra o criterio atual e grava a troca", async () => {
    const enviados = apiResponde();
    render(<SemPreferencia />);
    await screen.findByLabelText("Quem tem menos atendimentos no mês");
    expect(marcado("Quem tem menos atendimentos no mês")).toBe(true);

    fireEvent.click(screen.getByLabelText("Aleatoriamente"));
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

    expect(await screen.findByText("Salvo.")).toBeTruthy();
    expect(marcado("Aleatoriamente")).toBe(true);
    expect(enviados).toEqual([{ criterio: "aleatorio" }]);
  });
});
