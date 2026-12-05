const LADO = 256;
export const TIPOS_DE_FOTO = ["image/jpeg", "image/png", "image/webp"];
export const TAMANHO_DO_ARQUIVO = 5 * 1024 * 1024;

// O maior quadrado do meio da imagem (RD-026).
export function recorteCentral(largura: number, altura: number) {
  const lado = Math.min(largura, altura);
  return { x: (largura - lado) / 2, y: (altura - lado) / 2, lado };
}

// Recorta pelo centro e reduz no navegador, devolvendo um endereco "data:" em JPEG.
export async function reduzirFoto(arquivo: File) {
  const imagem = await createImageBitmap(arquivo);
  const tela = document.createElement("canvas");
  tela.width = tela.height = LADO;
  const desenho = tela.getContext("2d")!;
  // O JPEG nao tem transparencia: sem o fundo, ela ficaria preta.
  desenho.fillStyle = "#fff";
  desenho.fillRect(0, 0, LADO, LADO);
  const { x, y, lado } = recorteCentral(imagem.width, imagem.height);
  desenho.drawImage(imagem, x, y, lado, lado, 0, 0, LADO, LADO);
  imagem.close();
  return tela.toDataURL("image/jpeg", 0.85);
}
