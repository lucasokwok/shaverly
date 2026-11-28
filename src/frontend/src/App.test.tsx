import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "./App.js";

// A rede e a fronteira do frontend, por isso apenas o fetch e substituido.
function apiResponde(resposta: () => Promise<Response>) {
  vi.stubGlobal("fetch", resposta);
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("App", () => {
  it("informa que o sistema esta no ar", async () => {
    apiResponde(async () => Response.json({ status: "ok", banco: "conectado" }));
    render(<App />);

    expect(await screen.findByText("Sistema no ar.")).toBeTruthy();
  });

  it("informa quando o banco esta indisponivel", async () => {
    apiResponde(async () =>
      Response.json({ status: "degradado", banco: "indisponivel" }, { status: 503 }),
    );
    render(<App />);

    expect(await screen.findByText("Banco de dados indisponível.")).toBeTruthy();
  });

  it("informa quando a API nao responde", async () => {
    apiResponde(async () => {
      throw new TypeError("falha de rede");
    });
    render(<App />);

    expect(await screen.findByText("Não foi possível falar com o servidor.")).toBeTruthy();
  });
});
