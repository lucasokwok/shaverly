import { describe, expect, it } from "vitest";
import { lerFoto, TAMANHO_MAXIMO } from "../../nucleo/foto.js";

const jpeg = [0xff, 0xd8, 0xff, 0xe0];
const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const webp = [...Buffer.from("RIFF0000WEBP")];
const comoUrl = (tipo: string, bytes: number[]) =>
  `data:${tipo};base64,${Buffer.from(bytes).toString("base64")}`;

describe("foto do barbeiro (RD-026)", () => {
  it.each([
    ["image/jpeg", jpeg],
    ["image/png", png],
    ["image/webp", webp],
  ])("aceita %s", (tipo, bytes) => {
    expect(lerFoto(comoUrl(tipo, bytes))).toEqual({ ok: true });
  });

  it.each([
    ["outro formato", comoUrl("image/gif", [...Buffer.from("GIF89a")])],
    ["conteudo que nao e o formato dito", comoUrl("image/png", jpeg)],
    ["base64 quebrado", "data:image/jpeg;base64,@@@@"],
    ["endereco de fora", "https://exemplo.example/foto.jpg"],
  ])("recusa %s", (_caso, foto) => {
    expect(lerFoto(foto)).toEqual({ ok: false, erro: "foto-invalida" });
  });

  it("recusa a que passa do tamanho ja reduzido", () => {
    const grande = [...jpeg, ...new Array<number>(TAMANHO_MAXIMO).fill(0)];

    expect(lerFoto(comoUrl("image/jpeg", grande))).toEqual({ ok: false, erro: "foto-grande" });
  });
});
