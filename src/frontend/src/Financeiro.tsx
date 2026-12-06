import { buscarFinanceiro, type ResumoFinanceiro } from "./api.js";
import { PorPeriodo } from "./PorPeriodo.js";
import { Rolagem } from "./Rolagem.js";
import { moeda } from "./textos.js";

const reais = (centavos: number) => moeda.format(centavos / 100);

// O que a barbearia recebeu, tem a receber e deve de comissao num periodo (RD-025).
export function Financeiro({ atualizacao = 0 }: { atualizacao?: number }) {
  return (
    <PorPeriodo titulo="Financeiro" buscar={buscarFinanceiro} atualizacao={atualizacao} comAno>
      {(dados) => <Resumo {...dados} />}
    </PorPeriodo>
  );
}

const indicador = (rotulo: string, centavos: number, detalhe?: string) => (
  <div className="indicador">
    <dt>{rotulo}</dt>
    <dd>
      {reais(centavos)}
      {detalhe && <small> {detalhe}</small>}
    </dd>
  </div>
);

function Resumo(dados: ResumoFinanceiro) {
  const { recebido, aReceber, emAtraso, comissaoCentavos, comissaoPorBarbeiro } = dados;
  return (
    <>
      <dl className="indicadores">
        {indicador("Recebido via plano", recebido.planoCentavos)}
        {indicador("Recebido via avulso", recebido.avulsoCentavos)}
        {indicador(
          "A receber",
          aReceber.totalCentavos,
          `(mensalidades: ${reais(aReceber.mensalidadesCentavos)} · avulsos: ${reais(aReceber.avulsosCentavos)})`,
        )}
        {indicador(
          "Mensalidades em atraso",
          emAtraso.totalCentavos,
          `(assinaturas: ${emAtraso.assinaturas})`,
        )}
        {indicador("Comissão a pagar", comissaoCentavos)}
      </dl>
      <p className="nota">Valor bruto. Taxas do Shaverly e do meio de pagamento não inclusas</p>
      {comissaoPorBarbeiro.length === 0 ? (
        <p className="estado">Nenhum atendimento concluído no período.</p>
      ) : (
        <Rolagem rotulo="Comissão por barbeiro">
          <table>
            <thead>
              <tr>
                <th scope="col">Profissional</th>
                <th scope="col">Comissão total</th>
              </tr>
            </thead>
            <tbody>
              {comissaoPorBarbeiro.map((b) => (
                <tr key={b.profissional}>
                  <th scope="row">{b.profissional}</th>
                  <td>{reais(b.comissaoCentavos)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Rolagem>
      )}
    </>
  );
}
