import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Agenda } from "./Agenda.js";

const servicoId = "00000000-0000-4000-8000-000000000021";
const outroServicoId = "00000000-0000-4000-8000-000000000022";
const rafael = { id: "00000000-0000-4000-8000-000000000011", nome: "Rafael" };
const marcos = { id: "00000000-0000-4000-8000-000000000012", nome: "Marcos" };

const catalogo = {
  dias: ["2026-11-28", "2026-12-01"],
  servicos: [
    {
      id: servicoId,
      nome: "Corte",
      duracaoMinutos: 45,
      precoCentavos: 5000,
      profissionais: [rafael],
    },
    {
      id: outroServicoId,
      nome: "Barba",
      duracaoMinutos: 30,
      precoCentavos: 3500,
      profissionais: [marcos],
    },
  ],
};

const salvo = {
  id: "00000000-0000-4000-8000-000000000099",
  inicio: "2026-12-01T17:30:00.000Z",
  fim: "2026-12-01T18:15:00.000Z",
  fuso: "America/Sao_Paulo",
  precoCentavos: 5000,
  servico: "Corte",
  profissional: "Rafael",
  atendido: "Pedro",
  responsavel: "Carlos",
  telefone: "11999990000",
  situacao: "agendado",
  mudancas: ["cancelado"],
};

// A rede e a fronteira do frontend, por isso apenas o fetch e substituido.
function simularApi({
  cadastro = null as { nome: string } | null,
  recusa = null as string | null,
  // A resposta do servidor sobre as reservas do telefone no horario escolhido.
  conflito = { recusa: null } as object,
  // O que a busca no balcao encontra, e os enderecos consultados.
  fichas = [] as object[],
  buscas = [] as string[],
  // Como o agendamento sairia, e como saiu.
  previsao = null as string | null,
  peloPlano = false,
  saldo = null as object | null,
  atribuido = undefined as string | undefined,
} = {}) {
  const enviados: unknown[] = [];
  let consultas = 0;
  vi.stubGlobal("fetch", async (url: string, opcoes?: RequestInit) => {
    if (url === "/api/catalogo") return Response.json(catalogo);
    if (url === "/api/planos") return Response.json({ planos: [] });
    if (url === "/api/assinantes") return Response.json({ assinantes: [] });
    if (url === "/api/barbeiros") return Response.json({ barbeiros: [], escalaPadrao: [] });
    if (url === "/api/sem-preferencia") return Response.json({ criterio: "aleatorio" });
    if (url === "/api/servicos") return Response.json({ servicos: [], profissionais: [] });
    if (url.startsWith("/api/horarios")) {
      if (url.includes("data=2026-11-28")) return Response.json({ horarios: [] });
      // Depois de uma recusa, o horario das 14:30 deixa de estar livre.
      return Response.json({ horarios: consultas++ ? ["15:15"] : ["14:30", "15:15"] });
    }
    if (url.startsWith("/api/conflito")) return Response.json(conflito);
    if (url.startsWith("/api/saldo")) {
      buscas.push(url);
      return Response.json({ saldo });
    }
    if (url.startsWith("/api/previsao")) {
      buscas.push(url);
      return Response.json({ previsao });
    }
    if (url === "/api/fichas" && opcoes?.method === "POST") {
      const pedido = JSON.parse(String(opcoes.body)) as { nome: string; telefone: string };
      if (pedido.telefone === "11900000000") {
        return Response.json({ erro: "telefone-ja-cadastrado" }, { status: 409 });
      }
      return Response.json({ ficha: pedido }, { status: 201 });
    }
    if (url.startsWith("/api/fichas")) {
      buscas.push(url);
      return Response.json({ fichas });
    }
    if (url.startsWith("/api/cadastro")) {
      return url.includes("123")
        ? Response.json({ erro: "telefone-invalido" }, { status: 422 })
        : Response.json({ cadastro });
    }
    if (opcoes?.method === "POST") {
      if (recusa) return Response.json({ erro: recusa }, { status: 422 });
      enviados.push(JSON.parse(String(opcoes.body)));
      return Response.json({ id: salvo.id, peloPlano, profissional: atribuido }, { status: 201 });
    }
    return Response.json({
      data: "2026-11-28",
      agendamentos: enviados.length ? [salvo] : [],
    });
  });
  return enviados;
}

const campo = (rotulo: string) => screen.getByLabelText(rotulo);
const preencher = (rotulo: string, valor: string) =>
  fireEvent.change(campo(rotulo), { target: { value: valor } });
const escolherProfissional = (id: string) =>
  fireEvent.click(document.querySelector(`input[name=profissional][value="${id}"]`)!);
const horarioMarcado = () =>
  document.querySelector<HTMLInputElement>("input[name=horario]:checked")?.value ?? "";
// O cartao do agendamento que traz os dados e, no selo, a situacao.
const cartao = (texto: RegExp) =>
  screen.findByText((_, e) => e?.tagName === "LI" && texto.test(e.textContent ?? ""));
const clicar = (nome: string) => fireEvent.click(screen.getByRole("button", { name: nome }));
// Com telefone, o botao espera a consulta das reservas do cliente.
const agendarQuandoLiberado = async () => {
  const botao = screen.getByRole("button", { name: "Agendar" }) as HTMLButtonElement;
  await vi.waitFor(() => expect(botao.disabled).toBe(false));
  fireEvent.click(botao);
};

async function abrirFormulario() {
  render(<Agenda />);
  await screen.findByText("Nenhum agendamento neste dia.");
  clicar("Novo agendamento");
}

async function continuarCom(telefone: string) {
  await abrirFormulario();
  preencher("Telefone (opcional)", telefone);
  clicar("Continuar");
}

async function preencherHorario() {
  preencher("Serviço", servicoId);
  escolherProfissional(rafael.id);
  preencher("Dia", "2026-12-01");
  fireEvent.click(await screen.findByRole("radio", { name: "14:30" }));
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("agendamento pela barbearia", () => {
  const aviso = () => document.body.textContent!.replace(/\s+/g, " ");

  const formulario = () => screen.queryByRole("region", { name: "Novo agendamento" });

  it("abre por um botao, com o foco no nome, e fecha sem guardar o digitado", async () => {
    simularApi();
    render(<Agenda />);
    await screen.findByText("Nenhum agendamento neste dia.");
    expect(formulario()).toBeNull();

    clicar("Novo agendamento");
    expect(document.activeElement).toBe(campo("Nome completo"));
    preencher("Nome completo", "An");
    clicar("Fechar");
    expect(formulario()).toBeNull();

    clicar("Novo agendamento");
    expect((campo("Nome completo") as HTMLInputElement).value).toBe("");
  });

  it("ao salvar, fecha e deixa a confirmacao ate o proximo", async () => {
    simularApi();
    await continuarCom("");
    preencher("Nome de quem será atendido", "Ana");
    await preencherHorario();
    clicar("Agendar");

    await screen.findByText("Agendamento salvo.");
    expect(formulario()).toBeNull();
    clicar("Novo agendamento");
    expect(screen.queryByText("Agendamento salvo.")).toBeNull();
  });

  it("explica o dia fora do limite e nao oferece horarios", async () => {
    simularApi();
    await continuarCom("");
    await screen.findByLabelText("Serviço");
    await preencherHorario();

    preencher("Dia", "2027-01-20");

    expect(screen.getByText("Agende de hoje até no máximo 7 dias depois.")).toBeTruthy();
    expect(document.querySelector("input[name=horario]")).toBeNull();
  });

  it("agenda sem preferencia no balcao e diz com quem ficou (RF-025)", async () => {
    const enviados = simularApi({ cadastro: { nome: "Carlos" }, atribuido: "Rafael" });
    await continuarCom("11999990000");
    await screen.findByText("Cadastro encontrado: Carlos");
    preencher("Serviço", servicoId);
    escolherProfissional("sem-preferencia");
    preencher("Dia", "2026-12-01");
    fireEvent.click(await screen.findByRole("radio", { name: "14:30" }));
    await agendarQuandoLiberado();

    expect(await screen.findByText("Agendamento salvo com Rafael.")).toBeTruthy();
    expect(enviados).toMatchObject([{ profissionalId: "sem-preferencia" }]);
  });

  it("mostra o saldo do cliente escolhido (RF-085)", async () => {
    const buscas: string[] = [];
    const saldo = { plano: "Família", emAtraso: true };
    simularApi({ cadastro: { nome: "Carlos" }, saldo, buscas });
    await continuarCom("11999990000");

    expect(await screen.findByText("Pagamento em atraso: novos agendamentos saem avulsos."))
      .toBeTruthy();
    expect(buscas).toContain("/api/saldo?telefone=11999990000");
  });

  it("consulta o saldo de novo depois de um cancelamento na agenda (#133)", async () => {
    const buscas: string[] = [];
    simularApi({ cadastro: { nome: "Carlos" }, buscas });
    const saldos = () => buscas.filter((url) => url.startsWith("/api/saldo")).length;
    await continuarCom("11999990000");
    await screen.findByText("Cadastro encontrado: Carlos");
    await preencherHorario();
    await agendarQuandoLiberado();
    await screen.findByText("Agendamento salvo.");
    clicar("Novo agendamento");
    preencher("Telefone (opcional)", "11999990000");
    clicar("Continuar");
    await vi.waitFor(() => expect(saldos()).toBe(2));

    clicar("Cancelar");
    clicar("Confirmar cancelamento");

    await vi.waitFor(() => expect(saldos()).toBe(3));
  });

  it("avisa no balcao que sai avulso, com o preco e o motivo (RF-085)", async () => {
    const buscas: string[] = [];
    simularApi({ cadastro: { nome: "Carlos" }, previsao: "sem-saldo", buscas });
    await continuarCom("11999990000");
    await screen.findByText("Cadastro encontrado: Carlos");
    await preencherHorario();

    await vi.waitFor(() =>
      expect(aviso()).toContain(
        "Este agendamento será avulso (R$ 50,00): não há saldo de Corte neste ciclo.",
      ),
    );
    expect(buscas).toContain(
      `/api/previsao?telefone=11999990000&servicoId=${servicoId}` +
        "&inicio=2026-12-01T14%3A30&paraDependente=false",
    );
  });

  it("avisa que esta incluso no plano e confirma o que foi gravado (RF-085)", async () => {
    simularApi({ cadastro: { nome: "Carlos" }, previsao: "pelo-plano", peloPlano: true });
    await continuarCom("11999990000");
    await screen.findByText("Cadastro encontrado: Carlos");
    await preencherHorario();
    expect(await screen.findByText("Este agendamento está incluso no plano.")).toBeTruthy();

    await agendarQuandoLiberado();

    expect(await screen.findByText("Agendamento salvo pelo plano.")).toBeTruthy();
  });

  it("mostra o nome cadastrado e agenda para um dependente", async () => {
    const enviados = simularApi({ cadastro: { nome: "Carlos" } });
    await continuarCom("11999990000");

    expect(await screen.findByText("Cadastro encontrado: Carlos")).toBeTruthy();
    expect(screen.queryByLabelText("Nome do dono do telefone")).toBeNull();
    fireEvent.click(campo("É para um dependente"));
    preencher("Nome do dependente", "Pedro");
    await preencherHorario();
    await agendarQuandoLiberado();

    expect(await screen.findByText("Agendamento salvo.")).toBeTruthy();
    expect(await screen.findByText(/Pedro \(dependente de Carlos\)/)).toBeTruthy();
    expect(enviados).toEqual([
      {
        telefone: "11999990000",
        nome: "",
        paraDependente: true,
        nomeDoDependente: "Pedro",
        servicoId,
        profissionalId: rafael.id,
        inicio: "2026-12-01T14:30",
      },
    ]);
  });

  it("pede o nome do dono quando o telefone e novo", async () => {
    const enviados = simularApi();
    await continuarCom("11999990000");

    await screen.findByLabelText("Nome do dono do telefone");
    preencher("Nome do dono do telefone", "Carlos");
    expect((campo("É para um dependente") as HTMLInputElement).checked).toBe(false);
    expect(screen.queryByLabelText("Nome do dependente")).toBeNull();
    await preencherHorario();
    await agendarQuandoLiberado();

    await screen.findByText("Agendamento salvo.");
    expect(enviados).toMatchObject([{ nome: "Carlos", paraDependente: false }]);
  });

  it("avisa que sem telefone nao entra no historico", async () => {
    const enviados = simularApi();
    await continuarCom("");

    expect(await screen.findByText(/não entrará no histórico/)).toBeTruthy();
    expect(screen.queryByLabelText("É para um dependente")).toBeNull();
    preencher("Nome de quem será atendido", "Ana");
    await preencherHorario();
    clicar("Agendar");

    await screen.findByText("Agendamento salvo.");
    expect(enviados).toMatchObject([{ telefone: "", nome: "Ana", paraDependente: false }]);
  });

  it("oferece apenas os profissionais do servico escolhido", async () => {
    simularApi();
    await continuarCom("");
    await screen.findByLabelText("Serviço");

    preencher("Serviço", outroServicoId);

    expect(screen.queryByRole("radio", { name: "Rafael" })).toBeNull();
    expect(screen.getByRole("radio", { name: "Marcos" })).toBeTruthy();
  });

  it("nao avanca com telefone invalido", async () => {
    simularApi();
    await continuarCom("123");

    expect(await screen.findByText(/Informe o telefone com DDD/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Agendar" })).toBeNull();
  });

  it("avisa quando nao ha horario livre no dia", async () => {
    simularApi();
    await continuarCom("");
    preencher("Serviço", servicoId);
    escolherProfissional(rafael.id);

    preencher("Dia", "2026-11-28");

    expect(await screen.findByText("Nenhum horário livre neste dia.")).toBeTruthy();
  });

  it("atualiza os horarios quando o escolhido acabou de ser ocupado", async () => {
    simularApi({ recusa: "horario-ocupado" });
    await continuarCom("");
    preencher("Nome de quem será atendido", "Ana");
    await preencherHorario();

    clicar("Agendar");

    expect(await screen.findByText("Este horário já está ocupado.")).toBeTruthy();
    await vi.waitFor(() => expect(screen.queryByRole("radio", { name: "14:30" })).toBeNull());
    expect(horarioMarcado()).toBe("");
  });

  it("explica a recusa do servidor e mantem o que foi digitado", async () => {
    simularApi({ recusa: "inicio-no-passado" });
    await continuarCom("");
    preencher("Nome de quem será atendido", "Ana");
    await preencherHorario();

    clicar("Agendar");

    expect(await screen.findByText("O horário precisa estar no futuro.")).toBeTruthy();
    expect((campo("Nome de quem será atendido") as HTMLInputElement).value).toBe("Ana");
  });
});

describe("busca de cliente no balcao", () => {
  const jose = { nome: "José", telefone: "11999990000", login: "jose@cliente.example" };

  it("lista enquanto se digita e segue com o cliente clicado", async () => {
    const enviados = simularApi({ fichas: [jose] });
    await abrirFormulario();

    preencher("Nome completo", "jos");
    fireEvent.click(
      await screen.findByRole("button", { name: "José · 11999990000 · jose@cliente.example" }),
    );

    expect(screen.getByText("Cadastro encontrado: José")).toBeTruthy();
    await preencherHorario();
    await agendarQuandoLiberado();
    await screen.findByText("Agendamento salvo.");
    expect(enviados).toMatchObject([{ telefone: "11999990000", nome: "" }]);
  });

  it("envia juntos os campos preenchidos", async () => {
    const buscas: string[] = [];
    simularApi({ fichas: [{ ...jose, login: null }], buscas });
    await abrirFormulario();

    preencher("Nome completo", "jo");
    preencher("Telefone (opcional)", "9999");
    preencher("Login (e-mail)", "cli");

    expect(await screen.findByRole("button", { name: "José · 11999990000" })).toBeTruthy();
    expect(buscas.at(-1)).toBe("/api/fichas?nome=jo&telefone=9999&login=cli");
  });

  it("nao consulta com menos de 3 caracteres", async () => {
    const buscas: string[] = [];
    simularApi({ buscas });
    await abrirFormulario();

    preencher("Nome completo", " jo ");

    expect(buscas).toEqual([]);
  });

  it("avisa quando ninguem e encontrado", async () => {
    simularApi();
    await abrirFormulario();

    preencher("Login (e-mail)", "ninguem");

    expect(await screen.findByText("Nenhum cliente encontrado.")).toBeTruthy();
  });
});

describe("cliente novo no balcao", () => {
  async function abrirCadastro() {
    await abrirFormulario();
    preencher("Nome completo", "Paulo");
    fireEvent.click(await screen.findByRole("button", { name: "Cadastrar novo cliente" }));
  }

  it("cadastra com o nome buscado e segue o agendamento", async () => {
    simularApi();
    await abrirCadastro();

    expect((campo("Nome do cliente") as HTMLInputElement).value).toBe("Paulo");
    preencher("Telefone do cliente", "11977776666");
    clicar("Salvar cliente");

    expect(await screen.findByText("Cadastro encontrado: Paulo")).toBeTruthy();
    expect(screen.getByText("Telefone: 11977776666")).toBeTruthy();
  });

  it("avisa quando o telefone ja tem ficha e continua no cadastro", async () => {
    simularApi();
    await abrirCadastro();

    preencher("Telefone do cliente", "11900000000");
    clicar("Salvar cliente");

    expect(await screen.findByText("Já existe um cliente com este telefone.")).toBeTruthy();
    expect(campo("Telefone do cliente")).toBeTruthy();
  });

  it("volta a busca sem cadastrar", async () => {
    simularApi();
    await abrirCadastro();

    clicar("Voltar à busca");

    expect(campo("Nome completo")).toBeTruthy();
  });
});

describe("reservas simultaneas", () => {
  const ocupado = {
    recusa: "titular-ocupado",
    reserva: {
      servico: "Corte",
      profissional: "Marcos",
      inicio: "2026-12-01T17:00:00.000Z",
      fim: "2026-12-01T17:45:00.000Z",
      fuso: "America/Sao_Paulo",
    },
  };
  const pergunta =
    "Carlos já tem Corte com Marcos das 14:00 às 14:45. Esta reserva é para um dependente?";
  const horario = horarioMarcado;
  const caixa = () => campo("É para um dependente") as HTMLInputElement;
  const agendar = () => screen.getByRole("button", { name: "Agendar" }) as HTMLButtonElement;

  async function escolherHorario(conflito: object) {
    const enviados = simularApi({ cadastro: { nome: "Carlos" }, conflito });
    await continuarCom("11999990000");
    await screen.findByLabelText("Serviço");
    await preencherHorario();
    return enviados;
  }

  it("pergunta se e para um dependente quando o titular ja tem reserva", async () => {
    await escolherHorario(ocupado);

    expect(await screen.findByText(pergunta)).toBeTruthy();
    expect(agendar().disabled).toBe(true);
  });

  it("com sim, marca a caixa, mantem o horario e pede o nome", async () => {
    const enviados = await escolherHorario(ocupado);
    await screen.findByText(pergunta);

    clicar("Sim, é para um dependente");

    expect(caixa().checked).toBe(true);
    expect(horario()).toBe("14:30");
    expect(screen.queryByText(pergunta)).toBeNull();
    preencher("Nome do dependente", "Pedro");
    await agendarQuandoLiberado();
    await screen.findByText("Agendamento salvo.");
    expect(enviados).toMatchObject([{ paraDependente: true, nomeDoDependente: "Pedro" }]);
  });

  it("com nao, desmarca o horario, explica e nada grava", async () => {
    const enviados = await escolherHorario(ocupado);
    await screen.findByText(pergunta);

    clicar("Não");

    expect(horario()).toBe("");
    expect(screen.getByText("O titular já tem uma reserva neste horário.")).toBeTruthy();
    expect(enviados).toEqual([]);
  });

  it("repete a pergunta quando a caixa e desmarcada", async () => {
    await escolherHorario(ocupado);
    await screen.findByText(pergunta);
    clicar("Sim, é para um dependente");

    fireEvent.click(caixa());

    expect(screen.getByText(pergunta)).toBeTruthy();
  });

  it("nao pergunta quando a caixa ja esta marcada", async () => {
    simularApi({ cadastro: { nome: "Carlos" }, conflito: ocupado });
    await continuarCom("11999990000");
    await screen.findByLabelText("Serviço");
    fireEvent.click(caixa());

    await preencherHorario();

    await vi.waitFor(() => expect(agendar().disabled).toBe(false));
    expect(screen.queryByText(pergunta)).toBeNull();
    expect(horario()).toBe("14:30");
  });

  it("com o limite atingido, avisa e desmarca o horario sem perguntar", async () => {
    await escolherHorario({ recusa: "limite-de-reservas" });

    expect(
      await screen.findByText("Limite de 4 reservas simultâneas atingido para este cliente."),
    ).toBeTruthy();
    expect(horario()).toBe("");
    expect(screen.queryByRole("button", { name: "Não" })).toBeNull();
  });
});

describe("agenda do dia e historico", () => {
  // Uma API com um agendamento que muda de situacao.
  function simularDia({ recusa = null as string | null, peloPlano = false, naoPago = false } = {}) {
    const pedidos: string[] = [];
    let atual = { ...salvo, peloPlano, naoPago, mudancas: ["concluido", "falta", "cancelado"] };
    vi.stubGlobal("fetch", async (url: string, opcoes?: RequestInit) => {
      if (url === "/api/catalogo") return Response.json(catalogo);
      if (url === "/api/planos") return Response.json({ planos: [] });
      if (url === "/api/assinantes") return Response.json({ assinantes: [] });
      if (url === "/api/barbeiros") return Response.json({ barbeiros: [], escalaPadrao: [] });
      if (url === "/api/sem-preferencia") return Response.json({ criterio: "aleatorio" });
      if (url === "/api/servicos") return Response.json({ servicos: [], profissionais: [] });
      if (url.startsWith("/api/historico")) {
        return Response.json({
          cadastro: url.includes("11999990000") ? { nome: "Carlos" } : null,
          agendamentos: url.includes("11999990000")
            ? [{ ...salvo, peloPlano, naoPago, situacao: "falta", dependente: "Pedro" }]
            : [],
        });
      }
      if (opcoes?.method === "POST") {
        pedidos.push(`${url} ${String(opcoes.body)}`);
        if (recusa) return Response.json({ erro: recusa }, { status: 422 });
        atual = { ...atual, situacao: "falta", mudancas: ["concluido", "cancelado"] };
        return new Response(null, { status: 204 });
      }
      pedidos.push(url);
      return url.includes("data=2026-11-20")
        ? Response.json({ data: "2026-11-20", agendamentos: [] })
        : Response.json({ data: "2026-12-01", agendamentos: [atual] });
    });
    return pedidos;
  }

  it("mostra a situacao e apenas as acoes permitidas", async () => {
    simularDia();
    render(<Agenda />);

    expect(await cartao(/Rafael .*Agendado/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Concluir" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Desfazer cancelamento" })).toBeNull();
    expect((campo("Dia da agenda") as HTMLInputElement).value).toBe("2026-12-01");
  });

  it("mostra pelo plano junto do atendimento (RF-085)", async () => {
    simularDia({ peloPlano: true });
    render(<Agenda />);

    expect(await cartao(/Corte · pelo plano · Rafael/)).toBeTruthy();
  });

  it("marca o nao pago na agenda sem preco, e no historico com o preco (RF-086)", async () => {
    simularDia({ peloPlano: true, naoPago: true });
    render(<Agenda />);
    expect(await cartao(/Corte · pelo plano · não pago · Rafael/)).toBeTruthy();

    fireEvent.change(campo("Telefone do histórico"), { target: { value: "11999990000" } });
    clicar("Histórico");
    clicar("Consultar");

    expect(await cartao(/Rafael · pelo plano · não pago · R\$\s50,00 Falta/)).toBeTruthy();
  });

  it("mostra pelo plano no lugar do preco no historico (RF-085)", async () => {
    simularDia({ peloPlano: true });
    render(<Agenda />);
    fireEvent.change(campo("Telefone do histórico"), { target: { value: "11999990000" } });
    clicar("Histórico");
    clicar("Consultar");

    expect(await cartao(/Rafael · pelo plano Falta/)).toBeTruthy();
    expect(screen.queryByText(/R\$/, { selector: "li" })).toBeNull();
  });

  it("registra a falta e atualiza a agenda", async () => {
    const pedidos = simularDia();
    render(<Agenda />);
    await cartao(/Rafael .*Agendado/);

    clicar("Registrar falta");

    expect(await cartao(/Rafael .*Falta/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Registrar falta" })).toBeNull();
    expect(pedidos).toContain(
      `/api/agendamentos/${salvo.id}/situacao {"situacao":"falta"}`,
    );
  });

  it("so cancela depois da confirmacao", async () => {
    const pedidos = simularDia();
    render(<Agenda />);
    await cartao(/Rafael .*Agendado/);
    const enviados = () => pedidos.filter((p) => p.includes("/situacao"));

    clicar("Cancelar");
    expect(screen.getByText("Cancelar este agendamento?")).toBeTruthy();
    clicar("Voltar");
    expect(screen.queryByText("Cancelar este agendamento?")).toBeNull();
    expect(enviados()).toEqual([]);

    clicar("Cancelar");
    clicar("Confirmar cancelamento");

    await vi.waitFor(() =>
      expect(enviados()).toEqual([
        `/api/agendamentos/${salvo.id}/situacao {"situacao":"cancelado"}`,
      ]),
    );
  });

  it.each([
    ["cancelado", "Desfazer cancelamento"],
    ["falta", "Desfazer falta"],
    ["concluido", "Desfazer conclusão"],
  ])("oferece desfazer para %s", async (situacao, botao) => {
    vi.stubGlobal("fetch", async (url: string) =>
      url === "/api/catalogo"
        ? Response.json(catalogo)
        : Response.json({
            data: "2026-12-01",
            agendamentos: [{ ...salvo, situacao, mudancas: ["agendado"] }],
          }),
    );
    render(<Agenda />);

    expect(await screen.findByRole("button", { name: botao })).toBeTruthy();
  });

  // RF-059: a agenda diz quando foi o cliente que cancelou (issue #72).
  it.each([
    ["cliente", "Cancelado pelo cliente"],
    ["barbearia", "Cancelado"],
  ])("mostra quem cancelou: %s", async (canceladoPor, texto) => {
    vi.stubGlobal("fetch", async (url: string) =>
      url === "/api/catalogo"
        ? Response.json(catalogo)
        : Response.json({
            data: "2026-12-01",
            agendamentos: [{ ...salvo, situacao: "cancelado", canceladoPor, mudancas: ["agendado"] }],
          }),
    );
    render(<Agenda />);

    await screen.findByRole("button", { name: "Desfazer cancelamento" });
    expect(screen.getByText(texto)).toBeTruthy();
  });

  it("explica por que a mudanca foi recusada", async () => {
    simularDia({ recusa: "horario-ocupado" });
    render(<Agenda />);
    await cartao(/Rafael .*Agendado/);

    clicar("Concluir");

    expect(await screen.findByText("Este horário já está ocupado.")).toBeTruthy();
  });

  it("mostra outro dia", async () => {
    const pedidos = simularDia();
    render(<Agenda />);
    await cartao(/Rafael .*Agendado/);

    preencher("Dia da agenda", "2026-11-20");

    expect(await screen.findByText("Nenhum agendamento neste dia.")).toBeTruthy();
    expect(pedidos).toContain("/api/agendamentos?data=2026-11-20");
  });

  it("mostra o historico do telefone, com o dependente", async () => {
    simularDia();
    render(<Agenda />);

    preencher("Telefone do histórico", "11999990000");
    clicar("Histórico");
    clicar("Consultar");

    expect(await screen.findByText("Histórico de Carlos")).toBeTruthy();
    expect(await cartao(/dependente Pedro .*R\$\s50,00 Falta/)).toBeTruthy();
  });

  it("avisa quando o telefone nao tem cadastro", async () => {
    simularDia();
    render(<Agenda />);

    preencher("Telefone do histórico", "11888880000");
    clicar("Histórico");
    clicar("Consultar");

    expect(await screen.findByText("Nenhum cadastro com este telefone.")).toBeTruthy();
  });
});

describe("servico sem barbeiro (RD-024)", () => {
  it("nao e oferecido no balcao", async () => {
    const sem = { id: "s9", nome: "Sobrancelha", duracaoMinutos: 15, precoCentavos: 2000, profissionais: [] };
    vi.stubGlobal("fetch", async (url: string) => {
      if (url === "/api/catalogo") {
        return Response.json({ ...catalogo, servicos: [...catalogo.servicos, sem] });
      }
      if (url === "/api/planos") return Response.json({ planos: [] });
      return Response.json({ data: "2026-11-28", agendamentos: [], cadastro: null, assinantes: [] });
    });
    render(<Agenda perfil="subconta" />);
    await screen.findByText("Nenhum agendamento neste dia.");
    clicar("Novo agendamento");
    preencher("Nome completo", "Jo");
    clicar("Continuar");

    const servico = (await screen.findByLabelText("Serviço")) as HTMLSelectElement;

    await vi.waitFor(() => expect(servico.options.length).toBeGreaterThan(1));
    expect(Array.from(servico.options).map((o) => o.text).join()).not.toContain("Sobrancelha");
  });
});

describe("mudanca na equipe (RD-026)", () => {
  it("recarrega os servicos e o sem preferencia sem duplicar as secoes", async () => {
    const escala = [{ dia: 1, turnos: [{ inicio: "09:00", fim: "12:00" }] }];
    vi.stubGlobal("fetch", async (url: string, opcoes?: RequestInit) => {
      if (url === "/api/catalogo") return Response.json(catalogo);
      if (url === "/api/planos") return Response.json({ planos: [] });
      if (url === "/api/servicos") return Response.json({ servicos: [], profissionais: [] });
      if (url === "/api/sem-preferencia") return Response.json({ criterio: "aleatorio" });
      if (url === "/api/assinantes") return Response.json({ assinantes: [] });
      if (url.startsWith("/api/barbeiros")) {
        return opcoes?.method
          ? new Response(null, { status: 204 })
          : Response.json({ barbeiros: [{ id: "r", nome: "Rafael", escala }], escalaPadrao: escala });
      }
      return Response.json({ data: "2026-11-28", agendamentos: [] });
    });
    render(<Agenda />);
    clicar("Barbeiros");
    const salvar = async () =>
      fireEvent.click(
        within(await screen.findByRole("group", { name: "Rafael" })).getByRole("button", { name: "Salvar" }),
      );

    await salvar();
    await screen.findByText("Salvo.");
    await salvar();
    await screen.findByText("Salvo.");

    for (const nome of ["Sem preferência", "Barbeiros"]) {
      expect(screen.getAllByRole("heading", { name: nome })).toHaveLength(1);
    }
    clicar("Serviços");
    expect(screen.getAllByRole("region", { name: "Serviços" })).toHaveLength(1);
  });

  it("mostra uma secao por vez e guarda o digitado ao trocar", async () => {
    simularApi();
    render(<Agenda perfil="subconta" />);
    clicar("Histórico");
    const campo = within(screen.getByRole("region", { name: "Histórico do cliente" })).getByRole("textbox");
    fireEvent.change(campo, { target: { value: "11999990000" } });

    clicar("Agenda");
    expect(screen.queryByRole("region", { name: "Histórico do cliente" })).toBeNull();
    expect(screen.getByRole("button", { name: "Agenda" }).getAttribute("aria-current")).toBe("page");

    clicar("Histórico");
    expect(screen.getByRole("textbox")).toHaveProperty("value", "11999990000");
  });
});
