import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

// O Vitest roda em src/frontend.
const raiz = resolve(process.cwd(), "../..");
const publico = resolve(raiz, "src/frontend/public");
const pagina = readFileSync(resolve(publico, "sobre/index.html"), "utf8");
const estilo = readFileSync(resolve(publico, "sobre/styles.css"), "utf8");

describe("landing page em /sobre (RD-028)", () => {
  it("nao usa CDN nem script: fontes e logo sao do projeto (decisao 12)", () => {
    expect(pagina + estilo).not.toMatch(/https?:\/\//);
    expect(pagina).not.toMatch(/<script/i);
  });

  it("abre de qualquer endereco: os arquivos sao pedidos pelo caminho absoluto e existem", () => {
    const pedidos = [...pagina.matchAll(/(?:href|src)="(\/[^"#]*)"/g)].map((m) => m[1]!);
    const fontes = [...estilo.matchAll(/url\('(\/[^']+)'\)/g)].map((m) => m[1]!);

    expect(pedidos).toContain("/sobre/styles.css");
    expect(pedidos).toContain("/sobre/shaverly-logo.svg");
    expect(fontes.length).toBeGreaterThan(0);
    for (const caminho of [...pedidos.filter((p) => p !== "/"), ...fontes]) {
      expect(existsSync(resolve(publico, `.${caminho}`)), caminho).toBe(true);
    }
  });

  it("leva de volta ao app", () => {
    expect(pagina).toMatch(/<a [^>]*href="\/"[^>]*>\s*Entrar/);
  });

  it("e mostrada em /sobre antes de o app responder por todo o resto", () => {
    const { rewrites } = JSON.parse(readFileSync(resolve(raiz, "vercel.json"), "utf8")) as {
      rewrites: { source: string; destination: string }[];
    };
    const sobre = rewrites.findIndex((r) => r.source === "/sobre");
    const resto = rewrites.findIndex((r) => r.destination === "/index.html");

    expect(rewrites[sobre]?.destination).toBe("/sobre/index.html");
    expect(sobre).toBeGreaterThanOrEqual(0);
    expect(sobre).toBeLessThan(resto);
  });
});
