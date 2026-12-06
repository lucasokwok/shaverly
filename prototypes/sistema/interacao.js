// Protótipo interativo (decisões 22 a 25 de docs/design/sistema.md): dados fictícios só na
// memória; recarregar a página volta tudo ao início. Os textos são os do app.
const $ = (seletor, raiz = document) => raiz.querySelector(seletor);
const $$ = (seletor, raiz = document) => [...raiz.querySelectorAll(seletor)];
const esc = (texto) => String(texto).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const digitos = (telefone) => telefone.replace(/\D/g, "");
const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const minutos = (hhmm) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));
const hhmm = (min) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
const dataCurta = (dia) => `${dia.slice(8)}/${dia.slice(5, 7)}`;

const servicos = { Corte: [30, 4000], Barba: [30, 3500], "Corte + barba": [60, 7000], "Corte infantil": [30, 3500] };
const profissionais = ["Rafael Alves", "Bruno Costa", "Lucas Martins"];
const dias = Array.from({ length: 8 }, (_, i) => `2026-12-${String(7 + i).padStart(2, "0")}`);
const NAVALHA = "Barbearia Navalha de Ouro";
const perfis = { "dono@exemplo.com": "agenda", "subconta@exemplo.com": "subconta", "barbeiro@exemplo.com": "barbeiro", "cliente@exemplo.com": "barbearias" };

const ag = (id, hora, nome, telefone, servico, profissional, situacao, extra = {}) =>
  ({ id, barbearia: NAVALHA, dia: "2026-12-07", hora, nome, telefone, servico, profissional, situacao, ...extra });
const agendamentos = [
  ag(1, "09:00", "André Lima", "(11) 91234-5678", "Corte", "Rafael Alves", "concluido"),
  ag(2, "09:30", "Marcos Souza", "", "Barba", "Bruno Costa", "falta"),
  ag(3, "10:00", "Felipe Rocha", "(11) 99876-1234", "Corte + barba", "Lucas Martins", "agendado", { peloPlano: true }),
  ag(4, "11:00", "Daniel Oliveira", "(11) 97654-3210", "Corte infantil", "Rafael Alves", "agendado", { titular: "Carla Oliveira", peloPlano: true }),
  ag(5, "11:30", "Ricardo Nunes", "(11) 93333-2020", "Barba", "Lucas Martins", "falta"),
  ag(6, "15:00", "Thiago Mendes", "(11) 95555-0101", "Corte", "Bruno Costa", "cancelado", { peloCliente: true }),
];
// Atendimentos de dias anteriores, só para o histórico.
const passado = [
  { dia: "2026-12-02", hora: "16:30", telefone: "(11) 97654-3210", servico: "Corte + barba", profissional: "Lucas Martins", situacao: "cancelado", naoPago: true },
  { dia: "2026-11-18", hora: "10:00", telefone: "(11) 97654-3210", servico: "Corte + barba", profissional: "Lucas Martins", situacao: "concluido", peloPlano: true },
  { dia: "2026-11-04", hora: "09:30", telefone: "(11) 97654-3210", servico: "Barba", profissional: "Bruno Costa", situacao: "falta" },
];
const cotas = (titular, dependentes) => [{ servico: "Corte + barba", quem: "titular", restam: titular, total: 2 }, { servico: "Corte infantil", quem: "dependentes", restam: dependentes, total: 2 }];
const familia = { plano: "Família", preco: 12990, situacao: "ativa" };
// As assinaturas na Navalha de Ouro, pelo telefone do titular; a área do cliente muda a da Carla.
const assinantes = { "11976543210": { nome: "Carla Oliveira", ...familia, cotas: cotas(1, 1) }, "11998761234": { nome: "Felipe Rocha", ...familia, cotas: cotas(1, 2) } };
const planos = [
  { nome: "Corte mensal", preco: 4990, descricao: "Dois cortes por mês, sem preocupação.", cotas: [["Corte", 2, 0]] },
  { nome: "Família", preco: 12990, descricao: "Corte e barba para o titular e cortes para os filhos.", cotas: [["Corte + barba", 2, 0], ["Corte infantil", 0, 2]] },
];
const cartaoDePlano = (p, acao = "") => `<li class="plano"><div class="topo"><strong>${esc(p.nome)}</strong><span>${moeda.format(p.preco / 100)} por mês</span></div>
  ${p.descricao ? `<p>${esc(p.descricao)}</p>` : ""}<ul>${p.cotas.map(([s, t, d]) => `<li>${s}: ${t} do titular, ${d} dos dependentes</li>`).join("")}</ul>${acao}</li>`;
const saldo = (a) => `<p>Saldo do plano ${esc(a.plano)} no ciclo até 03/01/2027:</p><ul>${a.cotas.map((c) => `<li>${c.servico}: ${c.quem}, ${c.restam} de ${c.total} restantes</li>`).join("")}</ul>`;
// O plano só paga com a assinatura ativa, ou cancelada até o fim do ciclo já pago.
const cobrePeloPlano = (a) => a && ["ativa", "cancelada"].includes(a.situacao);
const situacoes = { agendado: "Agendado", concluido: "Concluído", falta: "Falta", cancelado: "Cancelado" };
const desfazer = { concluido: "Desfazer conclusão", falta: "Desfazer falta", cancelado: "Desfazer cancelamento" };
let proximoId = 7;

const fim = (a) => minutos(a.hora) + servicos[a.servico][0];
const ocupa = (a) => a.situacao !== "cancelado";
const valor = (a) => (a.naoPago ? `pelo plano · não pago · ${moeda.format(servicos[a.servico][1] / 100)}`
  : a.peloPlano ? `<span class="etiqueta">pelo plano</span>` : moeda.format(servicos[a.servico][1] / 100));

// ---- Entrar ----
$("#entrar form").addEventListener("submit", (evento) => {
  evento.preventDefault();
  const tela = perfis[$("#entrar input[type=email]").value.trim().toLowerCase()];
  $("#entrar [data-erro]").hidden = Boolean(tela);
  if (tela) location.hash = tela;
});

// Os 4 dados bastam: a conta nova entra direto e depois abre pelo login (RF-071).
$("#criar-conta form").addEventListener("submit", (evento) => {
  evento.preventDefault();
  const form = evento.target;
  const email = form.email.value.trim().toLowerCase();
  const falha = ![10, 11].includes(digitos(form.telefone.value).length) ? "Informe o telefone com DDD, com 10 ou 11 dígitos."
    : email in perfis ? "E-mail ou telefone já cadastrado." : "";
  $("[data-erro]", form).textContent = falha;
  $("[data-erro]", form).hidden = !falha;
  if (falha) return;
  perfis[email] = "barbearias";
  form.reset();
  location.hash = "barbearias";
});

// ---- Agenda do dono, da subconta e do barbeiro ----
function cartao(a) {
  const nome = a.titular ? `${a.nome} (dependente de ${a.titular})` : a.nome;
  const selo = a.situacao === "cancelado" && a.peloCliente ? "Cancelado pelo cliente" : situacoes[a.situacao];
  const botao = (acao, texto, classe = "") => `<button class="botao pequeno ${classe}" type="button" data-acao="${acao}" data-id="${a.id}">${texto}</button>`;
  const acoes = a.confirmando
    ? `<div class="confirmacao" role="group" aria-label="Confirmar cancelamento"><strong>Cancelar este agendamento?</strong><div class="acoes">${botao("cancelado", "Confirmar cancelamento", "destrutivo confirmar")}${botao("voltar", "Voltar")}</div></div>`
    : `<div class="acoes">${a.situacao === "agendado"
      ? botao("concluido", "Concluir", "principal") + botao("falta", "Registrar falta", "destrutivo") + botao("confirmar", "Cancelar", "destrutivo")
      : botao("agendado", desfazer[a.situacao])}</div>`;
  return `<li class="agendamento ${a.situacao === "agendado" ? "" : a.situacao}"><span class="hora">${a.hora}</span>
    <div><strong>${esc(nome)}</strong><span class="detalhe">${a.servico} · ${a.peloPlano ? `${valor(a)} · ` : ""}${a.profissional} · ${esc(a.telefone) || "sem telefone"}</span></div>
    <span class="selo ${a.situacao}">${selo}</span>${acoes}</li>`;
}

function desenharAgendas() {
  for (const lista of $$("[data-agenda]")) {
    const dia = $("[data-dia]", lista.closest(".conteudo")).value;
    const doDia = agendamentos.filter((a) => a.barbearia === NAVALHA && a.dia === dia && (lista.dataset.agenda !== "barbeiro" || a.profissional === "Lucas Martins"))
      .sort((x, y) => minutos(x.hora) - minutos(y.hora));
    lista.setAttribute("aria-label", `Agendamentos de ${dataCurta(dia)}`);
    lista.innerHTML = doDia.length ? doDia.map(cartao).join("") : `<li class="nota">Nenhum agendamento neste dia.</li>`;
  }
}

document.addEventListener("click", (evento) => {
  const botao = evento.target.closest("[data-acao]");
  if (!botao) return;
  const a = agendamentos.find((x) => x.id === Number(botao.dataset.id));
  const acao = botao.dataset.acao;
  a.confirmando = acao === "confirmar";
  if (acao !== "confirmar" && acao !== "voltar") Object.assign(a, { situacao: acao, peloCliente: false });
  desenharAgendas();
});
document.addEventListener("change", (evento) => { if (evento.target.matches("[data-dia]")) desenharAgendas(); });

// ---- Novo agendamento ----
const modelo = $("[data-novo]");
for (const conteudo of $$("[data-com-novo]")) if (!$("[data-novo]", conteudo)) conteudo.querySelector(".barra").after(modelo.cloneNode(true));

function prepararFormulario(form) {
  const opcoes = (lista, rotulo = (x) => x) => `<option value="">Escolha</option>` + lista.map((x) => `<option value="${x}">${rotulo(x)}</option>`).join("");
  form.servico.innerHTML = opcoes(Object.keys(servicos), (s) => `${s} (${servicos[s][0]} min, ${moeda.format(servicos[s][1] / 100)})`);
  form.profissional.innerHTML = opcoes(profissionais);
  Object.assign(form.dia, { min: dias[0], max: dias.at(-1) });
  const atualizar = () => {
    const { servico, profissional, dia } = form;
    const telefone = form.telefone.value.trim();
    const assinante = assinantes[digitos(telefone)]?.situacao === "pendente" ? null : assinantes[digitos(telefone)];
    $("[data-sem-telefone]", form).hidden = Boolean(telefone);
    $("[data-marcar]", form).hidden = !telefone;
    if (!telefone) form.paraDependente.checked = false;
    $("[data-campo-dependente]", form).hidden = !form.paraDependente.checked;
    $("[data-saldo]", form).hidden = !assinante;
    if (assinante) $("[data-saldo]", form).innerHTML = saldo(assinante);
    const escolhido = form.horario.value;
    const livres = [];
    if (servico.value && profissional.value && dias.includes(dia.value))
      for (let m = minutos("09:00"); m + servicos[servico.value][0] <= minutos("18:00"); m += 30)
        if (!agendamentos.some((a) => ocupa(a) && a.barbearia === NAVALHA && a.dia === dia.value && a.profissional === profissional.value && m < fim(a) && minutos(a.hora) < m + servicos[servico.value][0])) livres.push(hhmm(m));
    form.horario.innerHTML = opcoes(livres);
    if (livres.includes(escolhido)) form.horario.value = escolhido;
    // O mesmo telefone com outra reserva no horário: pergunta se é para um dependente (RD-016).
    const reserva = form.horario.value && telefone && !form.paraDependente.checked && agendamentos.find((a) => a.situacao === "agendado" && !a.titular
      && digitos(a.telefone) === digitos(telefone) && a.dia === dia.value && minutos(form.horario.value) < fim(a) && minutos(a.hora) < minutos(form.horario.value) + servicos[servico.value][0]);
    $("[data-pergunta]", form).hidden = !reserva;
    if (reserva) $("[data-pergunta] strong", form).textContent = `${reserva.nome} já tem ${reserva.servico} com ${reserva.profissional} das ${reserva.hora} às ${hhmm(fim(reserva))}. Esta reserva é para um dependente?`;
  };
  form.addEventListener("input", atualizar);
  form.addEventListener("click", (evento) => {
    if (evento.target.matches("[data-sim]")) { form.paraDependente.checked = true; atualizar(); }
    if (evento.target.matches("[data-nao]")) { form.horario.value = ""; atualizar(); erro(form, "O titular já tem uma reserva neste horário."); }
    if (evento.target.matches("[data-fechar]")) form.hidden = true;
  });
  form.addEventListener("submit", (evento) => {
    evento.preventDefault();
    const telefone = form.telefone.value.trim();
    const falha = !form.nome.value.trim() ? "Informe o nome completo."
      : telefone && ![10, 11].includes(digitos(telefone).length) ? "Informe o telefone com DDD, com 10 ou 11 dígitos."
      : form.paraDependente.checked && !form.dependente.value.trim() ? "Informe o nome do dependente."
      : form.dia.value && !dias.includes(form.dia.value) ? "Agende de hoje até no máximo 7 dias depois."
      : !form.horario.value ? "Informe uma data e hora válidas."
      : !$("[data-pergunta]", form).hidden ? "O titular já tem uma reserva neste horário." : "";
    if (falha) return erro(form, falha);
    const quem = form.paraDependente.checked ? "dependentes" : "titular";
    const assinante = assinantes[digitos(telefone)];
    const cota = cobrePeloPlano(assinante) && assinante.cotas.find((c) => c.servico === form.servico.value && c.quem === quem && c.restam > 0);
    if (cota) cota.restam -= 1;
    agendamentos.push({ id: proximoId++, barbearia: NAVALHA, dia: form.dia.value, hora: form.horario.value, telefone, servico: form.servico.value, profissional: form.profissional.value, situacao: "agendado", peloPlano: Boolean(cota),
      ...(form.paraDependente.checked ? { nome: form.dependente.value.trim(), titular: form.nome.value.trim() } : { nome: form.nome.value.trim() }) });
    const conteudo = form.closest(".conteudo");
    $("[data-dia]", conteudo).value = form.dia.value;
    form.hidden = true;
    $("[data-sucesso]", conteudo).textContent = cota ? "Agendamento salvo pelo plano." : "Agendamento salvo.";
    $("[data-sucesso]", conteudo).hidden = false;
    desenharAgendas();
  });
  form.atualizar = atualizar;
}
function erro(form, texto) { $("[data-erro]", form).textContent = texto; $("[data-erro]", form).hidden = false; }

for (const form of $$("[data-novo]")) prepararFormulario(form);
for (const botao of $$("[data-abrir]")) botao.addEventListener("click", () => {
  const conteudo = botao.closest(".conteudo");
  const form = $("[data-novo]", conteudo);
  form.reset();
  $("[data-erro]", form).hidden = true;
  $("[data-sucesso]", conteudo).hidden = true;
  form.hidden = false;
  form.atualizar();
  form.nome.focus();
});

// ---- Histórico ----
for (const form of $$("[data-consulta]")) form.addEventListener("submit", (evento) => {
  evento.preventDefault();
  const tela = form.closest(".tela");
  const telefone = digitos($("input", form).value);
  const itens = [...passado, ...agendamentos].filter((a) => (a.barbearia ?? NAVALHA) === NAVALHA && a.telefone && digitos(a.telefone) === telefone)
    .sort((x, y) => `${y.dia}${y.hora}`.localeCompare(`${x.dia}${x.hora}`));
  const cliente = assinantes[telefone]?.nome ?? (itens[0]?.titular || itens[0]?.nome);
  const titulo = $(".subtitulo", tela);
  const lista = $("[data-historico]", tela);
  titulo.textContent = cliente ? `Histórico de ${cliente}` : "Nenhum cadastro com este telefone.";
  lista.hidden = !cliente;
  lista.innerHTML = itens.map((a) => `<li class="agendamento ${a.situacao === "agendado" ? "" : a.situacao}"><span class="hora">${dataCurta(a.dia)}/${a.dia.slice(0, 4)} ${a.hora}</span>
    <div><strong>${a.servico}${a.titular ? ` · dependente ${esc(a.nome)}` : ""}</strong><span class="detalhe">${a.profissional} · ${valor(a)}</span></div>
    <span class="selo ${a.situacao}">${a.naoPago ? "Cancelado por falta de pagamento" : situacoes[a.situacao]}</span></li>`).join("") || `<li class="nota">Nada no histórico ainda.</li>`;
});

// ---- Planos do dono ----
const formPlano = $("#planos [data-plano]");
$("#planos [data-abrir-plano]").addEventListener("click", () => { formPlano.reset(); $("[data-erro]", formPlano).hidden = true; formPlano.hidden = false; });
formPlano.addEventListener("click", (evento) => { if (evento.target.matches("[data-fechar]")) formPlano.hidden = true; });
formPlano.addEventListener("submit", (evento) => {
  evento.preventDefault();
  const preco = Number(formPlano.preco.value);
  const porServico = {};
  for (const campo of $$("[data-cota]", formPlano)) {
    const [servico, quem] = campo.dataset.cota.split("|");
    (porServico[servico] ??= { titular: 0, dependentes: 0 })[quem] = Number(campo.value) || 0;
  }
  const incluidos = Object.entries(porServico).filter(([, q]) => q.titular + q.dependentes > 0);
  const falha = !formPlano.nome.value.trim() ? "Informe o nome." : !(preco > 0) ? "Informe um preço maior que zero." : !incluidos.length ? "Inclua ao menos um serviço no plano." : "";
  if (falha) return erro(formPlano, falha);
  planos.push({ nome: formPlano.nome.value.trim(), preco: Math.round(preco * 100), descricao: formPlano.descricao.value.trim(), cotas: incluidos.map(([s, q]) => [s, q.titular, q.dependentes]) });
  formPlano.hidden = true;
  desenharPlanos();
});
const desenharPlanos = () => { $("#planos [data-planos]").innerHTML = planos.map((p) => cartaoDePlano(p)).join(""); };
desenharPlanos();

desenharAgendas();
// Ao abrir o histórico, a consulta se refaz com os agendamentos feitos desde a última.
for (const form of $$("[data-consulta]")) form.requestSubmit();
addEventListener("hashchange", () => $(`${location.hash || "#entrar"} [data-consulta]`)?.requestSubmit());
