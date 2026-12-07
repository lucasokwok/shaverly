import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BotoesDeDia } from "./EscolhaDeHorario.js";

afterEach(cleanup);

// Segunda 07/12/2026 e os 7 dias seguintes: o que o servidor libera.
const dias = Array.from({ length: 8 }, (_, i) => `2026-12-${String(7 + i).padStart(2, "0")}`);

describe("botoes de dia do cliente", () => {
  it("mostra hoje e os 7 dias seguintes, com o dia da semana e dd/mm", () => {
    render(<BotoesDeDia dias={dias} escolhido="" aoEscolher={() => {}} />);

    const rotulos = screen.getAllByRole("radio").map((r) => r.closest("label")!.textContent);
    expect(rotulos).toEqual([
      "Hoje 07/12",
      "ter 08/12",
      "qua 09/12",
      "qui 10/12",
      "sex 11/12",
      "sáb 12/12",
      "dom 13/12",
      "seg 14/12",
    ]);
  });

  it("escolhe o dia ao acionar o botao e marca o escolhido", () => {
    const aoEscolher = vi.fn();
    const { rerender } = render(<BotoesDeDia dias={dias} escolhido="" aoEscolher={aoEscolher} />);

    fireEvent.click(screen.getByLabelText("qua 09/12"));
    expect(aoEscolher).toHaveBeenCalledWith("2026-12-09");

    rerender(<BotoesDeDia dias={dias} escolhido="2026-12-09" aoEscolher={aoEscolher} />);
    expect((screen.getByLabelText("qua 09/12") as HTMLInputElement).checked).toBe(true);
    expect((screen.getByLabelText("ter 08/12") as HTMLInputElement).checked).toBe(false);
  });

  it("agrupa os botoes sob o titulo Dia", () => {
    render(<BotoesDeDia dias={dias} escolhido="" aoEscolher={() => {}} />);
    expect(screen.getByRole("group", { name: "Dia" })).toBeTruthy();
  });
});
