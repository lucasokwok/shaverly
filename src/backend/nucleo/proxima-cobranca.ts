// Mesmo dia do mes seguinte, ou o ultimo dia dele quando nao existe.
export const proximaCobranca = (pagoEm: Date) => somarMeses(pagoEm, 1);

// O inicio do ciclo que veio antes do iniciado em "em".
export const cobrancaAnterior = (em: Date) => somarMeses(em, -1);

function somarMeses(de: Date, meses: number) {
  const data = new Date(de);
  data.setUTCMonth(data.getUTCMonth() + meses);
  // O dia mudou porque o mes de destino e mais curto.
  if (data.getUTCDate() !== de.getUTCDate()) data.setUTCDate(0);
  return data;
}
