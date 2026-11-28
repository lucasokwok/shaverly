import { z } from "zod";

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
});

const agenda = z.object({
  agendamentos: z.array(
    z.object({
      id: z.string(),
      inicio: z.string(),
      fuso: z.string(),
      precoCentavos: z.number(),
      servico: z.string(),
      profissional: z.string(),
      atendido: z.string(),
      responsavel: z.string().nullable(),
      telefone: z.string().nullable(),
    }),
  ),
});

const consulta = z.object({ cadastro: z.object({ nome: z.string() }).nullable() });
const recusa = z.object({ erro: z.string() });

const livres = z.object({ horarios: z.array(z.string()) });

export type Catalogo = z.infer<typeof catalogo>;
export type Servico = Catalogo["servicos"][number];
export type Agendamento = z.infer<typeof agenda>["agendamentos"][number];

export type PedidoDeAgendamento = {
  telefone: string;
  nome: string;
  paraDependente: boolean;
  nomeDoDependente: string;
  servicoId: string;
  profissionalId: string;
  inicio: string;
};

const mensagens: Record<string, string> = {
  "telefone-invalido":
    "Informe o telefone com DDD, com 10 ou 11 dígitos, ou deixe em branco.",
  "nome-obrigatorio": "Informe o nome.",
  "nome-do-dependente-obrigatorio": "Informe o nome do dependente.",
  "servico-nao-encontrado": "Serviço não encontrado.",
  "profissional-nao-realiza-servico": "Este profissional não faz o serviço escolhido.",
  "inicio-invalido": "Informe uma data e hora válidas.",
  "inicio-no-passado": "O horário precisa estar no futuro.",
  "inicio-alem-do-limite": "Agende de hoje até no máximo 7 dias depois.",
  "fora-do-expediente": "O profissional não atende neste horário.",
  "horario-ocupado": "Este horário já está ocupado.",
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

export const buscarCatalogo = async () =>
  catalogo.parse(await corpo(await fetch("/api/catalogo")));

export async function buscarHorarios(consulta: {
  servicoId: string;
  profissionalId: string;
  data: string;
}) {
  const query = new URLSearchParams(consulta);
  return livres.parse(await corpo(await fetch(`/api/horarios?${query}`))).horarios;
}

export const buscarAgenda = async () =>
  agenda.parse(await corpo(await fetch("/api/agendamentos"))).agendamentos;

export async function buscarCadastro(telefone: string) {
  const query = new URLSearchParams({ telefone });
  return consulta.parse(await corpo(await fetch(`/api/cadastro?${query}`))).cadastro;
}

export async function enviarAgendamento(pedido: PedidoDeAgendamento) {
  await corpo(
    await fetch("/api/agendamentos", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(pedido),
    }),
  );
}
