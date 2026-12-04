import { describe, expect, it } from "vitest";
import { cancelarPeloCliente, separarAgendamentos } from "../../nucleo/area-do-cliente.js";
import type { Situacao } from "../../nucleo/situacao.js";

const agora = new Date("2026-12-01T12:00:00Z");
const agendamento = (id: string, inicio: string, fim: string, situacao: Situacao = "agendado") => ({
  id,
  inicio: new Date(inicio),
  fim: new Date(fim),
  situacao,
});

// Proximos e historico do cliente numa barbearia (RF-053, RF-058; issue #72).
describe("separarAgendamentos", () => {
  it("poe nos proximos os agendados que nao terminaram, do mais cedo ao mais tarde", () => {
    const { proximos } = separarAgendamentos(
      [
        agendamento("depois", "2026-12-02T10:00:00Z", "2026-12-02T10:45:00Z"),
        agendamento("antes", "2026-12-01T13:00:00Z", "2026-12-01T13:45:00Z"),
      ],
      agora,
    );

    expect(proximos.map((a) => a.id)).toEqual(["antes", "depois"]);
  });

  it("so permite cancelar antes do inicio", () => {
    const { proximos } = separarAgendamentos(
      [
        agendamento("em-andamento", "2026-12-01T11:30:00Z", "2026-12-01T12:15:00Z"),
        agendamento("futuro", "2026-12-01T13:00:00Z", "2026-12-01T13:45:00Z"),
      ],
      agora,
    );

    expect(proximos).toMatchObject([
      { id: "em-andamento", situacao: "agendado", podeCancelar: false },
      { id: "futuro", situacao: "agendado", podeCancelar: true },
    ]);
  });

  it("poe no historico os encerrados, do mais recente ao mais antigo", () => {
    const { proximos, historico } = separarAgendamentos(
      [
        agendamento("antigo", "2026-11-20T10:00:00Z", "2026-11-20T10:45:00Z", "falta"),
        agendamento("passou", "2026-11-30T10:00:00Z", "2026-11-30T10:45:00Z"),
        agendamento("cancelado", "2026-12-03T10:00:00Z", "2026-12-03T10:45:00Z", "cancelado"),
      ],
      agora,
    );

    expect(proximos).toEqual([]);
    // O agendado que passou do fim e presumido concluido (RD-015).
    expect(historico).toMatchObject([
      { id: "cancelado", situacao: "cancelado" },
      { id: "passou", situacao: "concluido" },
      { id: "antigo", situacao: "falta" },
    ]);
  });
});

// O cliente cancela so antes do inicio e nao desfaz (RF-058).
describe("cancelarPeloCliente", () => {
  const registro = (situacao: Situacao, inicio = "2026-12-01T13:00:00Z") => ({
    ...agendamento("a", inicio, "2026-12-01T13:45:00Z", situacao),
    situacaoAlteradaEm: null,
    terminadoEm: null,
  });

  it("cancela o agendado que ainda nao comecou", () => {
    expect(cancelarPeloCliente(registro("agendado"), agora)).toMatchObject({
      ok: true,
      situacao: "cancelado",
    });
  });

  it.each([
    ["ja comecou", registro("agendado", "2026-12-01T11:30:00Z")],
    ["ja foi cancelado", registro("cancelado")],
  ])("recusa o agendamento que %s", (_caso, alvo) => {
    expect(cancelarPeloCliente(alvo, agora)).toEqual({ ok: false, erro: "mudanca-nao-permitida" });
  });
});
