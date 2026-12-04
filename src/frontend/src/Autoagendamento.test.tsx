import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Autoagendamento } from "./Autoagendamento.js";

const ALFA = "00000000-0000-4000-8000-0000000000a1";
const servicos = [
  {
    id: "corte",
    nome: "Corte",
    duracaoMinutos: 45,
    precoCentavos: 5000,
    profissionais: [
      { id: "rafael", nome: "Rafael" },
      { id: "marcos", nome: "Marcos" },
    ],
  },
  {
    id: "barba",
    nome: "Barba",
    duracaoMinutos: 30,
    precoCentavos: 3500,
    profissionais: [{ id: "marcos", nome: "Marcos" }],
  },
];

// A rede e a fronteira do frontend, por isso apenas o fetch e substituido.
function apiResponde({
  catalogo = servicos,
  horarios = ["09:00", "09:15"],
  // A resposta ao agendar, quando diferente do sucesso.
  agendar = () => Response.json({ id: "novo" }, { status: 201 }),
} = {}) {
  const pedidos: string[] = [];
  const enviados: unknown[] = [];
  vi.stubGlobal("fetch", async (url: string, opcoes?: RequestInit) => {
    pedidos.push(url);
    if (opcoes?.method === "POST") {
      enviados.push({ url, corpo: JSON.parse(String(opcoes.body)) as unknown });
      return agendar();
    }
    if (url === "/api/barbearias") {
      return Response.json({
        barbearias: [
          { id: ALFA, nome: "Alfa" },
          { id: "beta", nome: "Beta" },
        ],
      });
    }
    if (url === `/api/barbearias/${ALFA}/catalogo`) {
      return Response.json({ dias: ["2026-12-01", "2026-12-02"], servicos: catalogo });
    }
    return Response.json({ horarios });
  });
  return Object.assign(pedidos, { enviados });
}

// Escolhe Barba com Marcos, terca-feira as 09:15, na barbearia Alfa.
async function escolherHorario() {
  await screen.findByRole("button", { name: "Alfa" });
  clicar("Alfa");
  await screen.findByLabelText("Serviço");
  escolher("Serviço", "barba");
  escolher("Profissional", "marcos");
  escolher("Dia", "2026-12-01");
  await screen.findByRole("option", { name: "09:15" });
  escolher("Horário", "09:15");
}

const escolher = (rotulo: string, valor: string) =>
  fireEvent.change(screen.getByLabelText(rotulo), { target: { value: valor } });
const clicar = (nome: string) => fireEvent.click(screen.getByRole("button", { name: nome }));
const opcoes = (rotulo: string) =>
  // O formato de moeda usa espaco fixo depois do "R$"; \s tambem o reconhece.
  Array.from((screen.getByLabelText(rotulo) as HTMLSelectElement).options).map((o) =>
    o.text.replace(/\s+/g, " "),
  );

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

// O cliente escolhe a barbearia, o servico, o profissional, o dia e o horario (RF-074).
describe("autoagendamento", () => {
  it("leva da lista de barbearias ate os horarios livres", async () => {
    const pedidos = apiResponde();
    render(<Autoagendamento />);

    await screen.findByRole("button", { name: "Alfa" });
    clicar("Alfa");
    await screen.findByLabelText("Serviço");
    expect(opcoes("Serviço")).toEqual([
      "Escolha",
      "Corte · 45 min · R$ 50,00",
      "Barba · 30 min · R$ 35,00",
    ]);

    escolher("Serviço", "barba");
    expect(opcoes("Profissional")).toEqual(["Escolha", "Marcos"]);
    escolher("Profissional", "marcos");
    escolher("Dia", "2026-12-01");
    await screen.findByRole("option", { name: "09:15" });
    escolher("Horário", "09:15");

    expect(pedidos).toContain(
      `/api/barbearias/${ALFA}/horarios?servicoId=barba&profissionalId=marcos&data=2026-12-01`,
    );
  });

  it("avisa quando o dia nao tem horario livre", async () => {
    apiResponde({ horarios: [] });
    render(<Autoagendamento />);

    await screen.findByRole("button", { name: "Alfa" });
    clicar("Alfa");
    await screen.findByLabelText("Serviço");
    escolher("Serviço", "corte");
    escolher("Profissional", "rafael");
    escolher("Dia", "2026-12-02");

    expect(await screen.findByText("Nenhum horário livre neste dia.")).toBeTruthy();
  });

  it("avisa a barbearia sem servicos e volta a lista", async () => {
    apiResponde({ catalogo: [] });
    render(<Autoagendamento />);

    await screen.findByRole("button", { name: "Alfa" });
    clicar("Alfa");

    expect(
      await screen.findByText("Esta barbearia ainda não tem serviços para agendar."),
    ).toBeTruthy();
    clicar("Voltar às barbearias");
    expect(await screen.findByRole("button", { name: "Beta" })).toBeTruthy();
  });

  it("agenda o horario escolhido e mostra a confirmacao", async () => {
    const pedidos = apiResponde();
    render(<Autoagendamento />);

    await escolherHorario();
    clicar("Agendar");

    expect(await screen.findByText("Agendamento confirmado.")).toBeTruthy();
    const confirmacao = document.body.textContent!.replace(/\s+/g, " ");
    expect(confirmacao).toContain("Alfa: Barba com Marcos, terça-feira, 01/12, às 09:15. R$ 35,00");
    expect(pedidos.enviados).toEqual([
      {
        url: `/api/barbearias/${ALFA}/agendamentos`,
        corpo: { servicoId: "barba", profissionalId: "marcos", inicio: "2026-12-01T09:15" },
      },
    ]);

    clicar("Fazer outro agendamento nesta barbearia");
    expect((await screen.findByLabelText<HTMLSelectElement>("Serviço")).value).toBe("");
    expect(screen.getByRole("button", { name: "Voltar às barbearias" })).toBeTruthy();
  });

  it("avisa quando o cliente ja tem agendamento no horario e continua na escolha", async () => {
    apiResponde({
      agendar: () => Response.json({ erro: "cliente-ocupado" }, { status: 422 }),
    });
    render(<Autoagendamento />);

    await escolherHorario();
    clicar("Agendar");

    expect(await screen.findByText("Você já tem um agendamento neste horário.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Agendar" })).toBeTruthy();
  });
});
