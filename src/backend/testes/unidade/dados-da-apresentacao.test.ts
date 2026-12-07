import { describe, expect, it } from "vitest";
import { conferirDados, DADOS_DA_APRESENTACAO } from "../../nucleo/dados-da-apresentacao.js";

const copia = () => structuredClone(DADOS_DA_APRESENTACAO);

describe("dados da apresentacao", () => {
  it("tem as tres barbearias, cada uma com um dono que tambem corta", () => {
    expect(DADOS_DA_APRESENTACAO.map((b) => b.nome)).toEqual([
      "Navalha de Ouro Barbearia",
      "Corte e Estilo Vila Mariana",
      "Old School Barbearia",
    ]);
    for (const { dono, profissionais } of DADOS_DA_APRESENTACAO) {
      expect(profissionais.some((p) => p.nome === dono.nome)).toBe(true);
    }
  });

  it("nao tem repeticao nem referencia solta", () => {
    expect(conferirDados(DADOS_DA_APRESENTACAO)).toEqual([]);
  });

  it("aponta o e-mail repetido entre os donos", () => {
    const dados = copia();
    dados[1]!.dono.email = dados[0]!.dono.email;

    expect(conferirDados(dados)).toContain(`e-mail repetido: ${dados[0]!.dono.email}`);
  });

  it("aponta o primeiro nome repetido na mesma barbearia", () => {
    const dados = copia();
    dados[0]!.profissionais[1]!.nome = "Marcos Lima";

    expect(conferirDados(dados)).toContain("primeiro nome repetido em Navalha de Ouro Barbearia: marcos");
  });

  it("aponta o plano que usa um servico de outra barbearia", () => {
    const dados = copia();
    dados[1]!.planos[0]!.servicos[0]!.servico = "Pezinho";

    expect(conferirDados(dados)).toContain(
      "plano Mensal Estilo usa servico que a barbearia nao tem: Pezinho",
    );
  });

  it("aponta o servico atendido por quem nao e da equipe", () => {
    const dados = copia();
    dados[2]!.servicos[0]!.profissionais = ["Fulano"];

    expect(conferirDados(dados)).toContain("Corte clássico e atendido por quem nao e da equipe: Fulano");
  });

  it("aponta o destaque que nao e da equipe", () => {
    const dados = copia();
    dados[0]!.destaque = "Fulano";

    expect(conferirDados(dados)).toContain("destaque de Navalha de Ouro Barbearia nao e da equipe: Fulano");
  });

  it("aponta o assinante de um plano que a barbearia nao tem", () => {
    const dados = copia();
    dados[1]!.historico.assinantes[0]!.plano = "Clube Navalha";

    expect(conferirDados(dados)).toContain(
      "assinante de plano que Corte e Estilo Vila Mariana nao tem: Clube Navalha",
    );
  });

  it("aponta mais assinantes que clientes", () => {
    const dados = copia();
    dados[1]!.historico.clientes = 1;

    expect(conferirDados(dados)).toContain("Corte e Estilo Vila Mariana tem mais assinantes que clientes");
  });
});
