import { useState, type FormEvent } from "react";
import { buscarCadastro, enviarAgendamento, explicar, type Catalogo } from "./api.js";
import { EscolhaDeHorario } from "./EscolhaDeHorario.js";
import { moeda } from "./textos.js";

type Cliente = { telefone: string; nomeDoCadastro: string | null };

const diaPorExtenso = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "UTC",
  weekday: "long",
  day: "2-digit",
  month: "2-digit",
});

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
      {cliente === null ? (
        <form onSubmit={continuar}>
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
              await enviarAgendamento(pedido);
              setCliente(null);
              setTelefone("");
              setAviso("Agendamento salvo.");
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
        <fieldset>
          <legend>Para quem é o agendamento?</legend>
          <label>
            <input
              type="radio"
              name="para"
              required
              onChange={() => setParaDependente(false)}
            />
            {nomeDoCadastro !== null ? `Para ${nomeDoCadastro}` : "Para o dono do telefone"}
          </label>{" "}
          <label>
            <input type="radio" name="para" onChange={() => setParaDependente(true)} />
            Um dependente
          </label>
        </fieldset>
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
          {servicos.map((s) => (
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
              {diaPorExtenso.format(new Date(`${dia}T00:00:00Z`))}
            </option>
          ))}
        </select>
      </p>
      <EscolhaDeHorario
        // Trocar a consulta, receber uma recusa ou alterar a agenda descarta a lista e a
        // escolha anteriores.
        key={`${servicoId} ${profissionalId} ${data} ${consultas}`}
        consulta={{ servicoId, profissionalId, data }}
        aoEscolher={setHorario}
      />
      <button disabled={ocupado}>Agendar</button>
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
