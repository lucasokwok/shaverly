import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Planos } from "./Planos.js";

const servicos = [
  { id: "corte", nome: "Corte", duracaoMinutos: 45, precoCentavos: 5000, profissionais: [] },
  { id: "barba", nome: "Barba", duracaoMinutos: 30, precoCentavos: 3500, profissionais: [] },
];
const familia = {
  id: "p1",
  nome: "Família",
  descricao: "Para a casa toda",
  precoCentavos: 15000,
  servicos: [{ servicoId: "corte", nome: "Corte", cotaTitular: 3, cotaDependentes: 2 }],
};

// A rede e a fronteira do frontend, por isso apenas o fetch e substituido.
function apiResponde({ planos = [] as object[], recusa = "" } = {}) {
  const enviados: unknown[] = [];
  vi.stubGlobal("fetch", async (_url: string, opcoes?: RequestInit) => {
    if (opcoes?.method === "POST") {
      if (recusa) return Response.json({ erro: recusa }, { status: 422 });
      enviados.push(JSON.parse(String(opcoes.body)));
      return Response.json({ id: "p1" }, { status: 201 });
    }
    return Response.json({ planos: enviados.length ? [familia] : planos });
  });
  return enviados;
}

const preencher = (rotulo: string, valor: string) =>
  fireEvent.change(screen.getByLabelText(rotulo), { target: { value: valor } });
const abrir = () => fireEvent.click(screen.getByRole("button", { name: "Novo plano" }));
const criar = () => fireEvent.click(screen.getByRole("button", { name: "Criar plano" }));
const texto = () => document.body.textContent!.replace(/\s+/g, " ");

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("planos do dono (RF-078, RF-079)", () => {
  it("mostra os planos com o preco e as cotas", async () => {
    apiResponde({ planos: [familia] });
    render(<Planos servicos={servicos} />);

    expect(await screen.findByText("Família")).toBeTruthy();
    expect(texto()).toContain("R$ 150,00 por mês");
    expect(texto()).toContain("Corte: 3 do titular, 2 dos dependentes");
    expect(texto()).toContain("Para a casa toda");
  });

  it("cria o plano com o preco em centavos e as cotas, e atualiza a lista", async () => {
    const enviados = apiResponde();
    render(<Planos servicos={servicos} />);
    await screen.findByText("Nenhum plano criado.");

    abrir();
    preencher("Nome do plano", "Família");
    preencher("Preço por mês (R$)", "150.10");
    preencher("Corte: titular", "3");
    preencher("Corte: dependentes", "2");
    criar();

    expect(await screen.findByText("Família")).toBeTruthy();
    expect(enviados).toEqual([
      {
        nome: "Família",
        descricao: "",
        precoCentavos: 15010,
        servicos: [
          { servicoId: "corte", cotaTitular: 3, cotaDependentes: 2 },
          { servicoId: "barba", cotaTitular: 0, cotaDependentes: 0 },
        ],
      },
    ]);
    expect(screen.queryByRole("form", { name: "Novo plano" })).toBeNull();
  });

  it("abre por um botao e fecha sem guardar o digitado", async () => {
    const enviados = apiResponde();
    render(<Planos servicos={servicos} />);
    expect(screen.queryByRole("form", { name: "Novo plano" })).toBeNull();

    abrir();
    preencher("Nome do plano", "Fam");
    fireEvent.click(screen.getByRole("button", { name: "Fechar" }));
    abrir();

    expect(screen.getByLabelText<HTMLInputElement>("Nome do plano").value).toBe("");
    expect(enviados).toEqual([]);
  });

  it("mostra o motivo da recusa e mantem o que foi digitado", async () => {
    apiResponde({ recusa: "plano-sem-servicos" });
    render(<Planos servicos={servicos} />);
    await screen.findByText("Nenhum plano criado.");

    abrir();
    preencher("Nome do plano", "Vazio");
    preencher("Preço por mês (R$)", "10");
    criar();

    expect(await screen.findByText("Inclua ao menos um serviço no plano.")).toBeTruthy();
    expect(screen.getByLabelText<HTMLInputElement>("Nome do plano").value).toBe("Vazio");
  });
});

describe("desativar e reativar planos (RF-078)", () => {
  // O plano muda como o servidor faria.
  function apiMuda(recusa = "") {
    let desativado = false;
    const enviados: string[] = [];
    vi.stubGlobal("fetch", async (url: string, opcoes?: RequestInit) => {
      if (opcoes?.method !== "POST") return Response.json({ planos: [{ ...familia, desativado }] });
      enviados.push(url);
      if (recusa) return Response.json({ erro: recusa }, { status: 404 });
      desativado = url.endsWith("/desativacao");
      return new Response(null, { status: 204 });
    });
    return enviados;
  }
  const clicar = async (nome: string) => fireEvent.click(await screen.findByRole("button", { name: nome }));

  it("desativa e reativa no primeiro clique, marcando o desativado", async () => {
    const enviados = apiMuda();
    render(<Planos servicos={servicos} />);

    await clicar("Desativar");
    await screen.findByRole("button", { name: "Reativar" });
    expect(texto()).toContain("Família R$ 150,00 por mês Desativado");

    await clicar("Reativar");
    await screen.findByRole("button", { name: "Desativar" });
    expect(texto()).not.toContain("Desativado");
    expect(enviados).toEqual(["/api/planos/p1/desativacao", "/api/planos/p1/reativacao"]);
  });

  it("mostra o motivo quando a mudanca e recusada", async () => {
    apiMuda("plano-nao-encontrado");
    render(<Planos servicos={servicos} />);

    await clicar("Desativar");

    expect(await screen.findByRole("alert")).toBeTruthy();
  });
});
