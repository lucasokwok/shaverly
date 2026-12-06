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
  const criados: (typeof corte)[] = [];
  const enviados: unknown[] = [];
  vi.stubGlobal("fetch", async (url: string, opcoes?: RequestInit) => {
    if (!opcoes?.method) {
      return Response.json({ servicos: [atual, ...criados], profissionais });
    }
    const corpo = JSON.parse(String(opcoes.body)) as { dados?: object };
    enviados.push({ url, corpo });
    if (recusa) return Response.json({ erro: recusa }, { status: 422 });
    if (opcoes.method === "POST") {
      criados.push({ ...corte, ...corpo, id: "sobrancelha", profissionais: [] });
      return Response.json({ id: "sobrancelha" }, { status: 201 });
    }
    const { dados, ...resto } = corpo;
    atual = { ...atual, ...resto, ...dados };
    return new Response(null, { status: 204 });
  });
  return enviados;
}

const doCorte = async () =>
  within(await screen.findByRole("form", { name: /Corte · 45 min/ }));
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
        corpo: {
          comissaoAvulso: 40,
          comissaoPlano: 20,
          profissionais: ["rafael", "marcos"],
          dados: { nome: "Corte", duracaoMinutos: 45, precoCentavos: 5000 },
        },
      },
    ]);
  });

  it("resume os servicos numa tabela, que acompanha o que foi salvo", async () => {
    apiResponde();
    render(<Servicos aoMudar={() => {}} />);
    const linha = () =>
      Array.from((screen.getAllByRole("row")[1] as HTMLTableRowElement).cells, (c) =>
        c.textContent!.replace(/\s+/g, " "),
      );
    const grupo = await doCorte();
    expect(linha().slice(0, 3)).toEqual(["Corte", "45 min", "R$ 50,00"]);
    expect(linha()[5]).toBe("Rafael");

    fireEvent.click(grupo.getByLabelText("Rafael"));
    fireEvent.change(grupo.getByLabelText("Avulso (%)"), { target: { value: "40" } });
    fireEvent.click(grupo.getByRole("button", { name: "Salvar" }));

    await vi.waitFor(() => expect(linha()[5]).toBe("—"));
    expect(linha()[3]).toBe("40");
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

describe("criar e editar servicos (RD-024)", () => {
  const preencher = (grupo: Awaited<ReturnType<typeof doCorte>>, rotulo: string, valor: string) =>
    fireEvent.change(grupo.getByLabelText(rotulo), { target: { value: valor } });
  const novo = async () => within(await screen.findByRole("form", { name: "Novo serviço" }));

  it("edita nome, duracao e preco no quadro do servico", async () => {
    const enviados = apiResponde();
    const aoMudar = vi.fn();
    render(<Servicos aoMudar={aoMudar} />);
    const grupo = await doCorte();

    preencher(grupo, "Nome", "Corte social");
    preencher(grupo, "Duração (min)", "50");
    preencher(grupo, "Preço (R$)", "60.10");
    fireEvent.click(grupo.getByRole("button", { name: "Salvar" }));

    expect(await screen.findByRole("form", { name: /Corte social · 50 min · R\$\s60,10/ })).toBeTruthy();
    expect(screen.getByText("Salvo.")).toBeTruthy();
    expect(aoMudar).toHaveBeenCalledTimes(1);
    expect(enviados).toMatchObject([
      { corpo: { dados: { nome: "Corte social", duracaoMinutos: 50, precoCentavos: 6010 } } },
    ]);
  });

  it("cria um servico, limpa o formulario e o mostra na lista", async () => {
    const enviados = apiResponde();
    const aoMudar = vi.fn();
    render(<Servicos aoMudar={aoMudar} />);
    const grupo = await novo();

    preencher(grupo, "Nome", "Sobrancelha");
    preencher(grupo, "Duração (min)", "15");
    preencher(grupo, "Preço (R$)", "20");
    fireEvent.click(grupo.getByRole("button", { name: "Criar serviço" }));

    expect(await screen.findByRole("form", { name: /Sobrancelha · 15 min/ })).toBeTruthy();
    expect((grupo.getByLabelText("Nome") as HTMLInputElement).value).toBe("");
    expect(aoMudar).toHaveBeenCalledTimes(1);
    expect(enviados).toEqual([
      { url: "/api/servicos", corpo: { nome: "Sobrancelha", duracaoMinutos: 15, precoCentavos: 2000 } },
    ]);
  });

  it("mostra a recusa do nome repetido e mantem o que foi digitado", async () => {
    apiResponde("nome-repetido");
    render(<Servicos aoMudar={() => {}} />);
    const grupo = await novo();

    preencher(grupo, "Nome", "corte");
    preencher(grupo, "Duração (min)", "15");
    preencher(grupo, "Preço (R$)", "20");
    fireEvent.click(grupo.getByRole("button", { name: "Criar serviço" }));

    expect(await screen.findByText("Já existe um serviço com este nome.")).toBeTruthy();
    expect((grupo.getByLabelText("Nome") as HTMLInputElement).value).toBe("corte");
  });
});
