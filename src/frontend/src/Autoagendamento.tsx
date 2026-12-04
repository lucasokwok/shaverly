import { useCallback, useEffect, useState } from "react";
import {
  buscarBarbearias,
  buscarCatalogoDaBarbearia,
  buscarHorariosDaBarbearia,
  explicar,
  type Barbearia,
  type Catalogo,
} from "./api.js";
import { EscolhaDeHorario } from "./EscolhaDeHorario.js";
import { diaPorExtenso, moeda } from "./textos.js";

// O cliente escolhe a barbearia e, nela, o servico, o profissional, o dia e o horario (RF-074).
export function Autoagendamento() {
  const [barbearias, setBarbearias] = useState<Barbearia[] | null>(null);
  const [escolhida, setEscolhida] = useState<Barbearia | null>(null);
  const [falha, setFalha] = useState("");

  useEffect(() => {
    buscarBarbearias().then(setBarbearias, (erro) => setFalha(explicar(erro)));
  }, []);

  if (escolhida) {
    return (
      <section>
        <h3>{escolhida.nome}</h3>
        <EscolhaNaBarbearia key={escolhida.id} barbeariaId={escolhida.id} />
        <button type="button" onClick={() => setEscolhida(null)}>
          Voltar às barbearias
        </button>
      </section>
    );
  }
  return (
    <section>
      <h3>Escolha a barbearia</h3>
      {falha && <p role="alert">{falha}</p>}
      <ul>
        {barbearias?.map((b) => (
          <li key={b.id}>
            <button type="button" onClick={() => setEscolhida(b)}>
              {b.nome}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function EscolhaNaBarbearia({ barbeariaId }: { barbeariaId: string }) {
  const [catalogo, setCatalogo] = useState<Catalogo | null>(null);
  const [falha, setFalha] = useState("");
  const [servicoId, setServicoId] = useState("");
  const [profissionalId, setProfissionalId] = useState("");
  const [data, setData] = useState("");
  const [horario, setHorario] = useState("");
  const buscar = useCallback(
    (consulta: { servicoId: string; profissionalId: string; data: string }) =>
      buscarHorariosDaBarbearia(barbeariaId, consulta),
    [barbeariaId],
  );

  useEffect(() => {
    buscarCatalogoDaBarbearia(barbeariaId).then(setCatalogo, (erro) => setFalha(explicar(erro)));
  }, [barbeariaId]);

  if (falha) return <p role="alert">{falha}</p>;
  if (!catalogo) return null;
  if (catalogo.servicos.length === 0) {
    return <p>Esta barbearia ainda não tem serviços para agendar.</p>;
  }
  const profissionais = catalogo.servicos.find((s) => s.id === servicoId)?.profissionais ?? [];

  return (
    <>
      <p>
        <label htmlFor="servico">Serviço</label>{" "}
        <select
          id="servico"
          value={servicoId}
          onChange={(e) => {
            setServicoId(e.target.value);
            setProfissionalId("");
          }}
        >
          <option value="">Escolha</option>
          {catalogo.servicos.map((s) => (
            <option key={s.id} value={s.id}>
              {s.nome} · {s.duracaoMinutos} min · {moeda.format(s.precoCentavos / 100)}
            </option>
          ))}
        </select>
      </p>
      <p>
        <label htmlFor="profissional">Profissional</label>{" "}
        <select
          id="profissional"
          value={profissionalId}
          onChange={(e) => setProfissionalId(e.target.value)}
        >
          <option value="">Escolha</option>
          {profissionais.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nome}
            </option>
          ))}
        </select>
      </p>
      <p>
        <label htmlFor="dia">Dia</label>{" "}
        <select id="dia" value={data} onChange={(e) => setData(e.target.value)}>
          <option value="">Escolha</option>
          {catalogo.dias.map((dia) => (
            <option key={dia} value={dia}>
              {diaPorExtenso(dia)}
            </option>
          ))}
        </select>
      </p>
      <EscolhaDeHorario
        key={`${servicoId} ${profissionalId} ${data}`}
        consulta={{ servicoId, profissionalId, data }}
        escolhido={horario}
        aoEscolher={setHorario}
        buscar={buscar}
      />
      {/* O botao de agendar e a ligacao ao cadastro vem no proximo PR da #56. */}
      {horario && <p>A confirmação do agendamento chega na próxima entrega.</p>}
    </>
  );
}
