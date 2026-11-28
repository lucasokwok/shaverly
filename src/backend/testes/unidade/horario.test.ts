import { describe, expect, it } from "vitest";
import { instanteNoFuso } from "../../nucleo/horario.js";

describe("instanteNoFuso", () => {
  it.each([
    ["America/Sao_Paulo", "2026-12-01T14:30", "2026-12-01T17:30:00.000Z"],
    ["America/Manaus", "2026-12-01T14:30", "2026-12-01T18:30:00.000Z"],
    ["America/Sao_Paulo", "2026-12-31T23:00", "2027-01-01T02:00:00.000Z"],
    ["Europe/Lisbon", "2026-07-01T00:00", "2026-06-30T23:00:00.000Z"],
  ])("le o horario local de %s: %s", (fuso, local, esperado) => {
    expect(instanteNoFuso(local, fuso)?.toISOString()).toBe(esperado);
  });

  it.each([
    ["data que nao existe", "2026-02-30T10:00", "America/Sao_Paulo"],
    ["hora que nao existe", "2026-12-01T24:00", "America/Sao_Paulo"],
    ["formato invalido", "01/12/2026 14:30", "America/Sao_Paulo"],
    ["hora pulada pelo horario de verao", "2026-03-29T01:30", "Europe/Lisbon"],
  ])("recusa %s", (_caso, local, fuso) => {
    expect(instanteNoFuso(local, fuso)).toBeNull();
  });
});
