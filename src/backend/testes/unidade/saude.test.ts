import { describe, expect, it } from "vitest";
import { avaliarSaude } from "../../nucleo/saude.js";

describe("avaliarSaude", () => {
  it("considera o sistema saudavel quando o banco responde", () => {
    expect(avaliarSaude({ bancoRespondeu: true })).toEqual({ status: "ok", banco: "conectado" });
  });

  it("considera o sistema degradado quando o banco nao responde", () => {
    expect(avaliarSaude({ bancoRespondeu: false })).toEqual({
      status: "degradado",
      banco: "indisponivel",
    });
  });
});
