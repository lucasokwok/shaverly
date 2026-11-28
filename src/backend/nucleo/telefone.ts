export type Telefone =
  | { tipo: "ausente" }
  | { tipo: "invalido" }
  | { tipo: "valido"; telefone: string };

// Numero brasileiro com DDD: 10 ou 11 digitos (RD-009).
export function lerTelefone(informado: string): Telefone {
  if (informado.trim() === "") return { tipo: "ausente" };
  const digitos = informado.replace(/[\s()-]/g, "");
  return /^\d{10,11}$/.test(digitos)
    ? { tipo: "valido", telefone: digitos }
    : { tipo: "invalido" };
}
