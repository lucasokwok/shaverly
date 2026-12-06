// Área do cliente do protótipo interativo. Usa os dados de interacao.js: o que a Carla agenda na
// Navalha de Ouro aparece na agenda da equipe, e a assinatura dela é a que a equipe vê.
const carla = { nome: "Carla Oliveira", telefone: "(11) 97654-3210" };
const barbearias = [NAVALHA, "Barba & Cia", "Corte Certo"];
const outrasAssinaturas = {};
let aberta = NAVALHA;
// A favorita de cada conta; a conta nova não tem.
let conta = "cliente@exemplo.com";
const favoritas = { [conta]: NAVALHA };
const diaPorExtenso = (dia) => new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", weekday: "long", day: "2-digit", month: "2-digit" }).format(new Date(`${dia}T00:00:00Z`));
const minha = (a) => (a.barbearia ?? NAVALHA) === aberta && digitos(a.telefone) === digitos(carla.telefone);
const assinatura = () => (aberta === NAVALHA ? assinantes[digitos(carla.telefone)] : outrasAssinaturas[aberta]);
function assinar(dados) {
  if (aberta === NAVALHA) dados ? (assinantes[digitos(carla.telefone)] = dados) : delete assinantes[digitos(carla.telefone)];
  else outrasAssinaturas[aberta] = dados;
}
let recusa = false;

// A favorita abre direto ao entrar; sem ela, a lista (RF-054). Devolve a tela.
function entrarComoCliente(email) {
  conta = email;
  if (favoritas[conta]) aberta = favoritas[conta];
  recomecar();
  desenharCliente();
  return favoritas[conta] ? "agendar" : "barbearias";
}
const registrarCliente = (email) => Object.defineProperty(perfis, email, { get: () => entrarComoCliente(email) });
registrarCliente(conta);
$(".aba.cliente").addEventListener("click", (evento) => { evento.preventDefault(); location.hash = entrarComoCliente(conta); });

function desenharCliente() {
  $("[data-barbearias]").innerHTML = barbearias.map((b) => `<li><button class="barbearia ${b === favoritas[conta] ? "favorita" : ""}" type="button" data-abrir-barbearia="${b}">${esc(b)}</button></li>`).join("");
  for (const e of $$("[data-barbearia]")) e.textContent = aberta;
  for (const e of $$("[data-favorita]")) e.textContent = favoritas[conta] === aberta ? "Remover favorita" : "Marcar como favorita";

  const meus = agendamentos.filter(minha);
  const proximos = meus.filter((a) => a.situacao === "agendado").sort((x, y) => `${x.dia}${x.hora}`.localeCompare(`${y.dia}${y.hora}`));
  const passados = [...passado.filter(minha), ...meus.filter((a) => a.situacao !== "agendado")].sort((x, y) => `${y.dia}${y.hora}`.localeCompare(`${x.dia}${x.hora}`));
  const item = (a, acoes = "") => `<li class="agendamento ${a.situacao === "agendado" ? "" : a.situacao}"><span class="hora">${dataCurta(a.dia)}/${a.dia.slice(0, 4)} ${a.hora}</span>
    <div><strong>${a.servico} com ${a.profissional}</strong><span class="detalhe">${valor(a)}${a.titular ? ` · Para ${esc(a.nome)}` : ""}</span></div>
    <span class="selo ${a.situacao}">${a.naoPago ? "Cancelado por falta de pagamento" : situacoes[a.situacao]}</span>${acoes}</li>`;
  const cancelar = (a) => (a.confirmandoCliente
    ? `<div class="confirmacao" role="group" aria-label="Confirmar cancelamento"><strong>Cancelar ${a.servico} com ${a.profissional}, ${diaPorExtenso(a.dia)}, às ${a.hora}? Depois de cancelado, só a barbearia pode desfazer.</strong>
      <div class="acoes"><button class="botao pequeno destrutivo confirmar" type="button" data-cliente="sim" data-id="${a.id}">Sim, cancelar</button><button class="botao pequeno" type="button" data-cliente="nao" data-id="${a.id}">Não</button></div></div>`
    : `<div class="acoes"><button class="botao pequeno destrutivo" type="button" data-cliente="cancelar" data-id="${a.id}">Cancelar</button></div>`);
  $("[data-sem-agendamentos]").hidden = meus.length + passados.length > 0;
  $("[data-proximos]").innerHTML = proximos.map((a) => item(a, cancelar(a))).join("") || `<li class="nota">Nenhum.</li>`;
  $("[data-passados]").innerHTML = passados.map((a) => item(a)).join("") || `<li class="nota">Nenhum.</li>`;

  const a = assinatura();
  const botao = (acao, texto, classe = "") => `<button class="botao pequeno ${classe}" type="button" data-assinatura-acao="${acao}">${texto}</button>`;
  $("[data-assinatura]").innerHTML = !a ? "" : `<h2 class="subtitulo">Minha assinatura</h2><div class="assinatura">
    <p><strong>${esc(a.plano)}</strong> · ${moeda.format(a.preco / 100)} por mês${a.situacao === "pendente" ? "" : ` · ${a.situacao === "cancelada" ? "saldo" : "ciclo"} até 03/01/2027`} <span class="selo ${a.situacao}">${situacoesDaAssinatura[a.situacao]}</span></p>
    ${a.situacao === "pendente" ? `<div class="simulado"><h3>Pagamento simulado</h3><p>Demonstração: nada é cobrado e nenhum cartão é pedido.</p>
      <div class="acoes">${botao("ativa", "Aprovar", "principal")}${botao("recusar", "Recusar", "destrutivo")}${botao("desistir", "Desistir")}</div></div>
      ${recusa ? `<p class="aviso atencao" role="alert">Pagamento recusado. A assinatura continua pendente.</p>` : ""}` : ""}
    ${a.situacao === "em-atraso" ? `<p class="aviso atencao">Pagamento em atraso: novos agendamentos saem avulsos.</p>` : a.situacao !== "pendente" ? `<div class="saldo">${saldo(a)}</div>` : ""}
    ${a.situacao === "ativa" ? `<div class="acoes">${botao("em-atraso", "Simular recusa da próxima cobrança")}</div>` : a.situacao === "em-atraso" ? `<div class="acoes">${botao("ativa", "Simular pagamento", "principal")}</div>` : ""}
    ${["ativa", "em-atraso"].includes(a.situacao) ? (a.confirmando
      ? `<div class="confirmacao"><strong>Cancelar a assinatura? As cobranças param e o saldo vale até o fim do ciclo já pago. Não há reembolso.</strong><div class="acoes">${botao("cancelada", "Sim, cancelar assinatura", "destrutivo confirmar")}${botao("nao", "Não")}</div></div>`
      : `<div class="acoes">${botao("confirmar", "Cancelar assinatura", "destrutivo")}</div>`) : ""}</div>`;
  $("[data-planos-cliente]").innerHTML = planos.map((p, i) => p.desativado ? "" : cartaoDePlano(p, a ? "" : `<div class="acoes"><button class="botao principal pequeno" type="button" data-assinar="${i}">Assinar</button></div>`)).join("");
}

// ---- Agendar ----
const formCliente = $("[data-agendar]");
const confirmado = $("[data-confirmado]");
formCliente.servico.innerHTML = opcoesDeServico;
Object.assign(formCliente.dia, { min: dias[0], max: dias.at(-1) });

function atualizarAgendar() {
  $("[data-campo-dependente]", formCliente).hidden = !formCliente.paraDependente.checked;
  desenharEscolhas(formCliente, aberta);
  avisarPlano(formCliente, assinatura());
}
// Volta da confirmação para um formulário em branco.
function recomecar() {
  formCliente.reset();
  $("[data-erro]", formCliente).hidden = true;
  formCliente.hidden = false;
  confirmado.hidden = true;
  atualizarAgendar();
}
formCliente.addEventListener("input", atualizarAgendar);
$("[data-outro]").addEventListener("click", () => { recomecar(); formCliente.servico.focus(); });
formCliente.addEventListener("submit", (evento) => {
  evento.preventDefault();
  const { servico, dia } = formCliente;
  const horario = escolhido(formCliente, "horario");
  const ativos = agendamentos.filter((a) => a.situacao === "agendado" && digitos(a.telefone) === digitos(carla.telefone));
  const falha = formCliente.paraDependente.checked && !formCliente.dependente.value.trim() ? "Informe o nome do dependente."
    : dia.value && !dias.includes(dia.value) ? "Agende de hoje até no máximo 7 dias depois."
    : !horario ? "Informe uma data e hora válidas."
    : ativos.length >= 4 ? "Limite de 4 reservas simultâneas atingido para este cliente."
    : !formCliente.paraDependente.checked && ativos.some((a) => !a.titular && choca(a, dia.value, minutos(horario), servicos[servico.value][0])) ? "Você já tem um agendamento neste horário." : "";
  if (falha) return erro(formCliente, falha);
  const novo = gravar(formCliente, { barbearia: aberta, ...carla, assinatura: assinatura() });
  $(".resumo", confirmado).innerHTML = `${novo.titular ? `Para o dependente ${esc(novo.nome)}.<br>` : ""}${esc(aberta)}: ${novo.servico} com ${novo.profissional}, ${diaPorExtenso(novo.dia)}, às ${novo.hora}. ${valor(novo)}`;
  formCliente.hidden = true;
  confirmado.hidden = false;
  confirmado.focus();
  desenharAgendas();
  desenharCliente();
});

// ---- Cliques da área do cliente ----
document.addEventListener("click", (evento) => {
  const alvo = evento.target.closest("[data-abrir-barbearia], [data-favorita], [data-cliente], [data-assinar], [data-assinatura-acao]");
  if (!alvo) return;
  const d = alvo.dataset;
  if (d.abrirBarbearia) { aberta = d.abrirBarbearia; recomecar(); location.hash = "agendar"; }
  if ("favorita" in d) favoritas[conta] = favoritas[conta] === aberta ? null : aberta;
  if (d.cliente) {
    const a = agendamentos.find((x) => x.id === Number(d.id));
    a.confirmandoCliente = d.cliente === "cancelar";
    if (d.cliente === "sim") mudarSituacao(a, "cancelado", true);
  }
  if (d.assinar) { const p = planos[d.assinar]; assinar({ nome: carla.nome, plano: p.nome, preco: p.preco, situacao: "pendente", cotas: p.cotas.flatMap(([s, t, dep]) => [{ servico: s, quem: "titular", restam: t, total: t }, { servico: s, quem: "dependentes", restam: dep, total: dep }]).filter((c) => c.total > 0) }); }
  const acao = d.assinaturaAcao;
  recusa = acao === "recusar";
  if (acao === "desistir") assinar(null);
  else if (acao) { const a = assinatura(); a.confirmando = acao === "confirmar"; if (!["recusar", "confirmar", "nao"].includes(acao)) a.situacao = acao; }
  // Uma nova barbearia ou assinatura muda o aviso do plano.
  atualizarAgendar();
  desenharAgendas();
  desenharCliente();
});
addEventListener("hashchange", desenharCliente);
desenharCliente();
atualizarAgendar();
