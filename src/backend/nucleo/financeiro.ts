import type { SituacaoDaAssinatura } from "./assinatura.js";
import { lerPeriodo, PERIODOS, resumirDesempenho, type Atendimento } from "./desempenho.js";
import { diaNoFuso } from "./horario.js";

export const PERIODOS_DO_FINANCEIRO = [...PERIODOS, "ano"] as const;

const DIA = 86_400_000;

// Os periodos do dashboard, mais o ano; entre datas, ate 366 dias (RD-025).
export function lerPeriodoFinanceiro(
  pedido: { periodo: (typeof PERIODOS_DO_FINANCEIRO)[number]; de?: string; ate?: string; ano?: number },
  hoje: string,
) {
  const { periodo, ano } = pedido;
  if (periodo === "ano") {
    const escolhido = ano ?? Number(hoje.slice(0, 4));
    return { ok: true as const, de: `${escolhido}-01-01`, ate: `${escolhido}-12-31` };
  }
  const lido = lerPeriodo({ ...pedido, periodo }, hoje);
  if (lido.ok && (Date.parse(lido.ate) - Date.parse(lido.de)) / DIA + 1 > 366) {
    return { ok: false as const, erro: "periodo-longo" as const };
  }
  return lido;
}

type Dados = {
  pagamentos: { valorCentavos: number; cicloInicio: Date }[];
  // Os atendimentos concluidos do periodo, e os precos dos avulsos dele ainda por concluir.
  concluidos: Atendimento[];
  avulsosMarcados: number[];
  // Todas as assinaturas da barbearia.
  assinaturas: { situacao: SituacaoDaAssinatura; precoCentavos: number; cicloFim: Date | null }[];
};

const somar = (valores: number[]) => valores.reduce((soma, v) => soma + v, 0);

// Os cards do financeiro, em valores brutos (RD-025).
export function resumirFinanceiro(
  { de, ate, fuso }: { de: string; ate: string; fuso: string },
  { pagamentos, concluidos, avulsosMarcados, assinaturas }: Dados,
) {
  const dia = diaNoFuso(fuso);
  const noPeriodo = (instante: Date) => dia(instante) >= de && dia(instante) <= ate;
  const precos = (lista: { precoCentavos: number }[]) => somar(lista.map((a) => a.precoCentavos));

  // A proxima cobranca de cada ativa, uma so.
  const mensalidades = precos(
    assinaturas.filter((a) => a.situacao === "ativa" && a.cicloFim && noPeriodo(a.cicloFim)),
  );
  const avulsos = somar(avulsosMarcados);
  // A divida aparece em qualquer periodo.
  const emAtraso = assinaturas.filter((a) => a.situacao === "em-atraso");
  const { linhas, total } = resumirDesempenho(concluidos);

  return {
    recebido: {
      planoCentavos: somar(
        pagamentos.filter((p) => noPeriodo(p.cicloInicio)).map((p) => p.valorCentavos),
      ),
      avulsoCentavos: precos(concluidos.filter((a) => !a.peloPlano)),
    },
    aReceber: {
      mensalidadesCentavos: mensalidades,
      avulsosCentavos: avulsos,
      totalCentavos: mensalidades + avulsos,
    },
    emAtraso: { assinaturas: emAtraso.length, totalCentavos: precos(emAtraso) },
    comissaoCentavos: total.comissaoCentavos,
    // As barras do grafico.
    comissaoPorBarbeiro: linhas.map(({ profissional, comissaoCentavos }) => ({
      profissional,
      comissaoCentavos,
    })),
  };
}
