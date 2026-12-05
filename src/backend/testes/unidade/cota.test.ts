import { describe, expect, it } from "vitest";
import { recusaDoPlano, usaOPlano, type AssinaturaDaFicha, type UsoDoPlano } from "../../nucleo/cota.js";

const fuso = "America/Sao_Paulo";
const em = (instante: string) => new Date(`${instante}-03:00`);
// Ciclo pago de 04/12 a 04/01, como o Asaas grava: ao meio-dia UTC.
const ativa: AssinaturaDaFicha = {
  situacao: "ativa",
  cicloInicio: new Date("2026-12-04T12:00:00Z"),
  cicloFim: new Date("2027-01-04T12:00:00Z"),
  servicos: [{ servicoId: "corte", cotaTitular: 2, cotaDependentes: 1 }],
};
const uso = (quando: string, titular = true, servicoId = "corte"): UsoDoPlano => ({
  inicio: em(quando),
  titular,
  servicoId,
});
const usa = (quando: string, usos: UsoDoPlano[] = [], assinatura = ativa) =>
  usaOPlano(uso(quando), { fuso, assinatura, usos });

describe("uso do plano ao agendar (RF-084, RF-085)", () => {
  it("usa enquanto houver saldo do servico no ciclo", () => {
    expect(usa("2026-12-10T10:00:00")).toBe(true);
    expect(usa("2026-12-10T10:00:00", [uso("2026-12-05T10:00:00")])).toBe(true);
    expect(usa("2026-12-10T10:00:00", [uso("2026-12-05T10:00:00"), uso("2026-12-20T10:00:00")]))
      .toBe(false);
  });

  it("nao conta o uso de outro servico", () => {
    const outros = [uso("2026-12-05T10:00:00", true, "barba"), uso("2026-12-06T10:00:00", true, "barba")];
    expect(usa("2026-12-10T10:00:00", outros)).toBe(true);
  });

  it("separa a cota do titular da dos dependentes", () => {
    const dependente = uso("2026-12-10T10:00:00", false);
    const doDependente = [uso("2026-12-05T10:00:00", false)];

    expect(usaOPlano(dependente, { fuso, assinatura: ativa, usos: [] })).toBe(true);
    expect(usaOPlano(dependente, { fuso, assinatura: ativa, usos: doDependente })).toBe(false);
    expect(usa("2026-12-10T10:00:00", [...doDependente, ...doDependente])).toBe(true);
  });

  it("recusa o servico fora do plano", () => {
    const barba = uso("2026-12-10T10:00:00", true, "barba");
    expect(usaOPlano(barba, { fuso, assinatura: ativa, usos: [] })).toBe(false);
  });

  it.each(["pendente", "em-atraso", "cancelada"] as const)("nao usa com a assinatura %s", (situacao) => {
    expect(usa("2026-12-10T10:00:00", [], { ...ativa, situacao })).toBe(false);
  });

  it("nao usa sem assinatura", () => {
    expect(usaOPlano(uso("2026-12-10T10:00:00"), { fuso, assinatura: null, usos: [] })).toBe(false);
  });

  it("compara o ciclo por dia, no fuso da barbearia", () => {
    expect(usa("2026-12-04T08:30:00")).toBe(true);
    expect(usa("2026-12-03T17:00:00")).toBe(false);
  });

  it("conta cada ciclo em separado, e o seguinte ja vale", () => {
    const doAtual = [uso("2026-12-20T10:00:00"), uso("2027-01-03T17:00:00")];
    const doSeguinte = [uso("2027-01-04T08:30:00"), uso("2027-02-03T10:00:00")];

    expect(usa("2027-01-04T10:00:00", doAtual)).toBe(true);
    expect(usa("2027-01-03T10:00:00", doSeguinte)).toBe(true);
    expect(usa("2027-01-10T10:00:00", doSeguinte)).toBe(false);
  });

  it("nao alcanca alem do ciclo seguinte", () => {
    expect(usa("2027-02-04T10:00:00")).toBe(false);
  });
});

describe("desfazer um cancelamento pelo plano (RF-084)", () => {
  const desfazer = (quando: string, usos: UsoDoPlano[] = [], assinatura = ativa) =>
    recusaDoPlano("cancelado", "agendado", uso(quando), { fuso, assinatura, usos });
  const emAtraso = { ...ativa, situacao: "em-atraso" as const };
  const cheio = (dia: string) => [uso(`${dia}T09:00:00`), uso(`${dia}T11:00:00`)];

  it("aceita com saldo e recusa com a cota toda usada", () => {
    expect(desfazer("2026-12-10T10:00:00")).toBeNull();
    expect(desfazer("2026-12-10T10:00:00", cheio("2026-12-05"))).toBe("sem-saldo-no-plano");
  });

  it.each(["agendado", "concluido", "falta"] as const)("confere ao sair de cancelado para %s", (nova) => {
    const fatos = { fuso, assinatura: ativa, usos: cheio("2026-12-05") };
    expect(recusaDoPlano("cancelado", nova, uso("2026-12-10T10:00:00"), fatos)).toBe("sem-saldo-no-plano");
  });

  it("nao confere as mudancas que nao retomam o uso", () => {
    const fatos = { fuso, assinatura: ativa, usos: cheio("2026-12-05") };
    expect(recusaDoPlano("falta", "agendado", uso("2026-12-10T10:00:00"), fatos)).toBeNull();
    expect(recusaDoPlano("agendado", "cancelado", uso("2026-12-10T10:00:00"), fatos)).toBeNull();
  });

  it("em atraso, aceita somente no ciclo pago", () => {
    expect(desfazer("2026-12-10T10:00:00", [], emAtraso)).toBeNull();
    expect(desfazer("2027-01-10T10:00:00", [], emAtraso)).toBe("sem-saldo-no-plano");
    expect(desfazer("2026-11-20T10:00:00", [], emAtraso)).toBe("sem-saldo-no-plano");
  });

  it("depois da renovacao, confere o ciclo anterior", () => {
    expect(desfazer("2026-11-04T10:00:00")).toBeNull();
    expect(desfazer("2026-12-03T10:00:00", cheio("2026-11-20"))).toBe("sem-saldo-no-plano");
    expect(desfazer("2026-12-03T10:00:00", cheio("2026-12-05"))).toBeNull();
    expect(desfazer("2026-11-03T10:00:00")).toBe("sem-saldo-no-plano");
  });
});
