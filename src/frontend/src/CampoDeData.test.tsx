import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { CampoDeData } from "./CampoDeData.js";

afterEach(cleanup);

function Teste({ inicial = "2026-12-01" }: { inicial?: string }) {
  const [dia, setDia] = useState(inicial);
  return (
    <>
      <label htmlFor="d">Dia</label>
      <CampoDeData id="d" valor={dia} aoMudar={setDia} />
      <output>{dia}</output>
    </>
  );
}
const campo = () => screen.getByLabelText("Dia") as HTMLInputElement;
const iso = () => screen.getByRole("status").textContent;

describe("campo de data", () => {
  it("mostra o dia como dd/mm/aaaa", () => {
    render(<Teste />);
    expect(campo().value).toBe("01/12/2026");
  });

  it("muda o dia quando a data digitada e valida, com as barras no lugar", () => {
    render(<Teste />);
    fireEvent.change(campo(), { target: { value: "07122026" } });

    expect(campo().value).toBe("07/12/2026");
    expect(iso()).toBe("2026-12-07");
  });

  it("nao muda o dia enquanto a data esta incompleta", () => {
    render(<Teste />);
    fireEvent.change(campo(), { target: { value: "0712" } });

    expect(iso()).toBe("2026-12-01");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("explica a data que nao existe e nao muda o dia", () => {
    render(<Teste />);
    fireEvent.change(campo(), { target: { value: "31/02/2026" } });

    expect(screen.getByRole("alert").textContent).toMatch(/dd\/mm\/aaaa/);
    expect(iso()).toBe("2026-12-01");
  });

  it("explica a data incompleta ao sair do campo", () => {
    render(<Teste />);
    fireEvent.change(campo(), { target: { value: "0712" } });
    fireEvent.blur(campo());

    expect(screen.getByRole("alert")).toBeTruthy();
  });

  it("acompanha o dia que muda por fora, no mesmo instante", () => {
    const { rerender } = render(<CampoDeData id="d" valor="2026-12-01" aoMudar={() => {}} />);
    rerender(<CampoDeData id="d" valor="2026-12-09" aoMudar={() => {}} />);

    expect((screen.getByRole("textbox") as HTMLInputElement).value).toBe("09/12/2026");
  });

  it("limpar o campo limpa o dia", () => {
    render(<Teste />);
    fireEvent.change(campo(), { target: { value: "" } });

    expect(iso()).toBe("");
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
