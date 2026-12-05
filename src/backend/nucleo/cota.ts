import type { SituacaoDaAssinatura } from "./assinatura.js";
import type { ServicoDoPlano } from "./plano.js";
import { cobrancaAnterior, proximaCobranca } from "./proxima-cobranca.js";
import type { Situacao } from "./situacao.js";

export type UsoDoPlano = { servicoId: string; inicio: Date; titular: boolean };

export type AssinaturaDaFicha = {
  situacao: SituacaoDaAssinatura;
  cicloInicio: Date | null;
  cicloFim: Date | null;
  // Os servicos do plano, com as cotas.
  servicos: ServicoDoPlano[];
};

type Fatos = {
  fuso: string;
  assinatura: AssinaturaDaFicha | null;
  // Agendamentos pelo plano nesta assinatura que nao foram cancelados.
  usos: UsoDoPlano[];
};

// Decide se o agendamento novo sai pelo plano ou avulso (RF-084, RF-085).
export function usaOPlano(novo: UsoDoPlano, { fuso, assinatura, usos }: Fatos): boolean {
  if (assinatura?.situacao !== "ativa") return false;
  const { cicloInicio, cicloFim, servicos } = assinatura;
  if (!cicloInicio || !cicloFim) return false;
  // O ciclo seguinte ao pago ja vale, presumindo o pagamento (RD-023).
  const limites = [cicloInicio, cicloFim, proximaCobranca(cicloFim)];
  return temSaldo(novo, limites, fuso, servicos, usos);
}

// Sair de cancelado retoma o uso de um agendamento pelo plano, e exige saldo no ciclo
// dele (RF-084). "usos" nao inclui o proprio, ainda cancelado.
export function recusaDoPlano(
  antes: Situacao,
  depois: Situacao,
  uso: UsoDoPlano,
  { fuso, assinatura, usos }: Fatos,
) {
  if (antes !== "cancelado" || depois === "cancelado") return null;
  const recusa = "sem-saldo-no-plano" as const;
  if (!assinatura?.cicloInicio || !assinatura.cicloFim) return recusa;
  const { situacao, cicloInicio, cicloFim, servicos } = assinatura;
  // Com a assinatura ativa, valem tambem o ciclo anterior e o seguinte. Fora disso,
  // somente o pago.
  const limites =
    situacao === "ativa"
      ? [cobrancaAnterior(cicloInicio), cicloInicio, cicloFim, proximaCobranca(cicloFim)]
      : [cicloInicio, cicloFim];
  return temSaldo(uso, limites, fuso, servicos, usos) ? null : recusa;
}

const ANTECEDENCIA_DO_PAGAMENTO = 2 * 60 * 60_000;

type Marcado = { inicio: Date; situacao: Situacao };

type Inadimplente = {
  situacao: SituacaoDaAssinatura;
  cicloFim: Date | null;
  // Quando o gateway avisou o nao pagamento.
  emAtrasoDesde: Date | null;
};

// Se o agendamento pelo plano deve ser cancelado por falta de pagamento (RF-086): e do ciclo
// nao pago, ainda nao tinha comecado no aviso e faltam 2h ou menos para o inicio.
export function venceSemPagamento(
  agendamento: Marcado,
  assinatura: Inadimplente,
  fuso: string,
  agora: Date,
) {
  const { pagarAte } = pagamentoDoPlano(agendamento, assinatura, fuso);
  return pagarAte !== null && agora >= pagarAte;
}

// O que mostrar num agendamento pelo plano do ciclo nao pago (RF-086): "naoPago" no que ja
// tinha comecado no aviso, e "pagarAte" no ainda ameacado. A assinatura e null no avulso.
export function pagamentoDoPlano(
  { inicio, situacao }: Marcado,
  assinatura: Inadimplente | null,
  fuso: string,
) {
  const nada = { naoPago: false, pagarAte: null };
  if (assinatura?.situacao !== "em-atraso" || situacao === "cancelado") return nada;
  const { cicloFim, emAtrasoDesde } = assinatura;
  if (!cicloFim || !emAtrasoDesde) return nada;
  const dia = diaNoFuso(fuso);
  if (dia(inicio) < dia(cicloFim)) return nada;
  if (inicio <= emAtrasoDesde) return { naoPago: true, pagarAte: null };
  if (situacao !== "agendado") return nada;
  return { naoPago: false, pagarAte: new Date(inicio.getTime() - ANTECEDENCIA_DO_PAGAMENTO) };
}

function diaNoFuso(fuso: string) {
  const formato = new Intl.DateTimeFormat("sv-SE", { timeZone: fuso });
  return (instante: Date) => formato.format(instante);
}

// Cada par de limites seguidos e um ciclo, comparado por dia no fuso da barbearia.
function temSaldo(
  novo: UsoDoPlano,
  limites: Date[],
  fuso: string,
  servicos: ServicoDoPlano[],
  usos: UsoDoPlano[],
) {
  const dia = diaNoFuso(fuso);
  const dias = limites.map(dia);
  const cicloDe = (instante: Date) => dias.filter((limite) => limite <= dia(instante)).length;
  const ciclo = cicloDe(novo.inicio);
  // Antes do primeiro limite, ou a partir do ultimo.
  if (ciclo === 0 || ciclo === dias.length) return false;

  const doServico = servicos.find((s) => s.servicoId === novo.servicoId);
  const cota = (novo.titular ? doServico?.cotaTitular : doServico?.cotaDependentes) ?? 0;
  const gastos = usos.filter(
    (u) => u.servicoId === novo.servicoId && u.titular === novo.titular && cicloDe(u.inicio) === ciclo,
  );
  return gastos.length < cota;
}
