import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import {
  agendarComoCliente,
  buscarBarbearias,
  buscarCatalogoDaBarbearia,
  buscarHorariosDaBarbearia,
  buscarPrevisaoDoCliente,
  definirFavorita,
  explicar,
  type Barbearia,
  type Catalogo,
  type ConsultaDePrevisao,
} from "./api.js";
import { AvisoDoPlano, usePrevisao } from "./AvisoDoPlano.js";
import { EscolhaDeProfissional } from "./EscolhaDeProfissional.js";
import { EscolhaDeHorario, EscolhaDoDia } from "./EscolhaDeHorario.js";
import { MeusAgendamentos } from "./MeusAgendamentos.js";
import { Moldura, type Item } from "./Moldura.js";
import { PlanosDaBarbearia } from "./PlanosDaBarbearia.js";
import { diaPorExtenso, moeda } from "./textos.js";

const agendar: Item = { nome: "Agendar" };
const meusAgendamentos: Item = { nome: "Meus agendamentos" };
const planos: Item = { nome: "Planos" };

// O cliente escolhe a barbearia e, nela, o servico, o profissional, o dia e o horario (RF-074).
export function Autoagendamento({ sair }: { sair?: ReactNode }) {
  const [barbearias, setBarbearias] = useState<Barbearia[] | null>(null);
  const [escolhida, setEscolhida] = useState<Barbearia | null>(null);
  // Cada novo agendamento na mesma barbearia recomeca a escolha do zero.
  const [rodada, setRodada] = useState(0);
  // Cada agendamento feito, ou acao na assinatura, recarrega as listas do cliente.
  const [agendados, setAgendados] = useState(0);
  const [cancelados, setCancelados] = useState(0);
  const [falha, setFalha] = useState("");

  const [aberta, setAberta] = useState(agendar.nome);
  // Planos so entra no menu se houver planos ou assinatura (decisao 6 de docs/design/sistema.md).
  const [temPlanos, setTemPlanos] = useState(false);

  const [favoritaId, setFavoritaId] = useState<string | null>(null);

  // A favorita e aberta uma vez, ao entrar (RF-054).
  useEffect(() => {
    buscarBarbearias().then(
      (lista) => {
        setBarbearias(lista.barbearias);
        setFavoritaId(lista.favoritaId);
        setEscolhida(lista.barbearias.find((b) => b.id === lista.favoritaId) ?? null);
      },
      (erro) => setFalha(explicar(erro)),
    );
  }, []);

  async function favoritar(barbeariaId: string | null) {
    setFalha("");
    try {
      await definirFavorita(barbeariaId);
      setFavoritaId(barbeariaId);
    } catch (erro) {
      setFalha(explicar(erro));
    }
  }

  function abrir(barbearia: Barbearia | null) {
    setEscolhida(barbearia);
    setAberta(agendar.nome);
    setTemPlanos(false);
  }

  if (!escolhida) {
    return (
      <Moldura atual={{ nome: "Escolha a barbearia" }} sair={sair}>
        {falha && <p role="alert">{falha}</p>}
        <ul className="lista barbearias" aria-label="Barbearias">
          {barbearias?.map((b) => (
            <li key={b.id}>
              <button
                type="button"
                className={b.id === favoritaId ? "barbearia favorita" : "barbearia"}
                onClick={() => abrir(b)}
              >
                {b.nome}
              </button>
            </li>
          ))}
        </ul>
      </Moldura>
    );
  }

  const itens = temPlanos ? [agendar, meusAgendamentos, planos] : [agendar, meusAgendamentos];
  const atual = itens.find((i) => i.nome === aberta) ?? agendar;
  // Todas continuam montadas: trocar de secao nao perde a escolha (decisao 36).
  const secao = ({ nome }: Item, conteudo: ReactNode) => (
    <div hidden={nome !== atual.nome}>{conteudo}</div>
  );

  return (
    <Moldura
      itens={itens}
      atual={atual}
      legenda={escolhida.nome}
      aoIr={setAberta}
      movel
      sair={sair}
    >
      <div className="acoes topo">
        <button type="button" onClick={() => abrir(null)}>
          Voltar às barbearias
        </button>
        <button
          type="button"
          onClick={() => void favoritar(favoritaId === escolhida.id ? null : escolhida.id)}
        >
          {favoritaId === escolhida.id ? "Remover favorita" : "Marcar como favorita"}
        </button>
      </div>
      {falha && <p role="alert">{falha}</p>}
      {secao(
        agendar,
        <EscolhaNaBarbearia
          key={`escolha ${escolhida.id} ${rodada}`}
          barbearia={escolhida}
          atualizacao={`${agendados} ${cancelados}`}
          aoAgendar={() => setAgendados((n) => n + 1)}
          aoRecomecar={() => setRodada((r) => r + 1)}
        />,
      )}
      {secao(
        meusAgendamentos,
        <MeusAgendamentos
          key={`listas ${escolhida.id} ${agendados}`}
          barbeariaId={escolhida.id}
          aoCancelar={() => setCancelados((n) => n + 1)}
        />,
      )}
      {secao(
        planos,
        <PlanosDaBarbearia
          key={escolhida.id}
          barbeariaId={escolhida.id}
          atualizacao={`${agendados} ${cancelados}`}
          aoMudar={() => setAgendados((n) => n + 1)}
          aoCarregar={setTemPlanos}
        />,
      )}
    </Moldura>
  );
}

function EscolhaNaBarbearia({
  barbearia,
  atualizacao,
  aoAgendar,
  aoRecomecar,
}: {
  barbearia: Barbearia;
  // Muda quando a assinatura ou os agendamentos do cliente mudam.
  atualizacao: string;
  aoAgendar: () => void;
  aoRecomecar: () => void;
}) {
  const barbeariaId = barbearia.id;
  const [catalogo, setCatalogo] = useState<Catalogo | null>(null);
  const [falha, setFalha] = useState("");
  const [servicoId, setServicoId] = useState("");
  const [profissionalId, setProfissionalId] = useState("");
  const [data, setData] = useState("");
  const [horario, setHorario] = useState("");
  const [paraDependente, setParaDependente] = useState(false);
  const [nomeDoDependente, setNomeDoDependente] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [recusa, setRecusa] = useState("");
  // O que foi gravado, depois de confirmado.
  const [confirmado, setConfirmado] = useState<{ peloPlano: boolean; profissional?: string } | null>(
    null,
  );
  const buscar = useCallback(
    (consulta: { servicoId: string; profissionalId: string; data: string }) =>
      buscarHorariosDaBarbearia(barbeariaId, consulta),
    [barbeariaId],
  );

  const prever = useCallback(
    (consulta: ConsultaDePrevisao) => buscarPrevisaoDoCliente(barbeariaId, consulta),
    [barbeariaId],
  );
  const plano = usePrevisao(
    horario ? { servicoId, inicio: `${data}T${horario}`, paraDependente } : null,
    prever,
    atualizacao,
  );

  useEffect(() => {
    buscarCatalogoDaBarbearia(barbeariaId).then(setCatalogo, (erro) => setFalha(explicar(erro)));
  }, [barbeariaId]);

  if (falha) return <p role="alert">{falha}</p>;
  if (!catalogo) return null;
  if (catalogo.servicos.length === 0) {
    return <p className="estado">Esta barbearia ainda não tem serviços para agendar.</p>;
  }
  const servico = catalogo.servicos.find((s) => s.id === servicoId);
  const profissionais = servico?.profissionais ?? [];

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    setRecusa("");
    setEnviando(true);
    try {
      const inicio = `${data}T${horario}`;
      const dependente = paraDependente ? { paraDependente, nomeDoDependente } : {};
      const pedido = { servicoId, profissionalId, inicio, ...dependente };
      setConfirmado(await agendarComoCliente(barbeariaId, pedido));
      aoAgendar();
    } catch (erro) {
      setRecusa(explicar(erro));
    }
    setEnviando(false);
  }

  if (confirmado && servico) {
    const profissional =
      confirmado.profissional ?? profissionais.find((p) => p.id === profissionalId)?.nome;
    return (
      <>
        <p className="sucesso">Agendamento confirmado.</p>
        {paraDependente && <p>Para o dependente {nomeDoDependente.trim()}.</p>}
        <p>
          {barbearia.nome}: {servico.nome} com {profissional}, {diaPorExtenso(data)}, às {horario}.{" "}
          {confirmado.peloPlano ? "pelo plano" : moeda.format(servico.precoCentavos / 100)}
        </p>
        <button type="button" onClick={aoRecomecar}>
          Fazer outro agendamento nesta barbearia
        </button>
      </>
    );
  }

  return (
    <form className="formulario" aria-label="Novo agendamento" onSubmit={(e) => void enviar(e)}>
      <h2>Novo agendamento</h2>
      <p>
        <label>
          <input
            type="checkbox"
            checked={paraDependente}
            onChange={(e) => setParaDependente(e.target.checked)}
          />{" "}
          É para um dependente
        </label>
      </p>
      {paraDependente && (
        <p>
          <label htmlFor="dependente">Nome do dependente</label>{" "}
          <input
            id="dependente"
            required
            maxLength={120}
            value={nomeDoDependente}
            onChange={(e) => setNomeDoDependente(e.target.value)}
          />
        </p>
      )}
      <p>
        <label htmlFor="servico">Serviço</label>{" "}
        <select
          id="servico"
          required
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
      <EscolhaDeProfissional
        profissionais={profissionais}
        equipe={catalogo.equipe}
        escolhido={profissionalId}
        aoEscolher={setProfissionalId}
      />
      <EscolhaDoDia dias={catalogo.dias} escolhido={data} aoEscolher={setData} />
      <EscolhaDeHorario
        key={`${servicoId} ${profissionalId} ${data}`}
        consulta={{ servicoId, profissionalId, data: catalogo.dias.includes(data) ? data : "" }}
        escolhido={horario}
        aoEscolher={setHorario}
        buscar={buscar}
      />
      <AvisoDoPlano previsao={plano.previsao} servico={servico} paraDependente={paraDependente} />
      <button disabled={enviando || plano.pendente}>Agendar</button>
      {(recusa || plano.falha) && <p role="alert">{recusa || plano.falha}</p>}
    </form>
  );
}
