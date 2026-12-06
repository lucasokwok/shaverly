import { describe, expect, it } from "vitest";
import {
  decidirGeracao,
  emailDoBalcao,
  escolherEmail,
  gerarSenha,
  SENHA_DO_BALCAO,
} from "../../nucleo/conta-do-balcao.js";

describe("e-mail da conta do balcao", () => {
  it.each([
    ["Barbearia do Zé", "balcao.barbeariadoze@shaverly.com.br"],
    ["  Corte & Cia. 2  ", "balcao.cortecia2@shaverly.com.br"],
    ["AÇAÍ Ñandú", "balcao.acainandu@shaverly.com.br"],
  ])("usa o nome %j em minusculas, sem acento, so letras e numeros", (nome, esperado) => {
    expect(emailDoBalcao(nome, 1)).toBe(esperado);
  });

  it("limita o nome a 40 caracteres", () => {
    const comprido = "a".repeat(60);
    expect(emailDoBalcao(comprido, 1)).toBe(`balcao.${"a".repeat(40)}@shaverly.com.br`);
  });

  it.each(["", "   ", "!!! ???", "日本語"])("usa barbearia quando %j nao deixa nada", (nome) => {
    expect(emailDoBalcao(nome, 1)).toBe("balcao.barbearia@shaverly.com.br");
  });

  it("acrescenta o numero da tentativa a partir da segunda", () => {
    expect(emailDoBalcao("Navalha", 2)).toBe("balcao.navalha2@shaverly.com.br");
    expect(emailDoBalcao("Navalha", 13)).toBe("balcao.navalha13@shaverly.com.br");
  });

  it("escolhe o primeiro livre, sem diferenciar maiusculas", () => {
    expect(escolherEmail("Navalha", new Set())).toBe("balcao.navalha@shaverly.com.br");
    const usados = new Set(["balcao.navalha@shaverly.com.br", "BALCAO.NAVALHA2@shaverly.com.br"]);
    expect(escolherEmail("Navalha", usados)).toBe("balcao.navalha3@shaverly.com.br");
  });
});

describe("senha da conta do balcao", () => {
  const sorteios = (valores: number[]) => {
    const pedidos: number[] = [];
    let i = 0;
    return { pedidos, sortear: (limite: number) => (pedidos.push(limite), valores[i++ % valores.length]! % limite) };
  };

  it("tem 8 caracteres de letras e numeros, sem os confundiveis", () => {
    for (let i = 0; i < 200; i++) {
      const senha = gerarSenha((limite) => Math.floor(Math.random() * limite));
      expect(senha).toMatch(/^[A-Za-z2-9]{8}$/);
      expect(senha).not.toMatch(/[0O1lI]/);
    }
  });

  it("cada caractere vem de um sorteio sobre o alfabeto inteiro", () => {
    const { pedidos, sortear } = sorteios([0, 1, 2, 3, 4, 5, 6, 7]);
    const senha = gerarSenha(sortear);
    expect(senha).toHaveLength(SENHA_DO_BALCAO);
    expect(new Set(pedidos).size).toBe(1);
    // Alfabeto: 24 maiusculas + 25 minusculas + 8 digitos.
    expect(pedidos[0]).toBe(57);
  });

  it("o sorteio escolhe o caractere, entao o mesmo sorteio da a mesma senha", () => {
    const { sortear: a } = sorteios([3, 9, 27, 40, 50, 56, 0, 12]);
    const { sortear: b } = sorteios([3, 9, 27, 40, 50, 56, 0, 12]);
    expect(gerarSenha(a)).toBe(gerarSenha(b));
  });

  it("nao e menor que o minimo do login", () => {
    expect(SENHA_DO_BALCAO).toBeGreaterThanOrEqual(8);
  });
});

describe("gerar a conta do balcao", () => {
  it("so a barbearia sem subconta gera", () => {
    expect(decidirGeracao({ temSubconta: false })).toEqual({ ok: true });
    expect(decidirGeracao({ temSubconta: true })).toEqual({
      ok: false,
      erro: "conta-do-balcao-ja-existe",
    });
  });
});
