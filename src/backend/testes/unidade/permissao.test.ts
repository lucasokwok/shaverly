import { describe, expect, it } from "vitest";
import { PERFIS, permite, profissionalDoRecorte, type Acao } from "../../nucleo/permissao.js";

const daBarbearia: Acao[] = ["agendar", "ver-agenda", "alterar-situacao", "consultar-historico"];

describe("permite", () => {
  it.each(["dono", "subconta"] as const)("%s agenda, ve, altera e consulta", (perfil) => {
    expect(daBarbearia.filter((acao) => permite(perfil, acao))).toEqual(daBarbearia);
  });

  it("barbeiro apenas ve a agenda e altera situacoes", () => {
    expect(daBarbearia.filter((acao) => permite("barbeiro", acao))).toEqual([
      "ver-agenda",
      "alterar-situacao",
    ]);
  });
});

describe("planos (RF-078)", () => {
  it("somente o dono gere os planos", () => {
    expect(PERFIS.filter((perfil) => permite(perfil, "gerir-planos"))).toEqual(["dono"]);
  });
});

describe("agenda de 7 dias (RD-026)", () => {
  it("somente o barbeiro ve", () => {
    expect(PERFIS.filter((perfil) => permite(perfil, "ver-agenda-da-semana"))).toEqual(["barbeiro"]);
  });
});

describe("profissionalDoRecorte", () => {
  const barbeariaId = "barbearia";

  it("limita o barbeiro ao seu profissional", () => {
    const acesso = { barbeariaId, perfil: "barbeiro", profissionalId: "rafael" } as const;

    expect(profissionalDoRecorte(acesso)).toBe("rafael");
  });

  it("nao limita o dono, mesmo ligado a um profissional", () => {
    const acesso = { barbeariaId, perfil: "dono", profissionalId: "joana" } as const;

    expect(profissionalDoRecorte(acesso)).toBeUndefined();
  });

  it("nao limita a subconta", () => {
    const acesso = { barbeariaId, perfil: "subconta", profissionalId: null } as const;

    expect(profissionalDoRecorte(acesso)).toBeUndefined();
  });
});

describe("lista de assinantes (RF-088)", () => {
  it("somente o dono ve", () => {
    expect(PERFIS.filter((perfil) => permite(perfil, "ver-assinantes"))).toEqual(["dono"]);
  });
});

describe("conta do balcao (RD-027)", () => {
  it("somente o dono gera e consulta", () => {
    expect(PERFIS.filter((perfil) => permite(perfil, "gerir-conta-do-balcao"))).toEqual(["dono"]);
  });
});
