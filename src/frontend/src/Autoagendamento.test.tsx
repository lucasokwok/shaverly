import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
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
  meus = { proximos: [] as object[], historico: [] as object[] },
  cancelar = () => new Response(null, { status: 204 }),
  favoritaId = null as string | null,
  planos = [] as object[],
  // Como o agendamento sairia.
  previsao = null as string | null | (() => string),
  assinatura = null as object | null,
} = {}) {
  const pedidos: string[] = [];
  const enviados: unknown[] = [];
  vi.stubGlobal("fetch", async (url: string, opcoes?: RequestInit) => {
    pedidos.push(url);
    if (opcoes?.method === "PUT") {
      enviados.push({ url, corpo: JSON.parse(String(opcoes.body)) as unknown });
      return new Response(null, { status: 204 });
    }
    if (opcoes?.method === "POST") {
      // O cancelamento nao tem corpo.
      if (url.endsWith("/cancelamento")) {
        enviados.push({ url });
        return cancelar();
      }
      enviados.push({ url, corpo: JSON.parse(String(opcoes.body)) as unknown });
      return agendar();
    }
    if (url === "/api/barbearias") {
      return Response.json({
        favoritaId,
        barbearias: [
          { id: ALFA, nome: "Alfa" },
          { id: "beta", nome: "Beta" },
        ],
      });
    }
    if (url === `/api/barbearias/${ALFA}/meus-agendamentos`) return Response.json(meus);
    if (url === `/api/barbearias/${ALFA}/planos`) return Response.json({ planos });
    if (url === `/api/barbearias/${ALFA}/assinatura`) return Response.json({ assinatura });
    if (url.startsWith(`/api/barbearias/${ALFA}/previsao`)) {
      return Response.json({ previsao: typeof previsao === "function" ? previsao() : previsao });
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
  escolherProfissional("marcos");
  escolherDia("2026-12-01");
  fireEvent.click(await screen.findByRole("radio", { name: "09:15" }));
  // O botao espera o aviso sobre o plano.
  const botao = botaoAgendar();
  await waitFor(() => expect(botao.disabled).toBe(false));
}

const escolher = (rotulo: string, valor: string) =>
  fireEvent.change(screen.getByLabelText(rotulo), { target: { value: valor } });
const profissionais = () =>
  Array.from(document.querySelectorAll<HTMLInputElement>("input[name=profissional]"));
const escolherDia = (iso: string) =>
  fireEvent.click(document.querySelector<HTMLInputElement>(`input[name=dia][value="${iso}"]`)!);
const escolherProfissional = (id: string) =>
  fireEvent.click(profissionais().find((o) => o.value === id)!);
// O do formulario: o menu tem um item com o mesmo nome.
const botaoAgendar = () =>
  within(screen.getByRole("form", { name: "Novo agendamento" })).getByRole<HTMLButtonElement>(
    "button",
    { name: "Agendar" },
  );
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
    expect(profissionais().map((o) => o.value)).toEqual(["sem-preferencia", "marcos"]);
    escolherProfissional("marcos");
    escolherDia("2026-12-01");
    fireEvent.click(await screen.findByRole("radio", { name: "09:15" }));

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
    escolherProfissional("rafael");
    escolherDia("2026-12-02");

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
    fireEvent.click(botaoAgendar());

    expect(await screen.findByText("Agendamento confirmado.")).toBeTruthy();
    const confirmacao = document.body.textContent!.replace(/\s+/g, " ");
    expect(confirmacao).toContain("Alfa: Barba com Marcos, terça-feira, 01/12/2026, às 09:15. R$ 35,00");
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

  it("agenda para um dependente, com o nome dele (RF-060)", async () => {
    const pedidos = apiResponde();
    render(<Autoagendamento />);

    await escolherHorario();
    fireEvent.click(screen.getByLabelText("É para um dependente"));
    escolher("Nome do dependente", "Pedro");
    const botao = botaoAgendar();
    await waitFor(() => expect(botao.disabled).toBe(false));
    fireEvent.click(botao);

    expect(await screen.findByText("Agendamento confirmado.")).toBeTruthy();
    expect(screen.getByText("Para o dependente Pedro.")).toBeTruthy();
    expect(pedidos.enviados).toEqual([
      {
        url: `/api/barbearias/${ALFA}/agendamentos`,
        corpo: {
          servicoId: "barba",
          profissionalId: "marcos",
          inicio: "2026-12-01T09:15",
          paraDependente: true,
          nomeDoDependente: "Pedro",
        },
      },
    ]);
  });

  it.each([
    ["servico-nao-incluso", "Barba não está incluído no plano para dependentes"],
    ["data-fora-do-ciclo", "a data está fora do ciclo do plano"],
    ["em-atraso", "o pagamento da assinatura está em atraso"],
  ])("avisa antes de confirmar o avulso: %s (RF-085)", async (previsao, motivo) => {
    const pedidos = apiResponde({ previsao });
    render(<Autoagendamento />);

    await escolherHorario();
    fireEvent.click(screen.getByLabelText("É para um dependente"));

    await waitFor(() =>
      expect(document.body.textContent!.replace(/\s+/g, " ")).toContain(
        `Este agendamento será avulso (R$ 35,00): ${motivo}.`,
      ),
    );
    expect(pedidos).toContain(
      `/api/barbearias/${ALFA}/previsao?servicoId=barba&inicio=2026-12-01T09%3A15&paraDependente=true`,
    );
  });

  it("atualiza o saldo depois de agendar e de cancelar (RF-085)", async () => {
    const item = {
      id: "a1",
      inicio: "2026-12-01T13:00:00.000Z",
      fuso: "America/Sao_Paulo",
      situacao: "agendado",
      servico: "Corte",
      profissional: "Rafael",
      precoCentavos: 5000,
      dependente: null,
      podeCancelar: true,
    };
    const pedidos = apiResponde({ meus: { proximos: [item], historico: [] } });
    const saldos = () => pedidos.filter((url) => url.endsWith("/saldo")).length;
    render(<Autoagendamento />);

    await escolherHorario();
    await waitFor(() => expect(saldos()).toBe(1));
    fireEvent.click(botaoAgendar());
    await waitFor(() => expect(saldos()).toBe(2));
    clicar("Meus agendamentos");
    fireEvent.click(await screen.findByRole("button", { name: "Cancelar" }));
    clicar("Sim, cancelar");

    await waitFor(() => expect(saldos()).toBe(3));
  });

  it("refaz o aviso quando o pagamento muda, sem perder o horario (#133)", async () => {
    let atual = "em-atraso";
    const assinatura = {
      id: "s1",
      plano: "Familia",
      precoCentavos: 12000,
      situacao: "em-atraso",
      urlDePagamento: "/pagamento-simulado/falso_1",
      cicloFim: "2026-12-08T12:00:00.000Z",
    };
    apiResponde({ previsao: () => atual, assinatura });
    render(<Autoagendamento />);

    await escolherHorario();
    atual = "pelo-plano";
    fireEvent.click(await screen.findByRole("button", { name: "Planos" }));
    fireEvent.click(await screen.findByRole("button", { name: "Simular pagamento" }));
    clicar("Agendar");

    expect(await screen.findByText("Este agendamento está incluso no plano.")).toBeTruthy();
    expect(screen.getByRole<HTMLInputElement>("radio", { name: "09:15" }).checked).toBe(true);
  });

  it("refaz o aviso depois de um cancelamento (#133)", async () => {
    let atual = "sem-saldo";
    const proximo = {
      id: "a1",
      inicio: "2026-12-01T13:00:00.000Z",
      fuso: "America/Sao_Paulo",
      situacao: "agendado",
      servico: "Corte",
      profissional: "Rafael",
      precoCentavos: 5000,
      dependente: null,
      podeCancelar: true,
    };
    apiResponde({ previsao: () => atual, meus: { proximos: [proximo], historico: [] } });
    render(<Autoagendamento />);

    await escolherHorario();
    atual = "pelo-plano";
    clicar("Meus agendamentos");
    fireEvent.click(await screen.findByRole("button", { name: "Cancelar" }));
    clicar("Sim, cancelar");

    expect(await screen.findByText("Este agendamento está incluso no plano.")).toBeTruthy();
  });

  it("agenda sem preferencia e diz quem foi atribuido (RF-025)", async () => {
    const pedidos = apiResponde({
      agendar: () => Response.json({ id: "novo", profissional: "Marcos" }, { status: 201 }),
    });
    render(<Autoagendamento />);

    await screen.findByRole("button", { name: "Alfa" });
    clicar("Alfa");
    await screen.findByLabelText("Serviço");
    escolher("Serviço", "barba");
    expect(profissionais().some((o) => o.checked)).toBe(false);
    escolherProfissional("sem-preferencia");
    escolherDia("2026-12-01");
    fireEvent.click(await screen.findByRole("radio", { name: "09:15" }));
    const botao = botaoAgendar();
    await waitFor(() => expect(botao.disabled).toBe(false));
    fireEvent.click(botao);

    expect(await screen.findByText("Agendamento confirmado.")).toBeTruthy();
    expect(document.body.textContent!.replace(/\s+/g, " ")).toContain("Barba com Marcos, terça-feira");
    expect(pedidos.enviados).toMatchObject([{ corpo: { profissionalId: "sem-preferencia" } }]);
  });

  it("mostra pelo plano no lugar do preco na confirmacao (RF-085)", async () => {
    apiResponde({
      previsao: "pelo-plano",
      agendar: () => Response.json({ id: "novo", peloPlano: true }, { status: 201 }),
    });
    render(<Autoagendamento />);

    await escolherHorario();
    expect(await screen.findByText("Este agendamento está incluso no plano.")).toBeTruthy();
    const botao = botaoAgendar();
    await waitFor(() => expect(botao.disabled).toBe(false));
    fireEvent.click(botao);

    expect(await screen.findByText("Agendamento confirmado.")).toBeTruthy();
    const confirmacao = document.body.textContent!.replace(/\s+/g, " ");
    expect(confirmacao).toContain("às 09:15. pelo plano");
  });

  it("avisa quando o cliente ja tem agendamento no horario e continua na escolha", async () => {
    apiResponde({
      agendar: () => Response.json({ erro: "cliente-ocupado" }, { status: 422 }),
    });
    render(<Autoagendamento />);

    await escolherHorario();
    fireEvent.click(botaoAgendar());

    expect(await screen.findByText("Você já tem um agendamento neste horário.")).toBeTruthy();
    expect(botaoAgendar()).toBeTruthy();
  });
});

// Area do cliente: proximos e historico na barbearia escolhida (RF-053, RF-057; issue #72).
describe("area do cliente", () => {
  const item = {
    id: "a1",
    inicio: "2026-12-01T13:00:00.000Z",
    fuso: "America/Sao_Paulo",
    situacao: "agendado",
    servico: "Corte",
    profissional: "Rafael",
    precoCentavos: 5000,
    dependente: null,
    podeCancelar: true,
  };
  const texto = () => document.body.textContent!.replace(/\s+/g, " ");

  it("mostra os proximos agendamentos e o historico da barbearia", async () => {
    apiResponde({
      meus: {
        proximos: [item],
        historico: [
          { ...item, id: "a0", servico: "Barba", situacao: "falta", dependente: "Pedro" },
        ],
      },
    });
    render(<Autoagendamento />);

    await screen.findByRole("button", { name: "Alfa" });
    clicar("Alfa");
    clicar("Meus agendamentos");

    expect(await screen.findByRole("heading", { name: "Próximos agendamentos" })).toBeTruthy();
    expect(texto()).toContain("01/12/2026, 10:00 Corte com Rafael R$ 50,00 Agendado");
    expect(screen.getByRole("heading", { name: "Histórico" })).toBeTruthy();
    expect(texto()).toContain("Barba com Rafael R$ 50,00 · Para Pedro Falta");
  });

  it("mostra pelo plano no lugar do preco (RF-085)", async () => {
    apiResponde({ meus: { proximos: [{ ...item, peloPlano: true }], historico: [] } });
    render(<Autoagendamento />);

    await screen.findByRole("button", { name: "Alfa" });
    clicar("Alfa");
    clicar("Meus agendamentos");
    await screen.findByRole("heading", { name: "Próximos agendamentos" });

    expect(texto()).toContain("Corte com Rafael pelo plano Agendado");
  });

  it("mostra o cancelamento por falta de pagamento (RF-086)", async () => {
    const cancelado = { ...item, situacao: "cancelado", canceladoPor: "falta-de-pagamento" };
    apiResponde({ meus: { proximos: [], historico: [cancelado] } });
    render(<Autoagendamento />);

    await screen.findByRole("button", { name: "Alfa" });
    clicar("Alfa");
    clicar("Meus agendamentos");
    await screen.findByRole("heading", { name: "Histórico" });

    expect(texto()).toContain("Cancelado por falta de pagamento");
  });

  it("avisa o limite do agendamento ameacado e marca o nao pago (RF-086)", async () => {
    const ameacado = { ...item, peloPlano: true, pagarAte: "2026-12-01T11:00:00.000Z" };
    const semPagar = { ...item, id: "a0", peloPlano: true, naoPago: true, situacao: "concluido" };
    apiResponde({ meus: { proximos: [ameacado], historico: [semPagar] } });
    render(<Autoagendamento />);

    await screen.findByRole("button", { name: "Alfa" });
    clicar("Alfa");
    clicar("Meus agendamentos");
    await screen.findByRole("heading", { name: "Próximos agendamentos" });

    expect(texto()).toContain(
      "Pagamento não confirmado: será cancelado se não for confirmado até 01/12/2026, 08:00.",
    );
    expect(texto()).toContain("pelo plano · não pago · R$ 50,00 Concluído");
  });

  it("mostra o cancelamento pelo fim da assinatura (RF-087)", async () => {
    const cancelado = { ...item, situacao: "cancelado", canceladoPor: "fim-da-assinatura" };
    apiResponde({ meus: { proximos: [], historico: [cancelado] } });
    render(<Autoagendamento />);

    await screen.findByRole("button", { name: "Alfa" });
    clicar("Alfa");
    clicar("Meus agendamentos");
    await screen.findByRole("heading", { name: "Histórico" });

    expect(texto()).toContain("Cancelado pelo fim da assinatura");
  });

  it("avisa quando o cliente ainda nao tem agendamentos na barbearia", async () => {
    apiResponde();
    render(<Autoagendamento />);

    await screen.findByRole("button", { name: "Alfa" });
    clicar("Alfa");

    expect(
      await screen.findByText("Você ainda não tem agendamentos nesta barbearia."),
    ).toBeTruthy();
  });

  it("atualiza a lista depois de agendar", async () => {
    const pedidos = apiResponde();
    render(<Autoagendamento />);

    await escolherHorario();
    fireEvent.click(botaoAgendar());
    await screen.findByText("Agendamento confirmado.");

    const consultas = () => pedidos.filter((url) => url.endsWith("/meus-agendamentos"));
    await waitFor(() => expect(consultas()).toHaveLength(2));
  });
});

// Cancelamento pelo cliente, com confirmacao (RF-058; issue #72).
describe("cancelamento pelo cliente", () => {
  const proximo = {
    id: "a1",
    inicio: "2026-12-01T13:00:00.000Z",
    fuso: "America/Sao_Paulo",
    situacao: "agendado",
    servico: "Corte",
    profissional: "Rafael",
    precoCentavos: 5000,
    dependente: null,
    podeCancelar: true,
  };
  const pergunta =
    "Cancelar Corte com Rafael, terça-feira, 01/12/2026, às 10:00? " +
    "Depois de cancelado, só a barbearia pode desfazer.";
  async function abrirAlfa() {
    await screen.findByRole("button", { name: "Alfa" });
    clicar("Alfa");
    clicar("Meus agendamentos");
    await screen.findByRole("heading", { name: "Próximos agendamentos" });
  }

  it("so cancela depois da confirmacao e atualiza a lista", async () => {
    const pedidos = apiResponde({ meus: { proximos: [proximo], historico: [] } });
    render(<Autoagendamento />);
    await abrirAlfa();

    clicar("Cancelar");
    expect(await screen.findByText(pergunta)).toBeTruthy();
    expect(pedidos.enviados).toEqual([]);
    clicar("Sim, cancelar");

    await waitFor(() =>
      expect(pedidos.filter((url) => url.endsWith("/meus-agendamentos"))).toHaveLength(2),
    );
    expect(pedidos.enviados).toEqual([
      { url: `/api/barbearias/${ALFA}/agendamentos/a1/cancelamento` },
    ]);
  });

  it("com nao, fecha a pergunta sem cancelar", async () => {
    const pedidos = apiResponde({ meus: { proximos: [proximo], historico: [] } });
    render(<Autoagendamento />);
    await abrirAlfa();

    clicar("Cancelar");
    clicar("Não");

    expect(screen.queryByText(pergunta)).toBeNull();
    expect(screen.getByRole("button", { name: "Cancelar" })).toBeTruthy();
    expect(pedidos.enviados).toEqual([]);
  });

  it("nao oferece cancelar o que ja comecou", async () => {
    apiResponde({ meus: { proximos: [{ ...proximo, podeCancelar: false }], historico: [] } });
    render(<Autoagendamento />);
    await abrirAlfa();

    expect(screen.queryByRole("button", { name: "Cancelar" })).toBeNull();
  });

  it("explica a recusa do servidor", async () => {
    apiResponde({
      meus: { proximos: [proximo], historico: [] },
      cancelar: () => Response.json({ erro: "mudanca-nao-permitida" }, { status: 422 }),
    });
    render(<Autoagendamento />);
    await abrirAlfa();

    clicar("Cancelar");
    clicar("Sim, cancelar");

    expect(await screen.findByText("Esta mudança não é mais permitida.")).toBeTruthy();
  });
});

describe("menu do cliente", () => {
  it("mostra uma secao por vez e mantem a escolha comecada", async () => {
    apiResponde();
    render(<Autoagendamento />);
    await escolherHorario();

    clicar("Meus agendamentos");
    expect(screen.getByRole("heading", { name: "Meus agendamentos" })).toBeTruthy();
    expect(screen.queryByRole("form", { name: "Novo agendamento" })).toBeNull();

    clicar("Agendar");
    expect(screen.getByRole<HTMLInputElement>("radio", { name: "09:15" }).checked).toBe(true);
  });

  it("so a favorita tem a faixa na lista", async () => {
    apiResponde({ favoritaId: ALFA });
    render(<Autoagendamento />);
    fireEvent.click(await screen.findByRole("button", { name: "Voltar às barbearias" }));

    expect(screen.getByRole("button", { name: "Alfa" }).className).toContain("favorita");
    expect(screen.getByRole("button", { name: "Beta" }).className).not.toContain("favorita");
    expect(screen.queryByRole("button", { name: "Meus agendamentos" })).toBeNull();
  });
});

describe("barbearia favorita (RF-054)", () => {
  it("abre a favorita automaticamente e permite remove-la", async () => {
    const pedidos = apiResponde({ favoritaId: ALFA });
    render(<Autoagendamento />);

    expect(await screen.findByText("Alfa")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Agendar" })).toBeTruthy();
    clicar("Remover favorita");

    expect(await screen.findByRole("button", { name: "Marcar como favorita" })).toBeTruthy();
    expect(pedidos.enviados).toEqual([{ url: "/api/favorita", corpo: { barbeariaId: null } }]);
  });

  it("sem favorita, abre na lista, e a escolhida pode ser marcada", async () => {
    const pedidos = apiResponde();
    render(<Autoagendamento />);
    await screen.findByRole("button", { name: "Alfa" });
    clicar("Alfa");

    clicar("Marcar como favorita");

    expect(await screen.findByRole("button", { name: "Remover favorita" })).toBeTruthy();
    expect(pedidos.enviados).toEqual([{ url: "/api/favorita", corpo: { barbeariaId: ALFA } }]);
    // Voltar a lista nao reabre a favorita.
    clicar("Voltar às barbearias");
    expect(screen.getByRole("heading", { name: "Escolha a barbearia" })).toBeTruthy();
  });
});

// As listas e o formulario tinham a mesma key ate o primeiro agendamento.
describe("listas depois de agendar", () => {
  it("mostra uma unica lista de agendamentos", async () => {
    const pedidos = apiResponde({
      meus: { proximos: [], historico: [{
        id: "antigo", inicio: "2026-11-20T12:00:00.000Z", fuso: "America/Sao_Paulo",
        situacao: "concluido", servico: "Corte", profissional: "Rafael",
        precoCentavos: 5000, dependente: null,
      }] },
    });
    render(<Autoagendamento />);
    await escolherHorario();

    fireEvent.click(botaoAgendar());

    await screen.findByText("Agendamento confirmado.");
    await waitFor(() =>
      expect(pedidos.filter((url) => url.endsWith("/meus-agendamentos"))).toHaveLength(2),
    );
    clicar("Meus agendamentos");
    await waitFor(() =>
      expect(screen.getAllByRole("heading", { name: "Próximos agendamentos" })).toHaveLength(1),
    );
  });
});

describe("planos da barbearia para o cliente (RD-023)", () => {
  const familia = {
    id: "p1",
    nome: "Família",
    descricao: "Para a casa toda",
    precoCentavos: 15000,
    servicos: [{ servicoId: "corte", nome: "Corte", cotaTitular: 3, cotaDependentes: 2 }],
  };

  it("mostra os planos da barbearia escolhida, com preco e cotas", async () => {
    apiResponde({ planos: [familia] });
    render(<Autoagendamento />);
    await screen.findByRole("button", { name: "Alfa" });
    clicar("Alfa");

    fireEvent.click(await screen.findByRole("button", { name: "Planos" }));
    expect(screen.getByRole("heading", { name: "Planos", level: 1 })).toBeTruthy();
    const texto = document.body.textContent!.replace(/\s+/g, " ");
    expect(texto).toContain("Família R$ 150,00 por mês");
    expect(texto).toContain("Para a casa toda");
    expect(texto).toContain("Corte: 3 do titular, 2 dos dependentes");
  });

  it("nao mostra a secao quando a barbearia nao tem planos", async () => {
    const pedidos = apiResponde();
    render(<Autoagendamento />);
    await screen.findByRole("button", { name: "Alfa" });
    clicar("Alfa");
    await screen.findByLabelText("Serviço");

    expect(pedidos).toContain(`/api/barbearias/${ALFA}/planos`);
    expect(screen.queryByRole("button", { name: "Planos" })).toBeNull();
  });
});
