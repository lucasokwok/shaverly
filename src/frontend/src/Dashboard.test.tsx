import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Dashboard } from "./Dashboard.js";

const soma = {
  atendimentos: 2,
  valorCentavos: 10000,
  comissaoAvulsoCentavos: 2000,
  comissaoPlanoCentavos: 1000,
  comissaoCentavos: 3000,
};

// A rede e a fronteira do frontend, por isso apenas o fetch e substituido.
function apiResponde(linhas: object[] = [{ profissional: "Rafael", ...soma }]) {
  const pedidos: string[] = [];
  vi.stubGlobal("fetch", async (url: string) => {
    pedidos.push(url);
    return Response.json({ de: "2026-12-01", ate: "2026-12-31", linhas, total: soma });
  });
  return pedidos;
}

const linhas = () => screen.getAllByRole("row").map((r) => r.textContent!.replace(/\s+/g, " "));
const mudar = (rotulo: string, valor: string) =>
  fireEvent.change(screen.getByLabelText(rotulo), { target: { value: valor } });

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("dashboard (RD-024)", () => {
  it("abre no mes atual, com uma linha por profissional e o total", async () => {
    const pedidos = apiResponde();
    render(<Dashboard />);

    expect(await screen.findByText("De 01/12/2026 a 31/12/2026")).toBeTruthy();
    expect(linhas()).toEqual([
      "ProfissionalAtendimentosValor dos serviçosComissão dos avulsosComissão pelo planoComissão total",
      "Rafael2R$ 100,00R$ 20,00R$ 10,00R$ 30,00",
      "Total2R$ 100,00R$ 20,00R$ 10,00R$ 30,00",
    ]);
    expect(pedidos).toEqual(["/api/desempenho?periodo=mes"]);
  });

  const indicadores = () =>
    screen.getAllByRole("term").map((t) =>
      `${t.textContent}: ${t.nextElementSibling!.textContent}`.replace(/\s+/g, " "),
    );

  it("mostra os totais em indicadores, e ao barbeiro somente eles", async () => {
    apiResponde();
    render(<Dashboard individual />);
    await screen.findByText("De 01/12/2026 a 31/12/2026");

    expect(indicadores()).toEqual([
      "Comissão total: R$ 30,00",
      "Atendimentos: 2",
      "Valor dos serviços: R$ 100,00",
      "Comissão dos avulsos: R$ 20,00",
      "Comissão pelo plano: R$ 10,00",
    ]);
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("oferece os periodos com o mes atual primeiro", async () => {
    apiResponde();
    render(<Dashboard />);

    const periodo = screen.getByLabelText("Período") as HTMLSelectElement;

    expect(Array.from(periodo.options).map((o) => o.text)).toEqual([
      "Mês atual",
      "Últimos 7 dias",
      "Últimos 15 dias",
      "Últimos 30 dias",
      "Entre datas",
    ]);
  });

  it("consulta o periodo escolhido, e entre datas somente com as duas", async () => {
    const pedidos = apiResponde();
    render(<Dashboard />);
    await screen.findByRole("table");

    mudar("Período", "15");
    await vi.waitFor(() => expect(pedidos).toContain("/api/desempenho?periodo=15"));
    mudar("Período", "entre");
    mudar("De", "2026-11-01");
    expect(pedidos).toHaveLength(2);
    mudar("Até", "2026-11-10");

    await vi.waitFor(() =>
      expect(pedidos[2]).toBe("/api/desempenho?periodo=entre&de=2026-11-01&ate=2026-11-10"),
    );
  });

  it("avisa o periodo sem atendimentos", async () => {
    apiResponde([]);
    render(<Dashboard />);

    expect(await screen.findByText("Nenhum atendimento concluído no período.")).toBeTruthy();
    expect(screen.queryByRole("table")).toBeNull();
  });
});
