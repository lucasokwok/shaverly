// Converte um horario local ("2026-12-01T14:30") no instante correspondente.
// Devolve null se o horario nao existir naquele fuso.
export function instanteNoFuso(local: string, fuso: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local)) return null;
  const comoUtc = Date.parse(`${local}:00Z`);
  if (Number.isNaN(comoUtc)) return null;

  const formato = new Intl.DateTimeFormat("sv-SE", {
    timeZone: fuso,
    dateStyle: "short",
    timeStyle: "short",
    hourCycle: "h23",
  });
  const localDe = (instante: number) => formato.format(instante).replace(" ", "T");

  // Os deslocamentos de um dia antes e de um dia depois cobrem as mudancas de horario.
  const umDia = 24 * 60 * 60 * 1000;
  for (const referencia of [comoUtc - umDia, comoUtc + umDia]) {
    const deslocamento = Date.parse(`${localDe(referencia)}:00Z`) - referencia;
    const instante = comoUtc - deslocamento;
    if (localDe(instante) === local) return new Date(instante);
  }
  return null;
}

// O dia ("AAAA-MM-DD") de um instante no fuso.
export function diaNoFuso(fuso: string) {
  const formato = new Intl.DateTimeFormat("sv-SE", { timeZone: fuso });
  return (instante: Date) => formato.format(instante);
}
