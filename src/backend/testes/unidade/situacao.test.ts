import { describe, expect, it } from "vitest";
import {
  alterarSituacao,
  intervaloOcupado,
  mudancasPermitidas,
  situacaoAtual,
  type Registro,
  type Situacao,
} from "../../nucleo/situacao.js";

const as = (hora: string) => new Date(`2026-12-01T${hora}:00Z`);

const registro = (
  situacao: Situacao = "agendado",
  alteradaEm: Date | null = null,
  terminadoEm: Date | null = null,
): Registro => ({
  inicio: as("10:00"),
  fim: as("10:30"),
  situacao,
  situacaoAlteradaEm: alteradaEm,
  terminadoEm,
});

const concluidoCedo = () => registro("concluido", as("10:15"), as("10:15"));

describe("situacao atual", () => {
  it.each([
    ["10:29", "agendado"],
    ["10:30", "concluido"],
  ])("sem intervencao, as %s esta %s", (hora, esperada) => {
    expect(situacaoAtual(registro(), as(hora))).toBe(esperada);
  });

  it.each(["cancelado", "falta"] as const)("mantem %s depois do fim", (situacao) => {
    expect(situacaoAtual(registro(situacao, as("10:05")), as("11:00"))).toBe(situacao);
  });
});

describe("mudancas permitidas", () => {
  it.each([
    ["antes do inicio", registro(), "09:59", ["cancelado"]],
    ["no inicio", registro(), "10:00", ["concluido", "falta", "cancelado"]],
    ["depois do fim, presumido concluido", registro(), "11:00", ["falta", "cancelado"]],
    ["cancelado antes do inicio", registro("cancelado", as("09:00")), "09:30", ["agendado"]],
    [
      "cancelado durante",
      registro("cancelado", as("10:05")),
      "10:10",
      ["agendado", "concluido", "falta"],
    ],
    ["cancelado depois do fim", registro("cancelado", as("09:00")), "11:00", ["concluido", "falta"]],
    [
      "falta durante",
      registro("falta", as("10:05")),
      "10:10",
      ["agendado", "concluido", "cancelado"],
    ],
    [
      "concluido antes do fim",
      registro("concluido", as("10:15"), as("10:15")),
      "10:20",
      ["agendado", "falta", "cancelado"],
    ],
    ["falta muito depois", registro("falta", as("10:05")), "23:00", ["concluido", "cancelado"]],
  ])("%s", (_caso, atual, hora, esperadas) => {
    expect(mudancasPermitidas(atual, as(hora))).toEqual(esperadas);
  });
});

describe("alterar a situacao", () => {
  it("guarda a nova situacao e o momento da alteracao", () => {
    expect(alterarSituacao(registro(), "falta", as("10:05"))).toEqual({
      ok: true,
      situacao: "falta",
      situacaoAlteradaEm: as("10:05"),
      terminadoEm: null,
    });
  });

  it.each([
    ["ao concluir antes do fim", registro(), "concluido", "10:15", "10:15"],
    ["ao trocar uma conclusao antecipada", concluidoCedo(), "falta", "11:00", "10:15"],
    [
      "ao voltar para concluido",
      registro("falta", as("11:00"), as("10:15")),
      "concluido",
      "11:01",
      "10:15",
    ],
  ] as const)("guarda quando o atendimento terminou %s", (_caso, atual, nova, hora, termino) => {
    expect(alterarSituacao(atual, nova, as(hora))).toMatchObject({ terminadoEm: as(termino) });
  });

  it.each([
    ["ao concluir depois do fim", registro("falta", as("10:05")), "concluido", "11:00"],
    ["ao desfazer a conclusao", concluidoCedo(), "agendado", "10:20"],
  ] as const)("nao guarda termino %s", (_caso, atual, nova, hora) => {
    expect(alterarSituacao(atual, nova, as(hora))).toMatchObject({ ok: true, terminadoEm: null });
  });

  it.each([
    ["concluir antes do inicio", registro(), "concluido", "09:59"],
    ["registrar falta antes do inicio", registro(), "falta", "09:59"],
    ["repetir a situacao", registro("falta", as("10:05")), "falta", "10:10"],
    ["concluir o que ja se presume concluido", registro(), "concluido", "11:00"],
    ["voltar a agendado depois do fim", registro("cancelado", as("09:00")), "agendado", "10:30"],
    ["voltar a agendado apos falta, no fim", registro("falta", as("10:05")), "agendado", "10:30"],
  ] as const)("recusa %s", (_caso, atual, nova, hora) => {
    expect(alterarSituacao(atual, nova, as(hora))).toEqual({
      ok: false,
      erro: "mudanca-nao-permitida",
    });
  });
});

describe("intervalo ocupado", () => {
  it.each([
    ["agendado", registro(), "10:30"],
    ["concluido antes do fim", registro("concluido", as("10:15"), as("10:15")), "10:15"],
    ["concluido depois do fim", registro("concluido", as("12:00")), "10:30"],
  ])("%s ocupa ate %s", (_caso, atual, fim) => {
    expect(intervaloOcupado(atual)).toEqual({ inicio: as("10:00"), fim: as(fim) });
  });

  it.each([
    ["cancelado", registro("cancelado", as("09:00"))],
    ["falta", registro("falta", as("10:05"))],
    ["concluido no instante do inicio", registro("concluido", as("10:00"), as("10:00"))],
  ])("%s nao ocupa horario", (_caso, atual) => {
    expect(intervaloOcupado(atual)).toBeNull();
  });
});
