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
function apiResponde(
  linhas: object[] = [{ profissional: "Rafael", ...soma }],
  dias: object[] = [
    { dia: "2026-12-01", valorCentavos: 4000, atendimentos: 2 },
    { dia: "2026-12-02", valorCentavos: 0, atendimentos: 0 },
    { dia: "2026-12-03", valorCentavos: 6000, atendimentos: 3 },
  ],
) {
  const pedidos: string[] = [];
  vi.stubGlobal("fetch", async (url: string) => {
    pedidos.push(url);
    return Response.json({ de: "2026-12-01", ate: "2026-12-31", linhas, total: soma, dias });
  });
  return pedidos;
}

const texto = (e: Element) => e.textContent!.replace(/\s/g, " ");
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
    mudar("De", "01/11/2026");
    expect(pedidos).toHaveLength(2);
    mudar("Até", "10/11/2026");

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

describe("grafico de barras do dashboard (RD-028)", () => {
  const dois = [
    { profissional: "Marcos Andrade", ...soma, valorCentavos: 20000 },
    { profissional: "Rafael Souza", ...soma, valorCentavos: 10000 },
  ];

  it("o dono ve uma barra por barbeiro, com o valor dos servicos", async () => {
    apiResponde(dois);
    render(<Dashboard />);

    const figura = await screen.findByRole("img", { name: "Valor dos serviços por barbeiro" });
    expect(texto(figura)).toContain("Marcos Andrade: R$ 200,00");
    expect(texto(figura)).toContain("Rafael Souza: R$ 100,00");
    expect(figura.querySelectorAll("rect")).toHaveLength(2);
  });

  it("o barbeiro ve uma barra por dia do periodo", async () => {
    apiResponde();
    render(<Dashboard individual />);

    const figura = await screen.findByRole("img", { name: "Valor dos serviços por dia" });
    expect(figura.querySelectorAll("rect")).toHaveLength(3);
    expect(texto(figura)).toContain("01/12/2026: 2 serviços, R$ 40,00");
    expect(texto(figura)).toContain("03/12/2026: 3 serviços, R$ 60,00");
  });

  it("o barbeiro ve, sobre a barra de cada dia, o numero de servicos do dia (#284)", async () => {
    apiResponde();
    render(<Dashboard individual />);

    const figura = await screen.findByRole("img", { name: "Valor dos serviços por dia" });
    const sobre = Array.from(figura.querySelectorAll("text.valor")).map((t) => t.textContent);
    expect(sobre).toEqual(["2", "0", "3"]);
    expect(texto(figura)).toContain("01/12/2026: 2 serviços, R$ 40,00");
    expect(texto(figura)).toContain("02/12/2026: 0 serviços, R$ 0,00");
  });

  it("sem atendimentos no periodo nao ha grafico", async () => {
    apiResponde([], []);
    render(<Dashboard />);

    await screen.findByText("Nenhum atendimento concluído no período.");
    expect(screen.queryByRole("img")).toBeNull();
  });
});
