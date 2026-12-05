// Mesmo dia do mes seguinte, ou o ultimo dia dele quando nao existe.
export function proximaCobranca(pagoEm: Date) {
  const proxima = new Date(pagoEm);
  proxima.setUTCMonth(proxima.getUTCMonth() + 1);
  // O dia mudou porque o mes seguinte e mais curto.
  if (proxima.getUTCDate() !== pagoEm.getUTCDate()) proxima.setUTCDate(0);
  return proxima;
}
