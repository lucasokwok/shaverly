import { describe, expect, it } from "vitest";
import { mudancasPermitidas, type Situacao } from "../../nucleo/situacao.js";
import { caiComOCancelamento, pagamentoDoPlano, preverUso, saldoDoCiclo, recusaDoPlano, usaOPlano, venceSemPagamento, type AssinaturaDaFicha, type UsoDoPlano } from "../../nucleo/cota.js";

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

  it.each(["pendente", "em-atraso"] as const)("nao usa com a assinatura %s", (situacao) => {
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

describe("cancelamento por falta de pagamento (RF-086)", () => {
  // O ciclo seguinte, a partir de 04/01, nao foi pago; o aviso chegou em 04/01 as 09:00.
  const emAtraso = { ...ativa, situacao: "em-atraso" as const, emAtrasoDesde: em("2027-01-04T09:00:00") };
  const vence = (inicio: string, agora: string, assinatura = emAtraso, situacao = "agendado" as const) =>
    venceSemPagamento({ inicio: em(inicio), situacao }, assinatura, fuso, em(agora));

  it("vence 2h antes do inicio", () => {
    expect(vence("2027-01-06T10:00:00", "2027-01-06T07:59:00")).toBe(false);
    expect(vence("2027-01-06T10:00:00", "2027-01-06T08:00:00")).toBe(true);
  });

  it("vence na hora o que esta a menos de 2h no aviso, mesmo lido depois do inicio", () => {
    expect(vence("2027-01-04T10:00:00", "2027-01-04T09:00:00")).toBe(true);
    expect(vence("2027-01-04T10:00:00", "2027-01-04T15:00:00")).toBe(true);
  });

  it("mantem o que ja tinha comecado quando o aviso chegou", () => {
    expect(vence("2027-01-04T08:30:00", "2027-01-05T09:00:00")).toBe(false);
  });

  it("mantem o ciclo pago", () => {
    expect(vence("2027-01-03T17:00:00", "2027-01-08T09:00:00")).toBe(false);
  });

  it("mantem com a assinatura em dia", () => {
    const emDia = { ...emAtraso, situacao: "ativa" as const };
    expect(vence("2027-01-06T10:00:00", "2027-01-06T09:00:00", emDia as never)).toBe(false);
  });

  it("nao permite nenhuma mudanca depois", () => {
    const cancelado = {
      inicio: em("2027-01-06T10:00:00"),
      fim: em("2027-01-06T10:45:00"),
      situacao: "cancelado" as const,
      situacaoAlteradaEm: em("2027-01-06T08:00:00"),
      terminadoEm: null,
      canceladoPor: "falta-de-pagamento" as const,
    };
    expect(mudancasPermitidas(cancelado, em("2027-01-06T08:30:00"))).toEqual([]);
    expect(mudancasPermitidas(cancelado, em("2027-01-07T08:30:00"))).toEqual([]);
  });
});

describe("indicacao do nao pagamento (RF-086)", () => {
  const emAtraso = { ...ativa, situacao: "em-atraso" as const, emAtrasoDesde: em("2027-01-04T09:00:00") };
  const le = (inicio: string, situacao: Situacao = "agendado", assinatura: Parameters<typeof pagamentoDoPlano>[1] = emAtraso) =>
    pagamentoDoPlano({ inicio: em(inicio), situacao }, assinatura, fuso);
  const nada = { naoPago: false, pagarAte: null };

  it("avisa o limite do agendamento ameacado", () => {
    expect(le("2027-01-06T10:00:00")).toEqual({ naoPago: false, pagarAte: em("2027-01-06T08:00:00") });
  });

  it("marca como nao pago o que ja tinha comecado no aviso, qualquer que seja o resultado", () => {
    for (const situacao of ["agendado", "concluido", "falta"] as const) {
      expect(le("2027-01-04T08:30:00", situacao)).toEqual({ naoPago: true, pagarAte: null });
    }
  });

  it("nada indica no cancelado, no ciclo pago, no avulso ou com o pagamento confirmado", () => {
    expect(le("2027-01-04T08:30:00", "cancelado")).toEqual(nada);
    expect(le("2027-01-03T10:00:00", "concluido")).toEqual(nada);
    expect(le("2027-01-06T10:00:00", "agendado", null)).toEqual(nada);
    expect(le("2027-01-04T08:30:00", "concluido", { ...emAtraso, situacao: "ativa" })).toEqual(nada);
  });
});

describe("aviso antes de confirmar (RF-085)", () => {
  const preve = (quando: string, { titular = true, servicoId = "corte", usos = [] as UsoDoPlano[], assinatura = ativa as AssinaturaDaFicha | null } = {}) =>
    preverUso(uso(quando, titular, servicoId), { fuso, assinatura, usos });

  it("diz que sai pelo plano enquanto ha saldo", () => {
    expect(preve("2026-12-10T10:00:00")).toBe("pelo-plano");
  });

  it("explica por que sai avulso", () => {
    const usos = [uso("2026-12-05T10:00:00", false)];
    expect(preve("2026-12-10T10:00:00", { titular: false, usos })).toBe("sem-saldo");
    expect(preve("2026-12-10T10:00:00", { servicoId: "barba" })).toBe("servico-nao-incluso");
    expect(preve("2027-02-10T10:00:00")).toBe("data-fora-do-ciclo");
    expect(preve("2026-12-10T10:00:00", { assinatura: { ...ativa, situacao: "em-atraso" } }))
      .toBe("em-atraso");
  });

  it("nao avisa quem nao tem assinatura ativa ou em atraso", () => {
    expect(preve("2026-12-10T10:00:00", { assinatura: null })).toBeNull();
    expect(preve("2026-12-10T10:00:00", { assinatura: { ...ativa, situacao: "pendente" } })).toBeNull();
    const abandonada = { ...ativa, situacao: "cancelada" as const, cicloInicio: null, cicloFim: null };
    expect(preve("2026-12-10T10:00:00", { assinatura: abandonada })).toBeNull();
  });
});

describe("saldo do ciclo pago (RF-085)", () => {
  const saldo = (usos: UsoDoPlano[] = [], assinatura: AssinaturaDaFicha | null = ativa) =>
    saldoDoCiclo({ fuso, assinatura, usos });

  it("desconta somente os usos do ciclo pago, separando titular e dependentes", () => {
    const usos = [
      uso("2026-12-05T10:00:00"),
      uso("2026-12-06T10:00:00", false),
      // O ciclo seguinte, a partir de 04/01, nao entra.
      uso("2027-01-04T10:00:00"),
    ];
    expect(saldo(usos)).toEqual({
      emAtraso: false,
      ate: ativa.cicloFim,
      servicos: [
        { servicoId: "corte", titular: { restantes: 1, total: 2 }, dependentes: { restantes: 0, total: 1 } },
      ],
    });
  });

  it("omite quem o servico nao inclui", () => {
    const soTitular = { ...ativa, servicos: [{ servicoId: "corte", cotaTitular: 1, cotaDependentes: 0 }] };
    expect(saldo([], soTitular)).toMatchObject({ servicos: [{ dependentes: null }] });
  });

  it("em atraso nao mostra quantidades, e sem assinatura ativa nao ha saldo", () => {
    expect(saldo([], { ...ativa, situacao: "em-atraso" })).toEqual({ emAtraso: true });
    expect(saldo([], { ...ativa, situacao: "pendente" })).toBeNull();
    expect(saldo([], null)).toBeNull();
  });
});

describe("assinatura cancelada (RF-087)", () => {
  const cancelada = { ...ativa, situacao: "cancelada" as const };
  const fatos = { fuso, assinatura: cancelada, usos: [] };

  it("usa o saldo somente ate o fim do ciclo pago", () => {
    expect(preverUso(uso("2027-01-03T10:00:00"), fatos)).toBe("pelo-plano");
    expect(preverUso(uso("2027-01-04T10:00:00"), fatos)).toBe("data-fora-do-ciclo");
    expect(saldoDoCiclo(fatos)).toMatchObject({ emAtraso: false, ate: ativa.cicloFim });
  });

  it("derruba o que e depois do ciclo pago e ainda nao comecou", () => {
    const cai = (inicio: string, situacao: Situacao = "agendado") =>
      caiComOCancelamento({ inicio: em(inicio), situacao }, ativa, fuso, em("2027-01-05T09:00:00"));
    expect(cai("2027-01-06T10:00:00")).toBe(true);
    expect(cai("2027-01-05T08:00:00")).toBe(false);
    expect(cai("2027-01-06T10:00:00", "cancelado")).toBe(false);
    expect(
      caiComOCancelamento({ inicio: em("2027-01-03T10:00:00"), situacao: "agendado" }, ativa, fuso, em("2027-01-01T09:00:00")),
    ).toBe(false);
  });

  it("mantem nao pago o que aconteceu antes de cancelar em atraso", () => {
    const emAtraso = { ...cancelada, emAtrasoDesde: em("2027-01-04T09:00:00") };
    const le = (inicio: string) => pagamentoDoPlano({ inicio: em(inicio), situacao: "concluido" }, emAtraso, fuso);
    expect(le("2027-01-04T08:30:00")).toEqual({ naoPago: true, pagarAte: null });
    expect(
      pagamentoDoPlano({ inicio: em("2027-01-04T08:30:00"), situacao: "concluido" }, { ...cancelada, emAtrasoDesde: null }, fuso),
    ).toEqual({ naoPago: false, pagarAte: null });
  });

  it("nao permite desfazer o cancelamento pelo fim da assinatura", () => {
    const registro = {
      inicio: em("2027-01-06T10:00:00"),
      fim: em("2027-01-06T10:45:00"),
      situacao: "cancelado" as const,
      situacaoAlteradaEm: em("2027-01-05T08:00:00"),
      terminadoEm: null,
      canceladoPor: "fim-da-assinatura" as const,
    };
    expect(mudancasPermitidas(registro, em("2027-01-05T09:00:00"))).toEqual([]);
  });
});
