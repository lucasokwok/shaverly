import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { GraficoDeBarras } from "./GraficoDeBarras.js";

afterEach(cleanup);

const barras = [
  { rotulo: "Marcos", valorCentavos: 20000 },
  { rotulo: "Rafael", valorCentavos: 10000 },
  { rotulo: "Thiago", valorCentavos: 0 },
];
// O Intl separa o R$ do numero com espaco nao separavel.
const texto = (e: Element) => e.textContent!.replace(/\s/g, " ");
const alturas = (c: HTMLElement) => Array.from(c.querySelectorAll("rect")).map((r) => Number(r.getAttribute("height")));

describe("grafico de barras", () => {
  it("e uma imagem com nome, e cada barra diz o valor", () => {
    render(<GraficoDeBarras titulo="Valor dos serviços por barbeiro" barras={barras} />);

    const figura = screen.getByRole("img", { name: "Valor dos serviços por barbeiro" });
    expect(figura.querySelectorAll("title")).toHaveLength(3);
    expect(texto(figura)).toContain("Marcos: R$ 200,00");
    expect(texto(figura)).toContain("Rafael: R$ 100,00");
    expect(texto(figura)).toContain("Thiago: R$ 0,00");
  });

  it("desenha as barras na proporcao do valor, e o zero sem altura", () => {
    const { container } = render(<GraficoDeBarras titulo="Valor" barras={barras} />);

    const [marcos, rafael, thiago] = alturas(container) as [number, number, number];
    expect(marcos).toBeGreaterThan(0);
    expect(rafael).toBeCloseTo(marcos / 2, 5);
    expect(thiago).toBe(0);
  });

  it("escreve o rotulo de cada barra quando sao poucas e pula alguns quando sao muitas", () => {
    const { container, rerender } = render(<GraficoDeBarras titulo="Valor" barras={barras} />);
    expect(Array.from(container.querySelectorAll("text.rotulo")).map((t) => t.textContent)).toEqual([
      "Marcos",
      "Rafael",
      "Thiago",
    ]);

    const dias = Array.from({ length: 30 }, (_, i) => ({ rotulo: `${String(i + 1).padStart(2, "0")}/12`, valorCentavos: 100 }));
    rerender(<GraficoDeBarras titulo="Valor" barras={dias} />);
    const rotulos = Array.from(container.querySelectorAll("text.rotulo")).map((t) => t.textContent);
    expect(rotulos.length).toBeLessThan(30);
    expect(rotulos[0]).toBe("01/12");
  });

  it("mostra sobre a barra o texto de marca quando a barra o traz, em vez do valor (#284)", () => {
    const { container } = render(
      <GraficoDeBarras
        titulo="Valor"
        barras={[
          { rotulo: "01/12", valorCentavos: 4000, sobre: "2", detalhe: "2 serviços" },
          { rotulo: "02/12", valorCentavos: 0, sobre: "0" },
        ]}
      />,
    );

    expect(Array.from(container.querySelectorAll("text.valor")).map((t) => t.textContent)).toEqual(["2", "0"]);
    expect(texto(container)).toContain("01/12: 2 serviços, R$ 40,00");
  });

  it("nao desenha nada sem barras", () => {
    const { container } = render(<GraficoDeBarras titulo="Valor" barras={[]} />);
    expect(container.querySelector("svg")).toBeNull();
  });
});
