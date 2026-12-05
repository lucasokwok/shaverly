import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Barbeiros } from "./Barbeiros.js";

const segunda = [
  {
    dia: 1,
    turnos: [
      { inicio: "09:00", fim: "12:00" },
      { inicio: "13:00", fim: "18:00" },
    ],
  },
];

// A rede e a fronteira do frontend, por isso apenas o fetch e substituido.
function apiResponde(recusa = "") {
  const barbeiros = [{ id: "r", nome: "Rafael", escala: segunda }];
  const enviados: { url: string; corpo: unknown }[] = [];
  vi.stubGlobal("fetch", async (url: string, opcoes?: RequestInit) => {
    if (!opcoes?.method) return Response.json({ barbeiros, escalaPadrao: segunda });
    const corpo = JSON.parse(String(opcoes.body)) as { nome: string; escala: typeof segunda };
    enviados.push({ url, corpo });
    if (recusa) return Response.json({ erro: recusa }, { status: 422 });
    if (opcoes.method === "POST") {
      barbeiros.push({ id: "j", ...corpo });
      return Response.json({ id: "j" }, { status: 201 });
    }
    return new Response(null, { status: 204 });
  });
  return enviados;
}

const quadro = async (nome: string | RegExp) => within(await screen.findByRole("group", { name: nome }));
const campo = (q: Awaited<ReturnType<typeof quadro>>, rotulo: string) =>
  q.getByLabelText(rotulo) as HTMLInputElement;
const mudar = (q: Awaited<ReturnType<typeof quadro>>, rotulo: string, valor: string) =>
  fireEvent.change(campo(q, rotulo), { target: { value: valor } });

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("barbeiros do dono (RD-026)", () => {
  it("mostra a escala atual e grava os turnos e as folgas", async () => {
    const enviados = apiResponde();
    const aoMudar = vi.fn();
    render(<Barbeiros aoMudar={aoMudar} />);
    const rafael = await quadro("Rafael");
    expect(campo(rafael, "Segunda").checked).toBe(true);
    expect(campo(rafael, "Terça").checked).toBe(false);
    expect(campo(rafael, "Segunda: fim do 2º turno").value).toBe("18:00");

    mudar(rafael, "Segunda: início do 2º turno", "");
    mudar(rafael, "Segunda: fim do 2º turno", "");
    fireEvent.click(campo(rafael, "Terça"));
    mudar(rafael, "Terça: início do 1º turno", "10:00");
    mudar(rafael, "Terça: fim do 1º turno", "14:00");
    fireEvent.click(rafael.getByRole("button", { name: "Salvar" }));

    expect(await screen.findByText("Salvo.")).toBeTruthy();
    expect(aoMudar).toHaveBeenCalledTimes(1);
    expect(enviados).toEqual([
      {
        url: "/api/barbeiros/r",
        corpo: {
          nome: "Rafael",
          escala: [
            { dia: 1, turnos: [{ inicio: "09:00", fim: "12:00" }] },
            { dia: 2, turnos: [{ inicio: "10:00", fim: "14:00" }] },
          ],
        },
      },
    ]);
  });

  it("cria o barbeiro com o horario padrao preenchido e o mostra na lista", async () => {
    const enviados = apiResponde();
    render(<Barbeiros aoMudar={() => {}} />);
    const novo = await quadro("Novo barbeiro");
    expect(campo(novo, "Segunda").checked).toBe(true);

    mudar(novo, "Nome", "Joana Dias");
    fireEvent.click(novo.getByRole("button", { name: "Cadastrar barbeiro" }));

    expect(await screen.findByRole("group", { name: "Joana Dias" })).toBeTruthy();
    expect(campo(novo, "Nome").value).toBe("");
    expect(enviados).toEqual([{ url: "/api/barbeiros", corpo: { nome: "Joana Dias", escala: segunda } }]);
  });

  it("mostra o motivo da recusa e mantem o digitado", async () => {
    apiResponde("barbeiro-repetido");
    render(<Barbeiros aoMudar={() => {}} />);
    const novo = await quadro("Novo barbeiro");

    mudar(novo, "Nome", "rafael");
    fireEvent.click(novo.getByRole("button", { name: "Cadastrar barbeiro" }));

    expect(await screen.findByText("Já existe um barbeiro com este nome.")).toBeTruthy();
    expect(campo(novo, "Nome").value).toBe("rafael");
  });
});
