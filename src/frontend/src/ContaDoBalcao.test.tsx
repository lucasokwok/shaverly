import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Agenda } from "./Agenda.js";
import { ContaDoBalcao } from "./ContaDoBalcao.js";

// A rede e a fronteira do frontend, por isso apenas o fetch e substituido.
function simularApi(existente: string | null, geracao: Response = new Response()) {
  const pedidos: string[] = [];
  vi.stubGlobal("fetch", async (url: string, opcoes?: RequestInit) => {
    pedidos.push(`${opcoes?.method ?? "GET"} ${url}`);
    return opcoes?.method === "POST" ? geracao : Response.json({ email: existente });
  });
  return pedidos;
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("conta do balcao do dono (RD-027)", () => {
  it("oferece gerar a conta quando a barbearia nao tem uma", async () => {
    simularApi(null);
    render(<ContaDoBalcao />);

    expect(await screen.findByRole("button", { name: "Gerar conta do balcão" })).toBeTruthy();
  });

  it("mostra o e-mail e a senha ao gerar, com o aviso de que a senha nao volta", async () => {
    const pedidos = simularApi(
      null,
      Response.json(
        { email: "balcao.navalha@shaverly.com.br", senha: "Ab3dEf7h" },
        { status: 201 },
      ),
    );
    render(<ContaDoBalcao />);

    fireEvent.click(await screen.findByRole("button", { name: "Gerar conta do balcão" }));

    expect(await screen.findByText("balcao.navalha@shaverly.com.br")).toBeTruthy();
    expect(screen.getByText("Ab3dEf7h")).toBeTruthy();
    expect(screen.getByText(/não será mostrada de novo/i)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Gerar conta do balcão" })).toBeNull();
    expect(pedidos).toContain("POST /api/conta-do-balcao");
  });

  it("copia o e-mail e a senha", async () => {
    simularApi(
      null,
      Response.json({ email: "balcao.navalha@shaverly.com.br", senha: "Ab3dEf7h" }, { status: 201 }),
    );
    const escrever = vi.fn(async () => {});
    vi.stubGlobal("navigator", { clipboard: { writeText: escrever } });
    render(<ContaDoBalcao />);
    fireEvent.click(await screen.findByRole("button", { name: "Gerar conta do balcão" }));

    fireEvent.click(await screen.findByRole("button", { name: "Copiar e-mail" }));
    fireEvent.click(screen.getByRole("button", { name: "Copiar senha" }));

    expect(escrever).toHaveBeenNthCalledWith(1, "balcao.navalha@shaverly.com.br");
    expect(escrever).toHaveBeenNthCalledWith(2, "Ab3dEf7h");
  });

  it("mostra so o e-mail quando a conta ja existe, sem senha nem botao de gerar", async () => {
    simularApi("balcao@shaverly.example");
    render(<ContaDoBalcao />);

    expect(await screen.findByText("balcao@shaverly.example")).toBeTruthy();
    expect(screen.getByText(/já existe uma conta do balcão/i)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Gerar conta do balcão" })).toBeNull();
    expect(screen.queryByText(/senha/i)).toBeNull();
  });

  it("avisa para tentar de novo quando o login esta indisponivel, sem mostrar senha", async () => {
    simularApi(null, Response.json({ erro: "login-indisponivel" }, { status: 502 }));
    render(<ContaDoBalcao />);

    fireEvent.click(await screen.findByRole("button", { name: "Gerar conta do balcão" }));

    expect((await screen.findByRole("alert")).textContent).toMatch(/tente de novo/i);
    expect(screen.queryByRole("button", { name: "Copiar senha" })).toBeNull();
    expect(screen.getByRole("button", { name: "Gerar conta do balcão" })).toBeTruthy();
  });
});

describe("aba Preferencias", () => {
  it("somente o dono ve a aba e a conta do balcao", async () => {
    for (const perfil of ["dono", "subconta", "barbeiro"] as const) {
      const pedidos: string[] = [];
      vi.stubGlobal("fetch", async (url: string) => {
        pedidos.push(url);
        if (url === "/api/conta-do-balcao") return Response.json({ email: null });
        return Response.json({ data: "2026-11-28", agendamentos: [], dias: [], servicos: [] });
      });
      render(<Agenda perfil={perfil} />);
      await vi.waitFor(() => expect(pedidos.length).toBeGreaterThan(0));

      const aba = screen.queryByRole("button", { name: "Preferências" });
      expect(Boolean(aba)).toBe(perfil === "dono");
      expect(pedidos.includes("/api/conta-do-balcao")).toBe(perfil === "dono");
      if (aba) {
        fireEvent.click(aba);
        expect(await screen.findByRole("button", { name: "Gerar conta do balcão" })).toBeTruthy();
      }
      cleanup();
    }
  });
});
