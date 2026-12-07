import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Login } from "./Login.js";

afterEach(cleanup);

describe("tela de login", () => {
  it("leva para a landing page em /sobre (RD-028)", () => {
    render(<Login aviso="" aoEntrar={async () => {}} aoCriarConta={() => {}} aoSerConvidado={() => {}} />);

    const link = screen.getByRole("link", { name: "Conheça o Shaverly" });
    expect(link.getAttribute("href")).toBe("/sobre");
  });

  it("o link fica no canto superior esquerdo, em verde oliva (#282)", () => {
    render(<Login aviso="" aoEntrar={async () => {}} aoCriarConta={() => {}} aoSerConvidado={() => {}} />);

    const { classList } = screen.getByRole("link", { name: "Conheça o Shaverly" });
    expect(classList.contains("canto")).toBe(true);
    expect(classList.contains("principal")).toBe(true);
  });
});
