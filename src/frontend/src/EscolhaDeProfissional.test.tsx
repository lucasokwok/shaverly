import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EscolhaDeProfissional } from "./EscolhaDeProfissional.js";

const profissionais = [
  { id: "marcos", nome: "Marcos Souza" },
  { id: "rafael", nome: "Rafael Lima" },
];
const equipe = [
  { id: "marcos", rotulo: "Marcos", foto: null, destaque: true },
  { id: "rafael", rotulo: "Rafael", foto: "data:image/jpeg;base64,/9j/AQ==", destaque: false },
];

const opcoes = () => screen.getAllByRole("radio") as HTMLInputElement[];
const cartoes = () => opcoes().map((o) => o.closest("label")!);

afterEach(cleanup);

describe("escolha do profissional pela foto (RD-026)", () => {
  it("poe o sem preferencia primeiro, sem nada marcado", () => {
    render(<EscolhaDeProfissional {...{ profissionais, equipe }} escolhido="" aoEscolher={() => {}} />);

    expect(opcoes().map((o) => o.value)).toEqual(["sem-preferencia", "marcos", "rafael"]);
    expect(opcoes().some((o) => o.checked)).toBe(false);
    expect(opcoes().every((o) => o.required)).toBe(true);
  });

  it("mostra a foto ou a inicial, o primeiro nome e a estrela do destaque", () => {
    render(<EscolhaDeProfissional {...{ profissionais, equipe }} escolhido="" aoEscolher={() => {}} />);

    const [, marcos, rafael] = cartoes();
    expect(marcos!.textContent).toBe("M Marcos ★");
    expect(screen.getByRole("radio", { name: "Marcos Destaque" })).toBeTruthy();
    expect(rafael!.textContent).toBe(" Rafael");
    expect(rafael!.querySelector("img")!.getAttribute("src")).toBe(equipe[1]!.foto);
  });

  it("mostra a foto, a inicial e o sem preferencia no tamanho grande (#276)", () => {
    const { container } = render(
      <EscolhaDeProfissional {...{ profissionais, equipe }} escolhido="" aoEscolher={() => {}} />,
    );

    const avatares = container.querySelectorAll(".avatar");
    expect(avatares).toHaveLength(3);
    for (const avatar of avatares) expect(avatar.classList.contains("grande")).toBe(true);
  });

  it("avisa a escolha e marca o escolhido", () => {
    const aoEscolher = vi.fn();
    const { rerender } = render(
      <EscolhaDeProfissional {...{ profissionais, equipe, aoEscolher }} escolhido="" />,
    );

    fireEvent.click(screen.getByRole("radio", { name: "Rafael" }));
    rerender(<EscolhaDeProfissional {...{ profissionais, equipe, aoEscolher }} escolhido="rafael" />);

    expect(aoEscolher).toHaveBeenCalledWith("rafael");
    expect(opcoes()[2]!.checked).toBe(true);
  });

  it("sem servico escolhido, nao oferece ninguem", () => {
    render(<EscolhaDeProfissional profissionais={[]} equipe={equipe} escolhido="" aoEscolher={() => {}} />);

    expect(screen.queryAllByRole("radio")).toEqual([]);
    expect(screen.getByText("Escolha o serviço.")).toBeTruthy();
  });
});
