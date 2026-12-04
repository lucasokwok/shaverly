import { useEffect, useState, type ReactNode } from "react";
import {
  abandonarAssinatura,
  assinarPlano,
  buscarMinhaAssinatura,
  buscarPlanosDaBarbearia,
  explicar,
  simularPagamento,
  type MinhaAssinatura,
  type Plano,
} from "./api.js";
import { ListaDePlanos } from "./ListaDePlanos.js";
import { moeda, situacoesDaAssinatura } from "./textos.js";

// Os planos da barbearia escolhida e a assinatura do cliente nela (RD-023).
export function PlanosDaBarbearia({ barbeariaId }: { barbeariaId: string }) {
  const [dados, setDados] = useState<{ planos: Plano[]; assinatura: MinhaAssinatura | null }>();
  const [falha, setFalha] = useState("");
  // Cada acao recarrega os planos e a assinatura.
  const [versao, setVersao] = useState(0);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState("");

  useEffect(() => {
    Promise.all([buscarPlanosDaBarbearia(barbeariaId), buscarMinhaAssinatura(barbeariaId)]).then(
      ([planos, assinatura]) => setDados({ planos, assinatura }),
      (erro) => setFalha(explicar(erro)),
    );
  }, [barbeariaId, versao]);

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
  }

  if (falha) return <p role="alert">{falha}</p>;
  if (!dados) return null;
  const { planos, assinatura } = dados;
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

// O gateway falso e uma tela do proprio sistema, sem campos de cartao; um gateway real
// tera a pagina dele.
function Pagamento({
  barbeariaId,
  assinatura: { id, urlDePagamento },
  botao,
}: {
  barbeariaId: string;
  assinatura: MinhaAssinatura;
  botao: (rotulo: string, acao: () => Promise<void>, depois?: string) => ReactNode;
}) {
  const simulado = urlDePagamento?.startsWith("/pagamento-simulado/");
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
