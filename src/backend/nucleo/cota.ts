import type { SituacaoDaAssinatura } from "./assinatura.js";
import { diaNoFuso } from "./horario.js";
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

export type MotivoDoAvulso =
  | "em-atraso"
  | "servico-nao-incluso"
  | "data-fora-do-ciclo"
  | "sem-saldo";

// Como o agendamento novo vai sair, para o aviso antes de confirmar (RF-085). null para quem
// nao tem assinatura ativa ou em atraso, que nao recebe aviso.
export function preverUso(
  novo: UsoDoPlano,
  { fuso, assinatura, usos }: Fatos,
): "pelo-plano" | MotivoDoAvulso | null {
  if (assinatura?.situacao === "em-atraso") return "em-atraso";
  if (!assinatura) return null;
  const { situacao, cicloInicio, cicloFim, servicos } = assinatura;
  if (situacao === "pendente" || !cicloInicio || !cicloFim) return null;
  // Com a assinatura ativa, o ciclo seguinte ao pago ja vale, presumindo o pagamento
  // (RD-023). Cancelada, somente o pago (RF-087).
  const limites = [cicloInicio, cicloFim];
  if (situacao === "ativa") limites.push(proximaCobranca(cicloFim));
  return semSaldoPor(novo, limites, fuso, servicos, usos) ?? "pelo-plano";
}

// Decide se o agendamento novo sai pelo plano ou avulso (RF-084, RF-085).
export function usaOPlano(novo: UsoDoPlano, fatos: Fatos): boolean {
  return preverUso(novo, fatos) === "pelo-plano";
}

// O que resta no ciclo pago, para mostrar na tela (RF-085). Um uso ja marcado no ciclo
// seguinte nao entra. A cancelada tem saldo ate o fim do ciclo (RF-087). null para quem
// nunca pagou.
export function saldoDoCiclo({ fuso, assinatura, usos }: Fatos) {
  // Em atraso nao ha beneficio novo (RF-086), por isso nao ha quantidades.
  if (assinatura?.situacao === "em-atraso") return { emAtraso: true as const };
  if (!assinatura || assinatura.situacao === "pendente") return null;
  const { cicloInicio, cicloFim, servicos } = assinatura;
  if (!cicloInicio || !cicloFim) return null;
  const dia = diaNoFuso(fuso);
  const [inicio, fim] = [dia(cicloInicio), dia(cicloFim)];
  const doCiclo = usos.filter((u) => dia(u.inicio) >= inicio && dia(u.inicio) < fim);
  const resta = (servicoId: string, titular: boolean, total: number) => {
    if (total === 0) return null;
    const gastos = doCiclo.filter((u) => u.servicoId === servicoId && u.titular === titular);
    return { restantes: Math.max(total - gastos.length, 0), total };
  };
  return {
    emAtraso: false as const,
    ate: cicloFim,
    servicos: servicos.map(({ servicoId, cotaTitular, cotaDependentes }) => ({
      servicoId,
      titular: resta(servicoId, true, cotaTitular),
      dependentes: resta(servicoId, false, cotaDependentes),
    })),
  };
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
  return semSaldoPor(uso, limites, fuso, servicos, usos) ? recusa : null;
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

// Se o agendamento pelo plano cai quando o cliente cancela a assinatura (RF-087): e depois
// do ciclo pago e ainda nao comecou.
export function caiComOCancelamento(
  { inicio, situacao }: Marcado,
  { cicloFim }: { cicloFim: Date | null },
  fuso: string,
  agora: Date,
) {
  if (!cicloFim || situacao !== "agendado" || inicio <= agora) return false;
  const dia = diaNoFuso(fuso);
  return dia(inicio) >= dia(cicloFim);
}

// O que mostrar num agendamento pelo plano do ciclo nao pago (RF-086): "naoPago" no que ja
// tinha comecado no aviso, e "pagarAte" no ainda ameacado. A assinatura e null no avulso.
export function pagamentoDoPlano(
  { inicio, situacao }: Marcado,
  assinatura: Inadimplente | null,
  fuso: string,
) {
  const nada = { naoPago: false, pagarAte: null };
  // A cancelada em atraso continua marcando o que aconteceu sem pagamento (RF-087).
  const daFalta = assinatura?.situacao === "em-atraso" || assinatura?.situacao === "cancelada";
  if (!assinatura || !daFalta || situacao === "cancelado") return nada;
  const { cicloFim, emAtrasoDesde } = assinatura;
  if (!cicloFim || !emAtrasoDesde) return nada;
  const dia = diaNoFuso(fuso);
  if (dia(inicio) < dia(cicloFim)) return nada;
  if (inicio <= emAtrasoDesde) return { naoPago: true, pagarAte: null };
  if (assinatura.situacao !== "em-atraso" || situacao !== "agendado") return nada;
  return { naoPago: false, pagarAte: new Date(inicio.getTime() - ANTECEDENCIA_DO_PAGAMENTO) };
}

// Por que nao ha cota para o uso, ou null se houver. Cada par de limites seguidos e um
// ciclo, comparado por dia no fuso da barbearia.
function semSaldoPor(
  novo: UsoDoPlano,
  limites: Date[],
  fuso: string,
  servicos: ServicoDoPlano[],
  usos: UsoDoPlano[],
): MotivoDoAvulso | null {
  const doServico = servicos.find((s) => s.servicoId === novo.servicoId);
  const cota = (novo.titular ? doServico?.cotaTitular : doServico?.cotaDependentes) ?? 0;
  if (cota === 0) return "servico-nao-incluso";

  const dia = diaNoFuso(fuso);
  const dias = limites.map(dia);
  const cicloDe = (instante: Date) => dias.filter((limite) => limite <= dia(instante)).length;
  const ciclo = cicloDe(novo.inicio);
  // Antes do primeiro limite, ou a partir do ultimo.
  if (ciclo === 0 || ciclo === dias.length) return "data-fora-do-ciclo";

  const gastos = usos.filter(
    (u) => u.servicoId === novo.servicoId && u.titular === novo.titular && cicloDe(u.inicio) === ciclo,
  );
  return gastos.length < cota ? null : "sem-saldo";
}
