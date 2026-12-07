import { buscarDesempenho, type Desempenho } from "./api.js";
import { paraTexto } from "./data.js";
import { GraficoDeBarras } from "./GraficoDeBarras.js";
import { PorPeriodo } from "./PorPeriodo.js";
import { Rolagem } from "./Rolagem.js";
import { moeda } from "./textos.js";

// Atendimentos e comissoes por profissional num periodo (RD-024). O servidor limita o
// barbeiro aos proprios numeros.
export function Dashboard({
  atualizacao = 0,
  individual = false,
}: {
  atualizacao?: number;
  // O barbeiro ve os indicadores e o grafico por dia: a tabela teria uma linha, a dele (decisao 32).
  individual?: boolean;
}) {
  return (
    <PorPeriodo titulo="Dashboard" buscar={buscarDesempenho} atualizacao={atualizacao}>
      {(dados) =>
        dados.linhas.length === 0 ? (
          <p className="estado">Nenhum atendimento concluído no período.</p>
        ) : (
          <>
            <Indicadores {...dados.total} />
            {individual ? (
              <GraficoDeBarras
                titulo="Valor dos serviços por dia"
                barras={dados.dias.map((d) => ({
                  rotulo: paraTexto(d.dia).slice(0, 5),
                  nome: paraTexto(d.dia),
                  valorCentavos: d.valorCentavos,
                  // O numero de servicos do dia vai sobre a barra (#284).
                  sobre: String(d.atendimentos),
                  detalhe: `${d.atendimentos} ${d.atendimentos === 1 ? "serviço" : "serviços"}`,
                }))}
              />
            ) : (
              <>
                <GraficoDeBarras
                  titulo="Valor dos serviços por barbeiro"
                  barras={dados.linhas.map((l) => ({
                    rotulo: l.profissional.split(" ")[0]!,
                    nome: l.profissional,
                    valorCentavos: l.valorCentavos,
                  }))}
                />
                <Tabela {...dados} />
              </>
            )}
          </>
        )
      }
    </PorPeriodo>
  );
}

const reais = (centavos: number) => moeda.format(centavos / 100);

function Indicadores(total: Desempenho["total"]) {
  const demais = [
    ["Atendimentos", total.atendimentos],
    ["Valor dos serviços", reais(total.valorCentavos)],
    ["Comissão dos avulsos", reais(total.comissaoAvulsoCentavos)],
    ["Comissão pelo plano", reais(total.comissaoPlanoCentavos)],
  ];
  return (
    <dl className="indicadores">
      <div className="indicador principal">
        <dt>Comissão total</dt>
        <dd>{reais(total.comissaoCentavos)}</dd>
      </div>
      {demais.map(([rotulo, valor]) => (
        <div key={rotulo} className="indicador">
          <dt>{rotulo}</dt>
          <dd>{valor}</dd>
        </div>
      ))}
    </dl>
  );
}

function Tabela({ linhas, total }: Desempenho) {
  const linha = (nome: string, s: Desempenho["total"]) => (
    <tr key={nome}>
      <th scope="row">{nome}</th>
      <td>{s.atendimentos}</td>
      <td>{reais(s.valorCentavos)}</td>
      <td>{reais(s.comissaoAvulsoCentavos)}</td>
      <td>{reais(s.comissaoPlanoCentavos)}</td>
      <td>{reais(s.comissaoCentavos)}</td>
    </tr>
  );
  return (
    <Rolagem rotulo="Comissões por profissional">
      <table>
        <thead>
          <tr>
            <th scope="col">Profissional</th>
            <th scope="col">Atendimentos</th>
            <th scope="col">Valor dos serviços</th>
            <th scope="col">Comissão dos avulsos</th>
            <th scope="col">Comissão pelo plano</th>
            <th scope="col">Comissão total</th>
          </tr>
        </thead>
        <tbody>{linhas.map((l) => linha(l.profissional, l))}</tbody>
        <tfoot>{linha("Total", total)}</tfoot>
      </table>
    </Rolagem>
  );
}
