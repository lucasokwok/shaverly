import { useEffect, useState, type ReactNode } from "react";
import {
  buscarMeusAgendamentos,
  cancelarComoCliente,
  explicar,
  type AgendamentoDoCliente,
} from "./api.js";
import { CartaoDeAgendamento, Valor } from "./CartaoDeAgendamento.js";
import { quando, situacaoLida } from "./textos.js";

type Listas = Awaited<ReturnType<typeof buscarMeusAgendamentos>>;
type Proximo = Listas["proximos"][number];

// Proximos e historico do cliente na barbearia escolhida (RF-053, RF-057; issue #72).
// Quem usa este componente troca a key para recarregar as listas.
export function MeusAgendamentos({
  barbeariaId,
  aoCancelar,
}: {
  barbeariaId: string;
  // Avisa que um cancelamento pode ter devolvido uma cota.
  aoCancelar?: () => void;
}) {
  const [listas, setListas] = useState<Listas | null>(null);
  const [falha, setFalha] = useState("");
  // Cada cancelamento recarrega as listas.
  const [versao, setVersao] = useState(0);
  // O agendamento cujo cancelamento aguarda confirmacao.
  const [aCancelar, setACancelar] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [recusa, setRecusa] = useState("");

  useEffect(() => {
    buscarMeusAgendamentos(barbeariaId).then(setListas, (erro) => setFalha(explicar(erro)));
  }, [barbeariaId, versao]);

  async function cancelar(id: string) {
    setRecusa("");
    setOcupado(true);
    try {
      await cancelarComoCliente(barbeariaId, id);
    } catch (erro) {
      setRecusa(explicar(erro));
    } finally {
      setACancelar("");
      setOcupado(false);
      // Mesmo recusado, o pedido indica que a lista pode estar desatualizada.
      setVersao((v) => v + 1);
      aoCancelar?.();
    }
  }

  if (falha) return <p role="alert">{falha}</p>;
  if (!listas) return null;
  if (listas.proximos.length === 0 && listas.historico.length === 0) {
    return <p className="nota">Você ainda não tem agendamentos nesta barbearia.</p>;
  }
  return (
    <>
      <h2>Próximos agendamentos</h2>
      {recusa && <p role="alert">{recusa}</p>}
      {listas.proximos.length === 0 && <p className="nota">Nenhum.</p>}
      <ul className="lista">
        {listas.proximos.map((a) => (
          <Item key={a.id} agendamento={a}>
            {a.pagarAte && (
              <p className="atencao">
                Pagamento não confirmado: será cancelado se não for confirmado até{" "}
                {quando({ inicio: a.pagarAte, fuso: a.fuso })}.
              </p>
            )}
            {aCancelar === a.id ? (
              <div className="confirmacao">
                <strong>{pergunta(a)}</strong>
                <div className="acoes">
                  <button
                    type="button"
                    className="destrutivo confirmar"
                    disabled={ocupado}
                    onClick={() => void cancelar(a.id)}
                  >
                    Sim, cancelar
                  </button>
                  <button type="button" onClick={() => setACancelar("")}>
                    Não
                  </button>
                </div>
              </div>
            ) : (
              a.podeCancelar && (
                <div className="acoes">
                  <button
                    type="button"
                    className="destrutivo"
                    disabled={ocupado}
                    onClick={() => setACancelar(a.id)}
                  >
                    Cancelar
                  </button>
                </div>
              )
            )}
          </Item>
        ))}
      </ul>
      <h2>Histórico</h2>
      {listas.historico.length === 0 && <p className="nota">Nenhum.</p>}
      <ul className="lista">
        {listas.historico.map((a) => (
          <Item key={a.id} agendamento={a} />
        ))}
      </ul>
    </>
  );
}

function Item({ agendamento: a, children }: { agendamento: AgendamentoDoCliente; children?: ReactNode }) {
  return (
    <CartaoDeAgendamento
      quando={quando(a)}
      titulo={`${a.servico} com ${a.profissional}`}
      detalhe={
        <>
          <Valor de={a} />
          {a.dependente && ` · Para ${a.dependente}`}
        </>
      }
      situacao={a.situacao}
      selo={situacaoLida(a)}
    >
      {children}
    </CartaoDeAgendamento>
  );
}

// Ex.: "Cancelar Corte com Rafael, terça-feira, 01/12/2026, às 10:00? ...", no fuso da barbearia.
function pergunta({ servico, profissional, inicio, fuso }: Proximo) {
  const momento = new Date(inicio);
  const dia = new Intl.DateTimeFormat("pt-BR", {
    timeZone: fuso,
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(momento);
  const hora = new Intl.DateTimeFormat("pt-BR", {
    timeZone: fuso,
    hour: "2-digit",
    minute: "2-digit",
  }).format(momento);
  return (
    `Cancelar ${servico} com ${profissional}, ${dia}, às ${hora}? ` +
    "Depois de cancelado, só a barbearia pode desfazer."
  );
}
