import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Agenda } from "./Agenda.js";

const intervalo = 30_000;

const catalogo = { dias: ["2026-12-01"], servicos: [], equipe: [] };

const agendamento = (id: string, atendido: string) => ({
  id,
  inicio: "2026-12-01T17:30:00.000Z",
  fim: "2026-12-01T18:15:00.000Z",
  fuso: "America/Sao_Paulo",
  precoCentavos: 5000,
  servico: "Corte",
  profissional: "Rafael",
  atendido,
  responsavel: atendido,
  telefone: "11999990000",
  situacao: "agendado",
  mudancas: ["cancelado"],
});

const pedro = agendamento("00000000-0000-4000-8000-000000000001", "Pedro");
const ana = agendamento("00000000-0000-4000-8000-000000000002", "Ana");

// A rede e a fronteira do frontend: so o fetch e substituido, e cada consulta da agenda
// recebe a proxima resposta da fila (a ultima se repete). Uma resposta `null` e uma falha.
function simularAgenda(respostas: ({ agendamentos: object[] } | null)[]) {
  let consultas = 0;
  vi.stubGlobal("fetch", async (url: string) => {
    if (url === "/api/catalogo") return Response.json(catalogo);
    if (!url.startsWith("/api/agendamentos")) return Response.json({});
    const resposta = respostas[Math.min(consultas++, respostas.length - 1)];
    if (!resposta) return new Response("indisponivel", { status: 503 });
    return Response.json({ data: "2026-12-01", ...resposta });
  });
  return () => consultas;
}

let visibilidade = "visible";
const mudarVisibilidade = (estado: string) => {
  visibilidade = estado;
  document.dispatchEvent(new Event("visibilitychange"));
};

const passar = (ms: number) => vi.advanceTimersByTimeAsync(ms);
const clicar = (nome: string) => fireEvent.click(screen.getByRole("button", { name: nome }));

beforeEach(() => {
  visibilidade = "visible";
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    get: () => visibilidade,
  });
  // So os relogios de repeticao: o resto (waitFor, findBy) segue em tempo real.
  vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("agenda que se atualiza sozinha (#242)", () => {
  it("consulta de novo a cada intervalo e mostra o que outra pessoa agendou", async () => {
    const consultas = simularAgenda([{ agendamentos: [pedro] }, { agendamentos: [pedro, ana] }]);
    render(<Agenda />);
    await screen.findByText(/Pedro/);
    expect(screen.queryByText(/Ana/)).toBeNull();

    await passar(intervalo);

    expect(await screen.findByText(/Ana/)).toBeTruthy();
    expect(consultas()).toBe(2);
  });

  it("mostra que outra pessoa cancelou", async () => {
    simularAgenda([{ agendamentos: [pedro] }, { agendamentos: [{ ...pedro, situacao: "cancelado" }] }]);
    render(<Agenda />);
    await screen.findByText(/Pedro/);

    await passar(intervalo);

    await vi.waitFor(() => expect(document.body.textContent).toMatch(/Cancelado/));
  });

  it("consulta na hora quando a aba volta a ficar visivel", async () => {
    const consultas = simularAgenda([{ agendamentos: [pedro] }, { agendamentos: [pedro, ana] }]);
    render(<Agenda />);
    await screen.findByText(/Pedro/);

    mudarVisibilidade("hidden");
    mudarVisibilidade("visible");

    expect(await screen.findByText(/Ana/)).toBeTruthy();
    expect(consultas()).toBe(2);
  });

  it("nao consulta com a aba em segundo plano", async () => {
    const consultas = simularAgenda([{ agendamentos: [pedro] }, { agendamentos: [pedro, ana] }]);
    render(<Agenda />);
    await screen.findByText(/Pedro/);

    mudarVisibilidade("hidden");
    await passar(intervalo * 3);

    expect(consultas()).toBe(1);
    expect(screen.queryByText(/Ana/)).toBeNull();
  });

  it("mantem o cancelamento aguardando confirmacao", async () => {
    simularAgenda([{ agendamentos: [pedro] }, { agendamentos: [pedro, ana] }]);
    render(<Agenda />);
    await screen.findByText(/Pedro/);
    clicar("Cancelar");

    await passar(intervalo);
    await screen.findByText(/Ana/);

    expect(screen.getByText("Cancelar este agendamento?")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Confirmar cancelamento" })).toBeTruthy();
  });

  it("mantem o formulario de novo agendamento aberto e preenchido", async () => {
    simularAgenda([{ agendamentos: [pedro] }, { agendamentos: [pedro, ana] }]);
    render(<Agenda />);
    await screen.findByText(/Pedro/);
    clicar("Novo agendamento");
    fireEvent.change(screen.getByLabelText("Nome completo"), { target: { value: "Carla" } });

    await passar(intervalo);
    await screen.findByText(/Ana/);

    expect((screen.getByLabelText("Nome completo") as HTMLInputElement).value).toBe("Carla");
  });

  it("mantem a lista na tela quando a consulta falha e tenta de novo no intervalo seguinte", async () => {
    const consultas = simularAgenda([
      { agendamentos: [pedro] },
      null,
      { agendamentos: [pedro, ana] },
    ]);
    render(<Agenda />);
    await screen.findByText(/Pedro/);

    await passar(intervalo);
    await vi.waitFor(() => expect(consultas()).toBe(2));
    expect(screen.getByText(/Pedro/)).toBeTruthy();
    expect(document.querySelector("p.erro")?.textContent).toBe("");

    await passar(intervalo);
    expect(await screen.findByText(/Ana/)).toBeTruthy();
    expect(consultas()).toBe(3);
  });

  it("para de consultar quando a Agenda sai da tela", async () => {
    const consultas = simularAgenda([{ agendamentos: [pedro] }]);
    const { unmount } = render(<Agenda />);
    await screen.findByText(/Pedro/);

    unmount();
    await passar(intervalo * 2);

    expect(consultas()).toBe(1);
  });
});
