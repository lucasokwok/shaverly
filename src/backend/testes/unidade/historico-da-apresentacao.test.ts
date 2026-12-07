import { describe, expect, it } from "vitest";
import { gerarAgenda, periodosDoDia } from "../../nucleo/historico-da-apresentacao.js";

const equipe = [
  { id: "rafael", trabalhaAosSabados: true },
  { id: "diego", trabalhaAosSabados: true },
  { id: "thiago", trabalhaAosSabados: false },
];
const servicos = [
  { id: "corte", duracaoMinutos: 45, precoCentavos: 5500, profissionais: ["rafael", "diego", "thiago"] },
  { id: "barba", duracaoMinutos: 30, precoCentavos: 4000, profissionais: ["rafael", "thiago"] },
  { id: "combo", duracaoMinutos: 75, precoCentavos: 8500, profissionais: ["diego"] },
  // Duracao fora da grade: o proximo horario do barbeiro tem de voltar para ela.
  { id: "infantil", duracaoMinutos: 40, precoCentavos: 4500, profissionais: ["diego", "thiago"] },
];
const fichas = Array.from({ length: 30 }, (_, i) => `ficha-${i}`);
const entrada = {
  semente: 7,
  desde: "2026-09-07",
  ate: "2026-12-06",
  futuroAte: "2026-12-13",
  equipe,
  servicos,
  fichas,
  ocupacao: 0.7,
};

// O horario no relogio da barbearia (Sao Paulo, UTC-3).
const local = (d: Date) => new Date(d.getTime() - 3 * 3_600_000);
const minutosDoDia = (d: Date) => local(d).getUTCHours() * 60 + local(d).getUTCMinutes();
const sobrepoe = (a: { inicio: Date; fim: Date }, b: { inicio: Date; fim: Date }) =>
  a.inicio < b.fim && b.inicio < a.fim;

describe("historico da apresentacao", () => {
  const agenda = gerarAgenda(entrada);

  it("e o mesmo para a mesma semente e outro para outra", () => {
    expect(gerarAgenda(entrada)).toEqual(agenda);
    expect(gerarAgenda({ ...entrada, semente: 8 })).not.toEqual(agenda);
  });

  it("tem bastante movimento nos tres meses", () => {
    expect(agenda.length).toBeGreaterThan(500);
  });

  it("fica no expediente, na grade de 15 minutos, e nunca no domingo", () => {
    for (const a of agenda) {
      const dia = local(a.inicio).getUTCDay();
      const periodos = periodosDoDia(dia, equipe.find((e) => e.id === a.profissionalId)!.trabalhaAosSabados);
      const de = minutosDoDia(a.inicio);
      const ate = de + (a.fim.getTime() - a.inicio.getTime()) / 60_000;
      expect(periodos.some((p) => de >= p.de && ate <= p.ate)).toBe(true);
      expect(de % 15).toBe(0);
    }
  });

  it("nao sobrepoe o mesmo barbeiro nem o mesmo cliente", () => {
    for (const chave of ["profissionalId", "fichaId"] as const) {
      const grupos: Record<string, typeof agenda> = {};
      for (const a of agenda) (grupos[a[chave]] ??= []).push(a);
      for (const lista of Object.values(grupos)) {
        const ordenada = lista.toSorted((a, b) => a.inicio.getTime() - b.inicio.getTime());
        for (let i = 1; i < ordenada.length; i++) {
          expect(sobrepoe(ordenada[i - 1]!, ordenada[i]!)).toBe(false);
        }
      }
    }
  });

  it("usa so servicos que o barbeiro atende, com o preco e a duracao do servico", () => {
    for (const a of agenda) {
      const s = servicos.find((x) => x.id === a.servicoId)!;
      expect(s.profissionais).toContain(a.profissionalId);
      expect(a.precoCentavos).toBe(s.precoCentavos);
      expect(a.fim.getTime() - a.inicio.getTime()).toBe(s.duracaoMinutos * 60_000);
    }
  });

  it("tem concluidos, faltas e cancelados no passado e so agendados no futuro", () => {
    const limite = new Date("2026-12-07T03:00:00Z");
    const passado = agenda.filter((a) => a.inicio < limite);
    const futuro = agenda.filter((a) => a.inicio >= limite);

    expect(new Set(passado.map((a) => a.situacao))).toEqual(new Set(["concluido", "falta", "cancelado"]));
    expect(futuro.length).toBeGreaterThan(20);
    expect(futuro.every((a) => a.situacao === "agendado" && a.situacaoAlteradaEm === null)).toBe(true);
    for (const a of passado.filter((x) => x.situacao === "concluido")) {
      expect(a.situacaoAlteradaEm!.getTime()).toBeGreaterThanOrEqual(a.inicio.getTime());
    }
    expect(passado.filter((a) => a.situacao === "cancelado").every((a) => a.canceladoPor !== null)).toBe(true);
  });
});
