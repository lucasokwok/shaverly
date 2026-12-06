import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Agenda } from "./Agenda.js";
import { Financeiro } from "./Financeiro.js";

const resumo = {
  de: "2026-12-01",
  ate: "2026-12-31",
  recebido: { planoCentavos: 25980, avulsoCentavos: 11000 },
  aReceber: { mensalidadesCentavos: 12990, avulsosCentavos: 7000, totalCentavos: 19990 },
  emAtraso: { assinaturas: 2, totalCentavos: 17980 },
  comissaoCentavos: 5000,
  comissaoPorBarbeiro: [
    { profissional: "Bruno", comissaoCentavos: 2000 },
    { profissional: "Rafael", comissaoCentavos: 3000 },
  ],
};

// A rede e a fronteira do frontend, por isso apenas o fetch e substituido.
function apiResponde(resposta: () => Response = () => Response.json(resumo)) {
  const pedidos: string[] = [];
  vi.stubGlobal("fetch", async (url: string) => {
    pedidos.push(url);
    return url.startsWith("/api/financeiro") ? resposta() : Response.json({}, { status: 500 });
  });
  return pedidos;
}

const textos = (elementos: HTMLElement[]) =>
  elementos.map((e) => e.textContent!.replace(/\s+/g, " "));
const mudar = (rotulo: string, valor: string) =>
  fireEvent.change(screen.getByLabelText(rotulo), { target: { value: valor } });

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("financeiro (RD-025)", () => {
  it("abre no mes atual, com os cards, o lembrete e a comissao por barbeiro", async () => {
    const pedidos = apiResponde();
    render(<Financeiro />);

    expect(await screen.findByText("De 01/12/2026 a 31/12/2026")).toBeTruthy();
    expect(textos(screen.getAllByRole("term"))).toEqual([
      "Recebido via plano",
      "Recebido via avulso",
      "A receber",
      "Mensalidades em atraso",
      "Comissão a pagar",
    ]);
    expect(textos(screen.getAllByRole("definition"))).toEqual([
      "R$ 259,80",
      "R$ 110,00",
      "R$ 199,90 (mensalidades: R$ 129,90 · avulsos: R$ 70,00)",
      "R$ 179,80 (assinaturas: 2)",
      "R$ 50,00",
    ]);
    expect(
      screen.getByText("Valor bruto. Taxas do Shaverly e do meio de pagamento não inclusas"),
    ).toBeTruthy();
    expect(textos(screen.getAllByRole("row"))).toEqual([
      "ProfissionalComissão total",
      "BrunoR$ 20,00",
      "RafaelR$ 30,00",
    ]);
    expect(pedidos).toEqual(["/api/financeiro?periodo=mes"]);
  });

  it("consulta o ano atual e outro, somente com o ano completo", async () => {
    const pedidos = apiResponde();
    render(<Financeiro />);

    mudar("Período", "ano");
    await vi.waitFor(() => expect(pedidos.at(-1)).toBe("/api/financeiro?periodo=ano"));
    mudar("Ano", "202");
    expect(pedidos).toHaveLength(2);
    mudar("Ano", "2025");

    await vi.waitFor(() => expect(pedidos.at(-1)).toBe("/api/financeiro?periodo=ano&ano=2025"));
    expect(pedidos).toHaveLength(3);
  });

  it("explica a recusa de mais de 366 dias", async () => {
    apiResponde(() => Response.json({ erro: "periodo-longo" }, { status: 422 }));
    render(<Financeiro />);

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Escolha um período de até 366 dias.",
    );
    expect(screen.queryByRole("term")).toBeNull();
  });

  it("sem comissoes, mostra os cards e nao a tabela", async () => {
    apiResponde(() => Response.json({ ...resumo, comissaoCentavos: 0, comissaoPorBarbeiro: [] }));
    render(<Financeiro />);

    expect(await screen.findAllByRole("term")).toHaveLength(5);
    expect(screen.getByText("Nenhum atendimento concluído no período.")).toBeTruthy();
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("somente o dono ve e consulta", async () => {
    for (const perfil of ["dono", "subconta", "barbeiro"] as const) {
      const pedidos = apiResponde();
      render(<Agenda perfil={perfil} />);
      await vi.waitFor(() => expect(pedidos.length).toBeGreaterThan(0));

      const noMenu = screen.queryByRole("button", { name: "Financeiro" });
      expect(Boolean(noMenu)).toBe(perfil === "dono");
      expect(pedidos.some((p) => p.startsWith("/api/financeiro"))).toBe(perfil === "dono");
      // Os dois periodos da pagina do dono tem rotulos ligados a campos diferentes.
      if (noMenu) {
        fireEvent.click(noMenu);
        const secao = screen.getByRole("region", { name: "Financeiro" });
        expect(within(secao).getByLabelText("Período")).toBeTruthy();
      }
      cleanup();
    }
  });
});
