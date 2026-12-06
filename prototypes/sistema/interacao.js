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

// Duração, preço e quem realiza.
const servicos = {
  Corte: [30, 4000, ["Rafael Alves", "Bruno Costa", "Lucas Martins"]], Barba: [30, 3500, ["Bruno Costa", "Lucas Martins"]],
  "Corte + barba": [60, 7000, ["Rafael Alves", "Lucas Martins"]], "Corte infantil": [30, 3500, ["Rafael Alves", "Bruno Costa", "Lucas Martins"]],
};
const SEM_PREFERENCIA = "Sem preferência";
const DESTAQUE = "Rafael Alves";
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
// A cota que cada agendamento pelo plano usou, para o cancelamento devolver.
for (const a of agendamentos) if (a.peloPlano) a.cota = assinantes[digitos(a.telefone)].cotas.find((c) => c.servico === a.servico);
const planos = [
  { nome: "Corte mensal", preco: 4990, descricao: "Dois cortes por mês, sem preocupação.", cotas: [["Corte", 2, 0]] },
  { nome: "Família", preco: 12990, descricao: "Corte e barba para o titular e cortes para os filhos.", cotas: [["Corte + barba", 2, 0], ["Corte infantil", 0, 2]] },
];
const cartaoDePlano = (p, acao = "") => `<li class="plano"><div class="topo"><strong>${esc(p.nome)}</strong><span>${moeda.format(p.preco / 100)} por mês</span></div>${p.desativado ? `<p><span class="selo cancelada">Desativado</span></p>` : ""}
  ${p.descricao ? `<p>${esc(p.descricao)}</p>` : ""}<ul>${p.cotas.map(([s, t, d]) => `<li>${s}: ${t} do titular, ${d} dos dependentes</li>`).join("")}</ul>${acao}</li>`;
const saldo = (a) => a.situacao === "em-atraso" ? "<p>Pagamento em atraso: novos agendamentos saem avulsos.</p>" : `<p>Saldo do plano ${esc(a.plano)} no ciclo até 03/01/2027:</p><ul>${a.cotas.map((c) => `<li>${c.servico}: ${c.quem}, ${c.restam} de ${c.total} restantes</li>`).join("")}</ul>`;
// O plano só paga com a assinatura ativa, ou cancelada até o fim do ciclo já pago.
const cobrePeloPlano = (a) => a && ["ativa", "cancelada"].includes(a.situacao);
const situacoes = { agendado: "Agendado", concluido: "Concluído", falta: "Falta", cancelado: "Cancelado" };
const desfazer = { concluido: "Desfazer conclusão", falta: "Desfazer falta", cancelado: "Desfazer cancelamento" };
let proximoId = 7;

const fim = (a) => minutos(a.hora) + servicos[a.servico][0];
// Cancelamento e falta liberam o horário (RF-040).
const ocupa = (a) => !["cancelado", "falta"].includes(a.situacao);
const choca = (a, dia, inicio, duracao) => a.dia === dia && inicio < fim(a) && minutos(a.hora) < inicio + duracao;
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
    <span class="selo ${a.situacao}">${selo}</span>${acoes}${a.recusa ? `<p class="aviso erro alerta-do-cartao" role="alert">${a.recusa}</p>` : ""}</li>`;
}

// Muda a situação e devolve a recusa do app, quando houver. O cancelamento devolve a cota (RF-084).
function mudarSituacao(a, situacao, peloCliente = false) {
  const volta = !ocupa(a) && !["cancelado", "falta"].includes(situacao);
  if (volta && agendamentos.some((x) => x !== a && ocupa(x) && x.barbearia === a.barbearia && x.profissional === a.profissional && choca(x, a.dia, minutos(a.hora), servicos[a.servico][0]))) return "Este horário já está ocupado.";
  if (a.cota && a.situacao === "cancelado") {
    if (!a.cota.restam) return "Não há saldo no plano para desfazer este cancelamento.";
    a.cota.restam -= 1;
  }
  if (a.cota && situacao === "cancelado") a.cota.restam += 1;
  Object.assign(a, { situacao, peloCliente });
  return "";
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
  a.recusa = ["confirmar", "voltar"].includes(acao) ? "" : mudarSituacao(a, acao);
  desenharAgendas();
});
document.addEventListener("change", (evento) => { if (evento.target.matches("[data-dia]")) desenharAgendas(); });

// ---- Novo agendamento ----
const modelo = $("[data-novo]");
for (const conteudo of $$("[data-com-novo]")) if (!$("[data-novo]", conteudo)) conteudo.querySelector(".barra").after(modelo.cloneNode(true));

const opcoesDeServico = `<option value="">Escolha</option>` + Object.entries(servicos).map(([s, [min, preco]]) => `<option value="${s}">${s} (${min} min, ${moeda.format(preco / 100)})</option>`).join("");
const escolhido = (form, nome) => $(`[name=${nome}]:checked`, form)?.value ?? "";
const livre = (barbearia, servico, profissional, dia, inicio) =>
  !agendamentos.some((a) => ocupa(a) && a.barbearia === barbearia && a.profissional === profissional && choca(a, dia, inicio, servicos[servico][0]));
const candidatos = (servico, profissional) => (profissional === SEM_PREFERENCIA ? servicos[servico][2] : [profissional]);

// Sem preferência: o destaque primeiro, depois quem tem menos atendimentos (RF-027, RF-028).
function atribuir(barbearia, servico, profissional, dia, hora) {
  const atendimentos = (p) => agendamentos.filter((a) => ocupa(a) && a.barbearia === barbearia && a.profissional === p).length;
  return candidatos(servico, profissional).filter((p) => livre(barbearia, servico, p, dia, minutos(hora)))
    .sort((x, y) => (y === DESTAQUE) - (x === DESTAQUE) || atendimentos(x) - atendimentos(y))[0];
}

// Redesenha as opções só quando elas mudam, para não perder a escolha nem o foco do teclado.
function desenharOpcoes(campo, nome, chave, opcoes, vazio) {
  if (campo.dataset.chave === chave) return;
  campo.dataset.chave = chave;
  $(".opcoes", campo).innerHTML = opcoes.map(([valor, rotulo]) => `<label class="opcao"><input type="radio" name="${nome}" value="${valor}">${rotulo}</label>`).join("") || `<p class="nota">${vazio}</p>`;
}

// Profissional pela foto e horário em botões (decisão 31), na equipe e no cliente.
function desenharEscolhas(form, barbearia) {
  const servico = form.servico.value;
  const dia = form.dia.value;
  const rosto = (p) => `<span class="avatar" aria-hidden="true">${p === SEM_PREFERENCIA ? "?" : p[0]}</span>${p === SEM_PREFERENCIA ? p : p.split(" ")[0]}${p === DESTAQUE ? `<span class="destaque" role="img" aria-label="Destaque">★</span>` : ""}`;
  desenharOpcoes($("[data-profissional]", form), "profissional", `${barbearia} ${servico}`, servico ? [SEM_PREFERENCIA, ...servicos[servico][2]].map((p) => [p, rosto(p)]) : [], "Escolha o serviço.");
  const profissional = escolhido(form, "profissional");
  const pronto = Boolean(servico && profissional && dias.includes(dia));
  const horarios = [];
  // Os dois turnos da escala padrão, sem o almoço.
  if (pronto) for (const [inicio, limite] of [["09:00", "12:00"], ["13:00", "18:00"]]) for (let m = minutos(inicio); m + servicos[servico][0] <= minutos(limite); m += 30)
    if (candidatos(servico, profissional).some((p) => livre(barbearia, servico, p, dia, m))) horarios.push(hhmm(m));
  $("[data-horario]", form).hidden = !pronto;
  desenharOpcoes($("[data-horario]", form), "horario", [barbearia, servico, profissional, dia, ...horarios].join(" "), horarios.map((h) => [h, h]), "Nenhum horário livre neste dia.");
}

const quem = (form) => (form.paraDependente.checked ? "dependentes" : "titular");
const cotaDe = (form, assinatura) => assinatura?.cotas.find((c) => c.servico === form.servico.value && c.quem === quem(form));

// O aviso do plano, depois de escolhido o horário (RF-085), com os textos de AvisoDoPlano.tsx.
function avisarPlano(form, a) {
  const servico = form.servico.value;
  const aviso = $("[data-aviso-do-plano]", form);
  aviso.hidden = !a || a.situacao === "pendente" || !escolhido(form, "horario");
  if (aviso.hidden) return;
  const cota = cotaDe(form, a);
  const motivo = a.situacao === "em-atraso" ? "o pagamento da assinatura está em atraso"
    : !cota ? `${servico} não está incluído no plano ${quem(form) === "dependentes" ? "para dependentes" : "para o titular"}`
    : cota.restam === 0 ? `não há saldo de ${servico} neste ciclo` : "";
  aviso.className = `aviso ${motivo ? "atencao" : "sucesso"}`;
  aviso.innerHTML = motivo ? `<strong>Este agendamento será avulso (${moeda.format(servicos[servico][1] / 100)}): ${motivo}.</strong>` : "Este agendamento está incluso no plano.";
}

// Grava o que o formulário escolheu e devolve o agendamento, com o profissional atribuído.
function gravar(form, { barbearia, nome, telefone, assinatura }) {
  const cota = cotaDe(form, cobrePeloPlano(assinatura) ? assinatura : null);
  const usada = cota?.restam > 0 ? cota : null;
  if (usada) usada.restam -= 1;
  const [servico, dia, hora] = [form.servico.value, form.dia.value, escolhido(form, "horario")];
  const novo = { id: proximoId++, barbearia, dia, hora, telefone, servico, profissional: atribuir(barbearia, servico, escolhido(form, "profissional"), dia, hora), situacao: "agendado", peloPlano: Boolean(usada), cota: usada,
    ...(form.paraDependente.checked ? { nome: form.dependente.value.trim(), titular: nome } : { nome }) };
  agendamentos.push(novo);
  return novo;
}

function prepararFormulario(form) {
  form.servico.innerHTML = opcoesDeServico;
  Object.assign(form.dia, { min: dias[0], max: dias.at(-1) });
  const atualizar = () => {
    const telefone = form.telefone.value.trim();
    const assinante = assinantes[digitos(telefone)]?.situacao === "pendente" ? null : assinantes[digitos(telefone)];
    $("[data-sem-telefone]", form).hidden = Boolean(telefone);
    $("[data-marcar]", form).hidden = !telefone;
    if (!telefone) form.paraDependente.checked = false;
    $("[data-campo-dependente]", form).hidden = !form.paraDependente.checked;
    $("[data-saldo]", form).hidden = !assinante;
    if (assinante) $("[data-saldo]", form).innerHTML = saldo(assinante);
    desenharEscolhas(form, NAVALHA);
    avisarPlano(form, assinante);
    // O mesmo telefone com outra reserva no horário: pergunta se é para um dependente (RD-016).
    const horario = escolhido(form, "horario");
    const reserva = horario && telefone && !form.paraDependente.checked && agendamentos.find((a) => a.situacao === "agendado" && !a.titular
      && digitos(a.telefone) === digitos(telefone) && choca(a, form.dia.value, minutos(horario), servicos[form.servico.value][0]));
    $("[data-pergunta]", form).hidden = !reserva;
    if (reserva) $("[data-pergunta] strong", form).textContent = `${reserva.nome} já tem ${reserva.servico} com ${reserva.profissional} das ${reserva.hora} às ${hhmm(fim(reserva))}. Esta reserva é para um dependente?`;
  };
  form.addEventListener("input", atualizar);
  form.addEventListener("click", (evento) => {
    if (evento.target.matches("[data-sim]")) { form.paraDependente.checked = true; atualizar(); }
    if (evento.target.matches("[data-nao]")) { $("[name=horario]:checked", form).checked = false; atualizar(); erro(form, "O titular já tem uma reserva neste horário."); }
    if (evento.target.matches("[data-fechar]")) form.hidden = true;
  });
  form.addEventListener("submit", (evento) => {
    evento.preventDefault();
    const telefone = form.telefone.value.trim();
    const falha = !form.nome.value.trim() ? "Informe o nome completo."
      : telefone && ![10, 11].includes(digitos(telefone).length) ? "Informe o telefone com DDD, com 10 ou 11 dígitos."
      : form.paraDependente.checked && !form.dependente.value.trim() ? "Informe o nome do dependente."
      : form.dia.value && !dias.includes(form.dia.value) ? "Agende de hoje até no máximo 7 dias depois."
      : !escolhido(form, "horario") ? "Informe uma data e hora válidas."
      : !$("[data-pergunta]", form).hidden ? "O titular já tem uma reserva neste horário." : "";
    if (falha) return erro(form, falha);
    const novo = gravar(form, { barbearia: NAVALHA, nome: form.nome.value.trim(), telefone, assinatura: assinantes[digitos(telefone)] });
    const conteudo = form.closest(".conteudo");
    $("[data-dia]", conteudo).value = form.dia.value;
    form.hidden = true;
    $("[data-sucesso]", conteudo).textContent = `Agendamento salvo${novo.peloPlano ? " pelo plano" : ""}${escolhido(form, "profissional") === SEM_PREFERENCIA ? ` com ${novo.profissional}` : ""}.`;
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

// ---- Planos e assinantes do dono ----
const formPlano = $("#planos [data-plano]");
$("[data-cotas]").insertAdjacentHTML("beforeend", Object.keys(servicos).flatMap((s) => ["titular", "dependentes"].map((q) => `<label class="campo">${s}: ${q} <input type="number" min="0" placeholder="0" data-cota="${s}|${q}"></label>`)).join(""));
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
// Do menor para o maior preço; o desativado sai só da lista do cliente (RF-078).
function desenharPlanos() {
  planos.sort((x, y) => x.preco - y.preco);
  $("#planos [data-planos]").innerHTML = planos.map((p, i) => cartaoDePlano(p, `<div class="acoes"><button class="botao pequeno" type="button" data-venda="${i}">${p.desativado ? "Reativar" : "Desativar"}</button></div>`)).join("");
}
$("#planos [data-planos]").addEventListener("click", (evento) => {
  const i = evento.target.dataset.venda;
  if (!i) return;
  planos[i].desativado = !planos[i].desativado;
  desenharPlanos();
  $(`[data-venda="${i}"]`).focus();
});
const situacoesDaAssinatura = { "em-atraso": "Em atraso", ativa: "Ativa", cancelada: "Cancelada", pendente: "Pendente" };
// As ordens de Assinantes.tsx; os empates seguem o nome. No protótipo, todos vencem no mesmo dia.
const ordens = { nome: () => 0, vencimento: () => 0, plano: (x, y) => x.preco - y.preco,
  situacao: (x, y) => Object.keys(situacoesDaAssinatura).indexOf(x.situacao) - Object.keys(situacoesDaAssinatura).indexOf(y.situacao) };
function desenharAssinantes() {
  const lista = Object.entries(assinantes).map(([telefone, a]) => ({ ...a, telefone: telefone.replace(/(..)(.{5})(.*)/, "($1) $2-$3") })).filter((a) => a.situacao !== "pendente")
    .sort((x, y) => ordens[$("[data-ordem]").value](x, y) || x.nome.localeCompare(y.nome, "pt-BR"));
  $("[data-assinantes]").innerHTML = lista.map((a) => `<tr><th scope="row">${a.nome}</th><td>${a.telefone}</td><td>${esc(a.plano)}</td><td>${moeda.format(a.preco / 100)}</td><td><span class="selo ${a.situacao}">${situacoesDaAssinatura[a.situacao]}</span></td><td>${a.situacao === "cancelada" ? "saldo" : "ciclo"} até 03/01/2027</td></tr>`).join("") || `<tr><td colspan="6">Nenhum assinante.</td></tr>`;
}
$("[data-ordem]").addEventListener("change", desenharAssinantes);
addEventListener("hashchange", desenharAssinantes);
desenharPlanos();
desenharAssinantes();

desenharAgendas();
// Ao abrir o histórico, a consulta se refaz com os agendamentos feitos desde a última.
for (const form of $$("[data-consulta]")) form.requestSubmit();
addEventListener("hashchange", () => $(`${location.hash || "#entrar"} [data-consulta]`)?.requestSubmit());
