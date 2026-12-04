import { describe, expect, it } from "vitest";
import { filtrarFichas } from "../../nucleo/busca.js";

const jose = { nome: "José da Silva", telefone: "11998765432", login: "ze.silva@cliente.example" };
const joana = { nome: "Joana Souza", telefone: "21912340000", login: null };
const fichas = [jose, joana];
const buscar = (campos: Partial<{ nome: string; telefone: string; login: string }>) =>
  filtrarFichas(fichas, { nome: "", telefone: "", login: "", ...campos });

// Busca no balcao (RF-076).
describe("filtrarFichas", () => {
  it.each([
    ["sem maiusculas nem acentos", { nome: "JOSE" }],
    ["por um trecho do meio", { nome: "da sil" }],
    ["pelo telefone formatado", { telefone: "(11) 99876" }],
    ["pelo login sem pontuacao", { login: "zesilva" }],
  ])("encontra %s", (_caso, campos) => {
    expect(buscar(campos)).toEqual([jose]);
  });

  it("lista pelo nome, com os acentos na ordem do portugues", () => {
    const josefa = { nome: "Josefa", telefone: "11911112222", login: null };

    expect(filtrarFichas([josefa, jose], { nome: "jose", telefone: "", login: "" })).toEqual([
      jose,
      josefa,
    ]);
  });

  it("exige todos os campos preenchidos, mesmo os curtos", () => {
    expect(buscar({ nome: "jo" + "s", telefone: "21" })).toEqual([]);
    expect(buscar({ nome: "sou", telefone: "21" })).toEqual([joana]);
  });

  it.each([{}, { nome: "jo" }, { nome: "j.o" }, { telefone: "( )-" }])(
    "nao lista nada sem um campo com 3 caracteres: %o",
    (campos) => {
      expect(buscar(campos)).toEqual([]);
    },
  );

  it("nao encontra pelo login quem nao tem conta", () => {
    expect(buscar({ nome: "joana", login: "joa" })).toEqual([]);
  });
});
