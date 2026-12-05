import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FotoNoQuadro } from "./FotoNoQuadro.js";
import { recorteCentral } from "./foto.js";

const reduzida = "data:image/jpeg;base64,/9j/AQ==";
const semFoto = { id: "r", nome: "Rafael", escala: [], temAcesso: false, convite: null, foto: null };

// O jsdom nao desenha: as pecas de imagem do navegador e a rede sao substituidas.
function navegador({ recusa = "" } = {}) {
  const desenhos: unknown[][] = [];
  const enviados: { url: string; metodo: string; corpo: unknown }[] = [];
  vi.stubGlobal("createImageBitmap", async () => ({ width: 800, height: 600, close() {} }));
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    fillRect() {},
    drawImage: (...args: unknown[]) => desenhos.push(args.slice(1)),
  } as unknown as null);
  vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue(reduzida);
  vi.stubGlobal("fetch", async (url: string, opcoes: RequestInit) => {
    const corpo = opcoes.body ? (JSON.parse(String(opcoes.body)) as unknown) : null;
    enviados.push({ url, metodo: opcoes.method!, corpo });
    return recusa
      ? Response.json({ erro: recusa }, { status: 422 })
      : new Response(null, { status: 204 });
  });
  return { desenhos, enviados };
}

const escolher = (tipo = "image/png", tamanho = 10) =>
  fireEvent.change(screen.getByLabelText("Foto"), {
    target: { files: [new File([new Uint8Array(tamanho)], "foto", { type: tipo })] },
  });

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("foto do barbeiro na tela do dono (RD-026)", () => {
  it.each([
    [800, 600, { x: 100, y: 0, lado: 600 }],
    [600, 900, { x: 0, y: 150, lado: 600 }],
  ])("recorta %i x %i pelo centro", (largura, altura, recorte) => {
    expect(recorteCentral(largura, altura)).toEqual(recorte);
  });

  it("recorta, reduz a 256 e envia", async () => {
    const { desenhos, enviados } = navegador();
    const aoMudar = vi.fn();
    render(<FotoNoQuadro barbeiro={semFoto} aoMudar={aoMudar} />);

    escolher();

    await vi.waitFor(() => expect(aoMudar).toHaveBeenCalled());
    expect(desenhos).toEqual([[100, 0, 600, 600, 0, 0, 256, 256]]);
    expect(enviados).toEqual([
      { url: "/api/barbeiros/r/foto", metodo: "PUT", corpo: { foto: reduzida } },
    ]);
  });

  it.each([
    ["outro formato", "image/gif", 10, "Envie uma foto JPG, PNG ou WebP."],
    ["mais de 5 MB", "image/png", 5 * 1024 * 1024 + 1, "A foto deve ter até 5 MB."],
  ])("recusa %s sem enviar", async (_caso, tipo, tamanho, aviso) => {
    const { enviados } = navegador();
    render(<FotoNoQuadro barbeiro={semFoto} aoMudar={() => {}} />);

    escolher(tipo, tamanho);

    expect((await screen.findByRole("alert")).textContent).toBe(aviso);
    expect(enviados).toEqual([]);
  });

  it("mostra a recusa do servidor", async () => {
    navegador({ recusa: "foto-invalida" });
    render(<FotoNoQuadro barbeiro={semFoto} aoMudar={() => {}} />);

    escolher();

    expect((await screen.findByRole("alert")).textContent).toBe("Envie uma foto JPG, PNG ou WebP.");
  });

  it("mostra a foto atual e remove sem pedir confirmacao", async () => {
    const { enviados } = navegador();
    const aoMudar = vi.fn();
    render(<FotoNoQuadro barbeiro={{ ...semFoto, foto: reduzida }} aoMudar={aoMudar} />);
    expect(screen.getByRole("img", { name: "Foto de Rafael" }).getAttribute("src")).toBe(reduzida);

    fireEvent.click(screen.getByRole("button", { name: "Remover foto" }));

    await vi.waitFor(() => expect(aoMudar).toHaveBeenCalled());
    expect(enviados).toEqual([{ url: "/api/barbeiros/r/foto", metodo: "DELETE", corpo: null }]);
  });
});
