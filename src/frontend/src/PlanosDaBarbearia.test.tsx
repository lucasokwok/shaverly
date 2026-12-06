import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PlanosDaBarbearia } from "./PlanosDaBarbearia.js";

const familia = { id: "p1", nome: "Família", descricao: "", precoCentavos: 15000, servicos: [] };
const pendente = {
  id: "a1",
  plano: "Família",
  precoCentavos: 15000,
  situacao: "pendente",
  urlDePagamento: "/pagamento-simulado/falso_1",
  cicloFim: null as string | null,
};

// A rede e a fronteira do frontend. A assinatura muda como o servidor faria.
function apiResponde(inicial: typeof pendente | null = null, recusa = "", saldo: object | null = null) {
  let assinatura = inicial;
  const enviados: string[] = [];
  vi.stubGlobal("fetch", async (url: string, opcoes?: RequestInit) => {
    if (url.endsWith("/saldo")) return Response.json({ saldo });
    if (opcoes?.method !== "POST") {
      return url.endsWith("/planos")
        ? Response.json({ planos: [familia] })
        : Response.json({ assinatura });
    }
    enviados.push(`${url.replace("/api/barbearias/b1", "")} ${String(opcoes.body ?? "")}`.trim());
    if (recusa) return Response.json({ erro: recusa }, { status: 503 });
    if (url.endsWith("/assinaturas")) {
      assinatura = pendente;
      return Response.json({ id: "a1" }, { status: 201 });
    }
    if (url.endsWith("/cancelamento")) {
      assinatura = { ...assinatura!, situacao: "cancelada", aoCancelar: [] } as typeof pendente;
    } else if (url.endsWith("/abandono")) assinatura = null;
    else if (String(opcoes.body).includes("recusado") && assinatura?.situacao === "ativa") {
      assinatura = { ...assinatura, situacao: "em-atraso" };
    } else if (String(opcoes.body).includes("confirmado")) {
      assinatura = { ...pendente, situacao: "ativa", cicloFim: "2027-01-04T15:00:00.000Z" };
    }
    return new Response(null, { status: 204 });
  });
  return enviados;
}

const abrir = () => render(<PlanosDaBarbearia barbeariaId="b1" />);
const clicar = async (nome: string) =>
  fireEvent.click(await screen.findByRole("button", { name: nome }));
const botao = (nome: string) => screen.queryByRole("button", { name: nome });
const texto = () => document.body.textContent!.replace(/\s+/g, " ");

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("assinatura pela tela (RD-023)", () => {
  it("assina, aprova o pagamento simulado e mostra a assinatura ativa", async () => {
    const enviados = apiResponde();
    abrir();

    await clicar("Assinar");
    expect(await screen.findByRole("heading", { name: "Pagamento simulado" })).toBeTruthy();
    expect(botao("Assinar")).toBeNull();
    expect(document.querySelector("input")).toBeNull();
    await clicar("Aprovar");

    expect(await screen.findByText(/Ativa/)).toBeTruthy();
    expect(texto()).toContain("Família · R$ 150,00 por mês · Ativa · ciclo até 04/01/2027");
    expect(botao("Aprovar")).toBeNull();
    expect(enviados).toEqual([
      '/assinaturas {"planoId":"p1"}',
      '/assinaturas/a1/simulacao {"resultado":"confirmado"}',
    ]);
  });

  it("ignora a resposta que chega depois de sair da barbearia", async () => {
    apiResponde(pendente);
    const aoCarregar = vi.fn();
    const { unmount } = render(<PlanosDaBarbearia barbeariaId="b1" aoCarregar={aoCarregar} />);
    unmount();

    await new Promise((pronto) => setTimeout(pronto, 20));

    expect(aoCarregar).not.toHaveBeenCalled();
  });

  it("avisa a recusa e continua pendente", async () => {
    apiResponde(pendente);
    abrir();

    await clicar("Recusar");

    expect(await screen.findByText("Pagamento recusado. A assinatura continua pendente.")).toBeTruthy();
    expect(botao("Aprovar")).toBeTruthy();
  });

  it("desiste da pendente e pode assinar de novo", async () => {
    apiResponde(pendente);
    abrir();

    await clicar("Desistir");

    expect(await screen.findByRole("button", { name: "Assinar" })).toBeTruthy();
    expect(botao("Desistir")).toBeNull();
  });

  const ativa = { ...pendente, situacao: "ativa", cicloFim: "2027-01-04T15:00:00.000Z" };

  it("simula a recusa da proxima cobranca e depois o pagamento (RF-086)", async () => {
    const enviados = apiResponde(ativa);
    const aoMudar = vi.fn();
    render(<PlanosDaBarbearia barbeariaId="b1" aoMudar={aoMudar} />);

    await clicar("Simular recusa da próxima cobrança");
    await clicar("Simular pagamento");

    expect(await screen.findByRole("button", { name: "Simular recusa da próxima cobrança" }))
      .toBeTruthy();
    expect(aoMudar).toHaveBeenCalledTimes(2);
    expect(enviados).toEqual([
      '/assinaturas/a1/simulacao {"resultado":"recusado"}',
      '/assinaturas/a1/simulacao {"resultado":"confirmado"}',
    ]);
  });

  it("nao oferece simulacao com um gateway real", async () => {
    apiResponde({ ...ativa, urlDePagamento: "https://asaas.example/c" });
    abrir();

    await screen.findByRole("heading", { name: "Minha assinatura" });

    expect(screen.queryByRole("button", { name: /Simular/ })).toBeNull();
  });

  it("mostra o saldo do ciclo junto da assinatura (RF-085)", async () => {
    apiResponde(ativa, "", {
      plano: "Família",
      emAtraso: false,
      ate: "2027-01-04T15:00:00.000Z",
      servicos: [
        { servico: "Corte", titular: { restantes: 1, total: 2 }, dependentes: { restantes: 0, total: 1 } },
        { servico: "Barba", titular: null, dependentes: { restantes: 1, total: 1 } },
      ],
    });
    abrir();

    expect(await screen.findByText("Saldo do plano Família no ciclo até 04/01/2027:")).toBeTruthy();
    expect(texto()).toContain("Corte: titular, 1 de 2 restantes; dependentes, 0 de 1 restantes");
    expect(texto()).toContain("Barba: dependentes, 1 de 1 restantes");
  });

  it("em atraso avisa no lugar das quantidades (RF-086)", async () => {
    apiResponde({ ...ativa, situacao: "em-atraso" }, "", { plano: "Família", emAtraso: true });
    abrir();

    expect(await screen.findByText("Pagamento em atraso: novos agendamentos saem avulsos."))
      .toBeTruthy();
    expect(texto()).not.toContain("restantes");
  });

  const comAgendamento = {
    ...ativa,
    aoCancelar: [
      {
        inicio: "2027-01-06T13:00:00.000Z",
        fuso: "America/Sao_Paulo",
        servico: "Corte",
        profissional: "Rafael",
        dependente: "Pedro",
      },
    ],
  };

  it("confirma o cancelamento listando o que vai cair (RF-087)", async () => {
    const enviados = apiResponde(comAgendamento);
    abrir();

    await clicar("Cancelar assinatura");
    expect(texto()).toContain("As cobranças param e o saldo vale até o fim do ciclo já pago. Não há reembolso.");
    expect(texto()).toContain("06/01/2027, 10:00 · Corte com Rafael · Para Pedro");
    expect(enviados).toEqual([]);
    await clicar("Sim, cancelar assinatura");

    expect(await screen.findByText(/Cancelada/)).toBeTruthy();
    expect(texto()).toContain("Cancelada · saldo até 04/01/2027");
    expect(botao("Cancelar assinatura")).toBeNull();
    expect(botao("Assinar")).toBeNull();
    expect(enviados).toEqual(["/assinaturas/a1/cancelamento"]);
  });

  it("desiste de cancelar sem pedir nada", async () => {
    const enviados = apiResponde(ativa);
    abrir();

    await clicar("Cancelar assinatura");
    expect(texto()).not.toContain("serão cancelados");
    await clicar("Não");

    expect(botao("Sim, cancelar assinatura")).toBeNull();
    expect(enviados).toEqual([]);
  });

  it("explica quando o pagamento esta indisponivel", async () => {
    apiResponde(null, "pagamento-indisponivel");
    abrir();

    await clicar("Assinar");

    expect(await screen.findByText("Pagamento indisponível no momento.")).toBeTruthy();
  });
});
