import { useEffect, useState, type ReactNode } from "react";
import {
  abandonarAssinatura,
  assinarPlano,
  buscarMinhaAssinatura,
  buscarPlanosDaBarbearia,
  buscarSaldoDoCliente,
  explicar,
  simularPagamento,
  type MinhaAssinatura,
  type Plano,
  type Saldo,
} from "./api.js";
import { ListaDePlanos } from "./ListaDePlanos.js";
import { SaldoDoPlano } from "./SaldoDoPlano.js";
import { moeda, situacoesDaAssinatura } from "./textos.js";

// Os planos da barbearia escolhida e a assinatura do cliente nela (RD-023).
export function PlanosDaBarbearia({
  barbeariaId,
  aoMudar,
  atualizacao = "",
}: {
  barbeariaId: string;
  // Muda quando os agendamentos do cliente mudam, e com eles o saldo.
  atualizacao?: string;
  // Avisa que uma acao pode ter mudado os agendamentos do cliente.
  aoMudar?: () => void;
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
    Promise.all([
      buscarPlanosDaBarbearia(barbeariaId),
      buscarMinhaAssinatura(barbeariaId),
      buscarSaldoDoCliente(barbeariaId),
    ]).then(
      ([planos, assinatura, saldo]) => setDados({ planos, assinatura, saldo }),
      (erro) => setFalha(explicar(erro)),
    );
  }, [barbeariaId, versao, atualizacao]);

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
          <h4>Minha assinatura</h4>
          <p>
            {assinatura.plano} · {moeda.format(assinatura.precoCentavos / 100)} por mês ·{" "}
            {situacoesDaAssinatura[assinatura.situacao]}
            {assinatura.cicloFim &&
              ` · ciclo até ${new Date(assinatura.cicloFim).toLocaleDateString("pt-BR")}`}
          </p>
          {assinatura.situacao === "pendente" && (
            <Pagamento barbeariaId={barbeariaId} assinatura={assinatura} botao={botao} />
          )}
          <SaldoDoPlano saldo={saldo} />
          <Cobranca barbeariaId={barbeariaId} assinatura={assinatura} botao={botao} />
        </>
      )}
      {aviso && <p role="alert">{aviso}</p>}
      {planos.length > 0 && (
        <>
          <h4>Planos</h4>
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
          <h5>Pagamento simulado</h5>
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
