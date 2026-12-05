import type { SituacaoDaAssinatura } from "./assinatura.js";
import type { ServicoDoPlano } from "./plano.js";
import { proximaCobranca } from "./proxima-cobranca.js";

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

  // Os ciclos sao comparados por dia no fuso da barbearia. O seguinte ao pago ja vale,
  // presumindo o pagamento (RD-023).
  const formato = new Intl.DateTimeFormat("sv-SE", { timeZone: fuso });
  const dia = (instante: Date) => formato.format(instante);
  const limites = [cicloInicio, cicloFim, proximaCobranca(cicloFim)].map(dia);
  const cicloDe = (instante: Date) => limites.filter((limite) => limite <= dia(instante)).length;
  const ciclo = cicloDe(novo.inicio);
  // 0 e antes do ciclo pago, e 3, depois do seguinte.
  if (ciclo === 0 || ciclo === limites.length) return false;

  const doServico = servicos.find((s) => s.servicoId === novo.servicoId);
  const cota = (novo.titular ? doServico?.cotaTitular : doServico?.cotaDependentes) ?? 0;
  const gastos = usos.filter(
    (u) => u.servicoId === novo.servicoId && u.titular === novo.titular && cicloDe(u.inicio) === ciclo,
  );
  return gastos.length < cota;
}
