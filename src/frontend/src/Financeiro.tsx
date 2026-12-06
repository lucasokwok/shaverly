import { buscarFinanceiro, type ResumoFinanceiro } from "./api.js";
import { PorPeriodo } from "./PorPeriodo.js";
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

function Resumo(dados: ResumoFinanceiro) {
  const { recebido, aReceber, emAtraso, comissaoCentavos, comissaoPorBarbeiro } = dados;
  return (
    <>
      <dl>
        <dt>Recebido via plano</dt>
        <dd>{reais(recebido.planoCentavos)}</dd>
        <dt>Recebido via avulso</dt>
        <dd>{reais(recebido.avulsoCentavos)}</dd>
        <dt>A receber</dt>
        <dd>
          {reais(aReceber.totalCentavos)} (mensalidades: {reais(aReceber.mensalidadesCentavos)} ·
          avulsos: {reais(aReceber.avulsosCentavos)})
        </dd>
        <dt>Mensalidades em atraso</dt>
        <dd>
          {reais(emAtraso.totalCentavos)} (assinaturas: {emAtraso.assinaturas})
        </dd>
        <dt>Comissão a pagar</dt>
        <dd>{reais(comissaoCentavos)}</dd>
      </dl>
      <p>Valor bruto. Taxas do Shaverly e do meio de pagamento não inclusas</p>
      {comissaoPorBarbeiro.length === 0 ? (
        <p>Nenhum atendimento concluído no período.</p>
      ) : (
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
      )}
    </>
  );
}
