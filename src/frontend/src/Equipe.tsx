import { useCallback, useEffect, useState } from "react";
import { Agenda } from "./Agenda.js";
import {
  aceitarConvite,
  buscarPerfil,
  conferirConta,
  criarCliente,
  explicar,
  mensagens,
  type Perfil,
} from "./api.js";
import { Autoagendamento } from "./Autoagendamento.js";
import { CompletarDados } from "./CompletarDados.js";
import { ConviteDeBarbeiro } from "./ConviteDeBarbeiro.js";
import { CriarConta, type DadosDaConta } from "./CriarConta.js";
import { Login } from "./Login.js";
import { Entrada } from "./Moldura.js";
import { conectar, type PerdaDeAcesso } from "./pedido.js";
import type { Sessao } from "./sessao.js";

// A mesma mensagem para credenciais erradas e conta sem acesso, para nao revelar contas.
const SEM_ACESSO = "E-mail ou senha inválidos, ou conta sem acesso.";

type Estado =
  | { tela: "conferindo" }
  | { tela: "login"; aviso: string }
  | { tela: "criar-conta"; aviso: string }
  | { tela: "convite"; aviso: string }
  | { tela: "cliente"; nome: string }
  | { tela: "completar"; aviso: string }
  | { tela: "indisponivel" }
  | { tela: "dentro"; perfil: Perfil; nome: string | null; barbearia: string };

// Decide entre o login e o sistema, conforme a sessao, a liberacao ou a conta de cliente.
export function Equipe({ sessao }: { sessao: Sessao }) {
  const [estado, setEstado] = useState<Estado>({ tela: "conferindo" });
  const [aviso, setAviso] = useState("");
  const [saindo, setSaindo] = useState(false);

  const perder = useCallback(
    (motivo: PerdaDeAcesso) => {
      conectar(null);
      if (motivo === "expirada") {
        setEstado({ tela: "login", aviso: "Sua sessão expirou. Entre novamente." });
        return;
      }
      // A conta sem acesso nao pode usar nada, mesmo que o encerramento falhe.
      void sessao
        .sair()
        .catch(() => {})
        .then(() => setEstado({ tela: "login", aviso: SEM_ACESSO }));
    },
    [sessao],
  );

  const conferir = useCallback(async () => {
    setAviso("");
    try {
      const token = await sessao.token();
      if (!token) return setEstado({ tela: "login", aviso: "" });
      const resposta = await buscarPerfil(token);
      if (resposta === "expirada") return setEstado({ tela: "login", aviso: "" });
      if (resposta === "sem-acesso") return perder(resposta);
      // Antes de montar as telas, que ja fazem pedidos.
      conectar({ sessao, aoPerder: perder });
      if (resposta.perfil === "cliente") return setEstado({ tela: "cliente", nome: resposta.nome });
      if (resposta.perfil === "sem-dados") return setEstado({ tela: "completar", aviso: "" });
      setEstado({ tela: "dentro", ...resposta });
    } catch {
      setEstado({ tela: "indisponivel" });
    }
  }, [sessao, perder]);

  useEffect(() => {
    void conferir();
    return () => conectar(null);
  }, [conferir]);

  async function entrar(email: string, senha: string) {
    setEstado({ tela: "login", aviso: "" });
    try {
      if (await sessao.entrar(email, senha)) await conferir();
      else setEstado({ tela: "login", aviso: SEM_ACESSO });
    } catch {
      setEstado({ tela: "login", aviso: "Não foi possível entrar. Tente de novo." });
    }
  }

  // Cria a conta no login, entra e grava nome e telefone (RF-071).
  async function criarConta({ nome, email, telefone, senha }: DadosDaConta) {
    setEstado({ tela: "criar-conta", aviso: "" });
    try {
      await conferirConta({ telefone });
      if (!(await sessao.cadastrar(nome, email, senha))) {
        return setEstado({ tela: "criar-conta", aviso: mensagens["ja-cadastrado"]! });
      }
      const token = (await sessao.entrar(email, senha)) ? await sessao.token() : null;
      if (!token) throw new Error("Conta criada, mas sem sessao");
      await criarCliente(token, { nome, telefone });
      await conferir();
    } catch (erro) {
      setEstado({ tela: "criar-conta", aviso: explicar(erro) });
    }
  }

  // Cria a conta do barbeiro convidado e entra (RD-026).
  async function aceitar(email: string, senha: string) {
    setEstado({ tela: "convite", aviso: "" });
    try {
      await aceitarConvite(email, senha);
      if (await sessao.entrar(email, senha)) await conferir();
      else setEstado({ tela: "login", aviso: "Conta criada. Entre com o e-mail e a senha." });
    } catch (erro) {
      setEstado({ tela: "convite", aviso: explicar(erro) });
    }
  }

  // Grava nome e telefone da conta que ficou sem eles (RF-072).
  async function completar(dados: { nome: string; telefone: string }) {
    setEstado({ tela: "completar", aviso: "" });
    try {
      const token = await sessao.token();
      if (!token) return setEstado({ tela: "login", aviso: "" });
      await criarCliente(token, dados);
      await conferir();
    } catch (erro) {
      setEstado({ tela: "completar", aviso: explicar(erro) });
    }
  }

  async function sair() {
    setAviso("");
    setSaindo(true);
    try {
      await sessao.sair();
      conectar(null);
      setEstado({ tela: "login", aviso: "" });
    } catch {
      setAviso("Não foi possível sair. Tente de novo.");
    } finally {
      setSaindo(false);
    }
  }

  // Quem entrou, ao lado do sair (decisao 5 de docs/design/sistema.md).
  const pessoa = (nome: string | null, perfil: string) => (
    <>
      <span className="pessoa">{nome ? `${nome} · ${perfil}` : perfil}</span>
      {botaoSair}
    </>
  );
  const botaoSair = (
    <>
      <button type="button" disabled={saindo} onClick={() => void sair()}>
        Sair
      </button>
      <p role="alert">{aviso}</p>
    </>
  );
  const voltar = () => setEstado({ tela: "login", aviso: "" });

  switch (estado.tela) {
    case "conferindo":
      return (
        <Entrada>
          <p>Conferindo o acesso…</p>
        </Entrada>
      );
    case "login":
      return (
        <Entrada>
          <Login
            aviso={estado.aviso}
            aoEntrar={entrar}
            aoCriarConta={() => setEstado({ tela: "criar-conta", aviso: "" })}
            aoSerConvidado={() => setEstado({ tela: "convite", aviso: "" })}
          />
        </Entrada>
      );
    case "convite":
      return (
        <Entrada>
          <ConviteDeBarbeiro aviso={estado.aviso} aoAceitar={aceitar} aoVoltar={voltar} />
        </Entrada>
      );
    case "criar-conta":
      return (
        <Entrada>
          <CriarConta aviso={estado.aviso} aoCriar={criarConta} aoVoltar={voltar} />
        </Entrada>
      );
    case "indisponivel":
      return (
        <Entrada>
          <p role="alert">Não foi possível conferir o seu acesso.</p>
          <button type="button" onClick={() => void conferir()}>
            Tentar de novo
          </button>
        </Entrada>
      );
    case "completar":
      return (
        <Entrada>
          <CompletarDados aviso={estado.aviso} aoSalvar={completar} />
          {botaoSair}
        </Entrada>
      );
    case "cliente":
      return <Autoagendamento sair={pessoa(estado.nome, "cliente")} />;
    case "dentro":
      return (
        <Agenda
          perfil={estado.perfil}
          barbearia={estado.barbearia}
          sair={pessoa(estado.nome, estado.perfil)}
        />
      );
  }
}
