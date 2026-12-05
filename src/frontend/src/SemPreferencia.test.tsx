import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SemPreferencia } from "./SemPreferencia.js";

const regra = {
  criterio: "menos-atendimentos",
  priorizarDestaque: false,
  profissionais: [
    { id: "marcos", nome: "Marcos" },
    { id: "rafael", nome: "Rafael" },
  ],
  destaqueId: "rafael",
};

// A rede e a fronteira do frontend, por isso apenas o fetch e substituido.
function apiResponde() {
  let atual: object = regra;
  const enviados: unknown[] = [];
  vi.stubGlobal("fetch", async (_url: string, opcoes?: RequestInit) => {
    if (opcoes?.method !== "PUT") return Response.json(atual);
    const corpo = JSON.parse(String(opcoes.body)) as object;
    enviados.push(corpo);
    atual = { ...atual, ...corpo };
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
  it("avisa depois de gravar o destaque, para a escolha mostrar a estrela (RD-026)", async () => {
    apiResponde();
    const aoMudar = vi.fn();
    render(<SemPreferencia aoMudar={aoMudar} />);

    fireEvent.change(await screen.findByLabelText("Destaque"), { target: { value: "marcos" } });

    expect(await screen.findByText("Destaque salvo.")).toBeTruthy();
    expect(aoMudar).toHaveBeenCalledTimes(1);
  });

  it("mostra o criterio atual e grava a troca", async () => {
    const enviados = apiResponde();
    render(<SemPreferencia />);
    await screen.findByLabelText("Quem tem menos atendimentos no mês");
    expect(marcado("Quem tem menos atendimentos no mês")).toBe(true);

    fireEvent.click(screen.getByLabelText("Aleatoriamente"));
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

    expect(await screen.findByText("Salvo.")).toBeTruthy();
    expect(marcado("Aleatoriamente")).toBe(true);
    expect(enviados).toMatchObject([{ criterio: "aleatorio" }]);
  });

  it("o destaque vale ao ser escolhido na lista, sem salvar o resto (RD-026)", async () => {
    const enviados = apiResponde();
    render(<SemPreferencia />);
    const lista = (await screen.findByLabelText("Destaque")) as HTMLSelectElement;
    expect(lista.value).toBe("rafael");
    expect(Array.from(lista.options).map((o) => o.text)).toEqual(["Nenhum", "Marcos", "Rafael"]);
    fireEvent.click(screen.getByLabelText("Aleatoriamente"));

    fireEvent.change(lista, { target: { value: "marcos" } });
    expect(await screen.findByText("Destaque salvo.")).toBeTruthy();
    fireEvent.change(lista, { target: { value: "" } });
    await vi.waitFor(() => expect(enviados).toHaveLength(2));

    expect(enviados).toEqual([{ destaqueId: "marcos" }, { destaqueId: null }]);
  });

  it("liga a prioridade junto do criterio", async () => {
    const enviados = apiResponde();
    render(<SemPreferencia />);
    await screen.findByLabelText("Destaque");
    expect(marcado("Priorizar o destaque")).toBe(false);

    fireEvent.click(screen.getByLabelText("Priorizar o destaque"));
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

    expect(await screen.findByText("Salvo.")).toBeTruthy();
    expect(enviados).toEqual([{ criterio: "menos-atendimentos", priorizarDestaque: true }]);
  });
});
