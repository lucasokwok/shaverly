import { describe, expect, it } from "vitest";
import { criarAgendamento, type PedidoDeAgendamento } from "../../nucleo/agendamento.js";

const pedido: PedidoDeAgendamento = {
  telefone: "(11) 99999-0000",
  nome: "Carlos",
  paraDependente: false,
  nomeDoDependente: "",
  inicio: "2026-12-01T14:30",
};

const fatos = {
  agora: new Date("2026-11-28T12:00:00Z"),
  fuso: "America/Sao_Paulo",
  servico: { duracaoMinutos: 45, precoCentavos: 5000 },
  profissionalRealizaServico: true,
  nomeDoCadastro: null as string | null,
  intervaloMinutos: 15,
  // Terca-feira, das 13:00 as 18:00.
  expediente: [{ diaDaSemana: 2, inicioMinutos: 780, fimMinutos: 1080 }],
  ocupados: [] as { inicio: Date; fim: Date }[],
  reservasDoCadastro: [] as { inicio: Date; fim: Date; titular: boolean }[],
};

function criar(mudancas: Partial<PedidoDeAgendamento> = {}, outros: Partial<typeof fatos> = {}) {
  return criarAgendamento({ ...pedido, ...mudancas }, { ...fatos, ...outros });
}

const horario = {
  inicio: new Date("2026-12-01T17:30:00Z"),
  fim: new Date("2026-12-01T18:15:00Z"),
  precoCentavos: 5000,
};

describe("criarAgendamento", () => {
  it("cria o cadastro quando o telefone e novo, com fim e preco do servico", () => {
    expect(criar()).toEqual({
      ok: true,
      agendamento: { ...horario, nomeDoAtendido: null },
      cliente: { telefone: "11999990000", nome: "Carlos" },
    });
  });

  it("nao sobrescreve o nome de um cadastro existente", () => {
    const decisao = criar({ nome: "Outro nome" }, { nomeDoCadastro: "Carlos" });

    expect(decisao).toMatchObject({ ok: true, cliente: { nome: "Carlos" } });
  });

  it("dispensa o nome quando o telefone ja tem cadastro", () => {
    expect(criar({ nome: "" }, { nomeDoCadastro: "Carlos" })).toMatchObject({ ok: true });
  });

  it("liga o dependente ao cadastro do responsavel", () => {
    const decisao = criar({ paraDependente: true, nomeDoDependente: "  Pedro " });

    expect(decisao).toMatchObject({
      ok: true,
      agendamento: { nomeDoAtendido: "Pedro" },
      cliente: { telefone: "11999990000", nome: "Carlos" },
    });
  });

  it("sem telefone guarda o nome so no agendamento", () => {
    expect(criar({ telefone: "", nome: " Ana " })).toEqual({
      ok: true,
      agendamento: { ...horario, nomeDoAtendido: "Ana" },
      cliente: null,
    });
  });

  it.each([
    ["telefone incompleto", { telefone: "9999-0000" }, {}, "telefone-invalido"],
    ["telefone novo sem nome", { nome: "  " }, {}, "nome-obrigatorio"],
    ["sem telefone e sem nome", { telefone: "", nome: "" }, {}, "nome-obrigatorio"],
    [
      "dependente sem nome",
      { paraDependente: true, nomeDoDependente: " " },
      {},
      "nome-do-dependente-obrigatorio",
    ],
    [
      "dependente sem telefone",
      { telefone: "", paraDependente: true, nomeDoDependente: "Pedro" },
      {},
      "dependente-exige-telefone",
    ],
    ["servico desconhecido", {}, { servico: null }, "servico-nao-encontrado"],
    [
      "profissional sem vinculo",
      {},
      { profissionalRealizaServico: false },
      "profissional-nao-realiza-servico",
    ],
    ["data inexistente", { inicio: "2026-02-30T10:00" }, {}, "inicio-invalido"],
    ["inicio no passado", { inicio: "2026-11-27T10:00" }, {}, "inicio-no-passado"],
    ["inicio igual a agora", { inicio: "2026-11-28T09:00" }, {}, "inicio-no-passado"],
    ["mais de 7 dias depois", { inicio: "2026-12-08T14:00" }, {}, "inicio-alem-do-limite"],
    ["dia de folga", { inicio: "2026-12-02T14:00" }, {}, "fora-do-expediente"],
    ["antes do periodo", { inicio: "2026-12-01T12:45" }, {}, "fora-do-expediente"],
    ["que nao cabe no periodo", { inicio: "2026-12-01T17:30" }, {}, "fora-do-expediente"],
    ["fora do intervalo de horarios", { inicio: "2026-12-01T14:10" }, {}, "fora-do-expediente"],
    [
      "horario ocupado",
      {},
      {
        ocupados: [
          { inicio: new Date("2026-12-01T18:00:00Z"), fim: new Date("2026-12-01T19:00:00Z") },
        ],
      },
      "horario-ocupado",
    ],
    [
      "titular ja reservado no horario",
      {},
      {
        reservasDoCadastro: [
          {
            inicio: new Date("2026-12-01T17:30:00Z"),
            fim: new Date("2026-12-01T18:15:00Z"),
            titular: true,
          },
        ],
      },
      "titular-ocupado",
    ],
  ])("recusa %s", (_caso, mudancas, outros, erro) => {
    expect(criar(mudancas, outros as Partial<typeof fatos>)).toEqual({ ok: false, erro });
  });
});
