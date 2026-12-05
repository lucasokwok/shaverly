import { describe, expect, it } from "vitest";
import { decidirConvite, lerAceite, lerEmail } from "../../nucleo/convite.js";

describe("convite de barbeiro (RD-026)", () => {
  it("le o e-mail sem espacos e em minusculas", () => {
    expect(lerEmail("  Joao.Silva@Exemplo.COM ")).toBe("joao.silva@exemplo.com");
  });

  it.each(["", "joao", "joao@", "@exemplo.com", "jo ao@exemplo.com", "joao@exemplo"])(
    "recusa %j como e-mail",
    (email) => expect(lerEmail(email)).toBeNull(),
  );

  it("convida o e-mail nunca usado, para o barbeiro sem acesso", () => {
    const decidir = (jaUsado: boolean, temAcesso: boolean, email = "a@b.com") =>
      decidirConvite({ email, jaUsado, temAcesso });
    expect(decidir(false, false)).toEqual({ ok: true, email: "a@b.com" });
    expect(decidir(true, false)).toEqual({ ok: false, erro: "email-ja-usado" });
    expect(decidir(false, true)).toEqual({ ok: false, erro: "barbeiro-com-acesso" });
    expect(decidir(false, false, "nada")).toEqual({ ok: false, erro: "email-invalido" });
  });

  it("o aceite exige senha de ao menos 8 caracteres", () => {
    expect(lerAceite({ email: " A@B.com", senha: "12345678" })).toEqual({ email: "a@b.com", senha: "12345678" });
    expect(lerAceite({ email: "a@b.com", senha: "1234567" })).toBeNull();
    expect(lerAceite({ email: "x", senha: "12345678" })).toBeNull();
  });
});
