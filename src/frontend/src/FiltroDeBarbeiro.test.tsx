import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AgendaDoDia } from "./AgendaDoDia.js";
import { Historico } from "./Historico.js";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const agendamento = (id: string, atendido: string, profissional: string) => ({
  id,
  inicio: "2026-12-07T12:00:00.000Z",
  fim: "2026-12-07T12:45:00.000Z",
  fuso: "America/Sao_Paulo",
  precoCentavos: 5500,
  servico: "Corte masculino",
  profissional,
  atendido,
  responsavel: atendido,
  telefone: "11970000000",
  situacao: "concluido",
  mudancas: [],
});
const lista = [
  agendamento("1", "Isabela Pacheco", "Rafael Souza"),
  agendamento("2", "Ivan Teixeira", "Diego Martins"),
  agendamento("3", "Kleber Correia", "Rafael Souza"),
];
const barbeiros = ["Diego Martins", "Rafael Souza"];

function simularApi() {
  vi.stubGlobal("fetch", async (url: string) =>
    url.startsWith("/api/historico")
      ? Response.json({
          cadastro: { nome: "Carlos" },
          agendamentos: lista.map((a) => ({ ...a, dependente: null })),
        })
      : Response.json({ data: "2026-12-07", agendamentos: lista }),
  );
}
const escolher = (barbeiro: string) =>
  fireEvent.change(screen.getByLabelText("Barbeiro"), { target: { value: barbeiro } });

describe("filtro por barbeiro", () => {
  it("na agenda, mostra so os atendimentos do barbeiro escolhido e volta com Todos", async () => {
    simularApi();
    render(<AgendaDoDia versao={0} aoAlterar={() => {}} barbeiros={barbeiros} />);
    await screen.findByText(/Isabela Pacheco/);
    expect(screen.getAllByRole("listitem")).toHaveLength(3);

    escolher("Diego Martins");
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    expect(screen.getByText(/Ivan Teixeira/)).toBeTruthy();

    escolher("");
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
  });

  it("na agenda, avisa quando o barbeiro nao tem atendimento no dia", async () => {
    simularApi();
    render(<AgendaDoDia versao={0} aoAlterar={() => {}} barbeiros={["Rafael Souza", "Thiago Lima"]} />);
    await screen.findByText(/Isabela Pacheco/);

    escolher("Thiago Lima");

    expect(screen.getByText("Nenhum agendamento deste barbeiro neste dia.")).toBeTruthy();
  });

  it("nao aparece para o barbeiro (sem lista) nem com um barbeiro so", async () => {
    simularApi();
    const { rerender } = render(<AgendaDoDia versao={0} aoAlterar={() => {}} />);
    await screen.findByText(/Isabela Pacheco/);
    expect(screen.queryByLabelText("Barbeiro")).toBeNull();

    rerender(<AgendaDoDia versao={0} aoAlterar={() => {}} barbeiros={["Rafael Souza"]} />);
    expect(screen.queryByLabelText("Barbeiro")).toBeNull();
  });

  it("no historico, mostra so os atendimentos do barbeiro escolhido", async () => {
    simularApi();
    render(<Historico barbeiros={barbeiros} />);
    fireEvent.change(screen.getByLabelText("Telefone do histórico"), { target: { value: "11970000000" } });
    fireEvent.click(screen.getByRole("button", { name: "Consultar" }));
    await screen.findByText("Histórico de Carlos");
    expect(screen.getAllByRole("listitem")).toHaveLength(3);

    escolher("Rafael Souza");

    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });
});
