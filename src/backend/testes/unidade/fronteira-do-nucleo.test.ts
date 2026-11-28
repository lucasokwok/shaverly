import { fileURLToPath } from "node:url";
import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

const raiz = fileURLToPath(new URL("../../../../", import.meta.url));
const eslint = new ESLint({ cwd: raiz });

async function errosNoNucleo(codigo: string) {
  const [resultado] = await eslint.lintText(codigo, {
    filePath: `${raiz}src/backend/nucleo/saude.ts`,
  });
  return resultado?.messages.map((m) => m.ruleId) ?? [];
}

describe("fronteira do nucleo", () => {
  it.each([
    ["banco", 'import pg from "pg"; export const x = pg;'],
    ["ORM", 'import { sql } from "drizzle-orm"; export const x = sql;'],
    ["HTTP", 'import Fastify from "fastify"; export const x = Fastify;'],
    ["sistema", 'import { readFileSync } from "node:fs"; export const x = readFileSync;'],
    ["casca", 'import { criarApp } from "../casca/app.js"; export const x = criarApp;'],
  ])("impede importar %s", async (_nome, codigo) => {
    expect(await errosNoNucleo(codigo)).toContain("no-restricted-imports");
  });

  it.each([
    ["relogio", "export const x = Date.now();"],
    ["data atual", "export const x = new Date();"],
    ["aleatoriedade", "export const x = Math.random();"],
  ])("impede usar %s", async (_nome, codigo) => {
    const erros = await errosNoNucleo(codigo);
    expect(erros.some((regra) => regra?.startsWith("no-restricted-"))).toBe(true);
  });

  it("impede chamar a rede", async () => {
    expect(await errosNoNucleo('export const x = fetch("http://exemplo");')).toContain(
      "no-restricted-globals",
    );
  });

  it("permite uma data recebida como valor", async () => {
    expect(await errosNoNucleo('export const x = new Date("2026-12-07");')).toEqual([]);
  });
});
