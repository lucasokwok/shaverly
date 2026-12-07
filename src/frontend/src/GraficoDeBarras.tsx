import { moeda } from "./textos.js";

export type Barra = {
  rotulo: string;
  // O nome completo, para quem passa o cursor ou usa leitor de tela; sem ele vale o rotulo.
  nome?: string;
  valorCentavos: number;
  // O texto sobre a barra, no lugar do valor, e o que o titulo diz antes do valor (#284).
  sobre?: string;
  detalhe?: string;
};

const ALTURA = 130;
const reais = (centavos: number) => moeda.format(centavos / 100);

// Barras de valores em reais, em SVG proprio e com as cores do tema (RD-028). O valor de cada
// barra vem tambem no titulo dela, para quem nao enxerga o desenho.
export function GraficoDeBarras({ titulo, barras }: { titulo: string; barras: Barra[] }) {
  if (barras.length === 0) return null;
  const n = barras.length;
  const maior = Math.max(...barras.map((b) => b.valorCentavos));
  const espaco = 640 / n;
  const largura = Math.max(3, Math.min(56, Math.floor(espaco * 0.65)));
  const intervalo = Math.max(1, Math.floor(espaco * 0.35));
  const passo = largura + intervalo;
  const total = n * passo + 24;
  const poucas = n <= 8;
  // Com muitas barras, so alguns rotulos cabem: o primeiro e a cada tantos.
  const cada = n > 10 ? Math.ceil(n / 10) : 1;

  return (
    <figure className="grafico">
      <figcaption>{titulo}</figcaption>
      <svg viewBox={`0 0 ${total} ${ALTURA + 44}`} role="img" aria-label={titulo}>
        <line x1="8" x2={total - 8} y1={ALTURA + 20} y2={ALTURA + 20} />
        {barras.map((b, i) => {
          const altura = maior > 0 ? (b.valorCentavos / maior) * ALTURA : 0;
          const x = 12 + i * passo;
          return (
            <g key={`${b.rotulo} ${i}`}>
              <title>{`${b.nome ?? b.rotulo}: ${b.detalhe ? `${b.detalhe}, ` : ""}${reais(b.valorCentavos)}`}</title>
              <rect x={x} y={ALTURA + 20 - altura} width={largura} height={altura} rx="2" />
              {(poucas || b.sobre !== undefined) && (
                <text className="valor" x={x + largura / 2} y={ALTURA + 14 - altura}>
                  {b.sobre ?? reais(b.valorCentavos)}
                </text>
              )}
              {i % cada === 0 && (
                <text className="rotulo" x={x + largura / 2} y={ALTURA + 38}>
                  {b.rotulo}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </figure>
  );
}
