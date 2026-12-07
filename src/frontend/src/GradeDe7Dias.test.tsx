import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ProximosDias } from "./ProximosDias.js";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const marcado = (id: string, atendido: string, inicio: string, fim: string) => ({
  id,
  inicio,
  fim,
  fuso: "America/Sao_Paulo",
  servico: "Corte",
  atendido,
  responsavel: null,
  telefone: "11999990000",
  peloPlano: false,
  naoPago: false,
});
const soma = {
  atendimentos: 0,
  valorCentavos: 0,
  comissaoAvulsoCentavos: 0,
  comissaoPlanoCentavos: 0,
  comissaoCentavos: 0,
};

function montar(dias: object[]) {
  vi.stubGlobal("fetch", async (url: string) =>
    url.startsWith("/api/desempenho")
      ? Response.json({ de: "2026-12-01", ate: "2026-12-31", linhas: [], total: soma, dias: [] })
      : Response.json({ dias }),
  );
  render(<ProximosDias />);
}
const semana = [
  { data: "2026-12-01", agendamentos: [marcado("1", "Pedro", "2026-12-01T12:00:00.000Z", "2026-12-01T12:45:00.000Z")] },
  { data: "2026-12-02", agendamentos: [] },
  { data: "2026-12-03", agendamentos: [marcado("2", "Andre", "2026-12-03T13:00:00.000Z", "2026-12-03T13:30:00.000Z")] },
];
const visao = (nome: "Lista" | "Grade") => fireEvent.click(screen.getByRole("radio", { name: nome }));
const grade = () => screen.getByRole("group", { name: "Grade dos próximos 7 dias" });

describe("grade dos proximos 7 dias do barbeiro (RD-028)", () => {
  it("abre em Lista, e a Grade troca a lista pelas colunas e volta", async () => {
    montar(semana);
    await screen.findAllByRole("listitem");
    expect((screen.getByRole("radio", { name: "Lista" }) as HTMLInputElement).checked).toBe(true);

    visao("Grade");
    expect(grade()).toBeTruthy();
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);

    visao("Lista");
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });

  it("tem uma coluna por dia, com os agendamentos nos horarios e altura da duracao", async () => {
    montar(semana);
    await screen.findAllByRole("listitem");
    visao("Grade");

    expect(within(grade()).getAllByRole("columnheader").map((c) => c.textContent)).toEqual([
      "ter. 01/12",
      "qua. 02/12",
      "qui. 03/12",
    ]);
    const pedro = screen.getByRole("button", { name: /Pedro/ });
    const andre = screen.getByRole("button", { name: /Andre/ });
    expect(pedro.closest("[data-coluna]")!.getAttribute("data-coluna")).toBe("2026-12-01");
    expect(andre.closest("[data-coluna]")!.getAttribute("data-coluna")).toBe("2026-12-03");
    expect(parseFloat(pedro.style.height)).toBeCloseTo(parseFloat(andre.style.height) * 1.5, 5);
    expect(parseFloat(andre.style.top)).toBeGreaterThan(parseFloat(pedro.style.top));
  });

  it("acionar um agendamento mostra o cartao dele", async () => {
    montar(semana);
    await screen.findAllByRole("listitem");
    visao("Grade");

    fireEvent.click(screen.getByRole("button", { name: /Andre/ }));

    const painel = screen.getByRole("dialog", { name: "Agendamento selecionado" });
    expect(within(painel).getByText(/Andre/)).toBeTruthy();
    fireEvent.click(within(painel).getByRole("button", { name: "Fechar" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("sem agendamentos na semana, avisa e nao desenha a grade", async () => {
    montar([{ data: "2026-12-01", agendamentos: [] }]);
    await screen.findByText("Nenhum agendamento");
    visao("Grade");

    expect(screen.queryByRole("group", { name: "Grade dos próximos 7 dias" })).toBeNull();
    expect(screen.getByText("Nenhum agendamento nos próximos 7 dias.")).toBeTruthy();
  });
});
