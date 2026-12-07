// A data na tela e dd/mm/aaaa; por dentro, e a data ISO (aaaa-mm-dd).
export function paraTexto(iso: string) {
  const [ano, mes, dia] = iso.split("-");
  return ano && mes && dia ? `${dia}/${mes}/${ano}` : "";
}

// A data ISO do texto "dd/mm/aaaa", ou null se nao for um dia que existe.
export function deTexto(texto: string) {
  const achou = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(texto);
  if (!achou) return null;
  const [, dia, mes, ano] = achou;
  const data = new Date(Date.UTC(Number(ano), Number(mes) - 1, Number(dia)));
  const confere =
    data.getUTCFullYear() === Number(ano) &&
    data.getUTCMonth() === Number(mes) - 1 &&
    data.getUTCDate() === Number(dia);
  return confere ? `${ano}-${mes}-${dia}` : null;
}

// Fica so com os numeros e poe as barras: "0712" vira "07/12".
export function mascarar(digitado: string) {
  const n = digitado.replace(/\D/g, "").slice(0, 8);
  return [n.slice(0, 2), n.slice(2, 4), n.slice(4)].filter(Boolean).join("/");
}
