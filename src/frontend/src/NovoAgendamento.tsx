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
import { EscolhaDeProfissional } from "./EscolhaDeProfissional.js";
import { EscolhaDeHorario, EscolhaDoDia } from "./EscolhaDeHorario.js";
import { SaldoBuscado } from "./SaldoDoPlano.js";
import { hora, moeda } from "./textos.js";
import { useConflito } from "./useConflito.js";

type Cliente = { telefone: string; nomeDoCadastro: string | null };

// Aberto por um botao da Agenda; fechar descarta o que foi digitado (decisao 4).
export function NovoAgendamento({
  catalogo,
  versao,
  aoSalvar,
  aoFechar,
}: {
  catalogo: Catalogo;
  versao: number;
  // Recebe a confirmacao, que continua na tela depois de o formulario fechar.
  aoSalvar: (confirmacao: string) => void;
  aoFechar: () => void;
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
    <section className="formulario" aria-label="Novo agendamento">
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
          <div className="grade">
            <p>
              <label htmlFor="busca-nome">Nome completo</label>{" "}
              <input
                id="busca-nome"
                autoFocus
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
          </div>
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
          <div className="acoes">
            <button disabled={ocupado}>Continuar</button>
            <button type="button" onClick={aoFechar}>
              Fechar
            </button>
          </div>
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
          aoFechar={aoFechar}
          aoEnviar={(pedido) =>
            void executar(async () => {
              const { peloPlano, profissional } = await enviarAgendamento(pedido);
              const salvo = peloPlano ? "Agendamento salvo pelo plano" : "Agendamento salvo";
              aoSalvar(`${salvo}${profissional ? ` com ${profissional}` : ""}.`);
            })
          }
        />
      )}
      <p role="status" className="erro">
        {aviso}
      </p>
    </section>
  );
}

function Detalhes({
  cliente,
  catalogo: { servicos, dias, equipe },
  consultas,
  ocupado,
  aoVoltar,
  aoFechar,
  aoEnviar,
}: {
  cliente: Cliente;
  catalogo: Catalogo;
  consultas: string;
  ocupado: boolean;
  aoVoltar: () => void;
  aoFechar: () => void;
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
        <p className="nota">Sem telefone, este agendamento não entrará no histórico do cliente.</p>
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
      <EscolhaDeProfissional
        profissionais={profissionais}
        equipe={equipe}
        escolhido={profissionalId}
        aoEscolher={setProfissionalId}
      />
      <EscolhaDoDia dias={dias} escolhido={data} aoEscolher={setData} />
      <EscolhaDeHorario
        // Trocar a consulta, receber uma recusa ou alterar a agenda descarta a lista e a
        // escolha anteriores.
        key={`${servicoId} ${profissionalId} ${data} ${consultas}`}
        consulta={{ servicoId, profissionalId, data: dias.includes(data) ? data : "" }}
        escolhido={horario}
        aoEscolher={escolherHorario}
      />
      {reserva && (
        <div className="atencao">
          <strong>
            {nomeDoCadastro} já tem {reserva.servico} com {reserva.profissional} das{" "}
            {hora(reserva.inicio, reserva.fuso)} às {hora(reserva.fim, reserva.fuso)}. Esta reserva
            é para um dependente?
          </strong>
          <div className="acoes">
            <button type="button" onClick={() => setParaDependente(true)}>
              Sim, é para um dependente
            </button>
            <button type="button" onClick={() => desmarcar("titular-ocupado")}>
              Não
            </button>
          </div>
        </div>
      )}
      <AvisoDoPlano
        previsao={plano.previsao}
        servico={servicos.find((s) => s.id === servicoId)}
        paraDependente={paraDependente}
      />
      <p role="alert">{motivo || falha || plano.falha}</p>
      <div className="acoes">
        <button disabled={ocupado || pendente || plano.pendente || Boolean(reserva)}>Agendar</button>
        <button type="button" onClick={aoFechar}>
          Fechar
        </button>
      </div>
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
