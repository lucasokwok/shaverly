import { instanteNoFuso } from "./horario.js";

export const DIAS_DE_ANTECEDENCIA = 7;

export type Periodo = { diaDaSemana: number; inicioMinutos: number; fimMinutos: number };
export type Intervalo = { inicio: Date; fim: Date };

// Hoje e os dias seguintes que aceitam agendamento, como "AAAA-MM-DD" no fuso (RD-014).
export function diasAgendaveis(agora: Date, fuso: string): string[] {
  const hoje = new Intl.DateTimeFormat("sv-SE", { timeZone: fuso }).format(agora);
  return Array.from({ length: DIAS_DE_ANTECEDENCIA + 1 }, (_, n) =>
    new Date(Date.parse(`${hoje}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10),
  );
}

export function horariosLivres(consulta: {
  data: string;
  agora: Date;
  fuso: string;
  intervaloMinutos: number;
  duracaoMinutos: number;
  expediente: Periodo[];
  ocupados: Intervalo[];
}): string[] {
  const { data, agora, fuso, intervaloMinutos, duracaoMinutos, expediente, ocupados } = consulta;
  if (!diasAgendaveis(agora, fuso).includes(data)) return [];

  const diaDaSemana = new Date(`${data}T00:00:00Z`).getUTCDay();
  const livres: string[] = [];

  for (const periodo of expediente.filter((p) => p.diaDaSemana === diaDaSemana)) {
    const ultimo = periodo.fimMinutos - duracaoMinutos;
    for (let m = periodo.inicioMinutos; m <= ultimo; m += intervaloMinutos) {
      const horario = `${doisDigitos(Math.floor(m / 60))}:${doisDigitos(m % 60)}`;
      const inicio = instanteNoFuso(`${data}T${horario}`, fuso);
      if (!inicio || inicio <= agora) continue;
      const fim = new Date(inicio.getTime() + duracaoMinutos * 60_000);
      if (ocupados.some((o) => sobrepoe({ inicio, fim }, o))) continue;
      livres.push(horario);
    }
  }

  return livres.sort();
}

// Terminar exatamente quando o outro comeca nao e sobreposicao.
export function sobrepoe(a: Intervalo, b: Intervalo): boolean {
  return a.inicio < b.fim && b.inicio < a.fim;
}

const doisDigitos = (n: number) => String(n).padStart(2, "0");
