import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  buscarCadastro,
  buscarPrevisao,
  buscarSaldo,
  criarFicha,
  enviarAgendamento,
  explicar,
  mensagens,
  type Catalogo,
} from "./api.js";
import { AvisoDoPlano, usePrevisao } from "./AvisoDoPlano.js";
import { NovoCliente, ResultadosDaBusca } from "./BuscaDeCliente.js";
import { EscolhaDeHorario } from "./EscolhaDeHorario.js";
import { SaldoBuscado } from "./SaldoDoPlano.js";
import { diaPorExtenso, hora, moeda, SEM_PREFERENCIA } from "./textos.js";
import { useConflito } from "./useConflito.js";

type Cliente = { telefone: string; nomeDoCadastro: string | null };

export function NovoAgendamento({
  catalogo,
  versao,
  aoSalvar,
}: {
  catalogo: Catalogo;
  versao: number;
  aoSalvar: () => void;
}) {
  // null enquanto o telefone nao foi confirmado: ele vem antes de tudo (RD-009).
  const [cliente, setCliente] = useState<Cliente | null>(null);
  const [telefone, setTelefone] = useState("");
  // Os outros dois campos da busca (RF-076).
  const [nomeBuscado, setNomeBuscado] = useState("");
  const [loginBuscado, setLoginBuscado] = useState("");
  const [cadastrando, setCadastrando] = useState(false);
  const [aviso, setAviso] = useState("");
  const [ocupado, setOcupado] = useState(false);
  // Cada recusa faz os horarios serem consultados de novo.
  const [recusas, setRecusas] = useState(0);

  async function executar(acao: () => Promise<void>) {
    setAviso("");
    setOcupado(true);
    try {
      await acao();
    } catch (erro) {
      setAviso(explicar(erro));
      setRecusas((n) => n + 1);
    } finally {
      setOcupado(false);
    }
  }

  function continuar(evento: FormEvent) {
    evento.preventDefault();
    void executar(async () => {
      const informado = telefone.trim();
      const cadastro = informado ? await buscarCadastro(informado) : null;
      setCliente({ telefone: informado, nomeDoCadastro: cadastro?.nome ?? null });
    });
  }

  return (
    <section>
      <h2>Novo agendamento</h2>
      {cadastrando ? (
        <NovoCliente
          inicial={{ nome: nomeBuscado, telefone }}
          ocupado={ocupado}
          aoVoltar={() => {
            setAviso("");
            setCadastrando(false);
          }}
          aoSalvar={(nova) =>
            void executar(async () => {
              const ficha = await criarFicha(nova);
              setTelefone(ficha.telefone);
              setCliente({ telefone: ficha.telefone, nomeDoCadastro: ficha.nome });
              setCadastrando(false);
            })
          }
        />
      ) : cliente === null ? (
        <form onSubmit={continuar}>
          <p>
            <label htmlFor="busca-nome">Nome completo</label>{" "}
            <input
              id="busca-nome"
              maxLength={120}
              value={nomeBuscado}
              onChange={(e) => setNomeBuscado(e.target.value)}
            />
          </p>
          <p>
            <label htmlFor="telefone">Telefone (opcional)</label>{" "}
            <input
              id="telefone"
              type="tel"
              maxLength={30}
              value={telefone}
              onChange={(e) => setTelefone(e.target.value)}
            />
          </p>
          <p>
            <label htmlFor="busca-login">Login (e-mail)</label>{" "}
            <input
              id="busca-login"
              maxLength={120}
              value={loginBuscado}
              onChange={(e) => setLoginBuscado(e.target.value)}
            />
          </p>
          <ResultadosDaBusca
            aoCadastrar={() => {
              setAviso("");
              setCadastrando(true);
            }}
            busca={{ nome: nomeBuscado, telefone, login: loginBuscado }}
            aoEscolher={(ficha) => {
              setAviso("");
              setTelefone(ficha.telefone);
              setCliente({ telefone: ficha.telefone, nomeDoCadastro: ficha.nome });
            }}
          />
          <button disabled={ocupado}>Continuar</button>
        </form>
      ) : (
        <Detalhes
          cliente={cliente}
          catalogo={catalogo}
          consultas={`${versao} ${recusas}`}
          ocupado={ocupado}
          aoVoltar={() => {
            setAviso("");
            setCliente(null);
          }}
          aoEnviar={(pedido) =>
            void executar(async () => {
              const { peloPlano, profissional } = await enviarAgendamento(pedido);
              setCliente(null);
              setTelefone("");
              setNomeBuscado("");
              setLoginBuscado("");
              const salvo = peloPlano ? "Agendamento salvo pelo plano" : "Agendamento salvo";
              setAviso(`${salvo}${profissional ? ` com ${profissional}` : ""}.`);
              aoSalvar();
            })
          }
        />
      )}
      <p role="status">{aviso}</p>
    </section>
  );
}

function Detalhes({
  cliente,
  catalogo: { servicos, dias },
  consultas,
  ocupado,
  aoVoltar,
  aoEnviar,
}: {
  cliente: Cliente;
  catalogo: Catalogo;
  consultas: string;
  ocupado: boolean;
  aoVoltar: () => void;
  aoEnviar: (pedido: Parameters<typeof enviarAgendamento>[0]) => void;
}) {
  const [nome, setNome] = useState("");
  const [paraDependente, setParaDependente] = useState(false);
  const [nomeDoDependente, setNomeDoDependente] = useState("");
  const [servicoId, setServicoId] = useState("");
  const [profissionalId, setProfissionalId] = useState("");
  const [data, setData] = useState("");
  const [horario, setHorario] = useState("");
  const profissionais = servicos.find((s) => s.id === servicoId)?.profissionais ?? [];
  const { telefone, nomeDoCadastro } = cliente;
  const saldoDoCliente = useCallback(() => buscarSaldo(telefone), [telefone]);
  // Por que o horario escolhido acabou de ser desmarcado.
  const [motivo, setMotivo] = useState("");
  const escolherHorario = useCallback((novo: string) => {
    if (novo) setMotivo("");
    setHorario(novo);
  }, []);
  const { conflito, pendente, falha } = useConflito(
    telefone && horario
      ? { telefone, servicoId, profissionalId, inicio: `${data}T${horario}` }
      : null,
  );
  const reserva = paraDependente ? undefined : conflito?.reserva;
  const plano = usePrevisao(
    telefone && horario
      ? { telefone, servicoId, inicio: `${data}T${horario}`, paraDependente }
      : null,
    buscarPrevisao,
  );

  function desmarcar(recusa: string) {
    setHorario("");
    setMotivo(mensagens[recusa]!);
  }

  // O limite vale tambem para dependentes, por isso nao ha o que perguntar (RD-016).
  useEffect(() => {
    if (conflito?.recusa === "limite-de-reservas") desmarcar(conflito.recusa);
  }, [conflito]);

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    aoEnviar({
      telefone,
      nome,
      paraDependente,
      nomeDoDependente: paraDependente ? nomeDoDependente : "",
      servicoId,
      profissionalId,
      inicio: `${data}T${horario}`,
    });
  }

  return (
    <form onSubmit={enviar}>
      <p>
        {telefone ? `Telefone: ${telefone}` : "Sem telefone"}{" "}
        <button type="button" onClick={aoVoltar}>
          Alterar telefone
        </button>
      </p>

      {telefone && <SaldoBuscado key={consultas} buscar={saldoDoCliente} />}
      {!telefone && (
        <p>Sem telefone, este agendamento não entrará no histórico do cliente.</p>
      )}
      {nomeDoCadastro !== null ? (
        <p>Cadastro encontrado: {nomeDoCadastro}</p>
      ) : (
        <Campo
          id="nome"
          rotulo={telefone ? "Nome do dono do telefone" : "Nome de quem será atendido"}
          valor={nome}
          aoMudar={setNome}
        />
      )}

      {telefone && (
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
      )}
      {paraDependente && (
        <Campo
          id="dependente"
          rotulo="Nome do dependente"
          valor={nomeDoDependente}
          aoMudar={setNomeDoDependente}
        />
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
          {/* O servico que ninguem realiza nao e oferecido (RD-024). */}
          {servicos.filter((s) => s.profissionais.length > 0).map((s) => (
            <option key={s.id} value={s.id}>
              {s.nome} ({s.duracaoMinutos} min, {moeda.format(s.precoCentavos / 100)})
            </option>
          ))}
        </select>
      </p>
      <p>
        <label htmlFor="profissional">Profissional</label>{" "}
        <select
          id="profissional"
          required
          value={profissionalId}
          onChange={(e) => setProfissionalId(e.target.value)}
        >
          <option value="">Escolha</option>
          {profissionais.length > 0 && <option value={SEM_PREFERENCIA}>Sem preferência</option>}
          {profissionais.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nome}
            </option>
          ))}
        </select>
      </p>
      <p>
        <label htmlFor="dia">Dia</label>{" "}
        <select id="dia" required value={data} onChange={(e) => setData(e.target.value)}>
          <option value="">Escolha</option>
          {dias.map((dia) => (
            <option key={dia} value={dia}>
              {diaPorExtenso(dia)}
            </option>
          ))}
        </select>
      </p>
      <EscolhaDeHorario
        // Trocar a consulta, receber uma recusa ou alterar a agenda descarta a lista e a
        // escolha anteriores.
        key={`${servicoId} ${profissionalId} ${data} ${consultas}`}
        consulta={{ servicoId, profissionalId, data }}
        escolhido={horario}
        aoEscolher={escolherHorario}
      />
      {reserva && (
        <p>
          <strong>
            {nomeDoCadastro} já tem {reserva.servico} com {reserva.profissional} das{" "}
            {hora(reserva.inicio, reserva.fuso)} às {hora(reserva.fim, reserva.fuso)}. Esta reserva
            é para um dependente?
          </strong>{" "}
          <button type="button" onClick={() => setParaDependente(true)}>
            Sim, é para um dependente
          </button>{" "}
          <button type="button" onClick={() => desmarcar("titular-ocupado")}>
            Não
          </button>
        </p>
      )}
      <AvisoDoPlano
        previsao={plano.previsao}
        servico={servicos.find((s) => s.id === servicoId)}
        paraDependente={paraDependente}
      />
      <p role="alert">{motivo || falha || plano.falha}</p>
      <button disabled={ocupado || pendente || plano.pendente || Boolean(reserva)}>Agendar</button>
    </form>
  );
}

function Campo(props: {
  id: string;
  rotulo: string;
  valor: string;
  aoMudar: (valor: string) => void;
}) {
  return (
    <p>
      <label htmlFor={props.id}>{props.rotulo}</label>{" "}
      <input
        id={props.id}
        required
        maxLength={120}
        value={props.valor}
        onChange={(e) => props.aoMudar(e.target.value)}
      />
    </p>
  );
}
