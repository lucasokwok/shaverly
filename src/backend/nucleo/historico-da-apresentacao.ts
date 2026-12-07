// Gera agendamentos fictícios para a apresentação. Puro: a mesma semente dá sempre o mesmo resultado.
export type EntradaDoHistorico = {
  semente: number;
  // Dias locais "AAAA-MM-DD": do primeiro do passado ao ultimo do passado, e ate onde vai o futuro.
  desde: string;
  ate: string;
  futuroAte: string;
  equipe: { id: string; trabalhaAosSabados: boolean }[];
  servicos: {
    id: string;
    duracaoMinutos: number;
    precoCentavos: number;
    profissionais: string[];
  }[];
  fichas: string[];
  // De 0 a 1: quanto do expediente o passado ocupa.
  ocupacao: number;
};

export type AgendamentoGerado = {
  profissionalId: string;
  servicoId: string;
  fichaId: string;
  inicio: Date;
  fim: Date;
  precoCentavos: number;
  situacao: "agendado" | "concluido" | "falta" | "cancelado";
  situacaoAlteradaEm: Date | null;
  canceladoPor: "cliente" | "barbearia" | null;
};

const GRADE = 15;
// Sao Paulo, sem horario de verao desde 2019.
const FUSO_EM_HORAS = 3;

// Segunda a sexta com almoco; sabado de manha, para quem trabalha aos sabados; domingo fechado.
export function periodosDoDia(diaDaSemana: number, trabalhaAosSabados: boolean) {
  if (diaDaSemana === 0) return [];
  if (diaDaSemana === 6) return trabalhaAosSabados ? [{ de: 9 * 60, ate: 14 * 60 }] : [];
  return [
    { de: 9 * 60, ate: 12 * 60 },
    { de: 13 * 60, ate: 19 * 60 },
  ];
}

// mulberry32: um sorteio pequeno e repetivel.
export function sorteio(semente: number) {
  let s = semente >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function diasEntre(desde: string, ate: string) {
  const dias: string[] = [];
  const fim = Date.parse(`${ate}T00:00:00Z`);
  for (let t = Date.parse(`${desde}T00:00:00Z`); t <= fim; t += 86_400_000) {
    dias.push(new Date(t).toISOString().slice(0, 10));
  }
  return dias;
}

export function gerarAgenda(entrada: EntradaDoHistorico): AgendamentoGerado[] {
  const { desde, ate, futuroAte, equipe, servicos, fichas, ocupacao } = entrada;
  const sortear = sorteio(entrada.semente);
  const sortearDe = <T>(lista: T[]) => lista[Math.floor(sortear() * lista.length)]!;
  // Os primeiros 20% sao os habituais, que voltam mais.
  const habituais = fichas.slice(0, Math.max(1, Math.round(fichas.length * 0.2)));
  const ocupadas = new Map<string, { inicio: number; fim: number }[]>();
  const livre = (ficha: string, inicio: number, fim: number) =>
    !(ocupadas.get(ficha) ?? []).some((o) => inicio < o.fim && o.inicio < fim);

  const agenda: AgendamentoGerado[] = [];
  for (const dia of diasEntre(desde, futuroAte)) {
    const passado = dia <= ate;
    const meiaNoite = Date.parse(`${dia}T00:00:00Z`) + FUSO_EM_HORAS * 3_600_000;
    const diaDaSemana = new Date(`${dia}T00:00:00Z`).getUTCDay();
    const taxa = passado ? ocupacao : ocupacao * 0.6;

    for (const { id: profissionalId, trabalhaAosSabados } of equipe) {
      const dele = servicos.filter((s) => s.profissionais.includes(profissionalId));
      for (const periodo of periodosDoDia(diaDaSemana, trabalhaAosSabados)) {
        let cursor = periodo.de;
        while (cursor < periodo.ate) {
          const servico = sortearDe(dele);
          if (cursor + servico.duracaoMinutos > periodo.ate) break;
          if (sortear() > taxa) {
            cursor += GRADE * (1 + Math.floor(sortear() * 3));
            continue;
          }
          const inicioMs = meiaNoite + cursor * 60_000;
          const fimMs = inicioMs + servico.duracaoMinutos * 60_000;
          let ficha: string | null = null;
          for (let t = 0; t < 12 && !ficha; t++) {
            const candidata = sortear() < 0.45 ? sortearDe(habituais) : sortearDe(fichas);
            if (livre(candidata, inicioMs, fimMs)) ficha = candidata;
          }
          if (ficha) {
            ocupadas.set(ficha, [...(ocupadas.get(ficha) ?? []), { inicio: inicioMs, fim: fimMs }]);
            const inicio = new Date(inicioMs);
            const fim = new Date(fimMs);
            const sorte = sortear();
            const situacao = !passado
              ? "agendado"
              : sorte < 0.84
                ? "concluido"
                : sorte < 0.92
                  ? "falta"
                  : "cancelado";
            agenda.push({
              profissionalId,
              servicoId: servico.id,
              fichaId: ficha,
              inicio,
              fim,
              precoCentavos: servico.precoCentavos,
              situacao,
              // Concluido e falta valem a partir do fim; cancelado, duas horas antes.
              situacaoAlteradaEm:
                situacao === "agendado"
                  ? null
                  : situacao === "cancelado"
                    ? new Date(inicioMs - 2 * 3_600_000)
                    : fim,
              canceladoPor:
                situacao === "cancelado" ? (sortear() < 0.7 ? "cliente" : "barbearia") : null,
            });
          }
          // O proximo horario volta para a grade, como os horarios que o sistema oferece.
          cursor = Math.ceil((cursor + servico.duracaoMinutos) / GRADE) * GRADE;
        }
      }
    }
  }
  return agenda;
}
