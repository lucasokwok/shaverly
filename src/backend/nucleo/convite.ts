export const SENHA_MINIMA = 8;

// O e-mail sem espacos e em minusculas, ou null se nao parecer um endereco.
export function lerEmail(texto: string) {
  const email = texto.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}

// O dono convida um barbeiro sem acesso, com um e-mail nunca usado na Shaverly (RD-026).
export function decidirConvite({
  email,
  jaUsado,
  temAcesso,
}: {
  email: string;
  jaUsado: boolean;
  temAcesso: boolean;
}) {
  const recusar = (erro: "email-invalido" | "email-ja-usado" | "barbeiro-com-acesso") => ({
    ok: false as const,
    erro,
  });
  const lido = lerEmail(email);
  if (!lido) return recusar("email-invalido");
  if (temAcesso) return recusar("barbeiro-com-acesso");
  if (jaUsado) return recusar("email-ja-usado");
  return { ok: true as const, email: lido };
}

// O que o convidado informa para criar a conta, ou null se nao valer.
export function lerAceite({ email, senha }: { email: string; senha: string }) {
  const lido = lerEmail(email);
  return lido && senha.length >= SENHA_MINIMA ? { email: lido, senha } : null;
}
