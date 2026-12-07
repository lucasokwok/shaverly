import { z } from "zod";
import { pedir } from "./pedido.js";

const catalogo = z.object({
  dias: z.array(z.string()),
  servicos: z.array(
    z.object({
      id: z.string(),
      nome: z.string(),
      duracaoMinutos: z.number(),
      precoCentavos: z.number(),
      profissionais: z.array(z.object({ id: z.string(), nome: z.string() })),
    }),
  ),
  // Como cada barbeiro aparece na escolha (RD-026).
  equipe: z
    .array(
      z.object({
        id: z.string(),
        rotulo: z.string(),
        foto: z.string().nullable(),
        destaque: z.boolean(),
      }),
    )
    .default([]),
});

const acesso = z.object({
  perfil: z.enum(["dono", "subconta", "barbeiro"]),
  nome: z.string().nullable(),
  barbearia: z.string(),
});
const doCliente = z.object({ perfil: z.literal("cliente"), nome: z.string() });
// Conta do login ainda sem nome e telefone (RF-072).
const semDados = z.object({ perfil: z.literal("sem-dados") });

const situacao = z.enum(["agendado", "concluido", "falta", "cancelado"]);

const canceladoPor = z
  .enum(["barbearia", "cliente", "falta-de-pagamento", "fim-da-assinatura"])
  .nullable()
  .default(null);

const atendimento = z.object({
  id: z.string(),
  inicio: z.string(),
  fuso: z.string(),
  precoCentavos: z.number(),
  // Saiu pelo plano da assinatura, e nao avulso (RF-085).
  peloPlano: z.boolean().default(false),
  // Pelo plano, de um ciclo que nao foi pago (RF-086).
  naoPago: z.boolean().default(false),
  servico: z.string(),
  profissional: z.string(),
  situacao,
  // Quem cancelou, quando cancelado (RF-059).
  canceladoPor,
});

const agenda = z.object({
  data: z.string(),
  agendamentos: z.array(
    atendimento.extend({
      // Quando termina, para a grade da agenda (RD-028).
      fim: z.string(),
      atendido: z.string(),
      responsavel: z.string().nullable(),
      telefone: z.string().nullable(),
      // As situacoes para as quais o servidor aceita mudar agora.
      mudancas: z.array(situacao),
    }),
  ),
});

const agendaDaSemana = z.object({
  dias: z.array(
    z.object({
      data: z.string(),
      agendamentos: z.array(
        atendimento
          .pick({ id: true, inicio: true, fuso: true, servico: true, peloPlano: true, naoPago: true })
          .extend({
            fim: z.string(),
            atendido: z.string(),
            responsavel: z.string().nullable(),
            telefone: z.string().nullable(),
          }),
      ),
    }),
  ),
});

const historico = z.object({
  cadastro: z.object({ nome: z.string() }).nullable(),
  agendamentos: z.array(atendimento.extend({ dependente: z.string().nullable() })),
});

const consulta = z.object({ cadastro: z.object({ nome: z.string() }).nullable() });
const recusa = z.object({ erro: z.string() });

const conflito = z.object({
  recusa: z.enum(["titular-ocupado", "limite-de-reservas"]).nullable().default(null),
  // A reserva do titular que ocupa o horario.
  reserva: atendimento
    .pick({ servico: true, profissional: true, inicio: true, fuso: true })
    .extend({ fim: z.string() })
    .optional(),
});

const livres = z.object({ horarios: z.array(z.string()) });

const planos = z.object({
  planos: z.array(
    z.object({
      id: z.string(),
      nome: z.string(),
      descricao: z.string(),
      precoCentavos: z.number(),
      desativado: z.boolean().default(false),
      servicos: z.array(
        z.object({
          servicoId: z.string(),
          nome: z.string(),
          cotaTitular: z.number(),
          cotaDependentes: z.number(),
        }),
      ),
    }),
  ),
});

export type Plano = z.infer<typeof planos>["planos"][number];
export type PedidoDePlano = {
  nome: string;
  descricao: string;
  precoCentavos: number;
  servicos: { servicoId: string; cotaTitular: number; cotaDependentes: number }[];
};

const minhaAssinatura = z.object({
  id: z.string(),
  plano: z.string(),
  precoCentavos: z.number(),
  situacao: z.enum(["pendente", "ativa", "em-atraso", "cancelada"]),
  urlDePagamento: z.string().nullable(),
  cicloFim: z.string().nullable(),
  // Os agendamentos que caem se o cliente cancelar agora (RF-087).
  aoCancelar: z
    .array(
      z.object({
        inicio: z.string(),
        fuso: z.string(),
        servico: z.string(),
        profissional: z.string(),
        dependente: z.string().nullable(),
      }),
    )
    .default([]),
});
export type MinhaAssinatura = z.infer<typeof minhaAssinatura>;

export type Perfil = z.infer<typeof acesso>["perfil"];
export type Catalogo = z.infer<typeof catalogo>;
export type Servico = Catalogo["servicos"][number];
export type Situacao = z.infer<typeof situacao>;
export type AgendaDeUmDia = z.infer<typeof agenda>;
export type AgendaDaSemana = z.infer<typeof agendaDaSemana>;
export type HistoricoDoCliente = z.infer<typeof historico>;

export type Conflito = z.infer<typeof conflito>;

export type PedidoDeAgendamento = {
  telefone: string;
  nome: string;
  paraDependente: boolean;
  nomeDoDependente: string;
  servicoId: string;
  profissionalId: string;
  inicio: string;
};

export const mensagens: Record<string, string> = {
  "titular-ocupado": "O titular já tem uma reserva neste horário.",
  "cliente-ocupado": "Você já tem um agendamento neste horário.",
  "limite-de-reservas": "Limite de 4 reservas simultâneas atingido para este cliente.",
  "ja-cadastrado": "E-mail ou telefone já cadastrado.",
  "nome-vazio": "Informe o nome completo.",
  "telefone-ja-cadastrado": "Já existe um cliente com este telefone.",
  "telefone-invalido":
    "Informe o telefone com DDD, com 10 ou 11 dígitos.",
  "nome-obrigatorio": "Informe o nome.",
  "nome-repetido": "Já existe um serviço com este nome.",
  "duracao-invalida": "A duração deve ser de 1 a 480 minutos.",
  "nome-do-dependente-obrigatorio": "Informe o nome do dependente.",
  "servico-nao-encontrado": "Serviço não encontrado.",
  "profissional-nao-realiza-servico": "Este profissional não faz o serviço escolhido.",
  "inicio-invalido": "Informe uma data e hora válidas.",
  "inicio-no-passado": "O horário precisa estar no futuro.",
  "inicio-alem-do-limite": "Agende de hoje até no máximo 7 dias depois.",
  "fora-do-expediente": "O profissional não atende neste horário.",
  "horario-ocupado": "Este horário já está ocupado.",
  "mudanca-nao-permitida": "Esta mudança não é mais permitida.",
  "sem-saldo-no-plano": "Não há saldo no plano para desfazer este cancelamento.",
  "agendamento-nao-encontrado": "Agendamento não encontrado.",
  "plano-nao-encontrado": "Plano não encontrado.",
  "comissao-invalida": "A comissão deve ser um número inteiro de 0 a 100.",
  "profissional-nao-encontrado": "Profissional não encontrado.",
  "periodo-invalido": "A data final não pode ser anterior à inicial.",
  "periodo-longo": "Escolha um período de até 366 dias.",
  "barbeiro-repetido": "Já existe um barbeiro com este nome.",
  "foto-invalida": "Envie uma foto JPG, PNG ou WebP.",
  "foto-grande": "A foto ficou grande demais.",
  "escala-invalida":
    "Confira os horários: o fim vem depois do início, e o segundo turno depois do primeiro.",
  "convite-nao-aceito": "Não foi possível aceitar o convite. Confira o e-mail com a barbearia.",
  "email-ja-usado": "Este e-mail já foi usado na Shaverly.",
  "barbeiro-com-acesso": "Este barbeiro já tem acesso.",
  "email-invalido": "Informe um e-mail válido.",
  "login-indisponivel": "Não foi possível criar a conta. Tente de novo.",
  "plano-desativado": "Este plano não aceita novas assinaturas.",
  "assinatura-em-andamento": "Você já tem uma assinatura nesta barbearia.",
  "assinatura-nao-encontrada": "Assinatura não encontrada.",
  "assinatura-nao-pendente": "Esta assinatura não está mais pendente.",
  "assinatura-nao-cancelavel": "Esta assinatura não pode ser cancelada.",
  "ciclo-ainda-pago":
    "Sua assinatura cancelada vale até o fim do ciclo pago. Assine de novo depois.",
  "pagamento-indisponivel": "Pagamento indisponível no momento.",
  "preco-invalido": "Informe um preço maior que zero.",
  "plano-sem-servicos": "Inclua ao menos um serviço no plano.",
  "servico-repetido": "Um serviço aparece mais de uma vez no plano.",
  "conta-do-balcao-ja-existe": "Esta barbearia já tem uma conta do balcão.",
};

async function corpo(resposta: Response): Promise<unknown> {
  const dados: unknown = await resposta.json();
  if (resposta.ok) return dados;
  const { erro } = recusa.parse(dados);
  throw new Recusa(mensagens[erro] ?? "Não foi possível concluir. Confira os dados.");
}

// Erro cuja mensagem pode ser mostrada a quem usa o sistema.
export class Recusa extends Error {}

export const explicar = (erro: unknown) =>
  erro instanceof Recusa ? erro.message : "Não foi possível concluir. Tente de novo.";

// O perfil da conta, ou por que ela nao pode entrar. Usado antes de conectar a sessao.
export async function buscarPerfil(token: string) {
  const resposta = await fetch("/api/sessao", {
    headers: { authorization: `Bearer ${token}` },
  });
  if (resposta.status === 401) return "expirada" as const;
  if (resposta.status === 403) return "sem-acesso" as const;
  return z.union([doCliente, semDados, acesso]).parse(await corpo(resposta));
}

// Antes de criar a conta no login, confere se o telefone esta livre (RF-072, RD-020).
// Sem a conferencia, a conta nao e criada: ela poderia ficar sem nome e telefone.
export async function conferirConta(dados: { telefone: string }) {
  const falhou = new Recusa("Não foi possível conferir os dados. Tente de novo.");
  const resposta = await fetch("/api/clientes/conferencia", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(dados),
  }).catch(() => {
    throw falhou;
  });
  if (resposta.status === 204) return;
  if (resposta.status !== 400 && resposta.status !== 409) throw falhou;
  await corpo(resposta);
}

// Nome e telefone da conta recem-criada no login; o e-mail o servidor tira do token (RF-071).
export async function criarCliente(token: string, dados: { nome: string; telefone: string }) {
  const resposta = await fetch("/api/clientes", {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify(dados),
  });
  await corpo(resposta);
}

export const buscarCatalogo = async () =>
  catalogo.parse(await corpo(await pedir("/api/catalogo")));

export async function buscarHorarios(consulta: {
  servicoId: string;
  profissionalId: string;
  data: string;
}) {
  const query = new URLSearchParams(consulta);
  return livres.parse(await corpo(await pedir(`/api/horarios?${query}`))).horarios;
}

const listaDeBarbearias = z.object({
  barbearias: z.array(z.object({ id: z.string(), nome: z.string() })),
  favoritaId: z.string().nullable().default(null),
});
export type Barbearia = z.infer<typeof listaDeBarbearias>["barbearias"][number];

// Autoagendamento: a barbearia escolhida pelo cliente vai no endereco (RF-074).
export const buscarBarbearias = async () =>
  listaDeBarbearias.parse(await corpo(await pedir("/api/barbearias")));

// null remove a favorita (RF-054).
export async function definirFavorita(barbeariaId: string | null) {
  const resposta = await pedir("/api/favorita", {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ barbeariaId }),
  });
  // O sucesso nao tem corpo.
  if (!resposta.ok) await corpo(resposta);
}

export const buscarCatalogoDaBarbearia = async (barbeariaId: string) =>
  catalogo.parse(await corpo(await pedir(`/api/barbearias/${barbeariaId}/catalogo`)));

export async function buscarHorariosDaBarbearia(
  barbeariaId: string,
  consulta: { servicoId: string; profissionalId: string; data: string },
) {
  const query = new URLSearchParams(consulta);
  const url = `/api/barbearias/${barbeariaId}/horarios?${query}`;
  return livres.parse(await corpo(await pedir(url))).horarios;
}

// Sem data, o servidor devolve o dia de hoje.
export async function buscarAgenda(data: string) {
  const query = data ? `?${new URLSearchParams({ data })}` : "";
  return agenda.parse(await corpo(await pedir(`/api/agendamentos${query}`)));
}

// Os proximos 7 dias do barbeiro, somente com os agendados (RD-026).
export const buscarAgendaDaSemana = async () =>
  agendaDaSemana.parse(await corpo(await pedir("/api/agenda-da-semana")));

export async function alterarSituacao(id: string, nova: string) {
  const resposta = await pedir(`/api/agendamentos/${id}/situacao`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ situacao: nova }),
  });
  // O sucesso nao tem corpo.
  if (!resposta.ok) await corpo(resposta);
}

export async function buscarHistorico(telefone: string) {
  const query = new URLSearchParams({ telefone });
  return historico.parse(await corpo(await pedir(`/api/historico?${query}`)));
}

export async function buscarCadastro(telefone: string) {
  const query = new URLSearchParams({ telefone });
  return consulta.parse(await corpo(await pedir(`/api/cadastro?${query}`))).cadastro;
}

const listaDeFichas = z.object({
  fichas: z.array(z.object({ nome: z.string(), telefone: z.string(), login: z.string().nullable() })),
});
export type Ficha = z.infer<typeof listaDeFichas>["fichas"][number];
export type BuscaDeFichas = { nome: string; telefone: string; login: string };

// Busca no balcao (RF-076).
export async function buscarFichas(busca: BuscaDeFichas) {
  const query = new URLSearchParams(busca);
  return listaDeFichas.parse(await corpo(await pedir(`/api/fichas?${query}`))).fichas;
}

const fichaCriada = z.object({ ficha: z.object({ nome: z.string(), telefone: z.string() }) });

// Cliente novo no balcao (RF-077).
export async function criarFicha(ficha: { nome: string; telefone: string }) {
  const resposta = await pedir("/api/fichas", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(ficha),
  });
  return fichaCriada.parse(await corpo(resposta)).ficha;
}

export async function buscarConflito(consulta: {
  telefone: string;
  servicoId: string;
  profissionalId: string;
  inicio: string;
}) {
  const query = new URLSearchParams(consulta);
  return conflito.parse(await corpo(await pedir(`/api/conflito?${query}`)));
}

const previsao = z.object({
  previsao: z
    .enum(["pelo-plano", "sem-saldo", "servico-nao-incluso", "data-fora-do-ciclo", "em-atraso"])
    .nullable()
    .default(null),
});
// null para quem nao recebe aviso (RF-085).
export type Previsao = z.infer<typeof previsao>["previsao"];
export type ConsultaDePrevisao = {
  telefone?: string;
  servicoId: string;
  inicio: string;
  paraDependente: boolean;
};

async function lerPrevisao(url: string, { paraDependente, ...consulta }: ConsultaDePrevisao) {
  const query = new URLSearchParams({ ...consulta, paraDependente: String(paraDependente) });
  return previsao.parse(await corpo(await pedir(`${url}?${query}`))).previsao;
}
export const buscarPrevisao = (consulta: ConsultaDePrevisao) =>
  lerPrevisao("/api/previsao", consulta);
export const buscarPrevisaoDoCliente = (barbeariaId: string, consulta: ConsultaDePrevisao) =>
  lerPrevisao(`/api/barbearias/${barbeariaId}/previsao`, consulta);

const cota = z.object({ restantes: z.number(), total: z.number() }).nullable();
const saldo = z.object({
  saldo: z
    .discriminatedUnion("emAtraso", [
      z.object({ plano: z.string(), emAtraso: z.literal(true) }),
      z.object({
        plano: z.string(),
        emAtraso: z.literal(false),
        ate: z.string(),
        servicos: z.array(z.object({ servico: z.string(), titular: cota, dependentes: cota })),
      }),
    ])
    .nullable()
    .default(null),
});
// null para quem nao tem assinatura ativa ou em atraso (RF-085).
export type Saldo = z.infer<typeof saldo>["saldo"];

const lerSaldo = async (url: string) => saldo.parse(await corpo(await pedir(url))).saldo;
export const buscarSaldo = (telefone: string) =>
  lerSaldo(`/api/saldo?${new URLSearchParams({ telefone })}`);
export const buscarSaldoDoCliente = (barbeariaId: string) =>
  lerSaldo(`/api/barbearias/${barbeariaId}/saldo`);

// O que foi de fato gravado.
const gravado = z.object({
  peloPlano: z.boolean().default(false),
  // Quem foi atribuido, quando o pedido foi sem preferencia (RF-025).
  profissional: z.string().optional(),
});

const itemDoCliente = z.object({
  id: z.string(),
  inicio: z.string(),
  fuso: z.string(),
  situacao,
  servico: z.string(),
  profissional: z.string(),
  precoCentavos: z.number(),
  peloPlano: z.boolean().default(false),
  naoPago: z.boolean().default(false),
  canceladoPor,
  dependente: z.string().nullable(),
});
const meusAgendamentos = z.object({
  proximos: z.array(
    itemDoCliente.extend({
      podeCancelar: z.boolean(),
      // Ate quando o pagamento precisa ser confirmado para o agendamento nao cair (RF-086).
      pagarAte: z.string().nullable().default(null),
    }),
  ),
  historico: z.array(itemDoCliente),
});
export type AgendamentoDoCliente = z.infer<typeof itemDoCliente>;

// Proximos e historico do cliente na barbearia (RF-053; issue #72).
export const buscarMeusAgendamentos = async (barbeariaId: string) =>
  meusAgendamentos.parse(
    await corpo(await pedir(`/api/barbearias/${barbeariaId}/meus-agendamentos`)),
  );

// O cliente cancela antes do inicio e nao desfaz (RF-058).
export async function cancelarComoCliente(barbeariaId: string, id: string) {
  const url = `/api/barbearias/${barbeariaId}/agendamentos/${id}/cancelamento`;
  const resposta = await pedir(url, { method: "POST" });
  // O sucesso nao tem corpo.
  if (!resposta.ok) await corpo(resposta);
}

// O cliente agenda para si; o nome e o telefone vem da conta (RF-074).
export async function agendarComoCliente(
  barbeariaId: string,
  pedido: {
    servicoId: string;
    profissionalId: string;
    inicio: string;
    paraDependente?: boolean;
    nomeDoDependente?: string;
  },
) {
  const resposta = await pedir(`/api/barbearias/${barbeariaId}/agendamentos`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(pedido),
  });
  return gravado.parse(await corpo(resposta));
}

export async function enviarAgendamento(pedido: PedidoDeAgendamento) {
  const resposta = await pedir("/api/agendamentos", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(pedido),
  });
  return gravado.parse(await corpo(resposta));
}

// Planos da barbearia do dono, do menor para o maior preco (RF-078).
export const buscarPlanos = async () =>
  planos.parse(await corpo(await pedir("/api/planos"))).planos;

// Tira o plano de venda, ou o devolve (RF-078).
export async function mudarVendaDoPlano(id: string, acao: "desativacao" | "reativacao") {
  const resposta = await pedir(`/api/planos/${id}/${acao}`, { method: "POST" });
  // O sucesso nao tem corpo.
  if (!resposta.ok) await corpo(resposta);
}

const listaDeAssinantes = z.object({
  assinantes: z.array(
    z.object({
      id: z.string(),
      nome: z.string(),
      telefone: z.string(),
      plano: z.string(),
      precoCentavos: z.number(),
      situacao: z.enum(["pendente", "ativa", "em-atraso", "cancelada"]),
      cicloFim: z.string(),
    }),
  ),
});
export type Assinante = z.infer<typeof listaDeAssinantes>["assinantes"][number];

// Quem assina os planos da barbearia do dono (RF-088).
export const buscarAssinantes = async () =>
  listaDeAssinantes.parse(await corpo(await pedir("/api/assinantes"))).assinantes;

const servicosDoDono = z.object({
  profissionais: z.array(z.object({ id: z.string(), nome: z.string() })),
  servicos: z.array(
    z.object({
      id: z.string(),
      nome: z.string(),
      duracaoMinutos: z.number(),
      precoCentavos: z.number(),
      comissaoAvulso: z.number(),
      comissaoPlano: z.number(),
      profissionais: z.array(z.string()),
    }),
  ),
});
export type ServicosDoDono = z.infer<typeof servicosDoDono>;
export type ServicoDoDono = ServicosDoDono["servicos"][number];

// As comissoes e quem realiza cada servico (RD-024).
export const buscarServicos = async () =>
  servicosDoDono.parse(await corpo(await pedir("/api/servicos")));

export type DadosDoServico = { nome: string; duracaoMinutos: number; precoCentavos: number };

export async function criarServico(dados: DadosDoServico) {
  await corpo(
    await pedir("/api/servicos", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(dados),
    }),
  );
}

export async function configurarServico(
  id: string,
  configuracao: {
    comissaoAvulso: number;
    comissaoPlano: number;
    profissionais: string[];
    dados: DadosDoServico;
  },
) {
  const resposta = await pedir(`/api/servicos/${id}`, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(configuracao),
  });
  // O sucesso nao tem corpo.
  if (!resposta.ok) await corpo(resposta);
}

const soma = z.object({
  atendimentos: z.number(),
  valorCentavos: z.number(),
  comissaoAvulsoCentavos: z.number(),
  comissaoPlanoCentavos: z.number(),
  comissaoCentavos: z.number(),
});
const desempenho = z.object({
  de: z.string(),
  ate: z.string(),
  linhas: z.array(soma.extend({ profissional: z.string() })),
  total: soma,
  // O valor dos servicos de cada dia do periodo (RD-028).
  dias: z
    .array(z.object({ dia: z.string(), valorCentavos: z.number(), atendimentos: z.number().default(0) }))
    .default([]),
});
export type Desempenho = z.infer<typeof desempenho>;

// Atendimentos e comissoes do periodo, como "periodo=mes" (RD-024).
export const buscarDesempenho = async (consulta: string) =>
  desempenho.parse(await corpo(await pedir(`/api/desempenho?${consulta}`)));

const financeiro = z.object({
  de: z.string(),
  ate: z.string(),
  recebido: z.object({ planoCentavos: z.number(), avulsoCentavos: z.number() }),
  aReceber: z.object({
    mensalidadesCentavos: z.number(),
    avulsosCentavos: z.number(),
    totalCentavos: z.number(),
  }),
  emAtraso: z.object({ assinaturas: z.number(), totalCentavos: z.number() }),
  comissaoCentavos: z.number(),
  comissaoPorBarbeiro: z.array(
    z.object({ profissional: z.string(), comissaoCentavos: z.number() }),
  ),
});
export type ResumoFinanceiro = z.infer<typeof financeiro>;

// Recebidos, a receber, atraso e comissoes do periodo, somente para o dono (RD-025).
export const buscarFinanceiro = async (consulta: string) =>
  financeiro.parse(await corpo(await pedir(`/api/financeiro?${consulta}`)));

const semPreferencia = z.object({
  criterio: z.enum(["menos-atendimentos", "aleatorio"]),
  priorizarDestaque: z.boolean().default(false),
  profissionais: z.array(z.object({ id: z.string(), nome: z.string() })).default([]),
  destaqueId: z.string().nullable().default(null),
});
export type SemPreferencia = z.infer<typeof semPreferencia>;

// Como escolher o profissional de quem marca sem preferencia (RF-026, RF-028).
export const buscarSemPreferencia = async () =>
  semPreferencia.parse(await corpo(await pedir("/api/sem-preferencia")));

// O que nao vai no pedido fica como esta.
export async function definirSemPreferencia(
  mudancas: Partial<Pick<SemPreferencia, "criterio" | "priorizarDestaque" | "destaqueId">>,
) {
  const resposta = await pedir("/api/sem-preferencia", {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(mudancas),
  });
  // O sucesso nao tem corpo.
  if (!resposta.ok) await corpo(resposta);
}

const escala = z.array(
  z.object({ dia: z.number(), turnos: z.array(z.object({ inicio: z.string(), fim: z.string() })) }),
);
const barbeiros = z.object({
  barbeiros: z.array(
    z.object({
      id: z.string(),
      nome: z.string(),
      escala,
      temAcesso: z.boolean().default(false),
      // O e-mail do convite pendente.
      convite: z.string().nullable().default(null),
      // Endereco "data:" com a imagem ja reduzida.
      foto: z.string().nullable().default(null),
    }),
  ),
  escalaPadrao: escala,
});
export type Escala = z.infer<typeof escala>;
export type Barbeiro = z.infer<typeof barbeiros>["barbeiros"][number];

// Os barbeiros e a escala de cada um (RD-026).
export const buscarBarbeiros = async () =>
  barbeiros.parse(await corpo(await pedir("/api/barbeiros")));

// Sem id, cadastra um barbeiro novo.
export async function salvarBarbeiro(id: string | null, dados: { nome: string; escala: Escala }) {
  const resposta = await pedir(id ? `/api/barbeiros/${id}` : "/api/barbeiros", {
    method: id ? "PUT" : "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(dados),
  });
  // A edicao nao tem corpo.
  if (!resposta.ok) await corpo(resposta);
}

// O e-mail com que o barbeiro vai criar a conta (RD-026).
export async function convidarBarbeiro(id: string, email: string) {
  const resposta = await pedir(`/api/barbeiros/${id}/convite`, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email }),
  });
  // O sucesso nao tem corpo.
  if (!resposta.ok) await corpo(resposta);
}

export async function cancelarConvite(id: string) {
  const resposta = await pedir(`/api/barbeiros/${id}/convite`, { method: "DELETE" });
  if (!resposta.ok) await corpo(resposta);
}

// A foto ja reduzida do barbeiro (RD-026).
export async function salvarFoto(id: string, foto: string) {
  const resposta = await pedir(`/api/barbeiros/${id}/foto`, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ foto }),
  });
  if (!resposta.ok) await corpo(resposta);
}

export async function removerFoto(id: string) {
  const resposta = await pedir(`/api/barbeiros/${id}/foto`, { method: "DELETE" });
  if (!resposta.ok) await corpo(resposta);
}

// Rota aberta: o convidado ainda nao tem conta.
export async function aceitarConvite(email: string, senha: string) {
  const resposta = await fetch("/api/convites/aceite", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, senha }),
  }).catch(() => {
    throw new Recusa("Não foi possível criar a conta. Tente de novo.");
  });
  await corpo(resposta);
}

// O e-mail da conta do balcao, ou nulo se a barbearia ainda nao tem uma (RD-027).
export const buscarContaDoBalcao = async () =>
  z.object({ email: z.string().nullable() }).parse(await corpo(await pedir("/api/conta-do-balcao")))
    .email;

// A senha so vem nesta resposta; o servidor nao a guarda (RD-027).
export async function gerarContaDoBalcao() {
  const resposta = await pedir("/api/conta-do-balcao", { method: "POST" });
  return z.object({ email: z.string(), senha: z.string() }).parse(await corpo(resposta));
}

export async function criarPlano(pedido: PedidoDePlano) {
  await corpo(
    await pedir("/api/planos", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(pedido),
    }),
  );
}

// Os planos da barbearia escolhida pelo cliente (RD-023).
export const buscarPlanosDaBarbearia = async (barbeariaId: string) =>
  planos.parse(await corpo(await pedir(`/api/barbearias/${barbeariaId}/planos`))).planos;

// A assinatura do cliente na barbearia e as acoes sobre ela (RF-080, RF-082).
export const buscarMinhaAssinatura = async (barbeariaId: string) =>
  z
    .object({ assinatura: minhaAssinatura.nullable() })
    .parse(await corpo(await pedir(`/api/barbearias/${barbeariaId}/assinatura`))).assinatura;

async function enviarNaBarbearia(barbeariaId: string, caminho: string, dados?: object) {
  const resposta = await pedir(`/api/barbearias/${barbeariaId}/${caminho}`, {
    method: "POST",
    ...(dados && { headers: { "content-type": "application/json" }, body: JSON.stringify(dados) }),
  });
  // Algumas respostas de sucesso nao tem corpo.
  if (!resposta.ok) await corpo(resposta);
}

export const assinarPlano = (barbeariaId: string, planoId: string) =>
  enviarNaBarbearia(barbeariaId, "assinaturas", { planoId });

export const simularPagamento = (
  barbeariaId: string,
  id: string,
  resultado: "confirmado" | "recusado",
) => enviarNaBarbearia(barbeariaId, `assinaturas/${id}/simulacao`, { resultado });

export const abandonarAssinatura = (barbeariaId: string, id: string) =>
  enviarNaBarbearia(barbeariaId, `assinaturas/${id}/abandono`);
export const cancelarAssinatura = (barbeariaId: string, id: string) =>
  enviarNaBarbearia(barbeariaId, `assinaturas/${id}/cancelamento`);
