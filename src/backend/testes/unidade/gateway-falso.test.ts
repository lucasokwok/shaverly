import { describe, expect, it } from "vitest";
import { criarGatewayFalso } from "../../casca/gateway-falso.js";
import { proximaCobranca } from "../../nucleo/proxima-cobranca.js";
import { testarContratoDoGateway } from "./contrato-do-gateway.js";

testarContratoDoGateway("falso", criarGatewayFalso);

describe("proximaCobranca do gateway falso", () => {
  it.each([
    ["2026-12-04", "2027-01-04"],
    ["2027-01-31", "2027-02-28"],
  ])("de %s e %s", (pagoEm, proxima) => {
    expect(proximaCobranca(new Date(`${pagoEm}T12:00:00Z`))).toEqual(new Date(`${proxima}T12:00:00Z`));
  });
});
