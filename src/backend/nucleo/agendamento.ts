import {
  diasAgendaveis,
  horariosLivres,
  sobrepoe,
  type Intervalo,
  type Periodo,
} from "./disponibilidade.js";
import { instanteNoFuso } from "./horario.js";
import { recusaDoCadastro, type RecusaDoCadastro, type Reserva } from "./reservas.js";
import { lerTelefone } from "./telefone.js";

export type PedidoDeAgendamento = {
  telefone: string;
  nome: string;
  paraDependente: boolean;
  nomeDoDependente: string;
  inicio: string;
};

export type FatosDoAgendamento = {
  agora: Date;
  fuso: string;
  servico: { duracaoMinutos: number; precoCentavos: number } | null;
  profissionalRealizaServico: boolean;
  nomeDoCadastro: string | null;
  intervaloMinutos: number;
  // Expediente e agendamentos do profissional escolhido.
  expediente: Periodo[];
  ocupados: Intervalo[];
  // Reservas do cadastro do telefone informado, com qualquer profissional.
  reservasDoCadastro: Reserva[];
};

export type ErroDeAgendamento =
  | "telefone-invalido"
  | "nome-obrigatorio"
  | "nome-do-dependente-obrigatorio"
  | "dependente-exige-telefone"
  | "servico-nao-encontrado"
  | "profissional-nao-realiza-servico"
  | "inicio-invalido"
  | "inicio-no-passado"
  | "inicio-alem-do-limite"
  | "fora-do-expediente"
  | "horario-ocupado"
  | RecusaDoCadastro;

export type DecisaoDeAgendamento =
  | {
      ok: true;
      // null quando o atendido e o proprio responsavel pelo cadastro.
      agendamento: { inicio: Date; fim: Date; precoCentavos: number; nomeDoAtendido: string | null };
      // null quando nao ha telefone: nenhum cadastro e criado.
      cliente: { telefone: string; nome: string } | null;
    }
  | { ok: false; erro: ErroDeAgendamento };

function recusar(erro: ErroDeAgendamento): DecisaoDeAgendamento {
  return { ok: false, erro };
}

export function criarAgendamento(
  pedido: PedidoDeAgendamento,
  fatos: FatosDoAgendamento,
): DecisaoDeAgendamento {
  const telefone = lerTelefone(pedido.telefone);
  if (telefone.tipo === "invalido") return recusar("telefone-invalido");

  let cliente: { telefone: string; nome: string } | null = null;
  let nomeDoAtendido: string | null = null;

  if (telefone.tipo === "ausente") {
    if (pedido.paraDependente) return recusar("dependente-exige-telefone");
    nomeDoAtendido = pedido.nome.trim();
    if (!nomeDoAtendido) return recusar("nome-obrigatorio");
  } else {
    const nome = fatos.nomeDoCadastro ?? pedido.nome.trim();
    if (!nome) return recusar("nome-obrigatorio");
    cliente = { telefone: telefone.telefone, nome };
    if (pedido.paraDependente) {
      nomeDoAtendido = pedido.nomeDoDependente.trim();
      if (!nomeDoAtendido) return recusar("nome-do-dependente-obrigatorio");
    }
  }

  if (!fatos.servico) return recusar("servico-nao-encontrado");
  if (!fatos.profissionalRealizaServico) return recusar("profissional-nao-realiza-servico");

  const inicio = instanteNoFuso(pedido.inicio, fatos.fuso);
  if (!inicio) return recusar("inicio-invalido");
  if (inicio <= fatos.agora) return recusar("inicio-no-passado");

  const { duracaoMinutos, precoCentavos } = fatos.servico;
  const fim = new Date(inicio.getTime() + duracaoMinutos * 60_000);

  const [data, horario] = pedido.inicio.split("T") as [string, string];
  if (!diasAgendaveis(fatos.agora, fatos.fuso).includes(data)) {
    return recusar("inicio-alem-do-limite");
  }
  // Sem considerar os ocupados, para distinguir o motivo da recusa.
  const doExpediente = horariosLivres({ ...fatos, data, duracaoMinutos, ocupados: [] });
  if (!doExpediente.includes(horario)) return recusar("fora-do-expediente");
  if (fatos.ocupados.some((o) => sobrepoe({ inicio, fim }, o))) return recusar("horario-ocupado");

  if (cliente) {
    const titular = nomeDoAtendido === null;
    const recusa = recusaDoCadastro({ inicio, fim, titular }, fatos.reservasDoCadastro);
    if (recusa) return recusar(recusa);
  }

  return { ok: true, agendamento: { inicio, fim, precoCentavos, nomeDoAtendido }, cliente };
}
