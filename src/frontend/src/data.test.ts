import { describe, expect, it } from "vitest";
import { deTexto, mascarar, paraTexto } from "./data.js";

describe("data dd/mm/aaaa", () => {
  it("mostra a data ISO como dd/mm/aaaa", () => {
    expect(paraTexto("2026-12-07")).toBe("07/12/2026");
    expect(paraTexto("")).toBe("");
  });

  it("entende um dia digitado e devolve a data ISO", () => {
    expect(deTexto("07/12/2026")).toBe("2026-12-07");
    expect(deTexto("29/02/2028")).toBe("2028-02-29");
  });

  it.each(["", "07/12", "7/12/2026", "31/02/2026", "29/02/2027", "00/10/2026", "10/13/2026", "ab/cd/efgh"])(
    "recusa %j",
    (texto) => {
      expect(deTexto(texto)).toBeNull();
    },
  );

  it("coloca as barras enquanto a pessoa digita e ignora o que nao e numero", () => {
    expect(mascarar("0")).toBe("0");
    expect(mascarar("071")).toBe("07/1");
    expect(mascarar("07122026")).toBe("07/12/2026");
    expect(mascarar("07/12/20269999")).toBe("07/12/2026");
    expect(mascarar("a7b1")).toBe("71");
  });
});
