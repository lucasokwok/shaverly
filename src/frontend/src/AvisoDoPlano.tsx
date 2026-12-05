import { useEffect, useState } from "react";
import { explicar, type ConsultaDePrevisao, type Previsao } from "./api.js";
import { moeda } from "./textos.js";

// Consulta como o agendamento escolhido vai sair. Sem consulta, nao ha o que avisar.
export function usePrevisao(
  consulta: ConsultaDePrevisao | null,
  // O balcao consulta pelo telefone; o cliente, a propria assinatura. Deve ser estavel.
  buscar: (consulta: ConsultaDePrevisao) => Promise<Previsao>,
) {
  const [resposta, setResposta] = useState<{ chave: string; previsao: Previsao } | null>(null);
  const [falha, setFalha] = useState("");
  const chave = consulta ? JSON.stringify(consulta) : "";

  useEffect(() => {
    let atual = true;
    setResposta(null);
    setFalha("");
    if (chave) {
      buscar(JSON.parse(chave) as ConsultaDePrevisao).then(
        (previsao) => atual && setResposta({ chave, previsao }),
        (erro) => {
          if (!atual) return;
          // Sem o aviso, ainda da para agendar: o servidor decide ao gravar.
          setFalha(explicar(erro));
          setResposta({ chave, previsao: null });
        },
      );
    }
    return () => {
      atual = false;
    };
  }, [chave, buscar]);

  const respondida = resposta?.chave === chave ? resposta : null;
  return { previsao: respondida?.previsao ?? null, pendente: chave !== "" && !respondida, falha };
}

// O aviso antes de confirmar (RF-085).
export function AvisoDoPlano({
  previsao,
  servico,
  paraDependente,
}: {
  previsao: Previsao;
  servico: { nome: string; precoCentavos: number } | undefined;
  paraDependente: boolean;
}) {
  if (!previsao || !servico) return null;
  if (previsao === "pelo-plano") return <p>Este agendamento sai pelo plano.</p>;
  const motivos = {
    "sem-saldo": `não há saldo de ${servico.nome} neste ciclo`,
    "servico-nao-incluso": `${servico.nome} não está incluído no plano ${
      paraDependente ? "para dependentes" : "para o titular"
    }`,
    "data-fora-do-ciclo": "a data está fora do ciclo do plano",
    "em-atraso": "o pagamento da assinatura está em atraso",
  };
  return (
    <p>
      <strong>
        Este agendamento será avulso ({moeda.format(servico.precoCentavos / 100)}):{" "}
        {motivos[previsao]}.
      </strong>
    </p>
  );
}
