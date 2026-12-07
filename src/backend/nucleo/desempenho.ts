export const PERIODOS = ["mes", "7", "15", "30", "entre"] as const;

// O periodo do dashboard em dias ("AAAA-MM-DD") do fuso da barbearia, incluidas as duas
// pontas (RD-024).
export function lerPeriodo(
  { periodo, de, ate }: { periodo: (typeof PERIODOS)[number]; de?: string; ate?: string },
  hoje: string,
) {
  const intervalo = (de: string, ate: string) => ({ ok: true as const, de, ate });
  if (periodo === "entre") {
    if (!de || !ate || de > ate) return { ok: false as const, erro: "periodo-invalido" as const };
    return intervalo(de, ate);
  }
  const [ano, mes, dia] = hoje.split("-").map(Number) as [number, number, number];
  const em = (m: number, d: number) => new Date(Date.UTC(ano, m, d)).toISOString().slice(0, 10);
  // O dia 0 do mes seguinte e o ultimo deste.
  if (periodo === "mes") return intervalo(em(mes - 1, 1), em(mes, 0));
  return intervalo(em(mes - 1, dia - Number(periodo) + 1), hoje);
}

// Um atendimento concluido, com as porcentagens atuais do servico.
export type Atendimento = {
  profissionalId: string;
  profissional: string;
  precoCentavos: number;
  peloPlano: boolean;
  comissaoAvulso: number;
  comissaoPlano: number;
};

const zerado = {
  atendimentos: 0,
  valorCentavos: 0,
  comissaoAvulsoCentavos: 0,
  comissaoPlanoCentavos: 0,
  comissaoCentavos: 0,
};

function somar(soma: typeof zerado, a: Atendimento) {
  const porcentagem = a.peloPlano ? a.comissaoPlano : a.comissaoAvulso;
  // Vale mesmo sem o pagamento do plano: o prejuizo e da barbearia. Cada atendimento e
  // arredondado ao centavo.
  const comissao = Math.round((a.precoCentavos * porcentagem) / 100);
  return {
    atendimentos: soma.atendimentos + 1,
    valorCentavos: soma.valorCentavos + a.precoCentavos,
    comissaoAvulsoCentavos: soma.comissaoAvulsoCentavos + (a.peloPlano ? 0 : comissao),
    comissaoPlanoCentavos: soma.comissaoPlanoCentavos + (a.peloPlano ? comissao : 0),
    comissaoCentavos: soma.comissaoCentavos + comissao,
  };
}

// Uma linha por profissional com atendimentos, por nome, e o total (RD-024).
export function resumirDesempenho(atendimentos: Atendimento[]) {
  const porProfissional = new Map<string, { profissional: string } & typeof zerado>();
  for (const a of atendimentos) {
    const linha = porProfissional.get(a.profissionalId) ?? { profissional: a.profissional, ...zerado };
    porProfissional.set(a.profissionalId, { profissional: a.profissional, ...somar(linha, a) });
  }
  return {
    linhas: [...porProfissional.values()].sort((a, b) =>
      a.profissional.localeCompare(b.profissional, "pt-BR"),
    ),
    total: atendimentos.reduce(somar, zerado),
  };
}

// O valor e o numero dos servicos de cada dia, do primeiro ao ultimo, com zero nos dias sem
// atendimento (RD-028, #284).
// Os dias sao "AAAA-MM-DD" do fuso da barbearia, como o periodo.
export function valorPorDia(atendimentos: { dia: string; precoCentavos: number }[], de: string, ate: string) {
  const porDia = new Map<string, { valorCentavos: number; atendimentos: number }>();
  for (const a of atendimentos) {
    const soma = porDia.get(a.dia) ?? { valorCentavos: 0, atendimentos: 0 };
    porDia.set(a.dia, {
      valorCentavos: soma.valorCentavos + a.precoCentavos,
      atendimentos: soma.atendimentos + 1,
    });
  }
  const dias: { dia: string; valorCentavos: number; atendimentos: number }[] = [];
  const fim = Date.parse(`${ate}T00:00:00Z`);
  for (let t = Date.parse(`${de}T00:00:00Z`); t <= fim; t += 86_400_000) {
    const dia = new Date(t).toISOString().slice(0, 10);
    dias.push({ dia, ...(porDia.get(dia) ?? { valorCentavos: 0, atendimentos: 0 }) });
  }
  return dias;
}
