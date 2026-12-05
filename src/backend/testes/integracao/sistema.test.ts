import { afterAll, describe, expect, it } from "vitest";
import { criarAppDoSistema } from "../../casca/sistema.js";

const urlDoBanco = process.env.DATABASE_URL;
if (!urlDoBanco) throw new Error("Defina DATABASE_URL (veja .env.example)");

const ambiente = { DATABASE_URL: urlDoBanco, NEON_AUTH_URL: "https://login.teste.example/auth/" };
const sistemas: Awaited<ReturnType<typeof criarAppDoSistema>>[] = [];

async function montar(variaveis: Record<string, string | undefined>) {
  const sistema = criarAppDoSistema(variaveis);
  sistemas.push(sistema);
  return sistema.app;
}

afterAll(() => Promise.all(sistemas.map((s) => s.encerrar())));

describe("criarAppDoSistema", () => {
  it("monta a API com as variaveis de ambiente", async () => {
    const app = await montar(ambiente);

    const saude = await app.inject({ method: "GET", url: "/api/saude" });
    const agenda = await app.inject({ method: "GET", url: "/api/agendamentos" });

    expect(saude.statusCode).toBe(200);
    expect(agenda.statusCode).toBe(401);
  });

  it("exige a chave e o endereco do site para o Asaas, e aceita somente o sandbox", () => {
    const asaas = { ...ambiente, GATEWAY_DE_PAGAMENTO: "asaas", URL_DO_SITE: "https://site.teste" };

    expect(() => criarAppDoSistema(asaas)).toThrow("ASAAS_API_KEY");
    expect(() => criarAppDoSistema({ ...asaas, ASAAS_API_KEY: "$aact_prod_x" })).toThrow("sandbox");
    expect(() => criarAppDoSistema({ ...asaas, ASAAS_API_KEY: "$aact_hmlg_x" })).toThrow(
      "ASAAS_WEBHOOK_TOKEN",
    );
    expect(() =>
      criarAppDoSistema({
        ...asaas,
        ASAAS_API_KEY: "$aact_hmlg_x",
        ASAAS_WEBHOOK_TOKEN: "x".repeat(32),
        URL_DO_SITE: undefined,
      }),
    ).toThrow("URL_DO_SITE");
  });

  it.each(["DATABASE_URL", "NEON_AUTH_URL"])("recusa iniciar sem %s", (variavel) => {
    expect(() => criarAppDoSistema({ ...ambiente, [variavel]: undefined })).toThrow(variavel);
  });
});
