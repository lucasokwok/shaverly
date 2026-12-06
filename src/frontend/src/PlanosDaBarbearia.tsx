import { useEffect, useState, type ReactNode } from "react";
import {
  abandonarAssinatura,
  assinarPlano,
  buscarMinhaAssinatura,
  buscarPlanosDaBarbearia,
  buscarSaldoDoCliente,
  cancelarAssinatura,
  explicar,
  simularPagamento,
  type MinhaAssinatura,
  type Plano,
  type Saldo,
} from "./api.js";
import { ListaDePlanos } from "./ListaDePlanos.js";
import { SaldoDoPlano } from "./SaldoDoPlano.js";
import { moeda, quando, situacoesDaAssinatura } from "./textos.js";

// Os planos da barbearia escolhida e a assinatura do cliente nela (RD-023).
export function PlanosDaBarbearia({
  barbeariaId,
  aoMudar,
  aoCarregar,
  atualizacao = "",
}: {
  barbeariaId: string;
  // Muda quando os agendamentos do cliente mudam, e com eles o saldo.
  atualizacao?: string;
  // Avisa que uma acao pode ter mudado os agendamentos do cliente.
  aoMudar?: () => void;
  // Diz se ha o que mostrar: sem planos nem assinatura, a secao nao existe. Deve ser estavel.
  aoCarregar?: (ha: boolean) => void;
}) {
  const [dados, setDados] = useState<{
    planos: Plano[];
    assinatura: MinhaAssinatura | null;
    saldo: Saldo;
  }>();
  const [falha, setFalha] = useState("");
  // Cada acao recarrega os planos e a assinatura.
  const [versao, setVersao] = useState(0);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState("");

  useEffect(() => {
    let atual = true;
    Promise.all([
      buscarPlanosDaBarbearia(barbeariaId),
      buscarMinhaAssinatura(barbeariaId),
      buscarSaldoDoCliente(barbeariaId),
    ]).then(
      ([planos, assinatura, saldo]) => {
        if (!atual) return;
        setDados({ planos, assinatura, saldo });
        aoCarregar?.(planos.length > 0 || assinatura !== null);
      },
      (erro) => {
        if (!atual) return;
        setFalha(explicar(erro));
        aoCarregar?.(true);
      },
    );
    return () => {
      atual = false;
    };
  }, [barbeariaId, versao, atualizacao, aoCarregar]);

  async function agir(acao: () => Promise<void>, depois = "") {
    setAviso("");
    setOcupado(true);
    try {
      await acao();
      setAviso(depois);
    } catch (erro) {
      setAviso(explicar(erro));
    }
    setOcupado(false);
    // Mesmo recusado, o pedido indica que a tela pode estar desatualizada.
    setVersao((v) => v + 1);
    aoMudar?.();
  }

  if (falha) return <p role="alert">{falha}</p>;
  if (!dados) return null;
  const { planos, assinatura, saldo } = dados;
  if (planos.length === 0 && !assinatura) return null;
  const botao = (rotulo: string, acao: () => Promise<void>, depois?: string) => (
    <button type="button" disabled={ocupado} onClick={() => void agir(acao, depois)}>
      {rotulo}
    </button>
  );

  return (
    <>
      {assinatura && (
        <>
          <h2>Minha assinatura</h2>
          <p>
            {assinatura.plano} · {moeda.format(assinatura.precoCentavos / 100)} por mês ·{" "}
            {situacoesDaAssinatura[assinatura.situacao]}
            {assinatura.cicloFim &&
              ` · ${assinatura.situacao === "cancelada" ? "saldo" : "ciclo"} até ` +
                new Date(assinatura.cicloFim).toLocaleDateString("pt-BR")}
          </p>
          {assinatura.situacao === "pendente" && (
            <Pagamento barbeariaId={barbeariaId} assinatura={assinatura} botao={botao} />
          )}
          <SaldoDoPlano saldo={saldo} />
          <Cobranca barbeariaId={barbeariaId} assinatura={assinatura} botao={botao} />
          {(assinatura.situacao === "ativa" || assinatura.situacao === "em-atraso") && (
            <Cancelamento barbeariaId={barbeariaId} assinatura={assinatura} botao={botao} />
          )}
        </>
      )}
      {aviso && <p role="alert">{aviso}</p>}
      {planos.length > 0 && (
        <>
          <h2>Planos</h2>
          <ListaDePlanos
            planos={planos}
            acao={
              assinatura
                ? undefined
                : (p) => botao("Assinar", () => assinarPlano(barbeariaId, p.id))
            }
          />
        </>
      )}
    </>
  );
}

// A confirmacao mostra antes o que vai cair (RF-087).
function Cancelamento({
  barbeariaId,
  assinatura: { id, aoCancelar },
  botao,
}: {
  barbeariaId: string;
  assinatura: MinhaAssinatura;
  botao: (rotulo: string, acao: () => Promise<void>) => ReactNode;
}) {
  const [confirmando, setConfirmando] = useState(false);
  if (!confirmando) {
    return (
      <p>
        <button type="button" onClick={() => setConfirmando(true)}>
          Cancelar assinatura
        </button>
      </p>
    );
  }
  return (
    <>
      <p>
        <strong>
          Cancelar a assinatura? As cobranças param e o saldo vale até o fim do ciclo já pago.
          Não há reembolso.
        </strong>
      </p>
      {aoCancelar.length > 0 && (
        <>
          <p>Estes agendamentos serão cancelados:</p>
          <ul>
            {aoCancelar.map((a) => (
              <li key={`${a.inicio} ${a.profissional}`}>
                {quando(a)} · {a.servico} com {a.profissional}
                {a.dependente && ` · Para ${a.dependente}`}
              </li>
            ))}
          </ul>
        </>
      )}
      {botao("Sim, cancelar assinatura", () => cancelarAssinatura(barbeariaId, id))}{" "}
      <button type="button" onClick={() => setConfirmando(false)}>
        Não
      </button>
    </>
  );
}

const eSimulado = ({ urlDePagamento }: MinhaAssinatura) =>
  urlDePagamento?.startsWith("/pagamento-simulado/");

// Depois da primeira, as cobrancas chegam sozinhas pelo gateway. No simulado, o cliente faz
// esse papel, para demonstrar o nao pagamento (RF-086).
function Cobranca({
  barbeariaId,
  assinatura,
  botao,
}: {
  barbeariaId: string;
  assinatura: MinhaAssinatura;
  botao: (rotulo: string, acao: () => Promise<void>) => ReactNode;
}) {
  const { id, situacao } = assinatura;
  if (!eSimulado(assinatura)) return null;
  if (situacao === "ativa") {
    return botao("Simular recusa da próxima cobrança", () =>
      simularPagamento(barbeariaId, id, "recusado"),
    );
  }
  if (situacao === "em-atraso") {
    return botao("Simular pagamento", () => simularPagamento(barbeariaId, id, "confirmado"));
  }
  return null;
}

// O gateway falso e uma tela do proprio sistema, sem campos de cartao; um gateway real
// tera a pagina dele.
function Pagamento({
  barbeariaId,
  assinatura,
  botao,
}: {
  barbeariaId: string;
  assinatura: MinhaAssinatura;
  botao: (rotulo: string, acao: () => Promise<void>, depois?: string) => ReactNode;
}) {
  const { id, urlDePagamento } = assinatura;
  const simulado = eSimulado(assinatura);
  const simular = (resultado: "confirmado" | "recusado") => () =>
    simularPagamento(barbeariaId, id, resultado);

  return (
    <>
      {simulado ? (
        <>
          <h3>Pagamento simulado</h3>
          <p>Demonstração: nada é cobrado e nenhum cartão é pedido.</p>
          {botao("Aprovar", simular("confirmado"))}{" "}
          {botao("Recusar", simular("recusado"), "Pagamento recusado. A assinatura continua pendente.")}{" "}
        </>
      ) : (
        urlDePagamento && <a href={urlDePagamento}>Ir para o pagamento</a>
      )}{" "}
      {botao("Desistir", () => abandonarAssinatura(barbeariaId, id))}
    </>
  );
}
