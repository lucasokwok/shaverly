import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Servicos } from "./Servicos.js";

const corte = {
  id: "corte",
  nome: "Corte",
  duracaoMinutos: 45,
  precoCentavos: 5000,
  comissaoAvulso: 0,
  comissaoPlano: 0,
  profissionais: ["rafael"],
};
const profissionais = [
  { id: "marcos", nome: "Marcos" },
  { id: "rafael", nome: "Rafael" },
];

// A rede e a fronteira do frontend, por isso apenas o fetch e substituido.
function apiResponde(recusa = "") {
  let atual = corte;
  const enviados: unknown[] = [];
  vi.stubGlobal("fetch", async (url: string, opcoes?: RequestInit) => {
    if (opcoes?.method !== "PUT") return Response.json({ servicos: [atual], profissionais });
    const corpo = JSON.parse(String(opcoes.body)) as object;
    enviados.push({ url, corpo });
    if (recusa) return Response.json({ erro: recusa }, { status: 422 });
    atual = { ...atual, ...corpo };
    return new Response(null, { status: 204 });
  });
  return enviados;
}

const doCorte = async () =>
  within(await screen.findByRole("group", { name: /Corte · 45 min/ }));
const marcado = (el: HTMLElement) => (el as HTMLInputElement).checked;

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("servicos do dono (RD-024)", () => {
  it("mostra as comissoes e quem realiza, e grava as mudancas", async () => {
    const enviados = apiResponde();
    const aoMudar = vi.fn();
    render(<Servicos aoMudar={aoMudar} />);
    const grupo = await doCorte();
    expect(marcado(grupo.getByLabelText("Rafael"))).toBe(true);
    expect(marcado(grupo.getByLabelText("Marcos"))).toBe(false);

    fireEvent.change(grupo.getByLabelText("Avulso (%)"), { target: { value: "40" } });
    fireEvent.change(grupo.getByLabelText("Pelo plano (%)"), { target: { value: "20" } });
    fireEvent.click(grupo.getByLabelText("Marcos"));
    fireEvent.click(grupo.getByRole("button", { name: "Salvar" }));

    expect(await screen.findByText("Salvo.")).toBeTruthy();
    expect(aoMudar).toHaveBeenCalledTimes(1);
    expect(enviados).toEqual([
      {
        url: "/api/servicos/corte",
        corpo: { comissaoAvulso: 40, comissaoPlano: 20, profissionais: ["rafael", "marcos"] },
      },
    ]);
  });

  it("avisa que o servico sem barbeiro nao aparece para agendar", async () => {
    apiResponde();
    render(<Servicos aoMudar={() => {}} />);
    const grupo = await doCorte();

    fireEvent.click(grupo.getByLabelText("Rafael"));

    expect(grupo.getByText("Sem barbeiro, este serviço não aparece para agendar.")).toBeTruthy();
  });

  it("mostra o motivo da recusa", async () => {
    apiResponde("comissao-invalida");
    render(<Servicos aoMudar={() => {}} />);
    const grupo = await doCorte();

    fireEvent.click(grupo.getByRole("button", { name: "Salvar" }));

    expect(await screen.findByText("A comissão deve ser um número inteiro de 0 a 100.")).toBeTruthy();
  });
});
