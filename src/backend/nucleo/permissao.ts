// O que cada perfil da equipe pode fazer (RD-018).
export const PERFIS = ["dono", "subconta", "barbeiro"] as const;
export type Perfil = (typeof PERFIS)[number];

export type Acesso = { barbeariaId: string } & (
  | { perfil: "barbeiro"; profissionalId: string }
  // O dono pode ser tambem barbeiro, ligado a um profissional.
  | { perfil: "dono" | "subconta"; profissionalId: string | null }
);

export type Acao =
  | "agendar"
  | "ver-agenda"
  | "ver-agenda-da-semana"
  | "alterar-situacao"
  | "consultar-historico"
  | "gerir-planos"
  | "ver-assinantes"
  | "gerir-servicos"
  | "ver-desempenho"
  | "ver-financeiro"
  | "gerir-barbeiros"
  | "gerir-conta-do-balcao";

const doBalcao: Acao[] = [
  "agendar",
  "ver-agenda",
  "alterar-situacao",
  "consultar-historico",
];

const permissoes: Record<Perfil, Acao[]> = {
  // A subconta nao acessa configuracoes (RF-064, RF-078) nem os assinantes (RF-088).
  dono: [...doBalcao, "gerir-planos", "ver-assinantes", "gerir-servicos", "ver-desempenho", "ver-financeiro", "gerir-barbeiros", "gerir-conta-do-balcao"],
  subconta: doBalcao,
  // O barbeiro ve somente o proprio desempenho (RD-024).
  barbeiro: ["ver-agenda", "ver-agenda-da-semana", "alterar-situacao", "ver-desempenho"],
};

export function permite(perfil: Perfil, acao: Acao) {
  return permissoes[perfil].includes(acao);
}

// O profissional ao qual a agenda e as alteracoes ficam limitadas; sem valor, todos.
export function profissionalDoRecorte(acesso: Acesso) {
  return acesso.perfil === "barbeiro" ? acesso.profissionalId : undefined;
}
