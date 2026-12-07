import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ProximosDias } from "./ProximosDias.js";

const marcado = {
  id: "00000000-0000-4000-8000-000000000099",
  inicio: "2026-12-01T17:30:00.000Z",
  fim: "2026-12-01T18:15:00.000Z",
  fuso: "America/Sao_Paulo",
  servico: "Corte",
  atendido: "Pedro",
  responsavel: "Carlos",
  telefone: "11999990000",
  peloPlano: true,
  naoPago: false,
};

const soma = {
  atendimentos: 2,
  valorCentavos: 10000,
  comissaoAvulsoCentavos: 2000,
  comissaoPlanoCentavos: 1000,
  comissaoCentavos: 3000,
};

// A rede e a fronteira do frontend, por isso apenas o fetch e substituido.
function apiResponde() {
  const pedidos: string[] = [];
  vi.stubGlobal("fetch", async (url: string) => {
    pedidos.push(url);
    if (url.startsWith("/api/desempenho")) {
      return Response.json({ de: "2026-12-01", ate: "2026-12-31", linhas: [], total: soma });
    }
    return Response.json({
      dias: [
        { data: "2026-12-01", agendamentos: [marcado] },
        { data: "2026-12-02", agendamentos: [] },
      ],
    });
  });
  return pedidos;
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("proximos 7 dias do barbeiro (RD-026)", () => {
  it("mostra cada dia, com o horario marcado ou o aviso de vazio, sem botoes", async () => {
    apiResponde();
    render(<ProximosDias />);

    const linha = await screen.findByRole("listitem");
    expect(linha.textContent?.trim()).toBe(
      "14:30 Pedro (dependente de Carlos) Corte · pelo plano · 11999990000",
    );
    expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual([
      "terça-feira, 01/12/2026",
      "quarta-feira, 02/12/2026",
    ]);
    expect(screen.getByText("Nenhum agendamento")).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("mostra a comissao a receber do mes atual", async () => {
    const pedidos = apiResponde();
    render(<ProximosDias />);

    const rotulo = await screen.findByText("Comissão a receber no mês atual");
    expect(rotulo.nextElementSibling!.textContent).toMatch(/^R\$\s30,00$/);
    expect(pedidos).toContain("/api/desempenho?periodo=mes");
  });
});
