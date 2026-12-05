import type { Periodo } from "./disponibilidade.js";
import { nomeComparavel } from "./servico.js";

// A escala semanal, com horarios como "09:00". 0 e domingo; dia ausente ou sem turno e folga.
export type Turno = { inicio: string; fim: string };
export type Escala = { dia: number; turnos: Turno[] }[];

const comercial = [
  { inicio: "09:00", fim: "12:00" },
  { inicio: "13:00", fim: "18:00" },
];

// O horario com que o barbeiro novo comeca (RD-026).
export const ESCALA_PADRAO: Escala = [
  ...[1, 2, 3, 4, 5].map((dia) => ({ dia, turnos: comercial })),
  { dia: 6, turnos: [{ inicio: "09:00", fim: "13:00" }] },
];

// "09:30" em minutos desde a meia-noite, ou null se nao for um horario.
function minutos(horario: string) {
  const partes = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(horario);
  return partes && Number(partes[1]) * 60 + Number(partes[2]);
}

// Os periodos de trabalho, ou null se a escala nao valer: ate dois turnos por dia, o fim
// depois do inicio e o segundo depois do primeiro.
function periodosDe(escala: Escala): Periodo[] | null {
  const periodos: Periodo[] = [];
  if (new Set(escala.map((d) => d.dia)).size !== escala.length) return null;
  for (const { dia, turnos } of escala) {
    if (!Number.isInteger(dia) || dia < 0 || dia > 6 || turnos.length > 2) return null;
    let anterior = -1;
    for (const turno of turnos) {
      const [inicio, fim] = [minutos(turno.inicio), minutos(turno.fim)];
      if (inicio === null || fim === null || inicio <= anterior || fim <= inicio) return null;
      anterior = fim;
      periodos.push({ diaDaSemana: dia, inicioMinutos: inicio, fimMinutos: fim });
    }
  }
  return periodos;
}

// Um barbeiro novo ou editado. "outrosNomes" sao os dos demais da barbearia.
export function lerBarbeiro(
  { nome, escala }: { nome: string; escala: Escala },
  outrosNomes: string[],
) {
  const recusar = (erro: "nome-obrigatorio" | "barbeiro-repetido" | "escala-invalida") => ({
    ok: false as const,
    erro,
  });
  if (!nomeComparavel(nome)) return recusar("nome-obrigatorio");
  if (outrosNomes.some((outro) => nomeComparavel(outro) === nomeComparavel(nome))) {
    return recusar("barbeiro-repetido");
  }
  const periodos = periodosDe(escala);
  if (!periodos) return recusar("escala-invalida");
  return { ok: true as const, barbeiro: { nome: nome.trim(), periodos } };
}

const horario = (total: number) =>
  [Math.floor(total / 60), total % 60].map((n) => String(n).padStart(2, "0")).join(":");

// A escala a partir dos periodos gravados.
export function escalaDe(periodos: Periodo[]): Escala {
  const emOrdem = [...periodos].sort(
    (a, b) => a.diaDaSemana - b.diaDaSemana || a.inicioMinutos - b.inicioMinutos,
  );
  const porDia = new Map<number, Turno[]>();
  for (const { diaDaSemana, inicioMinutos, fimMinutos } of emOrdem) {
    const turnos = porDia.get(diaDaSemana) ?? [];
    turnos.push({ inicio: horario(inicioMinutos), fim: horario(fimMinutos) });
    porDia.set(diaDaSemana, turnos);
  }
  return [...porDia].map(([dia, turnos]) => ({ dia, turnos }));
}
