// A foto chega ja reduzida pelo navegador a um quadrado pequeno (RD-026).
export const TAMANHO_MAXIMO = 100_000;

// Cada formato aceito se reconhece pelos primeiros bytes, lidos como um caractere cada.
const formatos: Record<string, (bytes: string) => boolean> = {
  "image/jpeg": (b) => b.startsWith("\xff\xd8\xff"),
  "image/png": (b) => b.startsWith("\x89PNG\r\n\x1a\n"),
  "image/webp": (b) => b.startsWith("RIFF") && b.slice(8, 12) === "WEBP",
};

// Confere um endereco "data:" com a imagem em base64: o formato dito, o conteudo e o
// tamanho. A imagem nao e reprocessada.
export function lerFoto(foto: string) {
  const recusar = (erro: "foto-invalida" | "foto-grande") => ({ ok: false as const, erro });
  const partes = /^data:(image\/[a-z]+);base64,([A-Za-z0-9+/]+={0,2})$/.exec(foto);
  if (!partes || partes[2]!.length % 4 !== 0) return recusar("foto-invalida");
  const bytes = atob(partes[2]!);
  if (!formatos[partes[1]!]?.(bytes)) return recusar("foto-invalida");
  if (bytes.length > TAMANHO_MAXIMO) return recusar("foto-grande");
  return { ok: true as const };
}
