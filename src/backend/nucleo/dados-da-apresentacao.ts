// Dados ficticios da apresentacao (07/12/2026). Sem senhas nem carteiras: ficam fora do repositorio.
export type ServicoDaApresentacao = {
  nome: string;
  duracaoMinutos: number;
  precoCentavos: number;
  // Quem atende; vazio quer dizer toda a equipe.
  profissionais: string[];
};

export type BarbeariaDaApresentacao = {
  nome: string;
  // A variavel de ambiente com a carteira do Asaas desta barbearia.
  carteira: string;
  dono: { nome: string; email: string };
  profissionais: { nome: string }[];
  servicos: ServicoDaApresentacao[];
  planos: {
    nome: string;
    descricao: string;
    precoCentavos: number;
    servicos: { servico: string; titular: number; dependentes: number }[];
  }[];
  destaque?: string;
  // Clientes e movimento ficticios; sem "desde", so as fichas.
  historico: {
    clientes: number;
    desde?: string;
    ocupacao?: number;
    assinantes: { plano: string; situacao: "ativa" | "em-atraso" | "cancelada" }[];
  };
};

// O ultimo dia do passado: a vespera da apresentacao.
export const ULTIMO_DIA_DO_PASSADO = "2026-12-06";

const servico = (
  nome: string,
  duracaoMinutos: number,
  reais: number,
  profissionais: string[] = [],
): ServicoDaApresentacao => ({ nome, duracaoMinutos, precoCentavos: reais * 100, profissionais });

export const DADOS_DA_APRESENTACAO: BarbeariaDaApresentacao[] = [
  {
    nome: "Navalha de Ouro Barbearia",
    carteira: "CARTEIRA_NAVALHA_DE_OURO",
    dono: { nome: "Marcos Andrade", email: "marcos.andrade@exemplo.com.br" },
    profissionais: [
      { nome: "Marcos Andrade" },
      { nome: "Rafael Souza" },
      { nome: "Diego Martins" },
      { nome: "Thiago Lima" },
    ],
    servicos: [
      servico("Corte masculino", 45, 55),
      servico("Barba", 30, 40),
      servico("Corte e barba", 75, 85, ["Marcos Andrade", "Rafael Souza", "Diego Martins"]),
      servico("Sobrancelha", 15, 20, ["Diego Martins", "Thiago Lima"]),
      servico("Pezinho", 15, 15),
      servico("Hidratação capilar", 30, 45, ["Rafael Souza", "Thiago Lima"]),
      servico("Corte infantil", 40, 45, ["Marcos Andrade", "Diego Martins", "Thiago Lima"]),
      servico("Pigmentação de barba", 40, 60, ["Marcos Andrade", "Rafael Souza"]),
    ],
    planos: [
      {
        nome: "Clube Navalha",
        descricao: "Quatro cortes e duas barbas por mês.",
        precoCentavos: 12900,
        servicos: [
          { servico: "Corte masculino", titular: 4, dependentes: 0 },
          { servico: "Barba", titular: 2, dependentes: 0 },
        ],
      },
      {
        nome: "Plano Família",
        descricao: "Cortes para você e para quem mora com você.",
        precoCentavos: 19900,
        servicos: [
          { servico: "Corte masculino", titular: 2, dependentes: 2 },
          { servico: "Corte infantil", titular: 0, dependentes: 2 },
        ],
      },
    ],
    destaque: "Rafael Souza",
    historico: {
      clientes: 40,
      desde: "2026-09-07",
      ocupacao: 0.5,
      assinantes: [
        ...Array.from({ length: 4 }, () => ({ plano: "Clube Navalha", situacao: "ativa" as const })),
        ...Array.from({ length: 2 }, () => ({ plano: "Plano Família", situacao: "ativa" as const })),
        { plano: "Clube Navalha", situacao: "em-atraso" as const },
        { plano: "Clube Navalha", situacao: "cancelada" as const },
      ],
    },
  },
  {
    nome: "Corte e Estilo Vila Mariana",
    carteira: "CARTEIRA_VILA_MARIANA",
    dono: { nome: "Fernanda Ribeiro", email: "fernanda.ribeiro@exemplo.com.br" },
    profissionais: [{ nome: "Fernanda Ribeiro" }, { nome: "Leandro Costa" }],
    servicos: [
      servico("Corte", 40, 60),
      servico("Barba", 30, 45),
      servico("Corte e barba", 70, 95),
      servico("Sobrancelha", 15, 25, ["Fernanda Ribeiro"]),
      servico("Corte infantil", 40, 50),
    ],
    planos: [
      {
        nome: "Mensal Estilo",
        descricao: "Quatro cortes e duas barbas por mês.",
        precoCentavos: 14900,
        servicos: [
          { servico: "Corte", titular: 4, dependentes: 0 },
          { servico: "Barba", titular: 2, dependentes: 0 },
        ],
      },
    ],
    historico: {
      clientes: 12,
      desde: "2026-11-06",
      ocupacao: 0.4,
      assinantes: [
        { plano: "Mensal Estilo", situacao: "ativa" },
        { plano: "Mensal Estilo", situacao: "ativa" },
      ],
    },
  },
  {
    nome: "Old School Barbearia",
    carteira: "CARTEIRA_OLD_SCHOOL",
    dono: { nome: "Otávio Cardoso", email: "otavio.cardoso@exemplo.com.br" },
    profissionais: [{ nome: "Otávio Cardoso" }],
    servicos: [
      servico("Corte clássico", 40, 50),
      servico("Barba na navalha", 30, 45),
      servico("Corte e barba na navalha", 70, 85),
    ],
    planos: [],
    historico: { clientes: 3, assinantes: [] },
  },
];

const semAcento = (texto: string) =>
  texto
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();

// O que impede os dados de entrarem no banco; vazio quando esta tudo certo.
export function conferirDados(barbearias: BarbeariaDaApresentacao[]): string[] {
  const problemas: string[] = [];
  const repetidos = (itens: string[]) => itens.filter((x, i) => itens.indexOf(x) !== i);

  for (const email of repetidos(barbearias.map((b) => b.dono.email))) {
    problemas.push(`e-mail repetido: ${email}`);
  }
  for (const { nome, dono, profissionais, servicos, planos, destaque, historico } of barbearias) {
    const equipe = profissionais.map((p) => p.nome);
    if (!equipe.includes(dono.nome)) problemas.push(`o dono de ${nome} nao corta`);
    for (const primeiro of repetidos(equipe.map((n) => semAcento(n.split(" ")[0]!)))) {
      problemas.push(`primeiro nome repetido em ${nome}: ${primeiro}`);
    }
    for (const repetido of repetidos(servicos.map((s) => semAcento(s.nome)))) {
      problemas.push(`servico repetido em ${nome}: ${repetido}`);
    }
    for (const s of servicos) {
      for (const quem of s.profissionais.filter((p) => !equipe.includes(p))) {
        problemas.push(`${s.nome} e atendido por quem nao e da equipe: ${quem}`);
      }
    }
    for (const plano of planos) {
      for (const { servico: usado } of plano.servicos) {
        if (!servicos.some((s) => s.nome === usado)) {
          problemas.push(`plano ${plano.nome} usa servico que a barbearia nao tem: ${usado}`);
        }
      }
    }
    for (const { plano } of historico.assinantes) {
      if (!planos.some((p) => p.nome === plano)) problemas.push(`assinante de plano que ${nome} nao tem: ${plano}`);
    }
    if (historico.assinantes.length > historico.clientes) {
      problemas.push(`${nome} tem mais assinantes que clientes`);
    }
    if (destaque && !equipe.includes(destaque)) {
      problemas.push(`destaque de ${nome} nao e da equipe: ${destaque}`);
    }
  }
  return problemas;
}
