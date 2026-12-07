import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AgendaDoDia } from "./AgendaDoDia.js";
import { rotuloDaMudanca } from "./textos.js";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

// 12:00Z e 09:00 em Sao Paulo.
const agendamento = (id: string, atendido: string, profissional: string, inicio: string, fim: string) => ({
  id,
  inicio: `2026-12-07T${inicio}:00.000Z`,
  fim: `2026-12-07T${fim}:00.000Z`,
  fuso: "America/Sao_Paulo",
  precoCentavos: 5500,
  servico: "Corte masculino",
  profissional,
  atendido,
  responsavel: null,
  telefone: "11970000000",
  situacao: "agendado",
  mudancas: ["concluido", "cancelado"],
});
const lista = [
  agendamento("1", "Isabela Pacheco", "Rafael Souza", "12:00", "12:45"),
  agendamento("2", "Ivan Teixeira", "Diego Martins", "12:00", "12:30"),
  agendamento("3", "Kleber Correia", "Rafael Souza", "13:30", "14:00"),
];
const barbeiros = ["Diego Martins", "Rafael Souza", "Thiago Alves"];

function montar(prop: string[] | null = barbeiros) {
  vi.stubGlobal("fetch", async () => Response.json({ data: "2026-12-07", agendamentos: lista }));
  render(<AgendaDoDia versao={0} aoAlterar={() => {}} barbeiros={prop ?? undefined} />);
}
const visao = (nome: "Lista" | "Grade") => fireEvent.click(screen.getByRole("radio", { name: nome }));
const grade = () => screen.getByRole("group", { name: "Grade da agenda" });

describe("alternador Lista | Grade da agenda (RD-028)", () => {
  it("abre em Lista, e a Grade troca a lista pelas colunas e volta", async () => {
    montar();
    await screen.findByText(/Isabela Pacheco/);
    expect((screen.getByRole("radio", { name: "Lista" }) as HTMLInputElement).checked).toBe(true);
    expect(screen.queryByRole("group", { name: "Grade da agenda" })).toBeNull();

    visao("Grade");
    expect(grade()).toBeTruthy();
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);

    visao("Lista");
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
  });

  it("o barbeiro, que nao recebe a lista de barbeiros, nao tem o alternador", async () => {
    montar(null);
    await screen.findByText(/Isabela Pacheco/);

    expect(screen.queryByRole("radio", { name: "Grade" })).toBeNull();
  });
});

describe("grade do dia (RD-028)", () => {
  it("tem uma coluna por barbeiro, mesmo sem atendimento, e as horas de 30 em 30 minutos", async () => {
    montar();
    await screen.findByText(/Isabela Pacheco/);
    visao("Grade");

    const colunas = within(grade()).getAllByRole("columnheader").map((c) => c.textContent);
    expect(colunas).toEqual(["Diego Martins", "Rafael Souza", "Thiago Alves"]);
    const horas = within(grade()).getAllByRole("rowheader").map((c) => c.textContent);
    expect(horas).toEqual(["09:00", "09:30", "10:00", "10:30"]);
  });

  it("poe cada agendamento na coluna do barbeiro, com altura proporcional a duracao", async () => {
    montar();
    await screen.findByText(/Isabela Pacheco/);
    visao("Grade");

    const rafael = screen.getByRole("button", { name: /Isabela Pacheco/ });
    const diego = screen.getByRole("button", { name: /Ivan Teixeira/ });
    const altura = (e: HTMLElement) => parseFloat(e.style.height);
    expect(altura(rafael)).toBeCloseTo(altura(diego) * 1.5, 5);
    expect(rafael.closest("[data-coluna]")!.getAttribute("data-coluna")).toBe("Rafael Souza");
    expect(diego.closest("[data-coluna]")!.getAttribute("data-coluna")).toBe("Diego Martins");
    expect(rafael.style.top).toBe(diego.style.top);
    expect(parseFloat(screen.getByRole("button", { name: /Kleber Correia/ }).style.top)).toBeGreaterThan(
      parseFloat(rafael.style.top),
    );
  });

  it("com o filtro por barbeiro, so a coluna dele aparece", async () => {
    montar();
    await screen.findByText(/Isabela Pacheco/);
    visao("Grade");

    fireEvent.change(screen.getByLabelText("Barbeiro"), { target: { value: "Diego Martins" } });

    expect(within(grade()).getAllByRole("columnheader").map((c) => c.textContent)).toEqual(["Diego Martins"]);
    expect(screen.queryByRole("button", { name: /Isabela Pacheco/ })).toBeNull();
  });

  it("ao acionar um agendamento, abre o cartao num painel com as mudancas de situacao, e Fechar o tira", async () => {
    montar();
    await screen.findByText(/Isabela Pacheco/);
    visao("Grade");

    fireEvent.click(screen.getByRole("button", { name: /Ivan Teixeira/ }));

    const painel = screen.getByRole("dialog", { name: "Agendamento selecionado" });
    // A classe "painel" e o contêiner do layout da tela logada; reusa-la quebrou a tela (#286).
    expect(painel.className).toBe("painel-do-agendamento");
    expect(within(painel).getByText(/Ivan Teixeira/)).toBeTruthy();
    expect(within(painel).getByRole("button", { name: rotuloDaMudanca("agendado", "concluido") })).toBeTruthy();
    expect(within(painel).getByRole("button", { name: rotuloDaMudanca("agendado", "cancelado") })).toBeTruthy();

    fireEvent.click(within(painel).getByRole("button", { name: "Fechar" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("sem nada selecionado, nao ha cartao em lista abaixo da grade", async () => {
    montar();
    await screen.findByText(/Isabela Pacheco/);
    visao("Grade");

    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("sem agendamentos no dia, nao desenha a grade", async () => {
    vi.stubGlobal("fetch", async () => Response.json({ data: "2026-12-07", agendamentos: [] }));
    render(<AgendaDoDia versao={0} aoAlterar={() => {}} barbeiros={barbeiros} />);
    await screen.findByText("Nenhum agendamento neste dia.");
    visao("Grade");

    expect(screen.queryByRole("group", { name: "Grade da agenda" })).toBeNull();
    expect(screen.getByText("Nenhum agendamento neste dia.")).toBeTruthy();
  });
});
