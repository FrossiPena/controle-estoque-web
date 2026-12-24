// Projetos, configurador, preço, TPU e ISS (Comercial e Engenharia, só para PC). Separado do app.js na v7.12.0; usa os auxiliares dele (eqEl, envOpcao, funcPost…).
// A versão tem de ser a mesma do app.js: o rodapé avisa se divergir.
const PROJETOS_VERSION = "v8.1.0";

/* =========================
   PROJETOS (v7.0.0): Comercial pede o dimensionamento da obra; a Engenharia monta revisões → cenários → máquinas no
   configurador de gruas e confirma; o Comercial é avisado (sino). Só Supabase, função "projetos" (projPost).
   O cálculo (encaixe, altura, resumo, lista de peças) é do servidor (_shared/grua.mjs): a tela só mostra o que volta.
========================= */
const PJ = { lista: null, view: "", sel: null, venc: false, abertas: {}, cenId: null, passo: "Grua", vista: "desenho", quadro: null, arrasta: null, acao: null, dados: null, revId: null, maq: null, opc: null, mod: null, calc: null, timer: null, seq: 0 };
const PJ_STATUS = { dados_iniciais: "Ainda não pedido à Engenharia", solicitado: "Aguardando a Engenharia começar", em_engenharia: "Em dimensionamento",
                    pendencia: "Aguardando pendência comercial", configurado: "Dimensionado", cancelado: "Cancelado" };
const fmtM = v => (v == null ? "—" : `${String(Math.round(Number(v) * 1000) / 1000).replace(".", ",")} m`);
const pjEl = id => document.getElementById(id);
function pjStatus(m) { const e = pjEl("pj-status"); if (e) e.textContent = m || ""; }
// ---------- Moldura (v7.12.0): barra do Comercial/Engenharia, topo da proposta com abas e as telas ----------
const PJ_PAINEIS = { lista: "pj-lista-painel", detalhe: "pj-detalhe", maquina: "pj-maquina", preco: "pj-preco", clientes: "pj-clientes", tpu: "pj-tpu", iss: "pj-iss", mapa: "pj-mapa", condicoes: "pj-condicoes", proposta: "pj-proposta", as: "pj-as" };
const NA_PROPOSTA = ["detalhe", "maquina", "preco", "condicoes", "proposta", "as"];
function pjView(v) {
  PJ.view = v; if (v !== "proposta") ppSolta(); if (v !== "as") asSolta(); if (v !== "preco" && v !== "mapa") { PR.mudou = false; clearTimeout(PR.timer); }
  Object.entries(PJ_PAINEIS).forEach(([k, id]) => { pjEl(id).hidden = k !== v; });
  pjEl("pj-topo").hidden = !NA_PROPOSTA.includes(v);
  const marca = (b, on) => { b.classList.toggle("ativa", on); if (on) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); };
  document.querySelectorAll("#pj-tabs button").forEach(b => marca(b, b.dataset.tab === v));
  const barra = v === "lista" && PJ.quadro === "indicadores" ? "indicadores" : v === "mapa" ? "tpu" : v;
  document.querySelectorAll(".pc-bar [data-ir]").forEach(b => marca(b, b.dataset.ir === barra));
  window.scrollTo(0, 0);
}
// Máquina com mudança não salva: pergunta antes de sair (as abas ficam sempre à mão)
const pjRetrato = () => (PJ.maq ? JSON.stringify([configLimpa(), pjEl("pj-maq-nome").value, PJ.maq.projeto_ref]) : "");
function podeSair() {
  if (PJ.view === "preco" && PR.mudou) return confirm("O preço tem mudanças que não foram salvas. Sair sem salvar?");
  if (PJ.view !== "maquina" || !PJ.maq?.edita || PJ.maq.base === pjRetrato()) return true;
  return confirm("A máquina tem mudanças que não foram salvas. Sair sem salvar?");
}
function pjIr(destino) {
  if (!podeSair()) return;
  if (destino === "clientes") { abrirClientesPc(); return; }
  if (destino === "tpu") { abrirTpu(); return; }
  if (destino === "iss") { abrirIss(); return; }
  if (destino === "indicadores") PJ.quadro = "indicadores"; else if (PJ.quadro === "indicadores") PJ.quadro = null;
  carregarProjetos();
}
// Cenário à vista e se dá para editar nele
function pjCenario() {
  const rev = PJ.dados?.revisoes.find(r => r.id === PJ.revId) || null, cen = rev?.cenarios.find(c => c.id === PJ.cenId) || rev?.cenarios[0] || null;
  return { rev, cen, edita: !!PJ.dados?.podeEditar && rev?.status === "rascunho" };
}
function pjTab(t) {
  if (t === PJ.view || !podeSair()) return;
  if (t === "detalhe") { abrirProjeto(PJ.dados.projeto.id, PJ.revId); return; }
  if (t === "condicoes") { abrirCondicoes(); return; }
  if (t === "proposta") { abrirProposta(); return; }
  if (t === "as") { abrirAs(); return; }
  const { cen, edita } = pjCenario(), m = cen?.maquinas.find(x => x.id === PJ.ultimaMaq) || cen?.maquinas[0];
  if (t === "preco") { if (m) abrirPreco(m); else pjStatus("Nenhuma máquina neste cenário para precificar."); return; }
  if (m) abrirMaquina(m, null, edita); else if (cen && edita) abrirMaquina(null, cen, true);
  else pjStatus("A Engenharia ainda não configurou nenhuma máquina.");
}
const nomeMaq = m => m.nome || `Grua ${m.numero}`;
// Botão de lista lateral: título, linha de apoio e se está escolhido
function pcItem(nome, sub, on, abre, falta) {
  const b = eqEl("button", "pc-item" + (on ? " ativa" : "") + (falta ? " pc-falta" : "")); b.type = "button"; b.setAttribute("aria-pressed", String(!!on));
  b.append(eqEl("strong", "", nome)); if (sub) b.append(eqEl("span", "", sub));
  b.addEventListener("click", abre); return b;
}

async function carregarProjetos() {
  pjView("lista"); pjStatus("Carregando…");
  const j = await projPost("projetos_listar");
  if (!j.ok) { pjStatus("Erro: " + j.error); return; }
  PJ.lista = j; pjStatus("");
  const sel = pjEl("pj-pedir-obra"); sel.replaceChildren();
  envOpcao(sel, "", j.obras.length ? "Escolha a obra" : "Nenhuma obra sem proposta em andamento");
  j.obras.forEach(o => envOpcao(sel, o.id, `${o.nome}${o.cliente ? " · " + o.cliente : ""}`));
  pjEl("pj-btn-nova").hidden = !j.podePedir;
  renderQuadro(); pcBarra();
}
// Quem vê o quê na barra: indicadores e clientes são do Comercial; TPU e ISS, de quem tem a permissão de preços
function pcBarra() {
  const ver = (d, sim) => { const b = document.querySelector(`.pc-bar [data-ir="${d}"]`); if (b) b.hidden = !sim; };
  ver("indicadores", PJ.lista?.podePedir); ver("clientes", ACESSO.cadastros?.clientes);
  prAcesso().then(a => { ver("tpu", a.admin); ver("iss", a.pode); document.querySelector('#pj-tabs [data-tab="preco"]').hidden = !a.pode; document.querySelector('#pj-tabs [data-tab="proposta"]').hidden = !a.pode || !PJ.dados?.condicoes; });
  document.querySelector('#pj-tabs [data-tab="as"]').hidden = !PJ.dados?.as;   // nasce no aceite do cliente; só o Comercial recebe
  document.querySelector('#pj-tabs [data-tab="condicoes"]').hidden = !PJ.dados?.condicoes;   // termos comerciais: só o Comercial recebe
}

// Kanban: colunas, cartões e ações vêm do servidor (_shared/kanban.mjs); a tela só desenha e pede o texto quando a ação exige
const fmtDia = d => (d ? String(d).slice(0, 10).split("-").reverse().join("/") : "—");   // data pura: sem fuso (new Date voltaria 1 dia)
const fmtBRL = v => Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const pjNomeObra = p => `${p.obra}${p.cliente ? " · " + p.cliente : ""}`;
// Kanban: colunas, cartões e ações vêm do servidor (_shared/kanban.mjs); a tela só desenha e pede o texto quando a ação exige
function renderQuadro() {
  const j = PJ.lista; if (!j) return;
  const quadro = PJ.quadro && (PJ.quadro !== "indicadores" || j.podePedir) ? PJ.quadro : (j.podeEditar && !j.podePedir ? "engenharia" : "comercial");
  const eng = quadro === "engenharia", box = pjEl("pj-quadro"), ind = quadro === "indicadores";
  document.querySelectorAll("#pj-vistas button").forEach(b => { const a = b.dataset.quadro === quadro; b.classList.toggle("ativa", a); b.setAttribute("aria-selected", String(a)); });
  document.querySelector(".pc-ferramentas").hidden = ind; box.parentElement.hidden = ind; pjEl("pj-indicadores").hidden = !ind;
  if (ind) { carregarIndicadores(); return; }
  if (box.dataset.quadro !== quadro) PJ.abertas = {};   // cada quadro começa com as colunas vazias recolhidas
  const rolagem = box.dataset.quadro === quadro ? box.scrollLeft : 0;
  box.dataset.quadro = quadro;
  const atraso = p => !eng && (p.alertas || []).some(a => a.tipo === "vencida"), nVenc = j.projetos.filter(p => p.etapa !== "perdido" && atraso(p)).length;
  const bv = pjEl("pj-vencidas"); bv.hidden = eng || (!nVenc && !PJ.venc); bv.textContent = `Só com ação vencida (${nVenc})`; bv.setAttribute("aria-pressed", String(!!PJ.venc)); bv.classList.toggle("ativa", !!PJ.venc);
  const q = eqNorm(pjEl("pj-busca").value), passa = p => (!q || eqNorm(`${p.obra} ${p.cliente || ""}`).includes(q)) && (eng || !PJ.venc || atraso(p));
  box.replaceChildren();
  (eng ? j.colunasEng : j.etapas).forEach(col => {
    const cartoes = j.projetos.filter(p => (eng ? p.colunaEng : p.etapa) === col.id && passa(p)), aberta = PJ.abertas[col.id] ?? (eng || cartoes.length > 0);
    const c = eqEl("section", "kb-col kb-" + col.id + (aberta ? "" : " kb-fechada")); c.dataset.col = col.id;
    const h = eqEl("button", "kb-tit"); h.type = "button"; h.setAttribute("aria-expanded", String(aberta)); h.append(eqEl("strong", "", col.rotulo), eqEl("span", "", String(cartoes.length)));
    h.addEventListener("click", () => { PJ.abertas[col.id] = !aberta; renderQuadro(); }); c.appendChild(h);
    if (aberta) {
      // Atrasados primeiro; em espera ficam recolhidos no fim da coluna
      cartoes.filter(p => !p.emEspera).sort((a, b) => atraso(b) - atraso(a)).forEach(p => c.appendChild(cartaoKanban(p, quadro)));
      const espera = cartoes.filter(p => p.emEspera);
      if (espera.length) {
        const d = eqEl("details", "kb-espera"); d.appendChild(eqEl("summary", "", `Em espera (${espera.length})`));
        espera.forEach(p => d.appendChild(cartaoKanban(p, quadro))); c.appendChild(d);
      }
    }
    // Soltar aqui = a ação do cartão que leva a esta coluna (vale também com ela recolhida)
    const acao = () => PJ.arrasta?.acoes.find(a => a.quadro === quadro && a.para === col.id);
    c.addEventListener("dragover", e => { if (acao()) { e.preventDefault(); c.classList.add("kb-sobre"); } });
    c.addEventListener("dragleave", e => { if (!c.contains(e.relatedTarget)) c.classList.remove("kb-sobre"); });
    c.addEventListener("drop", e => { const a = acao(), p = PJ.arrasta; if (a) { e.preventDefault(); c.classList.remove("kb-sobre"); acaoCartao(p, a); } });
    box.appendChild(c);
  });
  box.scrollLeft = rolagem;
  renderLado(quadro);
}

const pjNoQuadro = (p, quadro) => p.acoes.filter(a => a.quadro === quadro || a.id === "responder");   // a resposta à pendência é do Comercial: aparece também no quadro dele
function cartaoKanban(p, quadro) {
  const card = eqEl("article", "kb-card" + (PJ.sel === p.id ? " kb-escolhido" : "")); card.dataset.id = p.id;
  const ab = eqEl("button", "kb-abrir"); ab.type = "button"; ab.setAttribute("aria-pressed", String(PJ.sel === p.id));
  ab.append(eqEl("strong", "", p.obra)); if (p.cliente) ab.append(eqEl("span", "", p.cliente));
  ab.append(eqEl("span", "kb-gruas", p.gruas || (p.revisoes ? "Sem máquina" : "A configurar")));
  const tag = t => ab.append(eqEl("span", "kb-tag kb-alerta", t));
  if (p.origem_numero) tag(`Proposta ${p.proposta_numero}, fork da ${p.origem_numero}`); else if (p.proposta_numero > 1) ab.append(eqEl("span", "kb-tag", `Proposta ${p.proposta_numero}`));
  if (p.status === "pendencia") tag("Pendência do Comercial");
  if (quadro === "engenharia" && p.colunaEng === "recebido" && p.revisoes > 1) tag("Nova revisão");
  if (p.so_comercial && p.colunaEng === "recebido") tag("Só preço ou texto");
  if (p.emEspera) tag(`Em espera até ${fmtDia(p.espera_ate)}`);
  if (quadro === "comercial") {
    (p.irmaos || []).forEach(x => tag(`Mesmo empreendimento: ${x.cliente}`));
    (p.alertas || []).forEach(a => { ab.append(eqEl("span", a.tipo === "vencida" ? "kb-atraso" : "kb-hoje", a.texto)); if (a.tipo === "vencida") card.classList.add("kb-vencido"); });
    if (p.proxima_acao_em && !p.emEspera && !(p.alertas || []).some(a => /^(Ação atrasada|Hoje)/.test(a.texto))) ab.append(eqEl("span", "kb-prox", `${p.proxima_acao}, ${fmtDia(p.proxima_acao_em)}`));
  } else if (p.pedido_obs) ab.append(eqEl("span", "kb-prox", p.pedido_obs));
  ab.addEventListener("click", () => { PJ.sel = PJ.sel === p.id ? null : p.id; renderQuadro(); });
  ab.addEventListener("dblclick", () => abrirProjeto(p.id));
  card.appendChild(ab);
  const acoes = pjNoQuadro(p, quadro);
  if (acoes.some(a => a.quadro === quadro && a.para)) {
    card.draggable = true;
    card.addEventListener("dragstart", e => {
      PJ.arrasta = p; e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", String(p.id));
      document.querySelectorAll("#pj-quadro .kb-col").forEach(c => c.classList.toggle("kb-pode", acoes.some(a => a.quadro === quadro && a.para === c.dataset.col)));
    });
    card.addEventListener("dragend", () => { PJ.arrasta = null; document.querySelectorAll("#pj-quadro .kb-col").forEach(c => c.classList.remove("kb-pode", "kb-sobre")); });
  }
  return card;
}
// Proposta escolhida, ao lado do quadro: o que importa, abrir e as passagens permitidas
function renderLado(quadro) {
  const box = pjEl("pj-lado"), j = PJ.lista, p = j.projetos.find(x => x.id === PJ.sel); box.replaceChildren(); box.hidden = !p;
  if (!p) return;
  const topo = eqEl("div", "pc-lado-topo"), t = eqEl("div"); t.append(eqEl("h3", "", p.obra), eqEl("p", "secao-info", `${p.cliente ? p.cliente + " · " : ""}Proposta ${p.proposta_numero}`));
  const x = eqEl("button", "", "Fechar"); x.type = "button"; x.id = "pj-lado-fechar"; x.addEventListener("click", () => { PJ.sel = null; renderQuadro(); }); topo.append(t, x); box.appendChild(topo);
  const dl = eqEl("dl", "pj-resumo"), linha = (k, v) => { if (v) dl.append(eqEl("dt", "", k), eqEl("dd", "", v)); };
  const dias = Math.max(0, Math.floor((Date.now() - new Date(p.etapa_em)) / 864e5));
  linha("Etapa", (j.etapas.find(e => e.id === p.etapa)?.rotulo || p.etapa) + (dias ? `, há ${dias} dia(s)` : ", desde hoje"));
  linha("Engenharia", PJ_STATUS[p.status] || p.status);
  linha("Revisão", p.revisoes ? `R${p.revisoes}${p.revisao_status === "confirmada" ? " confirmada" : " em rascunho"}, ${p.maquinas} máquina(s)` : "");
  linha("Gruas", p.gruas); linha("Responsável", p.responsavel); linha("Valor", p.valor_total != null ? fmtBRL(p.valor_total) : "");
  linha("Válida até", p.validade_em && fmtDia(p.validade_em)); linha("Próxima ação", p.proxima_acao && `${p.proxima_acao}, ${fmtDia(p.proxima_acao_em)}`);
  linha("Em espera", p.espera_ate && `até ${fmtDia(p.espera_ate)}${p.espera_motivo ? ", " + p.espera_motivo : ""}`);
  linha("Pedido", p.pedido_obs); linha("Motivo da perda", p.motivo_perda); if (p.nota !== p.pedido_obs) linha("Anotação", p.nota);
  box.appendChild(dl);
  const ab = eqEl("button", "pc-primario", "Abrir a proposta"); ab.type = "button"; ab.id = "pj-lado-abrir"; ab.addEventListener("click", () => abrirProjeto(p.id)); box.appendChild(ab);
  const acoes = pjNoQuadro(p, quadro);
  if (acoes.length) { box.append(eqEl("p", "pc-rot", "Passar para"), botoesCartao(p, acoes)); }
}
function botoesCartao(p, acoes) {
  const ac = eqEl("div", "kb-acoes");
  acoes.forEach(a => {
    const b = eqEl("button", a.id === "perder" ? "kb-perder" : "", a.rotulo); b.type = "button"; b.dataset.acao = a.id;
    b.addEventListener("click", () => acaoCartao(p, a)); ac.appendChild(b);
  });
  return ac;
}
// Formulário montado de uma lista de campos: [{id, rotulo, tipo, obrigatorio, opcoes, sugestaoDias, exemplo, sugestoes}]
// tipo: texto | area | data | numero | lista | sim. Os da passagem do cartão vêm do servidor (_shared/kanban.mjs).
const pjHoje = () => PJ.dados?.hoje || PJ.lista?.hoje || new Date().toLocaleDateString("en-CA");
function camposForm(box, defs, valores = {}) {
  box.replaceChildren();
  defs.forEach(d => {
    const id = `${box.id}-${d.id}`;
    if (d.tipo === "sim") {
      const l = eqEl("label", "cad-check"), i = document.createElement("input"); i.type = "checkbox"; i.id = id; i.checked = !!valores[d.id];
      l.append(i, document.createTextNode(d.rotulo)); box.appendChild(l); return;
    }
    const l = eqEl("label", "campo-label", d.rotulo + (d.obrigatorio ? " *" : "")); l.htmlFor = id;
    const e = document.createElement(d.tipo === "lista" ? "select" : d.tipo === "area" ? "textarea" : "input"); e.id = id;
    if (d.tipo === "lista") { envOpcao(e, "", "Escolha"); d.opcoes.forEach(o => envOpcao(e, o.id, o.rotulo)); }
    if (d.tipo === "area") e.rows = 3;
    if (d.tipo === "data") e.type = "date";
    if (d.tipo === "numero") e.inputMode = "decimal";
    if (d.exemplo) e.placeholder = d.exemplo;
    if (d.obrigatorio) e.required = true;
    if (d.sugestoes?.length) {
      const dl = document.createElement("datalist"); dl.id = id + "-lista"; d.sugestoes.forEach(s => envOpcao(dl, s)); e.setAttribute("list", dl.id); box.appendChild(dl);
    }
    let v = valores[d.id];
    if (v == null && d.sugestaoDias != null) v = new Date(Date.parse(pjHoje()) + d.sugestaoDias * 864e5).toISOString().slice(0, 10);
    e.value = v == null ? "" : d.tipo === "numero" ? String(v).replace(".", ",") : v;
    box.append(l, e);
  });
}
// { dados } ou { erro }
function lerForm(box, defs) {
  const dados = {};
  for (const d of defs) {
    const e = pjEl(`${box.id}-${d.id}`);
    if (d.tipo === "sim") { dados[d.id] = e.checked; continue; }
    const v = e.value.trim();
    if (!v && d.obrigatorio) { e.focus(); return { erro: `Informe: ${d.rotulo}.` }; }
    if (d.tipo === "numero" && v) {
      const n = d.ponto ? prLerNum(v, true) : Number(v.replace(/[^\d,.-]/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", "."));
      if (isNaN(n)) { e.focus(); return { erro: `${d.rotulo}: número inválido.` }; }
      dados[d.id] = n;
    } else dados[d.id] = v || null;
  }
  return { dados };
}
// Caixa de formulário única do CRM. salvar(dados) devolve a resposta do servidor
function abrirForm({ titulo, sub = "", defs, valores, salvar, feito, depois }) {
  const box = pjEl("pj-form-campos");
  pjEl("pj-form-titulo").textContent = titulo; pjEl("pj-form-sub").textContent = sub;
  pjEl("pj-form-erro").hidden = true; camposForm(box, defs, valores);
  const b = pjEl("pj-form-ok");
  b.onclick = async () => {
    const erro = pjEl("pj-form-erro"), mostrar = t => { erro.textContent = t; erro.hidden = false; };
    const { dados, erro: falta } = lerForm(box, defs); if (falta) { mostrar(falta); return; }
    b.disabled = true; const j = await salvar(dados); b.disabled = false;
    if (!j.ok) { mostrar("Não salvo: " + j.error); return; }   // o que foi digitado fica na caixa
    pjEl("pj-dlg-form").close();
    if (depois) { await depois(j); pjStatus(feito); return; }
    await abrirProjeto(PJ.dados.projeto.id, PJ.revId); pjStatus(feito); atualizarNotificacoes();
  };
  pjEl("pj-dlg-form").showModal();
}

async function acaoCartao(p, a) {
  if (a.tela === "as") { if (podeSair()) { if (PJ.dados?.projeto.id !== p.id) await abrirProjeto(p.id); if (PJ.dados?.projeto.id === p.id) await abrirAs(); } return; }
  // Aprovar: quem vê preço confere antes os valores, os inflatores e a TPU usada
  const extra = pjEl("pj-acao-extra"); extra.replaceChildren();
  if (a.id === "aprovar" && (await prAcesso()).pode) {
    const j = await prPost("proposta", { projeto_id: p.id }); if (!j.ok) { pjStatus("Preço não carregado: " + j.error); return; }
    extra.appendChild(prResumoProposta(j));
    const f = await projPost("ficha_abrir", { projeto_id: p.id }); extra.append(eqEl("p", "pj-sub", f.ok ? `Condições fora do padrão: ${f.fora.length || "nenhuma"}` : "Condições não carregadas: " + f.error)); if (f.ok && f.fora.length) { const ul = eqEl("ul", "pj-pend"); ul.id = "pj-acao-fora"; f.fora.forEach(i => ul.appendChild(eqEl("li", "", `${i.rotulo}: ${i.valor} (padrão: ${i.padrao})`))); extra.appendChild(ul); }
  } else if (!a.texto && !a.campos?.length) { moverCartao(p, a, ""); return; }
  PJ.acao = { p, a };
  pjEl("pj-acao-titulo").textContent = a.rotulo;
  pjEl("pj-acao-cartao").textContent = `${pjNomeObra(p)} · Proposta ${p.proposta_numero}`;
  pjEl("pj-acao-pergunta").textContent = (a.pergunta || "") + (a.texto === "opcional" ? " (opcional)" : "");
  pjEl("pj-acao-texto").value = ""; pjEl("pj-acao-erro").hidden = true;
  pjEl("pj-acao-texto").hidden = pjEl("pj-acao-pergunta").hidden = !a.texto;
  camposForm(pjEl("pj-acao-campos"), a.campos || []);
  pjEl("pj-dlg-acao").showModal();
}
async function confirmarAcaoCartao() {
  const { p, a } = PJ.acao, t = pjEl("pj-acao-texto").value.trim(), erro = pjEl("pj-acao-erro");
  if (a.texto === "obrigatorio" && !t) { erro.textContent = "Escreva a resposta acima para continuar."; erro.hidden = false; return; }
  const { dados, erro: falta } = lerForm(pjEl("pj-acao-campos"), a.campos || []);
  if (falta) { erro.textContent = falta; erro.hidden = false; return; }
  const b = pjEl("pj-acao-ok"); b.disabled = true;
  const e = await moverCartao(p, a, t, dados);
  b.disabled = false;
  if (e) { erro.textContent = "Não foi feito: " + e; erro.hidden = false; return; }   // o texto digitado fica na caixa
  pjEl("pj-dlg-acao").close();
}
// Devolve o texto do erro (ou "")
async function moverCartao(p, a, texto, campos = {}) {
  const noDetalhe = NA_PROPOSTA.includes(PJ.view); if (noDetalhe && !podeSair()) return "salve ou descarte a máquina antes";
  const j = await projPost("cartao_mover", { id: p.id, acao: a.id, texto, campos });
  if (!j.ok) { pjStatus("Não foi feito: " + j.error); return j.error; }
  if (noDetalhe) await abrirProjeto(j.id);
  else {
    await carregarProjetos();
    pjEl("pj-quadro").querySelector(`.kb-card[data-id="${j.id}"]`)?.closest(".kb-col")?.scrollIntoView({ block: "nearest", inline: "center" });
  }
  pjStatus(j.novo ? "Proposta nova criada em paralelo e enviada à Engenharia." : `${a.rotulo}: feito.`);
  atualizarNotificacoes();
  return "";
}

async function novaProposta(pedir) {
  const obra = pjEl("pj-pedir-obra").value, erro = pjEl("pj-pedir-erro"), falha = t => { erro.textContent = t; erro.hidden = false; }; erro.hidden = true;
  if (!obra) { falha("Escolha a obra."); return; }
  const j = await projPost("pedido_criar", { obra_id: obra, obs: pjEl("pj-pedir-obs").value, pedir });
  if (!j.ok) { falha("Não criada: " + j.error); return; }
  pjEl("pj-pedir-obs").value = ""; pjEl("pj-dlg-nova").close();
  PJ.sel = j.projeto?.id ?? null;
  await carregarProjetos();
  pjStatus(pedir ? "Pedido enviado à Engenharia." : "Proposta criada em Dados iniciais.");
}

async function abrirProjeto(id, revId) {
  pjStatus("Carregando…");
  const j = await projPost("projeto_abrir", { id });
  if (!j.ok) { pjStatus("Erro: " + j.error); return; }
  pjStatus("");
  if (PJ.dados?.projeto.id !== j.projeto.id) { PJ.cenId = null; PJ.ultimaMaq = null; PR.proposta = null; }
  PJ.dados = j; PJ.sel = j.projeto.id;
  const revs = j.revisoes;
  PJ.revId = revId && revs.some(r => r.id === revId) ? revId : (revs.length ? revs[revs.length - 1].id : null);
  renderProjeto();
  pjView("detalhe"); pcBarra();
  prNoProjeto();
}

// Topo da proposta: igual nas três abas
function renderTopo() {
  const { projeto: p, obra: o, acoes, etapas } = PJ.dados, rev = pjCenario().rev, cab = pjEl("pj-cabecalho"), ac = pjEl("pj-acoes"); cab.replaceChildren(); ac.replaceChildren();
  cab.append(eqEl("h3", "", o?.nome || "Obra"), eqEl("p", "secao-info", [o?.cliente, `Proposta ${p.proposta_numero}`, rev && `R${rev.numero}`, etapas.find(e => e.id === p.etapa)?.rotulo || p.etapa, PJ_STATUS[p.status] || p.status,
    o?.cidade ? `${o.cidade}${o.uf ? "/" + o.uf : ""}` : ""].filter(Boolean).join(" · ")));
  if (acoes.length) ac.appendChild(botoesCartao({ ...p, obra: o?.nome || "Obra", cliente: o?.cliente }, acoes));
  const n = { maquina: pjFaltas().filter(f => f.tab === "maquina").length, preco: PR.proposta?.trava ? 1 : 0, condicoes: PJ.dados.condicoes?.faltam.length || 0 };
  document.querySelectorAll("#pj-tabs button").forEach(b => { b.querySelector("span")?.remove(); const k = n[b.dataset.tab]; if (k) { const s = eqEl("span", "", String(k)); s.setAttribute("aria-label", `${k} pendência(s)`); b.appendChild(s); } });
}
// O que falta para a proposta seguir: máquinas com pendência na revisão à vista e a trava do preço (a mesma do servidor)
function pjFaltas() {
  const { rev, edita } = pjCenario(), l = [];
  if (!rev) return [{ tab: "", t: "A Engenharia ainda não começou o dimensionamento." }];
  rev.cenarios.forEach(c => c.maquinas.forEach(m => {
    const r = m.resumo || {}, abre = () => { PJ.cenId = c.id; abrirMaquina(m, null, edita); };
    if (!r.valida) l.push({ tab: "maquina", t: `${nomeMaq(m)}: ${(r.pendencias_lista || ["pendências, abra para ver"]).join("; ")}`, abre });
    else if (!r.gt_obra && edita) l.push({ tab: "maquina", t: `${nomeMaq(m)}: escolha a GT da obra`, abre });
  }));
  if (!rev.cenarios.some(c => c.maquinas.length)) l.push({ tab: "maquina", t: "Nenhuma máquina configurada nesta revisão." });
  if (PR.proposta?.trava) l.push({ tab: "preco", t: `Preço: ${PR.proposta.trava}`, abre: () => pjTab("preco") });
  if (PJ.dados.as && PJ.dados.projeto.etapa === "preparar_as") l.push({ tab: "as", t: "AS: complete e emita na aba AS", abre: () => pjTab("as") });
  const cd = PJ.dados.condicoes?.faltam || []; if (cd.length) l.push({ tab: "condicoes", t: `Condições: ${cd.length === 1 ? "falta 1 resposta" : `faltam ${cd.length} respostas`}`, abre: () => pjTab("condicoes") });
  return l;
}
function renderFalta() {
  const box = pjEl("pj-falta"), l = pjFaltas(), { rev } = pjCenario(); box.replaceChildren(eqEl("h4", "", "Falta para seguir"));
  if (!l.length) { box.appendChild(eqEl("p", "pj-ok", rev.status === "confirmada" ? "Nada pendente." : "Máquinas completas: a revisão pode ser confirmada.")); return; }
  l.forEach(f => { const e = eqEl(f.abre ? "button" : "p", "pc-pend", f.t); if (f.abre) { e.type = "button"; e.addEventListener("click", f.abre); } box.appendChild(e); });
}
function renderProjeto() {
  const { projeto: p, revisoes, historico, podeRevisar } = PJ.dados;
  renderTopo(); renderCrm();
  const abas = pjEl("pj-revisoes"); abas.replaceChildren();
  revisoes.forEach(r => {
    const b = pcItem(`R${r.numero}${r.status === "confirmada" ? " ✓" : ""}`, r.status === "confirmada" ? "Confirmada, só leitura" : "Em rascunho", r.id === PJ.revId, () => { PJ.revId = r.id; PJ.cenId = null; renderProjeto(); });
    b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(r.id === PJ.revId)); abas.appendChild(b);
  });
  const ultima = revisoes[revisoes.length - 1];
  if (podeRevisar && p.status !== "pendencia" && (!ultima || ultima.status === "confirmada")) {
    const nova = (id, texto, copiar) => {
      const b = eqEl("button", "pj-nova", texto); b.type = "button"; b.id = id;
      b.addEventListener("click", async () => {
        abas.querySelectorAll(".pj-nova").forEach(x => { x.disabled = true; });
        const j = await projPost("revisao_nova", { projeto_id: p.id, copiar });
        if (!j.ok) { renderProjeto(); pjStatus("Erro: " + j.error); return; }
        PJ.cenId = null; abrirProjeto(p.id, j.revisao.id);
      });
      abas.appendChild(b);
    };
    if (ultima) { nova("pj-btn-revisao-branco", "+ Nova revisão", false); nova("pj-btn-revisao", `+ Nova revisão copiando a R${ultima.numero}`, true); }
    else nova("pj-btn-revisao", "+ Começar revisão R1", false);
  }
  renderRevisao(); renderFalta();
  const h = pjEl("pj-historico"); h.replaceChildren(eqEl("div", "env-sub", `Criada por ${p.criado_por} em ${fmtDataHora(p.criado_em)}`));
  historico.forEach(x => h.appendChild(eqEl("div", "env-sub", `${fmtDataHora(x.em)} · ${x.usuario} · ${String(x.acao).replace(/_/g, " ")}${x.detalhe?.obs ? ": " + x.detalhe.obs : ""}`)));
}

// Acompanhamento comercial da proposta (o servidor só manda para o Comercial e o admin)
function renderCrm() {
  const box = pjEl("pj-crm"), kbox = pjEl("pj-contatos"), { crm, projeto: p } = PJ.dados; box.replaceChildren(); kbox.replaceChildren(); box.hidden = kbox.hidden = !crm;
  if (!crm) return;
  const botao = (t, id, f) => { const b = eqEl("button", "", t); b.type = "button"; b.id = id; b.addEventListener("click", f); return b; };
  const link = (t, f) => { const b = eqEl("button", "pj-link", t); b.type = "button"; b.addEventListener("click", f); return b; };
  box.appendChild(eqEl("h4", "", "Acompanhamento"));
  crm.alertas.forEach(a => box.appendChild(eqEl("div", a.tipo === "vencida" ? "kb-atraso" : "kb-hoje", a.texto)));
  const ac = crm.contatos.find(k => k.id === p.contato_id);
  const dl = eqEl("dl", "pj-resumo pc-campos"), linha = (k, v) => { if (v) { const d = eqEl("div"); d.append(eqEl("dt", "", k), eqEl("dd", "", v)); dl.append(d); } };
  linha("Próxima ação", p.proxima_acao ? `${fmtDia(p.proxima_acao_em)} · ${p.proxima_acao}` : "nenhuma");
  linha("Responsável", p.responsavel || "não informado");
  linha("A/C da proposta", ac?.nome || "não escolhido");
  linha("Valor da proposta", p.valor_total != null ? fmtBRL(p.valor_total) : "não informado");
  linha("Válida até", p.validade_em && fmtDia(p.validade_em));
  linha("Em espera até", p.espera_ate && `${fmtDia(p.espera_ate)}${p.espera_motivo ? " · " + p.espera_motivo : ""}`);
  linha("Empreendimento", crm.empreendimento);
  linha("Aceite do cliente", p.aceite_em && `${fmtDia(p.aceite_em)} · ${p.aceite_por}`);
  linha("Motivo da perda", p.motivo_perda); linha("Concorrente", p.concorrente);
  linha("Pedido à Engenharia", p.pedido_obs); if (p.nota !== p.pedido_obs) linha("Anotação do cartão", p.nota);
  box.appendChild(dl);
  crm.irmaos.forEach(x => {
    const l = eqEl("p", "pj-obs", `Outro cliente no mesmo empreendimento: ${x.obra}${x.cliente ? " · " + x.cliente : ""}, Proposta ${x.proposta_numero} (${x.etapa}). `);
    l.appendChild(link("Abrir", () => abrirProjeto(x.id))); box.appendChild(l);
  });
  if (crm.podeEditar) { const b = eqEl("div", "env-acoes"); b.append(botao("Editar acompanhamento", "pj-btn-crm", editarCrm)); box.appendChild(b); }
  // Atividades: registro rápido com a data de hoje; o botão abre o formulário com data e próxima ação
  const da = eqEl("div"); da.id = "pj-atividades"; da.appendChild(eqEl("h4", "", `Atividades (${crm.atividades.length})`)); box.appendChild(da);
  if (crm.podeEditar) {
    const l = eqEl("div", "pc-rapida"), tipo = document.createElement("select"), txt = document.createElement("input"); tipo.id = "pj-ativ-tipo"; tipo.setAttribute("aria-label", "Tipo de atividade"); txt.id = "pj-ativ-texto"; txt.placeholder = "O que aconteceu hoje"; txt.setAttribute("aria-label", "O que aconteceu");
    crm.tipos.forEach(t => envOpcao(tipo, t.id, t.rotulo));
    const reg = async () => {
      if (!txt.value.trim()) { txt.focus(); return; }
      const j = await projPost("atividade_salvar", { id: p.id, tipo: tipo.value, quando: pjHoje(), texto: txt.value.trim() });
      if (!j.ok) { pjStatus("Não registrada: " + j.error); return; }
      await abrirProjeto(p.id, PJ.revId); pjStatus("Atividade registrada.");
    };
    txt.addEventListener("keydown", e => { if (e.key === "Enter") reg(); });
    l.append(tipo, txt, botao("Registrar", "pj-ativ-ok", reg), botao("Outra data ou próxima ação…", "pj-btn-atividade", novaAtividade)); da.appendChild(l);
  }
  crm.atividades.forEach(x => {
    const l = eqEl("div", "pj-ativ"); l.append(eqEl("strong", "", `${fmtDia(x.quando)} · ${crm.tipos.find(t => t.id === x.tipo)?.rotulo || x.tipo}`), eqEl("p", "", x.texto), eqEl("span", "env-sub", x.usuario));
    da.appendChild(l);
  });
  kbox.appendChild(eqEl("h4", "", `Contatos (${crm.contatos.length})`));
  crm.contatos.forEach(k => {
    const l = linhaContato(k, k.da_obra ? "da obra" : "do cliente");
    if (k.id === p.contato_id) l.appendChild(eqEl("span", "kb-tag", "A/C desta proposta"));
    if (crm.podeEditar) {
      if (k.id !== p.contato_id) l.appendChild(link("Usar como A/C", async () => {
        const j = await projPost("crm_salvar", { id: p.id, contato_id: k.id }); if (!j.ok) { pjStatus("Erro: " + j.error); return; }
        abrirProjeto(p.id, PJ.revId);
      }));
      l.append(link("Editar", () => editarContato(k)), link("Tirar", async () => {
        if (!confirm(`Tirar ${k.nome} da lista de contatos?`)) return;
        const j = await projPost("contato_salvar", { projeto_id: p.id, ...k, ativo: false }); if (!j.ok) { pjStatus("Erro: " + j.error); return; }
        abrirProjeto(p.id, PJ.revId);
      }));
    }
    kbox.appendChild(l);
  });
  if (crm.podeEditar) kbox.appendChild(botao("+ Contato", "pj-btn-contato", () => editarContato(null)));
}
function linhaContato(k, de) {
  const l = eqEl("div", "pj-contato"); l.append(eqEl("strong", "", k.nome), eqEl("span", "env-sub", [k.cargo, de].filter(Boolean).join(" · ")));
  const vias = eqEl("div");
  if (k.telefone) { const a = eqEl("a", "", k.telefone); a.href = "tel:" + k.telefone.replace(/[^\d+]/g, ""); vias.appendChild(a); }
  if (k.email) { const a = eqEl("a", "", k.email); a.href = "mailto:" + k.email; vias.appendChild(a); }
  l.appendChild(vias); return l;
}
function editarCrm() {
  const { crm, projeto: p } = PJ.dados;
  abrirForm({
    titulo: "Acompanhamento", sub: "A próxima ação avisa no sino no dia marcado.", feito: "Acompanhamento salvo.",
    defs: [{ id: "responsavel", rotulo: "Responsável", tipo: "texto", sugestoes: crm.responsaveis },
           { id: "proxima_acao", rotulo: "Próxima ação", tipo: "texto", exemplo: "Ligar para saber se recebeu" }, { id: "proxima_acao_em", rotulo: "Data da próxima ação", tipo: "data" },
           { id: "valor_total", rotulo: "Valor total da proposta (R$)", tipo: "numero" }, { id: "validade_em", rotulo: "Proposta válida até", tipo: "data" },
           { id: "espera_ate", rotulo: "Em espera até (a proposta volta sozinha neste dia)", tipo: "data" }, { id: "espera_motivo", rotulo: "Motivo da espera", tipo: "texto" },
           { id: "empreendimento", rotulo: "Empreendimento (igual em todas as propostas da mesma obra, mesmo de outro cliente)", tipo: "texto", sugestoes: crm.empreendimentos }],
    valores: { ...p, empreendimento: crm.empreendimento },
    salvar: d => projPost("crm_salvar", { id: p.id, ...d }),
  });
}
function novaAtividade() {
  const { crm, projeto: p } = PJ.dados, segue = p.etapa === "followup";
  const acao = p.proxima_acao ? [{ id: "concluir_acao", rotulo: `Cumpre a próxima ação: ${p.proxima_acao}`, tipo: "sim" }] : [];
  abrirForm({
    titulo: "Nova atividade", feito: "Atividade registrada.",
    sub: acao.length ? "Se ela cumpre a próxima ação, marque e escreva a seguinte" + (segue ? " (obrigatória em Follow-up)." : ", se houver.") : "",
    defs: [{ id: "tipo", rotulo: "Tipo", tipo: "lista", obrigatorio: true, opcoes: crm.tipos }, { id: "quando", rotulo: "Data", tipo: "data", obrigatorio: true, sugestaoDias: 0 },
           { id: "texto", rotulo: "O que aconteceu", tipo: "area", obrigatorio: true }, ...acao,
           ...(acao.length ? [{ id: "proxima_acao", rotulo: "Ação seguinte", tipo: "texto" }, { id: "proxima_acao_em", rotulo: "Data da ação seguinte", tipo: "data" }] : [])],
    valores: {},
    salvar: d => (d.proxima_acao || d.proxima_acao_em) && !d.concluir_acao
      ? { ok: false, error: "marque que a atividade cumpre a próxima ação, ou deixe a ação seguinte em branco" }
      : projPost("atividade_salvar", { id: p.id, ...d }),
  });
}
function editarContato(k, cli) {   // cli = { id, depois } na tela Clientes e obras; { depois } na aba AS
  const alvo = cli?.id ? { cliente_id: cli.id } : { projeto_id: PJ.dados.projeto.id };
  abrirForm({
    titulo: k ? "Editar contato" : "Novo contato", feito: "Contato salvo.",
    defs: [{ id: "nome", rotulo: "Nome", tipo: "texto", obrigatorio: true }, { id: "cargo", rotulo: "Cargo", tipo: "texto" },
           { id: "telefone", rotulo: "Telefone", tipo: "texto" }, { id: "email", rotulo: "E-mail", tipo: "texto" },
           ...(k || cli?.id ? [] : [{ id: "so_obra", rotulo: "Contato só desta obra (não do cliente todo)", tipo: "sim" }])],
    valores: k || {},
    salvar: ({ so_obra, ...d }) => projPost("contato_salvar", { ...alvo, ...(k ? { id: k.id } : { dono: so_obra ? "obra" : "cliente" }), ...d }),
    ...(cli ? { depois: cli.depois } : {}),
  });
}

async function carregarIndicadores() {
  const box = pjEl("pj-indicadores"); box.replaceChildren(eqEl("p", "secao-info", "Carregando…"));
  const j = await projPost("crm_indicadores");
  if (!j.ok) { box.replaceChildren(eqEl("p", "env-aviso", "Erro: " + j.error)); return; }
  box.replaceChildren();
  const tab = (cab, linhas) => {
    const w = eqEl("div", "pj-tabela-wrap"), t = eqEl("table", "pj-tabela pj-ind"), h = eqEl("tr"); cab.forEach(c => h.appendChild(eqEl("th", "", c))); t.appendChild(h);
    linhas.forEach(l => { const r = eqEl("tr"); l.forEach(c => r.appendChild(eqEl("td", "", c))); t.appendChild(r); }); w.appendChild(t); return w;
  };
  const dias = v => (v == null ? "—" : v < 1 ? "menos de 1 dia" : `${Math.round(v * 10) / 10} dia(s)`.replace(".", ","));
  box.append(eqEl("h3", "pj-grupo", "Por etapa"),
    tab(["Etapa", "Propostas", "Valor", "Sem valor", "Tempo médio"], j.etapas.map(e => [e.rotulo, String(e.n), e.valor != null ? fmtBRL(e.valor) : "—", e.sem_valor ? String(e.sem_valor) : "—", dias(e.dias)])),
    eqEl("p", "secao-info", "Tempo médio: só das passagens que já terminaram, contadas a partir da v7.3.0."));
  const perd = j.perdidas.reduce((s, x) => s + x.n, 0);
  box.append(eqEl("h3", "pj-grupo", "Ganhas e perdidas"),
    eqEl("p", "", `${j.ganhas.n} com aceite do cliente${j.ganhas.valor != null ? ` (${fmtBRL(j.ganhas.valor)})` : ""} · ${perd} perdida(s)`));
  if (perd) box.appendChild(tab(["Motivo da perda", "Propostas", "Valor"], j.perdidas.map(x => [x.motivo, String(x.n), x.valor != null ? fmtBRL(x.valor) : "—"])));
  const aviso = j.avisoDias == null ? "só no dia em que vence" : `${j.avisoDias} dia(s) antes`;
  box.append(eqEl("h3", "pj-grupo", "Aviso de validade da proposta"), eqEl("p", "secao-info", `Hoje o aviso sai ${aviso}.`));
  if (j.podeConfigurar) {
    const l = eqEl("label", "campo-label", "Avisar quantos dias antes (vazio = no dia)"), i = document.createElement("input"), b = eqEl("button", "", "Salvar");
    i.id = "pj-aviso-dias"; l.htmlFor = i.id; i.inputMode = "numeric"; i.value = j.avisoDias ?? ""; b.type = "button"; b.id = "pj-btn-aviso";
    b.addEventListener("click", async () => { const r = await projPost("crm_config_salvar", { aviso_validade_dias: i.value.trim() }); pjStatus(r.ok ? "Aviso salvo." : "Erro: " + r.error); if (r.ok) carregarIndicadores(); });
    box.append(l, i, b);
  }
}

function renderRevisao() {
  const box = pjEl("pj-revisao"), lat = pjEl("pj-cenarios"); box.replaceChildren(); lat.replaceChildren();
  const { podeEditar } = PJ.dados, { rev, cen, edita } = pjCenario();
  pjEl("pj-cen-rot").hidden = !rev;
  if (!rev) {
    box.appendChild(eqEl("p", "secao-info", podeEditar ? "Comece a revisão R1 para dimensionar as máquinas." : "A Engenharia ainda não começou o dimensionamento."));
    return;
  }
  pjEl("pj-cen-rot").textContent = `Cenários da R${rev.numero}`;
  const nomeC = c => c.nome || `Cenário ${c.numero}`;
  rev.cenarios.forEach(c => lat.appendChild(pcItem(nomeC(c), c.maquinas.length === 1 ? "1 grua" : `${c.maquinas.length} gruas`, c === cen, () => { PJ.cenId = c.id; renderRevisao(); }, c.maquinas.some(m => !m.resumo?.valida))));
  if (edita) {
    const b = eqEl("button", "", "+ Cenário"); b.type = "button"; b.id = "pj-btn-cenario";
    b.addEventListener("click", async () => {
      const j = await projPost("cenario_salvar", { revisao_id: rev.id }); if (!j.ok) { pjStatus("Erro: " + j.error); return; }
      PJ.cenId = j.cenario?.id ?? j.id ?? null; abrirProjeto(PJ.dados.projeto.id, rev.id);
    });
    lat.appendChild(b);
  }
  const sec = eqEl("div", "pj-cenario");
  if (cen) {
    const topo = eqEl("div", "pj-cenario-topo"); topo.appendChild(eqEl("h4", "", `Gruas do ${nomeC(cen)}`));
    if (edita) {
      const ren = eqEl("button", "pj-link", "Renomear"); ren.type = "button";
      ren.addEventListener("click", async () => {
        const nome = prompt("Nome do cenário", cen.nome || ""); if (nome == null) return;
        const j = await projPost("cenario_salvar", { id: cen.id, nome, obs: cen.obs }); if (!j.ok) { pjStatus("Erro: " + j.error); return; }
        abrirProjeto(PJ.dados.projeto.id, rev.id);
      });
      const del = eqEl("button", "pj-link", "Excluir cenário"); del.type = "button";
      del.addEventListener("click", async () => {
        if (!confirm(`Excluir ${cen.nome || "o cenário"} e as máquinas dele?`)) return;
        const j = await projPost("cenario_salvar", { id: cen.id, excluir: true }); if (!j.ok) { pjStatus("Erro: " + j.error); return; }
        PJ.cenId = null; abrirProjeto(PJ.dados.projeto.id, rev.id);
      });
      topo.append(ren, del);
    }
    sec.appendChild(topo);
    sec.appendChild(eqEl("p", "secao-info", rev.status === "confirmada" ? `Revisão R${rev.numero} confirmada por ${rev.confirmado_por} em ${fmtDataHora(rev.confirmado_em)}.` : `Revisão R${rev.numero} em rascunho (${rev.criado_por}, ${fmtDataHora(rev.criado_em)}).`));
    if (cen.maquinas.length) { const cb = eqEl("div", "pj-maq-l pj-maq-topo"); ["Grua", "Lança", "Gancho", "Base", "Situação", ""].forEach(t => cb.appendChild(eqEl("span", "", t))); sec.appendChild(cb); }
    else sec.appendChild(eqEl("p", "secao-info", "Sem máquina."));
    cen.maquinas.forEach(m => sec.appendChild(cartaoMaquina(m, edita)));
    sec.appendChild(blocoNotas("cenario", cen, nomeC(cen)));
    if (edita) {
      const add = eqEl("button", "pj-add-maq", "+ Máquina"); add.type = "button";
      add.addEventListener("click", () => abrirMaquina(null, cen, true)); sec.appendChild(add);
    }
  }
  box.appendChild(sec);
  if (edita) {
    const ac = eqEl("div", "env-acoes");
    const conf = eqEl("button", "pj-confirmar", "Confirmar revisão e avisar o Comercial"); conf.type = "button"; conf.id = "pj-btn-confirmar";
    conf.addEventListener("click", () => confirmarRevisao(rev, false));
    // Só rascunho se apaga; depois de confirmada (enviada ao Comercial) não há este botão e o servidor recusa
    const del = eqEl("button", "pj-apagar", `Apagar a R${rev.numero}`); del.type = "button"; del.id = "pj-btn-apagar-rev";
    del.addEventListener("click", async () => {
      const n = rev.cenarios.reduce((t, x) => t + x.maquinas.length, 0);
      if (!confirm(`Apagar a revisão R${rev.numero}${n ? `, com ${n} ${n === 1 ? "máquina" : "máquinas"} e as anotações` : ""}? Não dá para desfazer.`)) return;
      del.disabled = true;
      const j = await projPost("revisao_excluir", { id: rev.id });
      if (!j.ok) { del.disabled = false; pjStatus("Erro: " + j.error); return; }
      await abrirProjeto(PJ.dados.projeto.id);
      pjStatus(`Revisão R${j.excluida} apagada.${j.volta ? " A proposta voltou à Elaboração." : ""}`);
    });
    ac.append(conf, del);
    const msg = eqEl("div"); msg.id = "pj-conf-msg"; msg.setAttribute("role", "alert");
    box.append(ac, msg);
  }
}

// Linhas do resumo da máquina (modelo, lança, altura, ancorada, base, móvel/estacionária)
function dlResumo(r) {
  const linhas = [
    ["Modelo", r.modelo || "—"], ["Lança", r.lanca_m != null ? `${String(r.lanca_m).replace(".", ",")} m` : "—"],
    ["Altura do gancho", r.gancho_m != null ? fmtGancho(r.gancho_m) : r.altura_m != null ? "sem dado para este modelo" : "informe"],
    ...(r.automontavel ? [] : [["Altura até o topo da torre", r.altura_m != null ? fmtM(r.altura_m) : "informe"]]),
    ...(r.torres ? [["Torres intermediárias", textoTorres(r.torres)]] : []),
    ["Ancorada", r.ancorada ? "Sim" : "Não"], ["Base", r.automontavel ? r.base_rotulo : r.base ? (r.base_rotulo || r.base) + (r.base_variante ? ` (${r.base_variante})` : "") : "—"],
    ["Móvel ou estacionária", r.movel == null ? (r.base ? "informe" : "—") : r.movel ? "Móvel (sobre trilho)" : "Estacionária"],
    ...(r.movel ? [["Trilho", r.trilho_m ? `${r.trilho_m} m` : "informe"]] : []),
    ["Telescopagem", r.telescopagem ? "Sim" : "Não"],
    ["GT da obra", r.gt_obra === "AS" ? "A operação define na AS" : r.gt_obra ? `${r.gt_obra}${r.gt_motivo ? " · " + r.gt_motivo : ""}` : "não escolhida"],
  ];
  const dl = eqEl("dl", "pj-resumo");
  linhas.forEach(([k, v]) => { dl.appendChild(eqEl("dt", "", k)); dl.appendChild(eqEl("dd", "", v)); });
  return dl;
}

// Limite de torres (resumo.torres, do servidor): quantidade em equivalentes ao múltiplo da tabela da grua + base + torre base
function textoTorres(t) {
  const br = v => String(v).replace(".", ",");
  if (t.situacao === "transicao") return "com transição, a tabela não vale";
  if (t.situacao === "sem_tabela") return "sem limite cadastrado";
  if (t.situacao === "incompleta") return "informe a altura útil das torres";
  const un = ` (em torres de ${br(t.multiplo_m)} m)`;
  if (t.situacao === "sem_maximo") return `${br(t.n)}${un}: informe o máximo`;
  if (t.situacao === "abaixo") return `${br(t.n)}, abaixo do mínimo de ${br(t.min)}${un}`;
  return `${br(t.n)} de ${br(t.max)}${un}: ` + (t.situacao === "ok" ? "dentro do limite"
    : "passou do limite, ancorada e telescopada" + (t.quadros ? `, ${t.quadros} ${t.quadros === 1 ? "quadro" : "quadros"}` : ""));
}

// Uma linha por grua; "Detalhes" abre resumo, projeto de engenharia, anotações e desenho
function cartaoMaquina(m, edita) {
  const r = m.resumo || {}, card = eqEl("div", "pj-maq" + (r.valida ? "" : " pj-pendente")), l = eqEl("div", "pj-maq-l");
  const nome = eqEl("span"); nome.append(eqEl("strong", "", nomeMaq(m)), eqEl("small", "", r.modelo || "sem modelo"));
  const sit = eqEl("span", "pc-sit" + (r.valida ? " ok" : ""), !r.valida ? `${r.pendencias || "Há"} pendência(s)` : r.gt_obra === "AS" ? "Completa, GT na AS" : r.gt_obra ? `Completa, ${r.gt_obra}` : "Completa");
  const ac = eqEl("span", "pj-maq-ac"), b = eqEl("button", "", edita ? "Configurar" : "Ver"); b.type = "button"; if (!edita) b.setAttribute("aria-label", "Ver configuração"); b.addEventListener("click", () => abrirMaquina(m, null, edita));
  const pr = eqEl("button", "pr-abrir", "Preço"); pr.type = "button"; pr.hidden = !PR.acesso?.pode; pr.addEventListener("click", () => abrirPreco(m)); ac.append(b, pr);
  l.append(nome, eqEl("span", "", r.lanca_m != null ? `${String(r.lanca_m).replace(".", ",")} m` : "—"), eqEl("span", "", r.gancho_m != null ? fmtGancho(r.gancho_m) : r.altura_m != null ? `torre ${fmtM(r.altura_m)}` : "informe"),
    eqEl("span", "", r.automontavel ? r.base_rotulo : r.base ? (r.base_rotulo || r.base) + (r.base_variante ? ` (${r.base_variante})` : "") : "—"), sit, ac);
  card.appendChild(l);
  if (!r.valida && r.pendencias_lista) { const ul = eqEl("ul", "pj-pend"); r.pendencias_lista.forEach(t => ul.appendChild(eqEl("li", "pj-erro", t))); card.appendChild(ul); }
  card.appendChild(blocoNotas("maquina", m, nomeMaq(m)));
  const det = eqEl("details", "pj-maq-det"), corpo = eqEl("div", "pj-desenho"); det.append(eqEl("summary", "", "Detalhes, projeto e desenho"), dlResumo(r), refProjeto(m.projeto_ref), corpo);
  det.addEventListener("toggle", async () => {
    if (!det.open || corpo.childElementCount) return;
    corpo.replaceChildren(eqEl("p", "secao-info", "Carregando o desenho…"));
    const j = await projPost("maquina_desenho", { id: m.id });
    if (j.ok) renderDesenho(corpo, j, null); else corpo.replaceChildren(eqEl("p", "env-aviso", "Desenho não carregado: " + j.error));
  });
  if (edita) {
    const x = eqEl("button", "env-perigo", "Excluir"); x.type = "button";
    x.addEventListener("click", async () => {
      if (!confirm(`Excluir ${m.nome || "a máquina"}?`)) return;
      const j = await projPost("maquina_salvar", { id: m.id, excluir: true }); if (!j.ok) { pjStatus("Erro: " + j.error); return; }
      abrirProjeto(PJ.dados.projeto.id, PJ.revId);
    });
    det.appendChild(x);
  }
  card.appendChild(det);
  return card;
}

// Anotações do cenário/máquina: interna (só nós) × ao cliente (pode ir na proposta), sempre rotuladas
function blocoNotas(alvo, x, nome) {
  const box = eqEl("div", "pj-notas"); box.dataset.alvo = `${alvo}-${x.id}`;
  [["nota_cliente", "Ao cliente", "pj-nota-cli"], ["nota_interna", "Interna, não divulgar", "pj-nota-int"]].forEach(([k, t, cls]) => {
    if (!x[k]) return;
    const n = eqEl("div", "pj-nota " + cls); n.append(eqEl("strong", "", t), eqEl("p", "", x[k])); box.appendChild(n);
  });
  if (PJ.dados.podeAnotar) {
    const b = eqEl("button", "pj-link", x.nota_interna || x.nota_cliente ? "Editar anotações" : "+ Anotação"); b.type = "button";
    b.addEventListener("click", () => {
      PJ.nota = { alvo, x };
      pjEl("pj-nota-titulo").textContent = `Anotações: ${nome}`;
      pjEl("pj-nota-cliente").value = x.nota_cliente || ""; pjEl("pj-nota-interna").value = x.nota_interna || "";
      pjEl("pj-nota-erro").hidden = true; pjEl("pj-dlg-nota").showModal();
    });
    box.appendChild(b);
  }
  return box;
}
async function salvarNotas() {
  const { alvo, x } = PJ.nota, b = pjEl("pj-nota-ok"); b.disabled = true;
  const j = await projPost("anotacao_salvar", { alvo, id: x.id, nota_cliente: pjEl("pj-nota-cliente").value, nota_interna: pjEl("pj-nota-interna").value });
  b.disabled = false;
  if (!j.ok) { const e = pjEl("pj-nota-erro"); e.textContent = "Não salva: " + j.error; e.hidden = false; return; }   // o texto fica na caixa
  Object.assign(x, { nota_interna: j.nota_interna, nota_cliente: j.nota_cliente });
  pjEl("pj-dlg-nota").close(); renderRevisao(); pjStatus("Anotação salva.");
}

// Caminho de rede ou link: link só para http(s); caminho de rede vira texto com botão Copiar
function refProjeto(ref) {
  const p = eqEl("p", "pj-ref");
  if (!ref) { p.textContent = "Projeto de engenharia: não informado"; return p; }
  p.appendChild(document.createTextNode("Projeto de engenharia: "));
  if (/^https?:\/\//i.test(ref)) { const a = eqEl("a", "", ref); a.href = ref; a.target = "_blank"; a.rel = "noopener"; p.appendChild(a); }
  else {
    p.appendChild(eqEl("code", "", ref));
    const c = eqEl("button", "pj-link", "Copiar"); c.type = "button";
    c.addEventListener("click", () => navigator.clipboard?.writeText(ref).then(() => { c.textContent = "Copiado"; }));
    p.appendChild(c);
  }
  return p;
}

async function confirmarRevisao(rev, semProjeto) {
  const j = await projPost("revisao_confirmar", { revisao_id: rev.id, confirmar_sem_projeto: semProjeto });
  if (!j.ok && j.semProjeto) {
    if (confirm(`Sem projeto de engenharia: ${j.semProjeto.join(", ")}.\n\nConfirmar a revisão assim mesmo?`)) return confirmarRevisao(rev, true);
    return;
  }
  if (!j.ok) {
    pjStatus("Revisão não confirmada.");
    // Aviso junto do botão (no celular o topo fica fora da tela), com o que falta em cada máquina
    const m = pjEl("pj-conf-msg"); m.replaceChildren(eqEl("p", "env-aviso", j.invalidas ? "Revisão não confirmada. Falta resolver:" : "Revisão não confirmada: " + j.error));
    if (j.invalidas) { const ul = eqEl("ul", "pj-pend"); j.invalidas.forEach(t => ul.appendChild(eqEl("li", "pj-erro", t))); m.appendChild(ul); }
    m.scrollIntoView({ block: "nearest" });
    return;
  }
  await abrirProjeto(PJ.dados.projeto.id, rev.id);
  pjStatus(`Revisão R${rev.numero} confirmada. O Comercial foi avisado.`);
}

// ---------- Configurador ----------
async function abrirMaquina(m, cen, edita) {
  if (!PJ.opc) { const j = await projPost("configurador_opcoes"); if (!j.ok) { pjStatus("Erro: " + j.error); return; } PJ.opc = j; }
  PJ.maq = { id: m?.id || null, cenario_id: m ? m.cenario_id : cen.id, nome: m?.nome || "", projeto_ref: m?.projeto_ref || "",
             config: JSON.parse(JSON.stringify(m?.config || {})), edita };
  PJ.cenId = PJ.maq.cenario_id; if (m) PJ.ultimaMaq = m.id;
  const c = PJ.maq.config;
  c.torres = c.torres || []; c.opcionais = c.opcionais || []; c.quadros = c.quadros || [];
  c.inicio = c.inicio || "cima";
  PJ.mod = null; PJ.calc = null; PJ.excede = false; PJ.aberto = {}; PJ.passo = c.inicio === "baixo" ? "Base e apoio" : "Grua"; PJ.vista = PJ.vista || "desenho";
  ["pj-desenho", "pj-carga", "pj-pecas", "pj-resultado", "pj-etapas", "pj-passos", "pj-conf-falta"].forEach(id => pjEl(id).replaceChildren());   // não mostrar as escolhas da máquina anterior enquanto carrega
  pjEl("pj-maq-titulo").textContent = m ? nomeMaq(m) : "Nova máquina";
  pjEl("pj-maq-sub").textContent = edita ? "" : "Somente leitura.";
  pjEl("pj-maq-nome").value = PJ.maq.nome; pjEl("pj-maq-nome").disabled = !edita;
  document.querySelectorAll('input[name="pj-inicio"]').forEach(r => { r.checked = r.value === c.inicio; r.disabled = !edita; });
  pjEl("pj-btn-salvar-maq").hidden = !edita; pjEl("pj-btn-ref").hidden = !edita;
  mostrarRefAtual(); renderTopo(); renderNumeros(null); renderVistas();
  // As outras gruas do cenário, para trocar sem voltar ao resumo
  const lista = pjEl("pj-maq-lista"), ce = pjCenario().cen; lista.replaceChildren();
  (ce?.maquinas || []).forEach(x => { const b = eqEl("button", x.id === PJ.maq.id ? "ativa" : "", nomeMaq(x)); b.type = "button"; b.setAttribute("aria-pressed", String(x.id === PJ.maq.id)); b.addEventListener("click", () => { if (x.id !== PJ.maq.id && podeSair()) abrirMaquina(x, null, edita); }); lista.appendChild(b); });
  if (edita && ce) { const b = eqEl("button", PJ.maq.id ? "" : "ativa", PJ.maq.id ? "+" : "Nova"); b.type = "button"; b.setAttribute("aria-label", "Nova máquina"); b.addEventListener("click", () => { if (PJ.maq.id && podeSair()) abrirMaquina(null, ce, true); }); lista.appendChild(b); }
  pjView("maquina");
  PJ.maq.base = pjRetrato();
  if (c.modelo) await carregarModeloPj(c.modelo);
  renderEtapas(); PJ.maq.base = pjRetrato(); recalcularPj(true);
}
// Conferência: os três números que se olham o tempo todo
function renderNumeros(r) {
  const box = pjEl("pj-maq-dica"), c = PJ.maq.config; box.replaceChildren();
  const n = (rot, v, cls = "") => { const d = eqEl("div", cls); d.append(eqEl("span", "", rot), eqEl("strong", "", v)); box.appendChild(d); }, t = r?.torres;
  n(r && r.gancho_m == null && r.altura_m != null ? "Topo da torre" : "Altura do gancho", !r ? "…" : r.gancho_m != null ? fmtGancho(r.gancho_m) : r.altura_m != null ? fmtM(r.altura_m) : "informe", "pc-grande");
  if (!pjAuto(c)) n("Torres", t?.n != null ? `${String(t.n).replace(".", ",")}${t.max != null ? ` de ${String(t.max).replace(".", ",")}` : ""}` : String((c.torres || []).reduce((s, x) => s + (Number(x.qtd) || 0), 0)), t?.situacao === "excede" ? "pc-passou" : "");
  n("Lança", c.lanca_m != null ? `${String(c.lanca_m).replace(".", ",")} m` : "—");
}
function renderVistas() {
  const box = pjEl("pj-conf-vistas"); box.replaceChildren();
  [["desenho", "Desenho"], ["carga", "Carga"], ["pecas", "Peças"], ["resumo", "Resumo"]].forEach(([id, t]) => {
    const b = eqEl("button", PJ.vista === id ? "ativa" : "", t); b.type = "button"; b.dataset.v = id; b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(PJ.vista === id));
    b.addEventListener("click", () => { PJ.vista = id; renderVistas(); carregarDesenhoPj(); }); box.appendChild(b);
  });
  document.querySelectorAll("#pj-maquina [data-vista]").forEach(e => { e.hidden = e.dataset.vista !== PJ.vista; });
}

function mostrarRefAtual() { pjEl("pj-ref-atual").replaceChildren(refProjeto(PJ.maq.projeto_ref)); }

async function carregarModeloPj(modelo) {
  const j = await projPost("configurador_opcoes", { modelo });
  PJ.mod = j.ok ? j : null;
  if (!j.ok) pjStatus("Erro: " + j.error);
}

const pjPeca = codigo => (PJ.mod?.pecas || []).find(p => p.codigo === codigo) || null;
const pjEncaixa = (sno, snu) => {
  const b = (sno || []).map(s => String(s).toUpperCase()), c = (snu || []).map(s => String(s).toUpperCase());
  return !b.length || !c.length ? null : c.some(f => b.includes(f));
};
const pjRotulo = p => `${p.codigo_exibicao || p.codigo} · ${p.descricao || ""}${p.heff_m != null ? ` (útil ${fmtM(p.heff_m)})` : ""}`;
const numLancaTxt = v => { const s = String(v ?? "").trim().replace(/m$/i, "").replace(",", "."); return s && !isNaN(Number(s)) ? Number(s) : null; };
const pjFamilias = (c, tb) => [...new Set([tb, ...c.torres.map(t => pjPeca(t.codigo))].filter(Boolean)
  .map(p => String(p.torre_tipo || "").toUpperCase()).filter(Boolean))];

// Select de peças: as que encaixam no vizinho já escolhido primeiro; as outras ficam separadas (o servidor recusa)
function selectPecas(id, pecas, valor, vizinho, lado) {
  const s = document.createElement("select"); s.id = id; s.disabled = !PJ.maq.edita;
  envOpcao(s, "", "Escolha");
  const temViz = vizinho && vizinho.length;
  const fit = p => !temViz ? null : lado === "acima" ? pjEncaixa(vizinho, p.snu) : pjEncaixa(p.sno, vizinho);
  const grupos = { true: [], null: [], false: [] };
  pecas.forEach(p => grupos[String(fit(p))].push(p));
  [["true", "Encaixam"], ["null", temViz ? "Sem dado de encaixe" : "Peças"], ["false", "Não encaixam"]].forEach(([k, t]) => {
    if (!grupos[k].length) return;
    const og = document.createElement("optgroup"); og.label = t;
    grupos[k].forEach(p => envOpcao(og, p.codigo, pjRotulo(p)));
    s.appendChild(og);
  });
  s.value = valor || "";
  return s;
}

function etapa(titulo, ...filhos) {
  const f = eqEl("fieldset", "pj-etapa"); f.dataset.passo = titulo; f.appendChild(eqEl("legend", "", titulo));
  filhos.forEach(x => x && f.appendChild(x)); return f;
}
const pjLbl = (t, el) => { const w = eqEl("label", "pj-campo"); w.append(eqEl("span", "", t), el); return w; };
function pjMudou() {
  const foco = document.activeElement?.id;
  renderEtapas();
  if (foco) pjEl(foco)?.focus({ preventScroll: true });   // tocar em + várias vezes seguidas não perde o lugar
  recalcularPj();
}
function pjCheck(id, texto, marcado, aoMudar) {
  const i = document.createElement("input"); i.type = "checkbox"; i.id = id; i.checked = !!marcado; i.disabled = !PJ.maq.edita;
  i.addEventListener("change", () => aoMudar(i.checked));
  const l = eqEl("label", "cad-check"); l.append(i, document.createTextNode(" " + texto)); return l;
}
function pjQtd(valor, minimo, rotulo, aoMudar) {
  const n = document.createElement("input"); n.type = "number"; n.min = String(minimo); n.step = "1"; n.value = valor; n.className = "pj-qtd";
  n.disabled = !PJ.maq.edita; n.setAttribute("aria-label", rotulo);
  n.addEventListener("change", () => aoMudar(Math.max(minimo, parseInt(n.value, 10) || minimo)));
  return n;
}
function pjTirar(aoTirar) { const x = eqEl("button", "pj-link", "Tirar"); x.type = "button"; x.hidden = !PJ.maq.edita; x.addEventListener("click", aoTirar); return x; }

// ---------- Torres: lista com − / + (v7.2.0) ----------
// c.torres = pilha de baixo para cima [{codigo, qtd}]. Um vão = [sno de baixo, snu de cima].
const pjVaos = (torres, snoBase, snuTopo) => Array.from({ length: torres.length + 1 }, (_, i) =>
  [i > 0 ? pjPeca(torres[i - 1].codigo)?.sno : snoBase, i < torres.length ? pjPeca(torres[i].codigo)?.snu : snuTopo]);
// A peça cabe no vão? 2 = encaixa dos dois lados; 1 = serve (um lado confirmado: o outro sem dado, ou o vão ainda está
// aberto porque os vizinhos não encaixam entre si); 0 = não serve; null = não há dado para conferir
function pjCabe(p, [sno, snu]) {
  const b = pjEncaixa(sno, p.snu), t = pjEncaixa(p.sno, snu);
  if (b === null && t === null) return null;
  if (b && t) return 2;
  return (b === false || t === false) && pjEncaixa(sno, snu) !== false ? 0 : b || t ? 1 : 0;
}
// Melhor posição para a peça; empate = ponta em que se está montando (por cima: a de baixo; por baixo: a de cima)
function pjMelhorVao(p, c, snoBase, snuTopo) {
  let melhor = { nota: null, i: c.inicio === "cima" ? 0 : c.torres.length };
  const vs = pjVaos(c.torres, snoBase, snuTopo).map((v, i) => ({ nota: pjCabe(p, v), i }));
  if (c.inicio !== "cima") vs.reverse();
  vs.forEach(v => { if (v.nota != null && (melhor.nota == null || v.nota > melhor.nota)) melhor = v; });
  return melhor;
}
function listaTorres(c, tramos, snoBase, snuTopo, ed, preferida) {
  const pref = p => String(p.torre_tipo || "").toUpperCase() === String(preferida || "-").toUpperCase();
  c.torres = c.torres.filter(t => t.codigo && t.qtd > 0);
  const box = eqEl("div", "pj-torres"), grupos = { sim: [], semDado: [], nao: [] };
  const qtdDe = cod => c.torres.reduce((n, t) => n + (t.codigo === cod ? Number(t.qtd) : 0), 0);
  // Entrada que o − e o + mexem: a mais perto da ponta em que se está montando
  const entrada = cod => c.inicio === "cima" ? c.torres.findIndex(t => t.codigo === cod) : c.torres.map(t => t.codigo).lastIndexOf(cod);
  const muda = (p, n) => {
    const i = entrada(p.codigo), d = n - qtdDe(p.codigo);
    if (!d) return;
    if (i < 0) c.torres.splice(pjMelhorVao(p, c, snoBase, snuTopo).i, 0, { codigo: p.codigo, qtd: n });
    else if (n <= 0) c.torres = c.torres.filter(t => t.codigo !== p.codigo);
    else { c.torres[i].qtd = Number(c.torres[i].qtd) + d; if (c.torres[i].qtd <= 0) c.torres.splice(i, 1); }
    pjMudou();
  };
  [...tramos].sort((a, b) => (a.torre_subclasse === "adaptador") - (b.torre_subclasse === "adaptador") || pref(b) - pref(a)
    || String(a.torre_tipo || "").localeCompare(String(b.torre_tipo || ""), "pt-BR", { numeric: true }) || (b.heff_m || 0) - (a.heff_m || 0))
    .forEach(p => {
      const n = qtdDe(p.codigo), i = entrada(p.codigo);
      if (!ed && !n) return;
      // Já na pilha: confere com os vizinhos dela; fora: procura um vão
      const v = n ? pjCabe(p, [i > 0 ? pjPeca(c.torres[i - 1].codigo)?.sno : snoBase, i < c.torres.length - 1 ? pjPeca(c.torres[i + 1].codigo)?.snu : snuTopo])
                  : pjMelhorVao(p, c, snoBase, snuTopo).nota;
      const linha = eqEl("div", "pj-tl" + (n ? " tem" : "")); linha.dataset.codigo = p.codigo;
      const txt = eqEl("div", "pj-tl-txt");
      txt.append(eqEl("strong", "", String(p.descricao || p.codigo).replace(/\s*-\s*C[ÓO]D\..*$/i, "")),
        eqEl("span", "", `${p.codigo_exibicao || p.codigo} · útil ${p.heff_m != null ? fmtM(p.heff_m) : "informe"}${pref(p) ? " · torre preferida" : ""}`));
      const unica = pjEncaixa(p.sno, p.snu) === false;   // adaptador: não encaixa nele mesmo
      const bt = (t, id, rot, off, f) => { const b = eqEl("button", "pj-tl-bt", t); b.type = "button"; b.id = `${id}-${p.codigo}`;
        b.disabled = !ed || off; b.setAttribute("aria-label", `${rot} ${p.descricao || p.codigo}`); b.addEventListener("click", f); return b; };
      const q = document.createElement("input"); q.type = "number"; q.min = "0"; q.step = "1"; q.inputMode = "numeric"; q.value = n; q.id = `pj-tq-${p.codigo}`;
      q.disabled = !ed; q.setAttribute("aria-label", `Quantidade de ${p.descricao || p.codigo}`);
      q.addEventListener("focus", () => q.select());
      q.addEventListener("change", () => { const x = Math.max(0, parseInt(q.value, 10) || 0); muda(p, unica ? Math.min(1, x) : x); q.value = qtdDe(p.codigo); });
      linha.append(txt, bt("−", "pj-tm", "Tirar uma", !n, () => muda(p, n - 1)), q, bt("+", "pj-ta", "Acrescentar uma", unica && n >= 1, () => muda(p, n + 1)));
      grupos[v == null ? "semDado" : v ? "sim" : "nao"].push({ linha, n });
    });
  const poe = (k, titulo, recolhe) => {
    const g = grupos[k]; if (!g.length) return;
    const corpo = recolhe ? document.createElement("details") : eqEl("div");
    corpo.className = "pj-tl-grupo pj-tl-" + k;
    corpo.appendChild(eqEl(recolhe ? "summary" : "p", "pj-tl-tit", `${titulo} (${g.length})`));
    g.forEach(x => corpo.appendChild(x.linha));
    if (recolhe) {
      corpo.open = !!PJ.aberto?.[k] || g.some(x => x.n);
      corpo.addEventListener("toggle", () => { PJ.aberto = { ...PJ.aberto, [k]: corpo.open }; });
    }
    box.appendChild(corpo);
  };
  if (!tramos.length) box.appendChild(eqEl("p", "secao-info", "Escolha o modelo da grua para ver as torres."));
  const semVizinho = !grupos.sim.length && !grupos.nao.length;
  if (ed && tramos.length && semVizinho) box.appendChild(eqEl("p", "secao-info", "Escolha a grua ou a torre base para separar as torres que encaixam."));
  poe("sim", "Compatíveis", false);
  poe("semDado", semVizinho ? "Torres" : "Sem dado de encaixe", !semVizinho);
  poe("nao", "Não compatíveis", true);
  if (!ed && !c.torres.length) box.appendChild(eqEl("p", "secao-info", "Nenhuma torre."));
  // Ordem de montagem: só interessa com mais de um tipo
  if (c.torres.length > 1) {
    box.appendChild(eqEl("p", "pj-tl-tit", "Ordem (de cima para baixo)"));
    const ol = eqEl("ol", "pj-ordem");
    c.torres.map((t, i) => i).reverse().forEach(i => {
      const t = c.torres[i], p = pjPeca(t.codigo), li = eqEl("li");
      li.appendChild(eqEl("span", "", `${t.qtd} × ${String(p?.descricao || t.codigo).replace(/\s*-\s*C[ÓO]D\..*$/i, "")}`));
      const troca = (d, s, rot) => { const b = eqEl("button", "pj-tl-bt", s); b.type = "button"; b.disabled = !ed || !c.torres[i + d]; b.setAttribute("aria-label", rot);
        b.addEventListener("click", () => { [c.torres[i], c.torres[i + d]] = [c.torres[i + d], c.torres[i]]; pjMudou(); }); return b; };
      if (ed) li.append(troca(1, "↑", "Subir"), troca(-1, "↓", "Descer"));
      ol.appendChild(li);
    });
    box.appendChild(ol);
  }
  return box;
}
// "10 elementos de torre · 53,97 m": torre base + torres + adaptadores + asa; a altura é a do servidor (até o topo da torre)
// A altura que se usa no dia a dia é a do gancho; sem o dado do modelo, mostra a do topo da torre dizendo que é ela.
// O dado do gancho vem da planilha, arredondada a 0,1 m: mostrar mais casas seria falsa precisão.
const fmtGancho = v => `${(Math.round(v * 10) / 10).toFixed(1).replace(".", ",")} m`;
const textoAltura = r => r.gancho_m != null ? `gancho a ${fmtGancho(r.gancho_m)}` : r.altura_m == null ? "altura: informe os dados que faltam" : `topo da torre a ${fmtM(r.altura_m)}`;
function dicaTorres(c, altura) {
  if (pjAuto(c)) return `automontável · ${altura}`;
  const n = (c.torre_base ? 1 : 0) + (c.torre_base && c.torre_base_2 ? 1 : 0) + (c.torres || []).reduce((s, t) => s + (t.codigo ? Number(t.qtd) || 0 : 0), 0) + (c.asa ? 1 : 0);
  return `${n} ${n === 1 ? "elemento" : "elementos"} de torre · ${altura}`;
}

function renderEtapas() {
  const c = PJ.maq.config, box = pjEl("pj-etapas"); box.replaceChildren();
  const pecas = PJ.mod?.pecas || [];
  const modelo = PJ.opc.modelos.find(m => m.aba === c.modelo) || {};
  const aceitas = modelo.torres_aceitas || [], auto = !!modelo.automontavel;
  document.querySelector(".pj-inicio").hidden = auto;   // sem torre por elementos não há por onde começar
  const baseNome = (PJ.mod?.bases || []).find(b => b.nome === c.base) || null;
  // Base com versões (estacionária / sobre trilho): vale a escolhida; sem escolha, só o encaixe comum às versões
  const variantes = baseNome?.variantes || [];
  const varEsc = variantes.length > 1 ? variantes.find(v => v.variante === c.base_variante) || null : null;
  const base = baseNome && varEsc ? { ...baseNome, ...varEsc } : baseNome;
  const tb1 = pjPeca(c.torre_base), tb2 = tb1 && pjPeca(c.torre_base_2), tb = tb2 || tb1;   // tb = a de cima: é nela que a torre encaixa
  const ed = PJ.maq.edita;
  const excede = PJ.calc?.resumo?.torres?.situacao === "excede";   // passou do máximo de torres: ancorada e telescopada

  // Grua: modelo e lança
  const mod = document.createElement("select"); mod.id = "pj-modelo"; mod.disabled = !ed;
  envOpcao(mod, "", "Escolha o modelo"); PJ.opc.modelos.forEach(m => envOpcao(mod, m.aba, m.aba)); mod.value = c.modelo || "";
  mod.addEventListener("change", async () => {
    ["desenho_versao", "desenho_lanca", "curva", "curva_lanca"].forEach(k => { delete c[k]; });
    c.modelo = mod.value; c.lanca_m = null; c.base = ""; c.base_variante = ""; c.lastro_t = null;
    if (c.modelo) await carregarModeloPj(c.modelo); else PJ.mod = null;
    // Grua que leva a asa: já entra a da torre preferida, se houver uma só
    const m = PJ.opc.modelos.find(x => x.aba === c.modelo) || {};
    const asas = m.asa_padrao ? (PJ.mod?.pecas || []).filter(p => p.torre_subclasse === "telescopagem" && p.torre_tipo === m.torre_preferida) : [];
    c.asa = asas.length === 1 ? asas[0].codigo : ""; PJ.calc = null;
    delete c.gancho_digitado; delete c.gt_obra; delete c.gt_motivo;   // a GT é do modelo
    pjMudou();
  });
  const lan = document.createElement("select"); lan.id = "pj-lanca"; lan.disabled = !ed || !c.modelo;
  envOpcao(lan, "", "Escolha a lança");
  (modelo.lancas || []).map(numLancaTxt).filter(x => x != null).sort((a, b) => a - b)
    .forEach(l => envOpcao(lan, l, `${String(l).replace(".", ",")} m`));
  lan.value = c.lanca_m ?? "";
  lan.addEventListener("change", () => { c.lanca_m = lan.value === "" ? null : Number(lan.value); ["desenho_lanca", "curva", "curva_lanca"].forEach(k => { delete c[k]; }); pjMudou(); });
  const grua = etapa("Grua", pjLbl("Modelo", mod), pjLbl("Lança", lan),
    auto ? eqEl("p", "secao-info", "Automontável: base e torre próprias, sem montagem por elementos.") : c.modelo ? eqEl("p", "secao-info", aceitas.length ? `Aceita torres: ${aceitas.join("; ")}` : "Famílias de torre da grua: informe") : null);

  // Telescopagem: asa (encaixa sob a grua) e gaiola (abraça a família das torres)
  const telLb = pjCheck("pj-telesc", modelo.asa_dispensada ? "Grua telescopável (gaiola)" : "Grua telescopável (asa e gaiola)", c.telescopagem, v => {
    c.telescopagem = v; if (!v) { if (!modelo.asa_padrao) c.asa = ""; c.gaiola = ""; } pjMudou();
  });
  if (excede || c.ancorada) telLb.querySelector("input").disabled = true;
  let asaSel = null, gaiSel = null;
  const comAdaptador = c.torres.some(t => pjPeca(t.codigo)?.torre_subclasse === "adaptador");
  if ((c.telescopagem || modelo.asa_padrao) && (!modelo.asa_dispensada || c.asa || comAdaptador)) {
    asaSel = selectPecas("pj-asa", pecas.filter(p => p.torre_subclasse === "telescopagem"), c.asa, aceitas, "abaixo");
    if (!c.telescopagem || modelo.asa_dispensada || comAdaptador) asaSel.options[0].text = "Sem asa";
    asaSel.addEventListener("change", () => { c.asa = asaSel.value; pjMudou(); });
  }
  if (c.telescopagem) {
    const fams = pjFamilias(c, tb);
    gaiSel = selectPecas("pj-gaiola", pecas.filter(p => p.torre_subclasse === "gaiola"), c.gaiola, fams.length ? fams : null, "acima");
    gaiSel.addEventListener("change", () => { c.gaiola = gaiSel.value; pjMudou(); });
  }
  const telescPartes = [telLb, asaSel && pjLbl("Elemento asa", asaSel), gaiSel && pjLbl("Gaiola de telescopagem", gaiSel),
    modelo.asa_padrao ? eqEl("p", "secao-info", "A configuração padrão desta grua leva a asa. Dá para tirar.")
      : modelo.asa_dispensada && c.telescopagem ? eqEl("p", "secao-info", "Esta grua não usa torre asa: a gaiola acopla na mesa de giro.") : null,
    excede ? eqEl("p", "secao-info", "Passou do máximo de torres: telescopada.") : c.ancorada ? eqEl("p", "secao-info", "Ancorada: a gaiola é obrigatória.") : null];

  // Torres e adaptadores: nos dados de baixo para cima; na tela, na ordem de montagem escolhida
  const tramos = pecas.filter(p => ["torre", "adaptador"].includes(p.torre_subclasse));
  const topoSnu = c.asa && pjPeca(c.asa) ? pjPeca(c.asa).snu : aceitas;
  // Torre base ainda não resolvida: não dá para conferir o encaixe por baixo
  const semTb = !tb && (c.sem_torre_base || base?.torre_base === "dispensada");
  const torres = etapa("Torres e adaptadores", listaTorres(c, tramos, tb ? tb.sno : semTb ? base?.sno : null, topoSnu, ed, modelo.torre_preferida));

  // Torre base
  const bases = pecas.filter(p => p.torre_subclasse === "base");
  const tbSel = c.inicio === "cima"
    ? selectPecas("pj-torre-base", bases, c.torre_base, tb2 ? tb2.snu : c.torres.length ? pjPeca(c.torres[0].codigo)?.snu : topoSnu, "abaixo")
    : selectPecas("pj-torre-base", bases, c.torre_base, base?.sno, "acima");
  // Regra do carro inferior: 500HC usa-se sem torre base; 630 EC-H exige; nos outros é escolha de quem configura
  const regraTb = base?.torre_base || null;
  if (regraTb !== "obrigatoria") tbSel.options[0].after(new Option("Sem torre base (a torre vai direto na base)", "sem"));
  if (!c.torre_base && (regraTb === "dispensada" || (c.sem_torre_base && regraTb !== "obrigatoria"))) tbSel.value = "sem";
  tbSel.addEventListener("change", () => { c.sem_torre_base = tbSel.value === "sem"; c.torre_base = c.sem_torre_base ? "" : tbSel.value; if (!c.torre_base) c.torre_base_2 = ""; pjMudou(); });
  // Duas torres base empilhadas (ex.: 140HC-S embaixo e 140HC em cima, no carro 140HC)
  let tb2Sel = null;
  if (tb1) {
    tb2Sel = selectPecas("pj-torre-base-2", bases, c.torre_base_2, tb1.sno, "acima"); tb2Sel.options[0].text = "Nenhuma";
    tb2Sel.addEventListener("change", () => { c.torre_base_2 = tb2Sel.value; pjMudou(); });
  }
  const torreBase = etapa("Torre base", tbSel, tb2Sel && pjLbl("Segunda torre base, em cima da primeira (opcional)", tb2Sel), regraTb ? eqEl("p", "secao-info", regraTb === "dispensada"
    ? "Este carro inferior se usa sem torre base." : "Este carro inferior exige torre base.") : null);

  // Base: carro inferior, chumbador ou cruciforme (Base de Dados Grua + dados de encaixe)
  const bs = document.createElement("select"); bs.id = "pj-base"; bs.disabled = !ed || !c.modelo;
  envOpcao(bs, "", c.modelo ? "Escolha a base" : "Escolha o modelo antes");
  // Encaixe com o que está em cima dela: a primeira torre base ou, sem torre base, a primeira torre. A que não encaixa não se escolhe
  const acima = tb1 || (c.sem_torre_base && c.torres.length ? pjPeca(c.torres[0].codigo) : null);
  const cabeBase = b => {
    if (!tb1 && c.sem_torre_base && b.torre_base === "obrigatoria") return "exige torre base";
    return acima && pjEncaixa(b.sno, acima.snu) === false ? "não encaixa" : "";
  };
  const gruposB = ["Encaixam", "Não encaixam"].map(t => { const g = document.createElement("optgroup"); g.label = acima || c.sem_torre_base ? t : "Bases"; return g; });
  (PJ.mod?.bases || []).forEach(b => {
    const nao = cabeBase(b), g = gruposB[nao ? 1 : 0];
    envOpcao(g, b.nome, (nao ? `${nao}: ` : "") + (b.rotulo || b.nome) + ((b.variantes || []).length > 1 ? ` (${b.variantes.map(v => v.variante).join(" ou ")})`
    : b.heff_m != null ? ` (útil ${fmtM(b.heff_m)})` : " (informe os dados)"));
    if (nao && b.nome !== c.base) g.lastElementChild.disabled = true;   // a já escolhida continua visível, com a pendência
  });
  gruposB.forEach(g => g.childElementCount && bs.appendChild(g));
  bs.value = c.base || "";
  bs.addEventListener("change", () => { c.base = bs.value; c.base_variante = ""; c.lastro_t = null; pjMudou(); });
  let versaoSel = null;
  if (variantes.length > 1) {
    versaoSel = document.createElement("select"); versaoSel.id = "pj-base-versao"; versaoSel.disabled = !ed;
    envOpcao(versaoSel, "", "Escolha a versão");
    variantes.forEach(v => envOpcao(versaoSel, v.variante, v.variante + (v.heff_m != null ? ` (útil ${fmtM(v.heff_m)})` : " (informe os dados)")));
    versaoSel.value = varEsc ? varEsc.variante : "";
    versaoSel.addEventListener("change", () => { c.base_variante = versaoSel.value; pjMudou(); });
  }
  const lastros = (PJ.mod?.lastros || []).filter(l => !l.base || eqNorm(l.base) === eqNorm(c.base));
  let lastroSel = null;
  if (c.base && lastros.length) {
    lastroSel = document.createElement("select"); lastroSel.id = "pj-lastro"; lastroSel.disabled = !ed;
    envOpcao(lastroSel, "", "Sem lastro");
    [...new Set(lastros.map(l => l.lastro_t))].sort((a, b) => a - b).forEach(t => envOpcao(lastroSel, t, `${String(t).replace(".", ",")} t`));
    lastroSel.value = c.lastro_t ?? "";
    lastroSel.addEventListener("change", () => { c.lastro_t = lastroSel.value === "" ? null : Number(lastroSel.value); pjMudou(); });
  }
  let trilho = null;
  if (base?.movel) {
    const tr = document.createElement("input"); tr.type = "number"; tr.min = "0"; tr.step = "1"; tr.id = "pj-trilho"; tr.disabled = !ed; tr.value = c.trilho_m ?? "";
    tr.addEventListener("change", () => { c.trilho_m = tr.value === "" ? null : Number(tr.value); renderPassos(); recalcularPj(); }); trilho = pjLbl("Metros de trilho", tr);
  }
  const baseEt = etapa("Base e apoio", pjLbl("Carro inferior, chumbador ou cruciforme", bs), versaoSel && pjLbl("Versão", versaoSel), trilho, lastroSel && pjLbl("Lastro", lastroSel),
    base && cabeBase(base) ? eqEl("p", "env-aviso", `Esta base ${cabeBase(base)}${cabeBase(base) === "não encaixa" ? " na peça de cima" : ""}: troque a base ou a torre base.`) : null,
    base ? eqEl("p", "secao-info", variantes.length > 1 && !varEsc ? "Escolha a versão: estacionária ou sobre trilho (a altura útil muda)"
      : base.movel == null ? "Móvel ou estacionária: informe" : base.movel ? "Móvel (sobre trilho)" : "Estacionária") : null);

  // Opcionais: ancoragem (quadros pela família da torre) e peças avulsas (rádio, trilhos, vigas…)
  const ancLb = pjCheck("pj-ancorada", "Ancorada", c.ancorada, v => { c.ancorada = v; if (!v) c.quadros = []; pjMudou(); });
  if (excede) ancLb.querySelector("input").disabled = true;
  const fams = pjFamilias(c, tb);
  const quadrosBox = eqEl("div", "pj-opcionais");
  if (c.ancorada) {
    const qs = quadrosPj(fams);
    if (!qs.length) quadrosBox.appendChild(eqEl("p", "secao-info", fams.length ? `Nenhum quadro de ancoragem cadastrado para ${fams.join("; ")}.` : "Escolha as torres para ver os quadros."));
    qs.forEach(q => {
      const it = c.quadros.find(x => x.id === q.id);
      const l = eqEl("div", "pj-torre");
      const txt = eqEl("div", "pj-tl-txt"), base = q.pecas.filter(k => !k.opcional), ref = q.pecas.filter(k => k.opcional), n = it?.qtd || 0;
      const lista = ks => ks.map(k => `${k.qtd ?? "?"} × ${k.nome}${k.codigo_c ? ` ${k.codigo_c}` : " (informe o código)"}`).join(" + ");
      txt.append(eqEl("strong", "", `Quadro completo ${q.classe}`), eqEl("span", "", base.length ? `Cada quadro: ${lista(base)}` : "Informe as peças em Cadastros → Quadros de ancoragem"));
      const muda = v => { c.quadros = c.quadros.filter(x => x.id !== q.id); if (v) c.quadros.push({ id: q.id, classe: q.classe, qtd: v, ...(it?.reforco ? { reforco: true } : {}) }); pjMudou(); };
      l.append(txt, pjQtd(n, 0, `Quadros ${q.classe}`, muda));
      if (n && ref.length) txt.appendChild(pjCheck(`pj-reforco-${q.id}`, `Com reforços (opcional): ${lista(ref)} por quadro`, it.reforco, v => { it.reforco = v; pjMudou(); }));
      quadrosBox.appendChild(l);
    });
  }
  if (c.ancorada && ed) {   // lembrete: vigas/tirantes e sapatas não são obrigatórios, mas costumam faltar
    const add = (id, rotulo, ls) => {
      const s = document.createElement("select"); s.id = id; envOpcao(s, "", ls.length ? "Acrescentar…" : "Nenhuma no cadastro: use a busca abaixo"); ls.forEach(p => envOpcao(s, p.codigo, p.descricao)); s.disabled = !ls.length;
      s.addEventListener("change", () => {
        const p = ls.find(x => x.codigo === s.value), ja = c.opcionais.find(o => o.codigo === s.value); if (!p) return;
        if (ja) ja.qtd++; else c.opcionais.push({ codigo: p.codigo, codigoExib: p.codigo_exibicao, descricao: p.descricao, qtd: 1 }); pjMudou();
      });
      return pjLbl(rotulo, s);
    };
    const an = PJ.mod?.ancoragem || [];
    quadrosBox.append(add("pj-anc-viga", "Vigas ou tirantes (opcional)", an.filter(p => !p.sapata)), add("pj-anc-sapata", "Sapatas (opcional)", an.filter(p => p.sapata)));
  }
  const opcBox = eqEl("div", "pj-opcionais");
  c.opcionais.forEach((o, i) => {
    const l = eqEl("div", "pj-torre");
    l.append(eqEl("span", "", `${o.codigoExib || o.codigo} · ${o.descricao || ""}`),
      pjQtd(o.qtd, 1, "Quantidade", v => { o.qtd = v; recalcularPj(); }), pjTirar(() => { c.opcionais.splice(i, 1); pjMudou(); }));
    opcBox.appendChild(l);
  });
  let busca = null;
  if (ed) {
    busca = eqEl("div", "pj-busca");
    const inp = document.createElement("input"); inp.type = "search"; inp.id = "pj-opc-busca";
    inp.placeholder = "Buscar peça (rádio, trilho, viga…) por código ou descrição";
    const res = eqEl("div", "cad-sugestoes");
    let t = null;
    inp.addEventListener("input", () => {
      clearTimeout(t);
      t = setTimeout(async () => {
        res.replaceChildren(); if (inp.value.trim().length < 2) return;
        const j = await projPost("peca_buscar", { busca: inp.value, familias: pjFamilias(c, tb) });
        (j.pecas || []).forEach(p => {
          const b = eqEl("button", "cad-sugestao", `${p.codigo_exibicao || p.codigo} · ${p.descricao || ""}${p.motivo ? ` — ${p.motivo}` : ""}`); b.type = "button"; b.disabled = !!p.motivo;
          b.addEventListener("click", () => { c.opcionais.push({ codigo: p.codigo, codigoExib: p.codigo_exibicao, descricao: p.descricao, qtd: 1 }); pjMudou(); });
          res.appendChild(b);
        });
        if (j.ok && !j.pecas.length) res.appendChild(eqEl("div", "env-sub", "Nenhuma peça."));
      }, 350);
    });
    busca.append(inp, res);
  }
  const ancora = etapa("Ancoragem e telescopagem", excede ? eqEl("p", "env-aviso", "Passou do máximo de torres: ancorada e telescopada, marcadas pelo app.") : null, ancLb, quadrosBox, ...telescPartes);
  const opcionais = etapa("Opcionais", eqEl("p", "secao-info", "Rádio, trilho, viga e outras peças que não vêm com a grua."), opcBox, busca);
  // GT da obra: a Engenharia escolhe e diz o motivo, ou deixa para a operação definir na AS
  const gt = document.createElement("select"), mot = document.createElement("input"); gt.id = "pj-gt"; gt.disabled = mot.disabled = !ed || !c.modelo; envOpcao(gt, "", "Escolha"); envOpcao(gt, "AS", "A operação define na AS");
  (PJ.mod?.gts || []).forEach(g => envOpcao(gt, g.gt, g.gt + (g.situacao ? ` (${(SITUACOES_GRUA.find(x => x[0] === g.situacao) || [0, g.situacao])[1].toLowerCase()})` : "")));
  if (c.gt_obra && ![...gt.options].some(o => o.value === c.gt_obra)) envOpcao(gt, c.gt_obra, `${c.gt_obra} (não é deste modelo ou não está disponível)`);
  gt.value = c.gt_obra || ""; gt.addEventListener("change", () => { c.gt_obra = gt.value; if (!gt.value || gt.value === "AS") c.gt_motivo = ""; pjMudou(); });
  mot.id = "pj-gt-motivo"; mot.value = c.gt_motivo || ""; mot.placeholder = "Por que esta grua"; mot.addEventListener("change", () => { c.gt_motivo = mot.value.trim(); renderPassos(); recalcularPj(); });
  const gtEt = etapa("GT da obra", eqEl("p", "secao-info", "A Engenharia escolhe a grua e diz o motivo, ou deixa para a operação definir na AS."), pjLbl("GT", gt), c.gt_obra && c.gt_obra !== "AS" ? pjLbl("Motivo", mot) : null);

  let alturaAuto = null;
  if (auto) {   // a altura sai do catálogo: não há de onde calcular
    const h = document.createElement("input"); h.type = "number"; h.min = "0"; h.step = "0.1"; h.id = "pj-gancho"; h.disabled = !ed; h.value = c.gancho_digitado ?? "";
    h.addEventListener("change", () => { c.gancho_digitado = h.value === "" ? null : Number(h.value); renderPassos(); recalcularPj(); });
    alturaAuto = etapa("Altura", pjLbl("Altura do gancho, em metros (catálogo da grua)", h));
  }
  const etapas = auto ? [grua, alturaAuto, opcionais, gtEt] : c.inicio === "cima" ? [grua, torres, torreBase, baseEt, ancora, opcionais, gtEt] : [baseEt, torreBase, torres, ancora, grua, opcionais, gtEt];
  etapas.forEach(e => box.appendChild(e));
  renderPassos();
}

const pjAuto = c => !!(PJ.opc?.modelos || []).find(m => m.aba === c.modelo)?.automontavel;
function configLimpa() {
  const c = PJ.maq.config;
  if (pjAuto(c)) return { modelo: c.modelo, lanca_m: c.lanca_m ?? null, gancho_digitado: c.gancho_digitado ?? null, inicio: c.inicio, gt_obra: c.gt_obra || "", gt_motivo: c.gt_motivo || "", opcionais: c.opcionais.filter(o => o.codigo && o.qtd > 0) };
  return { ...c, torres: c.torres.filter(t => t.codigo), opcionais: c.opcionais.filter(o => o.codigo && o.qtd > 0), quadros: c.quadros.filter(q => q.qtd > 0) };
}

// Passou do máximo de torres: marca ancorada e telescopada. Voltou ao limite: desmarca só o que o app marcou (c.auto) e
// a telescopagem só se nada foi escolhido nela. Devolve true quando precisa calcular de novo.
function aplicarLimitePj(j) {
  const c = PJ.maq.config, ex = j.resumo.torres?.situacao === "excede", era = PJ.excede, a = { ...(c.auto || {}) }, antes = JSON.stringify(c);
  PJ.excede = ex;
  if (!PJ.maq.edita) return false;
  const modelo = PJ.opc.modelos.find(m => m.aba === c.modelo) || {};
  if (ex && !c.ancorada) { c.ancorada = true; a.ancorada = true; }
  if (!ex && a.ancorada) { c.ancorada = false; c.quadros = []; delete a.ancorada; }
  // Ancorada leva gaiola: telescopável junto; deixou de ser, desmarca se foi o app que marcou e nada foi escolhido à mão
  if (c.ancorada && !c.telescopagem) { c.telescopagem = true; a.telescopagem = true; }
  else if (!c.ancorada && a.telescopagem) {
    if ((!c.gaiola || c.gaiola === a.gaiola) && (!c.asa || modelo.asa_padrao || c.asa === a.asa)) { c.telescopagem = false; c.gaiola = ""; if (!modelo.asa_padrao) c.asa = ""; }
    delete a.telescopagem;
  }
  if (!c.telescopagem) { delete a.gaiola; delete a.asa; }
  const fams = pjFamilias(c, pjPeca(c.torre_base)), pecas = PJ.mod?.pecas || [], serve = p => (p.sno || []).some(f => fams.includes(String(f).toUpperCase()));
  if (c.telescopagem && fams.length) {
    // Gaiola: a que abraça a família das torres; mais de uma (63LC e 85LC), a que tem a família no nome
    let g = pecas.filter(p => p.torre_subclasse === "gaiola" && serve(p));
    if (g.length > 1) { const n = g.filter(p => fams.some(f => String(p.descricao).toUpperCase().includes(f))); if (n.length) g = n; }
    if (!c.gaiola && g.length === 1) { c.gaiola = g[0].codigo; a.gaiola = c.gaiola; }
    const asas = pecas.filter(p => p.torre_subclasse === "telescopagem" && fams.includes(String(p.torre_tipo || "").toUpperCase()));
    if (!c.asa && !modelo.asa_dispensada && asas.length === 1 && !c.torres.some(t => pjPeca(t.codigo)?.torre_subclasse === "adaptador")) { c.asa = asas[0].codigo; a.asa = c.asa; }
  }
  if (c.ancorada) {
    const precisa = j.resumo.torres?.quadros || 1, auto = c.quadros.find(q => q.auto);
    if (auto) auto.qtd = precisa;
    else if (!c.quadros.some(q => q.qtd > 0)) {
      const q = quadrosPj(fams)[0];
      if (q && fams.length) c.quadros = [{ id: q.id, classe: q.classe, qtd: precisa, auto: true }];
    }
  }
  if (Object.keys(a).length) c.auto = a; else delete c.auto;
  const mudou = JSON.stringify(c) !== antes;
  if (mudou || ex !== era) {
    const foco = document.activeElement?.id;
    renderEtapas();
    if (foco) pjEl(foco)?.focus({ preventScroll: true });
  }
  return mudou;
}
// Quadros que servem às famílias das torres; o da própria torre (não o da torre base) primeiro
function quadrosPj(fams) {
  const topo = String(pjPeca(PJ.maq.config.torres.at(-1)?.codigo)?.torre_tipo || "").toUpperCase(), tem = (q, f) => (q.torres || []).some(t => String(t).toUpperCase() === f);
  return (PJ.mod?.quadros || []).filter(q => !fams.length || fams.some(f => tem(q, f))).sort((a, b) => tem(b, topo) - tem(a, topo));
}

function recalcularPj(agora) {
  clearTimeout(PJ.timer);
  PJ.timer = setTimeout(async () => {
    const seq = ++PJ.seq, falta = pjEl("pj-conf-falta");
    const j = await projPost("configurador_calcular", { config: configLimpa() });
    if (seq !== PJ.seq) return;   // houve outra mudança no meio
    if (!j.ok) { falta.replaceChildren(eqEl("p", "env-aviso", "Erro: " + j.error)); renderNumeros(null); return; }
    PJ.calc = j;
    if (aplicarLimitePj(j)) { recalcularPj(true); return; }
    let est = null;
    if (j.pecas.length) { const e = await romPost("estoque_codigos", { codigos: j.pecas.map(p => p.codigo) }); if (e.ok) est = e; }
    if (seq !== PJ.seq) return;
    renderResultadoPj(j, est); renderPassos();
    PJ.desVelho = true; carregarDesenhoPj();
  }, agora ? 0 : 400);
}

function renderResultadoPj(j, est) {
  const v = j.validacao, lim = j.resumo.torres, falta = pjEl("pj-conf-falta"), box = pjEl("pj-resultado"), pc = pjEl("pj-pecas"); falta.replaceChildren(); box.replaceChildren(); pc.replaceChildren();
  renderNumeros(j.resumo);
  if (["ok", "excede"].includes(lim?.situacao)) falta.appendChild(eqEl("p", lim.situacao === "ok" ? "secao-info" : "env-aviso", `Torres: ${textoTorres(lim)}.`));
  if (v.valida) falta.appendChild(eqEl("p", "pj-ok", j.resumo.automontavel ? "Configuração completa." : "Configuração completa: todas as peças encaixam."));
  else {
    const d = eqEl("div", "pc-aviso-falta"); d.appendChild(eqEl("strong", "", "Falta para confirmar")); const ul = eqEl("ul", "pj-pend");
    v.erros.forEach(e => ul.appendChild(eqEl("li", "pj-erro", e))); v.informe.forEach(e => ul.appendChild(eqEl("li", "pj-informe", e))); d.appendChild(ul); falta.appendChild(d);
  }
  box.appendChild(dlResumo(j.resumo));
  if (!j.resumo.automontavel) box.appendChild(eqEl("p", "secao-info", "Altura até o topo da torre = soma das alturas úteis (CAD-Planer). Altura do gancho = topo + a medida do modelo até o gancho, tirada do catálogo ou das planilhas (±0,1 m)."));
  if (j.pilha.length) {
    box.appendChild(eqEl("h4", "", "Pilha (de cima para baixo)"));
    const ol = eqEl("ol", "pj-pilha");
    let z = 0;
    const inicios = j.pilha.map(e => { const ini = z; z = e.heff_m == null || z == null ? null : z + e.heff_m * e.qtd; return ini; });
    j.pilha.map((e, i) => [e, inicios[i]]).reverse().forEach(([e, ini]) => {
      ol.appendChild(eqEl("li", "", `${e.qtd > 1 ? e.qtd + " × " : ""}${e.rotulo || e.papel}` +
        (e.heff_m != null ? ` · útil ${fmtM(e.heff_m)}` : " · altura útil: informe") + (ini != null ? ` · começa a ${fmtM(ini)}` : "")));
    });
    box.appendChild(ol);
  }
  pc.appendChild(eqEl("p", "secao-info", `Lista de peças (${j.pecas.length})`));
  if (est?.semSaldo) pc.appendChild(eqEl("p", "env-aviso", "Estoque sem saldo lançado: a coluna Disponível fica vazia até a carga inicial do livro."));
  if (j.avisos.length) { const ul = eqEl("ul", "pj-pend"); j.avisos.forEach(a => ul.appendChild(eqEl("li", "pj-informe", a))); pc.appendChild(ul); }
  const tab = eqEl("table", "pj-tabela"); tab.id = "pj-lista-pecas";
  const th = eqEl("tr"); ["Código", "Descrição", "Origem", "Qtd", "Disponível"].forEach(t => th.appendChild(eqEl("th", "", t)));
  tab.appendChild(th);
  j.pecas.forEach(p => {
    const tr = eqEl("tr"), s = est && !est.semSaldo ? est.status[p.codigo] : null, disp = s ? s.disponivel : null;
    tr.append(eqEl("td", "", p.codigoExib), eqEl("td", "", p.descricao), eqEl("td", "", p.origens.join(", ")), eqEl("td", "", String(p.qtd)),
              eqEl("td", disp != null && disp < p.qtd ? "pj-falta" : "", disp == null ? "—" : String(disp)));
    tab.appendChild(tr);
  });
  const wrap = eqEl("div", "pj-tabela-wrap"); wrap.appendChild(tab); pc.appendChild(wrap);
  // Avisos do servidor que não são de peça nem pendência também contam na conferência
  if (j.avisos.length && PJ.vista !== "pecas") falta.appendChild(eqEl("p", "secao-info", `${j.avisos.length} aviso(s) na aba Peças.`));
}
// Passos: cada etapa montada em renderEtapas vira um botão; só a escolhida fica à vista
function subPasso(t) {
  const c = PJ.maq.config, peca = k => pjPeca(k), cod = k => peca(k)?.descricao?.split(" - ")[0] || peca(k)?.codigo_exibicao || k, tc = (c.torres || []).reduce((s, x) => s + (Number(x.qtd) || 0), 0), exc = PJ.calc?.resumo?.torres?.situacao === "excede";
  if (t === "Grua") return c.modelo ? [`${c.modelo}${c.lanca_m != null ? `, ${String(c.lanca_m).replace(".", ",")} m` : ", escolha a lança"}`, c.lanca_m == null] : ["Escolha o modelo", true];
  if (t === "Altura") return c.gancho_digitado ? [`Gancho a ${fmtGancho(c.gancho_digitado)}`] : ["Informe a altura", true];
  if (t === "Torres e adaptadores") return [tc ? `${tc} ${tc === 1 ? "elemento" : "elementos"}${exc ? ", passou do limite" : ""}` : "Nenhuma ainda", exc];
  if (t === "Torre base") return c.torre_base ? [cod(c.torre_base)] : c.sem_torre_base ? ["Sem torre base"] : ["Escolha", !!c.modelo && !(PJ.mod?.bases || []).find(b => b.nome === c.base && b.torre_base === "dispensada")];
  if (t === "Base e apoio") { const b = (PJ.mod?.bases || []).find(x => x.nome === c.base); return b ? [(b.rotulo || b.nome) + (c.base_variante ? `, ${c.base_variante}` : "") + (c.trilho_m ? `, ${c.trilho_m} m de trilho` : "")] : ["Escolha", !!c.modelo]; }
  if (t === "Ancoragem e telescopagem") return [c.ancorada ? "Ancorada e telescopada" : c.telescopagem ? "Telescopável" : "Não precisa"];
  if (t === "Opcionais") return [c.opcionais.length ? `${c.opcionais.length} item(ns)` : "Nenhum"];
  if (t === "GT da obra") return c.gt_obra === "AS" ? ["A operação define na AS"] : c.gt_obra ? [`${c.gt_obra}${c.gt_motivo ? "" : ", falta o motivo"}`, !c.gt_motivo] : ["Falta escolher", !!c.modelo];
  return [""];
}
function renderPassos() {
  const nav = pjEl("pj-passos"), ets = [...document.querySelectorAll("#pj-etapas > .pj-etapa")], nomes = ets.map(e => e.dataset.passo);
  if (!nomes.includes(PJ.passo)) PJ.passo = nomes[0];
  nav.replaceChildren();
  ets.forEach(e => {
    const t = e.dataset.passo, [sub, falta] = subPasso(t), b = pcItem(t, sub, t === PJ.passo, () => { PJ.passo = t; renderPassos(); }, falta); b.dataset.passo = t; nav.appendChild(b);
    e.hidden = t !== PJ.passo;
  });
  const i = nomes.indexOf(PJ.passo); pjEl("pj-passo-ant").disabled = i <= 0; pjEl("pj-passo-prox").disabled = i >= nomes.length - 1;
}
function andarPasso(d) {
  const nomes = [...document.querySelectorAll("#pj-etapas > .pj-etapa")].map(e => e.dataset.passo), n = nomes[nomes.indexOf(PJ.passo) + d];
  if (n) { PJ.passo = n; renderPassos(); }
}

// ---------- Desenho da grua e gráfico de carga (maquina_desenho; o SVG vem pronto do servidor) ----------
// Entra como imagem de documento SVG lido à parte: só <svg>, sem script nem manipulador de evento
function svgSeguro(texto) {
  const d = new DOMParser().parseFromString(texto, "image/svg+xml"), s = d.documentElement;
  if (s.nodeName !== "svg" || d.querySelector("script, foreignObject, parsererror")) return null;
  [s, ...s.querySelectorAll("*")].forEach(e => [...e.attributes].forEach(a => { if (/^on/i.test(a.name) || (/href$/i.test(a.name) && !a.value.startsWith("#"))) e.removeAttribute(a.name); }));
  return document.importNode(s, true);
}
// c = configuração em edição (com as escolhas); null = só leitura (cartão da máquina)
function renderDesenho(box, j, c, carga) {
  box.replaceChildren(); carga?.replaceChildren();
  const escolha = (id, rotulo, opcoes, valor, campo, num) => {
    const s = document.createElement("select"); s.id = id; envOpcao(s, "", "Escolha"); opcoes.forEach(o => envOpcao(s, o.v, o.t)); s.value = valor ?? "";
    s.addEventListener("change", () => { c[campo] = s.value === "" ? null : num ? Number(s.value) : s.value; PJ.desVelho = true; carregarDesenhoPj(); });
    box.appendChild(pjLbl(rotulo, s));
  };
  const m = v => `${String(v).replace(".", ",")} m`, falta = l => l.length && box.appendChild(eqEl("p", "env-aviso", (c ? "" : "Pela Engenharia: ") + l.join("; ") + "."));
  const { desenho: d, grafico: g } = j;
  if (!carga) box.appendChild(eqEl("h4", "", "Desenho"));
  if (c && d.versoes.length) escolha("pj-des-versao", "Versão da grua no desenho", d.versoes.map(v => ({ v, t: v })), c.desenho_versao, "desenho_versao");
  if (c && d.lancas.length) escolha("pj-des-lanca", "Lança do desenho", d.lancas.map(v => ({ v, t: m(v) })), c.desenho_lanca, "desenho_lanca", true);
  falta(d.falta);
  if (d.svg) {
    const s = svgSeguro(d.svg), q = eqEl("div", "pj-svg"); if (s) q.appendChild(s); box.appendChild(q);
    const ab = eqEl("button", "pj-link", "Ampliar o desenho"); ab.type = "button";
    ab.addEventListener("click", () => { ab.textContent = q.classList.toggle("ampliado") ? "Reduzir o desenho" : "Ampliar o desenho"; }); box.appendChild(ab);
    if (d.sem.length) box.appendChild(eqEl("p", "secao-info", `Sem desenho no catálogo (caixa tracejada, na altura certa): ${d.sem.join("; ")}.`));
  }
  if (carga) box = carga; else box.appendChild(eqEl("h4", "", "Gráfico de carga"));
  if (c && g.lancas.length) escolha("pj-curva-lanca", "Comprimento da curva", g.lancas.map(v => ({ v, t: m(v) })), c.curva_lanca, "curva_lanca", true);
  if (c && g.curvas.length) escolha("pj-curva", "Curva de carga", g.curvas.map(k => ({ v: k.id, t: k.rotulo })), c.curva, "curva", true);
  falta(g.falta);
  if (g.svg) {
    const s = svgSeguro(g.svg), q = eqEl("div", "pj-graf"), leitura = eqEl("p", "pj-graf-leitura", g.rotulo);
    box.append(leitura, q); if (!s) return; q.appendChild(s);
    // Passar o dedo ou o mouse: carga no raio, só nos pontos que existem na curva
    const { e, larg, rx, W } = g.escala, NS = "http://www.w3.org/2000/svg", mira = document.createElementNS(NS, "line");
    mira.setAttribute("stroke", "#7b8aa5"); mira.setAttribute("stroke-dasharray", "4 3"); mira.setAttribute("y1", "34"); mira.setAttribute("y2", "296"); mira.style.display = "none"; s.appendChild(mira);
    const fmtKg = v => v.toLocaleString("pt-BR");
    s.addEventListener("pointermove", ev => {
      const r = s.getBoundingClientRect(), raio = ((ev.clientX - r.left) * W / r.width - e) / larg * rx;
      const p = g.pontos.reduce((a, b) => Math.abs(b[0] - raio) < Math.abs(a[0] - raio) ? b : a);
      mira.setAttribute("x1", e + larg * p[0] / rx); mira.setAttribute("x2", e + larg * p[0] / rx); mira.style.display = "";
      leitura.textContent = `${m(p[0])}: ${fmtKg(p[1])} kg`;
    });
    s.addEventListener("pointerleave", () => { mira.style.display = "none"; leitura.textContent = g.rotulo; });
    const t = eqEl("table", "pj-tabela pj-carga"), l1 = eqEl("tr"); ["Raio", "Carga"].forEach(x => l1.appendChild(eqEl("th", "", x))); t.appendChild(l1);
    g.tabela.forEach(x => { const tr = eqEl("tr"); tr.append(eqEl("td", "", m(x.raio_m)), eqEl("td", "", `${fmtKg(x.carga_kg)} kg`)); t.appendChild(tr); });
    box.append(t, eqEl("p", "secao-info", "Curva do fabricante para a configuração padrão. Não substitui a verificação da Engenharia para a obra."));
  }
}
async function carregarDesenhoPj() {
  const box = pjEl("pj-desenho"), carga = pjEl("pj-carga"); if (!box || !PJ.maq || !["desenho", "carga"].includes(PJ.vista) || (!PJ.desVelho && box.childElementCount)) return;
  const seq = PJ.seqDes = (PJ.seqDes || 0) + 1; PJ.desVelho = false;
  if (!box.childElementCount) [box, carga].forEach(b => b.replaceChildren(eqEl("p", "secao-info", "Carregando o desenho…")));
  const j = await projPost("maquina_desenho", { config: configLimpa() });
  if (seq !== PJ.seqDes) return;
  if (!j.ok) { [box, carga].forEach(b => b.replaceChildren(eqEl("p", "eq-aviso", "Desenho não carregado: " + j.error))); return; }
  const foco = document.activeElement?.id;
  renderDesenho(box, j, PJ.maq.edita ? PJ.maq.config : null, carga);
  if (foco && /^pj-(des|curva)/.test(foco)) pjEl(foco)?.focus({ preventScroll: true });
}

async function salvarMaquinaPj() {
  const m = PJ.maq;
  const j = await projPost("maquina_salvar", { id: m.id, cenario_id: m.cenario_id, nome: pjEl("pj-maq-nome").value, config: configLimpa(), projeto_ref: m.projeto_ref });
  if (!j.ok) { pjStatus("Não salva: " + j.error); return; }
  await abrirProjeto(PJ.dados.projeto.id, PJ.revId);
  pjStatus(`${j.maquina.nome} salva${j.resumo.valida ? "" : " com pendências"}.`);
}

// ---------- Clientes e obras na tela de PC (v7.12.0) ----------
// O formulário é o mesmo de Cadastros (CNPJ, CNO, pedido à Engenharia): ele é emprestado para cá e volta quando a tela Cadastros abre
const CLI = { sel: null, emprestados: null, seq: 0 };
function devolverCadastro() {
  if (!CLI.emprestados) return;
  CLI.emprestados.forEach(([no, lugar]) => lugar.replaceWith(no)); CLI.emprestados = null; CAD.aoCarregar = null;
}
async function abrirClientesPc(id) {
  pjView("clientes"); pjStatus("Carregando…");
  if (!CLI.emprestados) {
    CLI.emprestados = ["cad-status", "cad-form"].map(k => { const no = pjEl(k), lugar = document.createComment(k); no.replaceWith(lugar); pjEl("pj-cli-form").appendChild(no); return [no, lugar]; });
    pjEl("cad-form").hidden = true;
  }
  pjEl("cad-status").textContent = "";
  CAD.aoCarregar = () => { const l = CAD.linhas.find(x => x.id === CLI.sel); if (l) editarCadastro(l); renderClientesPc(); };
  if (id) CLI.sel = id;
  pjEl("cad-tabela").value = "clientes"; pjEl("cad-busca").value = "";
  if (!PJ.lista) { const j = await projPost("projetos_listar"); if (j.ok) PJ.lista = j; }
  await carregarCadastro(); pcBarra(); pjStatus("");
  pjEl("pj-cli-novo").hidden = !CAD.podeEditar;
  if (!CLI.sel) { const c = (CAD.linhas || []).filter(l => l.tipo !== "obra").sort((a, b) => a.nome.localeCompare(b.nome))[0]; if (c) { CLI.sel = c.id; editarCadastro(c); renderClientesPc(); } }
}
function renderClientesPc() {
  if (PJ.view !== "clientes") return;
  const box = pjEl("pj-cli-lista"), q = eqNorm(pjEl("pj-cli-busca").value), todos = CAD.linhas || [], obrasDe = c => todos.filter(o => o.tipo === "obra" && String(o.pai_id) === String(c.id));
  const sel = todos.find(l => l.id === CLI.sel), cli = sel?.tipo === "obra" ? todos.find(c => String(c.id) === String(sel.pai_id)) : sel; box.replaceChildren();
  const abre = l => { CLI.sel = l.id; pjEl("cad-status").textContent = ""; editarCadastro(l); renderClientesPc(); window.scrollTo(0, 0); };
  todos.filter(l => l.tipo !== "obra").sort((a, b) => a.nome.localeCompare(b.nome)).forEach(c => {
    const obras = obrasDe(c); if (q && !eqNorm([c.nome, c.razao_social, c.nome_fantasia, c.cnpj, fmtCnpj(c.cnpj || ""), ...obras.map(o => o.nome)].join(" ")).includes(q)) return;
    box.appendChild(pcItem(c.nome + (c.ativo === false ? " (inativo)" : ""), obras.length === 1 ? "1 obra" : `${obras.length} obras`, c.id === CLI.sel, () => abre(c)));
    if (c.id === cli?.id || q) obras.sort((a, b) => a.nome.localeCompare(b.nome)).forEach(o => { const b = pcItem(o.nome + (o.ativo === false ? " (inativa)" : ""), "", o.id === CLI.sel, () => abre(o)); b.classList.add("pc-obra"); box.appendChild(b); });
  });
  if (!box.childElementCount) box.appendChild(eqEl("p", "secao-info", "Nenhum cliente encontrado."));
  // Propostas e contatos do cliente escolhido
  const props = pjEl("pj-cli-props"), kbox = pjEl("pj-cli-contatos"), seq = ++CLI.seq; props.replaceChildren(); kbox.replaceChildren(); props.hidden = !cli; kbox.hidden = true;
  if (!cli) return;
  const ids = new Set([cli.id, ...obrasDe(cli).map(o => o.id)].map(Number)), lista = (PJ.lista?.projetos || []).filter(p => ids.has(Number(p.obra_id)));
  props.appendChild(eqEl("h4", "", `Propostas (${lista.length})`));
  if (!lista.length) props.appendChild(eqEl("p", "secao-info", "Nenhuma proposta deste cliente."));
  lista.forEach(p => props.appendChild(pcItem(`${p.obra}, proposta ${p.proposta_numero}`, [PJ.lista.etapas.find(e => e.id === p.etapa)?.rotulo || p.etapa, p.gruas].filter(Boolean).join(" · "), false, () => abrirProjeto(p.id))));
  if (!PJ.lista?.podePedir) return;   // contatos são dados do Comercial
  projPost("contatos_cliente", { cliente_id: cli.id }).then(j => {
    if (seq !== CLI.seq || !j.ok) return;
    kbox.hidden = false; kbox.replaceChildren(eqEl("h4", "", `Contatos (${j.contatos.length})`));
    const volta = { id: cli.id, depois: () => abrirClientesPc() };
    j.contatos.forEach(k => { const l = linhaContato(k, k.da_obra ? `obra ${k.dono}` : "do cliente"), e = eqEl("button", "pj-link", "Editar"); e.type = "button"; e.addEventListener("click", () => editarContato(k, volta)); l.appendChild(e); kbox.appendChild(l); });
    const n = eqEl("button", "", "+ Contato"); n.type = "button"; n.id = "pj-cli-contato"; n.addEventListener("click", () => editarContato(null, volta)); kbox.appendChild(n);
  });
}

/* =========================
   PREÇO E TPU (v7.6.0) — função "precos"
   Repositório PÚBLICO: aqui só há desenho de tela. Campos, linhas, títulos e contas vêm prontos do banco; nada de fórmula,
   coeficiente ou valor neste arquivo. O que chega fica só na memória (PR): nunca em localStorage nem no Debug.
========================= */
const PR = { acesso: null, d: null, maq: null, extras: [], res: null, tpu: null, aba: "parametros", proposta: null };
const prPost = (modo, dados, semSinal) => funcPost("precos", modo, dados, semSinal);
function limparPrecos() { Object.assign(PR, { acesso: null, d: null, maq: null, extras: [], res: null, tpu: null, proposta: null, ct: null, ms: null, mudou: false }); clearTimeout(PR.timer); ["pr-espelho", "pr-interno", "pr-maq-lista"].forEach(k => pjEl(k)?.replaceChildren()); Object.assign(MP, { pedido: null, d: null, defs: null, antes: null });
  ["mp-corpo", "pr-iss-corpo", "pr-corpo", "pr-tpu-corpo", "pj-preco-resumo", "pj-acao-extra", "pp-lat", "pp-lado", "as-lat", "as-corpo", "as-lado"].forEach(i => pjEl(i)?.replaceChildren()); ppSolta(); PP.d = null; asSolta(); AU.d = null; }
// Só pergunta a quem pode ter a permissão (Comercial e admin); a decisão é do banco
async function prAcesso() {
  if (PR.acesso) return PR.acesso;
  if (!ACESSO.papeis.some(p => p === "comercial" || p === "admin")) return (PR.acesso = { pode: false });
  const j = await prPost("me", {}, true);
  if (!j.ok) return { pode: false };   // falhou: pergunta de novo na próxima
  return (PR.acesso = { pode: !!j.pode, admin: !!j.admin });
}
const prBotao = (t, f, cls = "", id) => { const b = eqEl("button", cls, t); b.type = "button"; if (id) b.id = id; b.addEventListener("click", f); return b; };
const prNum = (v, casas = 4) => (v == null ? "—" : Number(v).toLocaleString("pt-BR", { maximumFractionDigits: casas }));
const prVersao = v => (v ? `${v.nome}${v.status === "rascunho" ? " (rascunho)" : v.vigente ? "" : " (anterior)"}` : "—");
// "1.500" é mil e quinhentos em R$, mas "1.125" num inflator ou percentual é decimal
const prLerNum = (v, ponto) => Number(ponto && !v.includes(",") ? v : v.replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", "."));
const prInfl = o => Object.values(o || {}).map(v => prNum(v)).join(" / ");
// Tabela simples: linhas = [[célula…]]; célula = texto ou elemento
function prTabela(cab, linhas, cls = "") {
  const w = eqEl("div", "pj-tabela-wrap"), t = eqEl("table", "pj-tabela pr-tab " + cls);
  if (cab) { const tr = eqEl("tr"); cab.forEach(c => tr.appendChild(eqEl("th", "", c))); const h = eqEl("thead"); h.appendChild(tr); t.appendChild(h); }
  const b = eqEl("tbody");
  linhas.forEach(l => { const tr = eqEl("tr", l.cls || ""); (l.cel || l).forEach(c => { const td = eqEl("td"); td.append(c instanceof Node ? c : String(c ?? "")); tr.appendChild(td); }); b.appendChild(tr); });
  t.appendChild(b); w.appendChild(t); return w;
}

// ---------- Resumo no projeto e na aprovação ----------
function prResumoProposta(j) {
  const box = eqEl("div", "pr-resumo");
  if (j.trava) box.appendChild(eqEl("p", "env-aviso", "A proposta não segue para a aprovação. " + j.trava + "."));
  const com = j.maquinas.filter(m => m.calculo), sem = j.maquinas.length - com.length;
  if (com.length) box.appendChild(prTabela(["Máquina", "Mensal", "Eventos", "Inflatores", "TPU"], com.map(m => [
    m.nome, m.calculo.total_mensal == null ? "pendente" : fmtBRL(m.calculo.total_mensal), m.calculo.total_eventos == null ? "pendente" : fmtBRL(m.calculo.total_eventos),
    prInfl(m.calculo.inflatores), `${prVersao(m.calculo.versao)} · ${m.calculo.criado_por}`]), "pr-prop"));
  j.maquinas.forEach(m => { if (m.iss_aviso) box.appendChild(eqEl("p", "env-aviso", `${m.nome}: ${m.iss_aviso}.`)); });
  if (sem) box.appendChild(eqEl("p", "secao-info", com.length ? `${sem} ${sem === 1 ? "máquina" : "máquinas"} ainda sem preço.` : "Nenhuma máquina com preço calculado."));
  return box;
}
async function prNoProjeto() {
  const box = pjEl("pj-preco-resumo"), id = PJ.dados?.projeto.id; box.hidden = true; box.replaceChildren(); PR.proposta = null;
  const a = await prAcesso(); if (!a.pode || PJ.dados?.projeto.id !== id) return;
  const j = await prPost("proposta", { projeto_id: id }, true); if (PJ.dados?.projeto.id !== id) return;
  box.hidden = false; box.appendChild(eqEl("h4", "", "Preço da última revisão"));
  if (!j.ok) { box.appendChild(eqEl("p", "env-aviso", "Não carregado: " + j.error)); return; }
  PR.proposta = j; box.appendChild(j.maquinas.length ? prResumoProposta(j) : eqEl("p", "secao-info", "Sem máquina nesta revisão."));
  document.querySelectorAll("#pj-revisao .pr-abrir").forEach(b => { b.hidden = false; });
  renderTopo(); renderFalta();
}

// ---------- Condições da proposta (v7.13.0) ----------
// Perguntas do escopo que não mexem no preço, já com o padrão da empresa. Catálogo, padrões e o que falta vêm do servidor (_shared/ficha.mjs); cada resposta é salva na hora.
const CD = { d: null, bloco: null, apertado: false };
[["pointerdown", true], ["pointerup", false], ["pointercancel", false]].forEach(([ev, v]) => addEventListener(ev, () => { CD.apertado = v; }, true));
const CD_SIT = { padrao: "padrão", fora: "fora do padrão", respondido: "respondido", falta: "falta", opcional: "opcional" };
const cdTexto = (i, v) => (v == null ? "" : i.tipo === "quem" ? { R: "Real", C: "Cliente" }[v] || v : v);
async function abrirCondicoes(foco) {
  pjStatus("Carregando as condições…"); const rev = PJ.revId; if (!rev) { pjStatus("As condições abrem quando a Engenharia começar a primeira revisão."); return; }
  const j = await projPost("ficha_abrir", { revisao_id: rev }); if (!j.ok) { pjStatus("Condições não carregadas: " + j.error); return; }
  if (PJ.revId !== rev) return; pjStatus(""); CD.d = j; if (!j.itens.some(i => i.bloco === CD.bloco)) CD.bloco = j.itens[0]?.bloco || null;
  renderCondicoes(foco); pjView("condicoes");
}
async function cdSalvar(respostas, origem) {
  const rev = PJ.revId, j = await projPost("ficha_salvar", { revisao_id: rev, respostas, origem }); if (PJ.revId !== rev || !CD.d) return;
  if (!j.ok) { pjStatus("Não salvo: " + j.error); renderCondicoes(); return; }
  pjStatus(origem ? "Respostas copiadas: confira antes de seguir." : ""); Object.assign(CD.d, { itens: j.itens, faltam: j.faltam, fora: j.fora }); PJ.dados.condicoes = { faltam: j.faltam, fora: j.fora };
  if (CD.apertado) await new Promise(r => addEventListener("pointerup", () => setTimeout(r), { once: true }));   // não troca a tela no meio de um clique
  const at = document.activeElement, meio = at?.matches("#cd-corpo input") ? [at.id, at.value] : null;   // o que se digitava enquanto salvava não se perde
  renderCondicoes(at?.id); if (meio && pjEl(meio[0])) { const e = pjEl(meio[0]); e.hidden = false; e.value = meio[1]; e.focus({ preventScroll: true }); }
  renderTopo();
}
function renderCondicoes(foco) {
  const d = CD.d, lat = pjEl("cd-blocos"), box = pjEl("cd-corpo"), lado = pjEl("cd-lado"); [lat, box, lado].forEach(x => x.replaceChildren());
  const blocos = [...new Set(d.itens.map(i => i.bloco))], its = d.itens.filter(i => i.bloco === CD.bloco), falta = b => d.itens.filter(i => i.bloco === b && i.situacao === "falta").length;
  const vai = (b, id) => { CD.bloco = b; renderCondicoes(id); };
  blocos.forEach(b => { const n = falta(b); lat.appendChild(pcItem(b, n ? (n > 1 ? `faltam ${n}` : "falta 1") : "pronto", b === CD.bloco, () => vai(b), n)); });
  box.append(eqEl("h3", "", CD.bloco || "Condições"), eqEl("p", "secao-info", d.podeEditar ? "Já vem com o padrão da Real. Mexa só no que foge dele: cada resposta é salva na hora." : `Só leitura: ${PJ.revId === PJ.dados.revisoes.at(-1).id ? "a proposta já saiu da elaboração" : "há uma revisão mais nova"}.`));
  if (d.podeEditar && d.anterior) box.appendChild(prBotao(`Copiar as respostas de ${d.anterior.titulo}`, () => { if (confirm(`Trocar as respostas desta proposta pelas de ${d.anterior.titulo}?`)) cdSalvar(d.anterior.respostas, "anterior"); }, "pj-link", "cd-copiar"));
  const tb = eqEl("table", "pj-tabela cd-tab"), h = eqEl("tr"); ["Pergunta", "Resposta", "Situação"].forEach(x => h.appendChild(eqEl("th", "", x))); tb.appendChild(h);
  its.forEach(i => {
    const tr = eqEl("tr"), p = eqEl("td", "", i.rotulo), r = eqEl("td"), s = eqEl("td"), id = "cd-" + i.id; if (i.nota) p.appendChild(eqEl("small", "", i.nota));
    if (i.tipo === "quem" || i.tipo === "sim") {
      const seg = eqEl("div", "pc-seg" + (i.situacao === "falta" ? " pr-aberto" : "")); seg.id = id; seg.setAttribute("role", "group"); seg.setAttribute("aria-label", i.rotulo);
      (i.tipo === "quem" ? [["R", "Real"], ["C", "Cliente"]] : [["Sim", "Sim"], ["Não", "Não"]]).forEach(([k, n]) => { const b = eqEl("button", i.valor === k ? "ativa" : "", n); b.type = "button"; b.id = `${id}-${k}`; b.disabled = !d.podeEditar; b.setAttribute("aria-pressed", String(i.valor === k)); b.addEventListener("click", () => cdSalvar({ [i.id]: k })); seg.appendChild(b); });
      r.appendChild(seg);
    } else {
      const livre = i.tipo === "lista" && i.valor != null && !i.opcoes.includes(i.valor), txt = document.createElement("input"); txt.id = i.tipo === "texto" ? id : id + "-outro"; txt.setAttribute("aria-label", i.rotulo + (i.tipo === "lista" ? ": outro" : "")); txt.disabled = !d.podeEditar; txt.maxLength = 500; txt.autocomplete = "off";
      txt.value = i.tipo === "texto" || livre ? i.valor || "" : ""; txt.addEventListener("change", () => cdSalvar({ [i.id]: txt.value }));
      if (i.tipo === "lista") {
        const e = document.createElement("select"); e.id = id; e.disabled = !d.podeEditar; e.setAttribute("aria-label", i.rotulo); envOpcao(e, "", i.padrao ? `Padrão (${i.padrao})` : "Escolha"); i.opcoes.forEach(o => envOpcao(e, o, o)); if (i.outro) envOpcao(e, "__outro", "Outro, digitar"); e.value = livre ? "__outro" : i.valor ?? "";
        txt.hidden = !livre; txt.placeholder = "digite"; e.addEventListener("change", () => { if (e.value === "__outro") { txt.hidden = false; txt.focus(); } else cdSalvar({ [i.id]: e.value }); }); r.append(e, txt);
      } else r.appendChild(txt);
    }
    s.appendChild(eqEl("span", "cd-sit cd-" + i.situacao, CD_SIT[i.situacao]));
    if (d.podeEditar && i.situacao === "fora") s.appendChild(prBotao(`Voltar ao padrão (${cdTexto(i, i.padrao)})`, () => cdSalvar({ [i.id]: "" }), "pj-link"));
    tr.append(p, r, s); tb.appendChild(tr);
  });
  box.appendChild(tb);
  lado.append(eqEl("h4", "", "Como sai na proposta"), eqEl("p", "secao-info", "Espelho deste bloco no PDF e na AS. Ninguém digita aqui."));
  const quem = its.filter(i => i.tipo === "quem"), par = (a, b) => { const x = eqEl("div", "pr-esp"); x.append(eqEl("strong", "", a), eqEl("p", "", b)); lado.appendChild(x); };
  if (quem.length) [["Por conta da Real", "R"], ["Por conta do cliente", "C"]].forEach(([n, k]) => { const l = quem.filter(i => i.valor === k).map(i => i.rotulo); par(n, l.length ? l.join("; ") + "." : "Nada neste bloco."); });
  its.filter(i => i.tipo !== "quem").forEach(i => par(i.rotulo, i.valor || (i.situacao === "falta" ? "Falta responder." : "Não aparece.")));
  const onde = k => [...new Set(its.map(i => i[k]).filter(Boolean))].join("; "); lado.appendChild(eqEl("p", "secao-info", `No PDF: ${onde("na_proposta") || "não aparece"}. Na AS: ${onde("na_as") || "não aparece"}.`));
  if (d.faltam.length) { const cx = eqEl("div", "pc-aviso-falta"); cx.appendChild(eqEl("strong", "", `Falta responder (${d.faltam.length})`)); d.faltam.forEach(f => cx.appendChild(prBotao(`${f.bloco}: ${f.rotulo}`, () => vai(f.bloco, "cd-" + f.id), "pj-link"))); lado.appendChild(cx); }
  else lado.appendChild(eqEl("p", "pj-ok", "Tudo respondido."));
  if (d.fora.length) par(`Fora do padrão (${d.fora.length})`, d.fora.map(f => `${f.rotulo}: ${f.valor}`).join("; ") + ".");
  const e = foco && pjEl(foco); if (e) { (e.matches("input,select,button") ? e : e.querySelector("button"))?.focus({ preventScroll: true }); e.scrollIntoView({ block: "nearest" }); }
}

// ---------- Proposta em PDF (v8.0.0) ----------
// O documento vem pronto do servidor; proposta-pdf.js só diagrama. Rascunho a qualquer momento; oficial depois da aprovação, com número, guardado e sem mudança. O PDF vive só na memória.
const PP = { d: null, assina: null, url: null, blob: null, seq: 0 };
function ppSolta() { if (PP.url) URL.revokeObjectURL(PP.url); PP.url = PP.blob = null; const q = pjEl("pp-quadro"); if (q) q.removeAttribute("src"); }
const ppModulo = () => import(new URL(`proposta-pdf.js?v=${PROJETOS_VERSION.slice(1)}`, document.baseURI).href);
function ppBaixar(blob, nome) { const a = document.createElement("a"), u = URL.createObjectURL(blob); a.href = u; a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(u), 10000); }
async function abrirProposta() {
  const rev = PJ.revId, seq = ++PP.seq; if (!rev) { pjStatus("A proposta abre quando a Engenharia começar a primeira revisão."); return; }
  pjStatus("Montando a proposta…"); const j = await projPost("proposta_previa", { revisao_id: rev, assinante_id: PP.assina }); if (seq !== PP.seq) return;
  if (!j.ok) { pjStatus("Proposta não montada: " + j.error); return; }
  PP.d = j; ppSolta(); renderProposta(); if (PJ.view !== "proposta") pjView("proposta");
  try { const m = await ppModulo(), b = await m.gerarPdf(j.doc); if (seq !== PP.seq || PJ.view !== "proposta") return; PP.blob = b; PP.url = URL.createObjectURL(b); pjEl("pp-quadro").src = PP.url + "#toolbar=0&navpanes=0&view=FitH"; pjEl("pp-baixar").disabled = false; pjStatus(""); }
  catch (e) { if (seq === PP.seq) pjStatus("PDF não gerado: " + (e.message || e)); }
}
// Guarda o PDF oficial; se a rede falhar, "Baixar" na lista gera o mesmo documento e tenta de novo
async function ppGuardar(j) {
  const b = await (await ppModulo()).gerarPdf(j.doc); ppBaixar(b, j.arquivo);
  const { resp } = await netFetch(j.url, { method: "PUT", headers: { "Content-Type": "application/pdf" }, body: b }, 60000); if (!resp.ok) throw new Error(`envio HTTP ${resp.status}`);
  const k = await projPost("proposta_pdf_subiu", { id: j.id }); if (!k.ok) throw new Error(k.error);
}
async function ppEmitir() {
  const d = PP.d; if (!confirm("Emitir a proposta oficial? Ela recebe o número e não muda mais: para corrigir depois, só com uma revisão nova.")) return;
  pjEl("pp-emitir").disabled = true; pjStatus("Emitindo…"); const j = await projPost("proposta_emitir", { revisao_id: PJ.revId, assinante_id: PP.assina });
  if (!j.ok) { pjStatus("Não emitida: " + j.error); if (PP.d === d) pjEl("pp-emitir").disabled = false; return; }
  let falha = ""; try { await ppGuardar(j); } catch (e) { falha = ` O PDF ainda não foi guardado (${e.message || e}): toque em "Baixar" na lista das emitidas.`; }
  await abrirProposta(); pjStatus(`${j.numero} emitida.${falha}`);
}
async function ppBaixarEmitida(e) {
  pjStatus("Buscando o PDF…"); const j = await projPost("proposta_pdf", { id: e.id }); if (!j.ok) { pjStatus("Erro: " + j.error); return; }
  if (j.link) { const a = document.createElement("a"); a.href = j.link; a.rel = "noopener"; a.click(); pjStatus(""); return; }
  try { await ppGuardar(j); await abrirProposta(); pjStatus("PDF guardado."); } catch (x) { pjStatus("PDF não guardado: " + (x.message || x)); }
}
function ppAssinante(a) {
  abrirForm({ titulo: a ? "Quem assina" : "Novo assinante", sub: "Sai no fim da proposta.", defs: [{ id: "nome", tipo: "texto", rotulo: "Nome", obrigatorio: true }, { id: "telefone", tipo: "texto", rotulo: "Telefone direto", obrigatorio: true, exemplo: "(31) 0000-0000" }, { id: "email", tipo: "texto", rotulo: "E-mail" }], valores: a || {},
    salvar: v => projPost("proposta_assinante", { ...v, id: a?.id }), feito: "Assinante salvo.", depois: async j => { PP.assina = j.id; await abrirProposta(); } });
}
function ppEnergia(modelo) {
  const e = PP.d.energia.find(x => x.modelo.toLowerCase() === modelo.toLowerCase()) || { modelo };
  abrirForm({ titulo: `Energia elétrica: ${e.modelo}`, sub: "Potência contínua da ficha da grua, em kVA. O gerador sai com o dobro.", defs: [{ id: "kva", tipo: "texto", rotulo: "Estacionária ou chumbador (kVA)" }, { id: "kva_trilho", tipo: "texto", rotulo: "Sobre trilho (kVA)" }, { id: "fonte", tipo: "texto", rotulo: "De onde veio o número", obrigatorio: true }], valores: { ...e, kva: e.kva == null ? "" : String(Number(e.kva)), kva_trilho: e.kva_trilho == null ? "" : String(Number(e.kva_trilho)) },
    salvar: v => projPost("proposta_energia", { ...v, modelo: e.modelo }), feito: "Energia salva.", depois: () => abrirProposta() });
}
function ppNumeracao() {
  const n = PP.d.numeracao;
  abrirForm({ titulo: "Numeração das propostas", sub: `Último número GT já usado em ${n.ano}, contando as propostas feitas fora do app. A próxima oficial sai com o seguinte.`, defs: [{ id: "ultimo", tipo: "texto", rotulo: "Último número usado", obrigatorio: true }], valores: { ultimo: String(n.ultimo) },
    salvar: v => projPost("proposta_numeracao", { ano: n.ano, ultimo: v.ultimo }), feito: "Numeração salva.", depois: () => abrirProposta() });
}
function ppVai(onde) {
  if (onde === "assinante") { pjEl("pp-assina").focus(); return; } const [o, x] = onde.split(/:(.*)/);
  if (o === "assinante") ppAssinante(PP.d.assinantes.find(a => String(a.id) === x)); else if (o === "energia") ppEnergia(x); else if (o === "cliente") pjIr("clientes"); else pjTab(o);
}
function renderProposta() {
  const d = PP.d, lat = pjEl("pp-lat"), lado = pjEl("pp-lado"); lat.replaceChildren(); lado.replaceChildren(); pjEl("pp-baixar").disabled = true;
  const ja = d.emitidas.some(e => e.revisao_id === PJ.revId); lat.appendChild(eqEl("span", "pc-rot", d.cenarios.length > 1 ? "O que entra (cada um sai como opção)" : "O que entra"));
  d.cenarios.forEach(s => {
    const l = eqEl("label", "cad-check pp-cen"), i = document.createElement("input"); i.type = "checkbox"; i.id = "pp-cen-" + s.id; i.checked = s.na_proposta && s.gruas > 0; i.disabled = ja || !s.gruas || d.cenarios.length === 1; l.append(i, document.createTextNode(`${s.nome || `Cenário ${s.numero}`} (${s.gruas} ${s.gruas === 1 ? "grua" : "gruas"})`));
    i.addEventListener("change", async () => { i.disabled = true; const j = await projPost("proposta_cenario", { id: s.id, na_proposta: i.checked }); if (!j.ok) pjStatus("Não salvo: " + j.error); await abrirProposta(); }); lat.appendChild(l); });
  const rot = eqEl("label", "pj-campo"), sel = document.createElement("select"); rot.htmlFor = sel.id = "pp-assina"; envOpcao(sel, "", "Escolha"); d.assinantes.forEach(a => envOpcao(sel, a.id, a.nome)); sel.value = PP.assina ?? ""; sel.addEventListener("change", () => { PP.assina = Number(sel.value) || null; abrirProposta(); });
  rot.append(eqEl("span", "", "Quem assina"), sel); lat.append(rot, prBotao("Novo assinante", () => ppAssinante(null), "pj-link")); const at = d.assinantes.find(a => a.id === PP.assina); if (at) lat.appendChild(prBotao("Editar telefone e e-mail", () => ppAssinante(at), "pj-link"));
  if (d.numeracao) lat.appendChild(prBotao(`Numeração: último ${String(d.numeracao.ultimo).padStart(4, "0")}/${d.numeracao.ano}`, ppNumeracao, "pj-link", "pp-num"));
  lado.appendChild(eqEl("h4", "", "PDF oficial")); const b = prBotao("Emitir proposta oficial", ppEmitir, "pc-primario", "pp-emitir"); b.disabled = !!d.emitir; lado.append(b, eqEl("p", "secao-info", d.emitir || "Recebe o número, fica guardada e não muda mais."));
  if (d.falta.length) { const cx = eqEl("div", "pc-aviso-falta"); cx.id = "pp-falta"; cx.appendChild(eqEl("strong", "", `Falta para emitir (${d.falta.length})`)); d.falta.forEach(f => cx.appendChild(prBotao(f.t, () => ppVai(f.onde), "pj-link"))); lado.appendChild(cx); }
  if (d.emitidas.length) { lado.appendChild(eqEl("h4", "", "Emitidas")); d.emitidas.forEach(e => { const l = eqEl("div", "pr-hist"); l.append(eqEl("div", "", `${e.numero} · ${fmtDataHora(e.emitido_em)} · ${e.emitido_por}${e.tem_pdf ? "" : " · PDF não guardado"}`), prBotao("Baixar", () => ppBaixarEmitida(e), "pj-link")); lado.appendChild(l); }); }
}

// ---------- AS, autorização de serviço (v8.1.0) ----------
// Só o que é da AS se digita, e cada resposta é salva na hora; o resto é espelho e vem pronto do servidor (perguntas, falta, bloqueio, documento). as-pdf.js só diagrama.
const AU = { d: null, grupo: "", pdf: false, url: null, seq: 0 };
const asPdf = async doc => { const [m, a] = await Promise.all([ppModulo(), import(new URL(`as-pdf.js?v=${PROJETOS_VERSION.slice(1)}`, document.baseURI).href)]); return m.gerarDe(a.documento(doc)); };
function asSolta() { if (AU.url) URL.revokeObjectURL(AU.url); AU.url = null; AU.pdf = false; AU.seq++; }
const asId = chave => "as-" + chave.replace("|", "-");
async function abrirAs(foco) {
  const id = PJ.dados.projeto.id; pjStatus("Carregando a AS…"); const j = await projPost("as_abrir", { projeto_id: id }); if (PJ.dados?.projeto.id !== id) return;
  if (!j.ok) { pjStatus("AS não carregada: " + j.error); return; }
  pjStatus(""); AU.d = j; if (!j.itens.some(i => i.grupo === AU.grupo)) AU.grupo = j.itens[0]?.grupo || ""; asSolta(); renderAs(foco); pjView("as");
}
async function asSalvar(respostas) {
  const id = PJ.dados.projeto.id, seq = ++AU.seq, j = await projPost("as_salvar", { projeto_id: id, respostas }); if (PJ.dados?.projeto.id !== id || !AU.d) return;
  if (!j.ok) pjStatus("Não salvo: " + j.error); else { if (seq !== AU.seq) return; pjStatus(""); AU.d = j; }
  if (CD.apertado) await new Promise(r => addEventListener("pointerup", () => setTimeout(r), { once: true }));   // não troca a tela no meio de um clique
  const at = document.activeElement, meio = at?.matches("#as-corpo input") ? [at.id, at.value] : null;            // o que se digitava enquanto salvava não se perde
  renderAs(at?.id); if (meio && pjEl(meio[0])) { const e = pjEl(meio[0]); e.value = meio[1]; }
}
async function asAdmin(acao, titulo, sub, pede) {
  const faz = async motivo => projPost("as_admin", { projeto_id: PJ.dados.projeto.id, acao, motivo }), depois = async j => { AU.d = j; renderAs(); };
  if (pede) { abrirForm({ titulo, sub, defs: [{ id: "motivo", tipo: "texto", rotulo: "Motivo", obrigatorio: true }], valores: {}, salvar: v => faz(v.motivo), feito: "Feito.", depois }); return; }
  if (!confirm(`${titulo}?`)) return; const j = await faz(""); if (!j.ok) { pjStatus("Não foi feito: " + j.error); return; } await depois(j); pjStatus("Feito.");
}
function asVai(onde) {
  const [o, x] = onde.split(/:(.*)/); if (o === "cliente") { pjIr("clientes"); return; } if (o !== "as") { pjTab(o); return; }
  const i = AU.d.itens.find(k => k.chave === x); if (!i) return; AU.grupo = i.grupo; asSolta(); renderAs(asId(x));
}
// Rascunho no lugar das perguntas; o PDF vive só na memória
async function asRascunho() {
  if (AU.pdf) { asSolta(); renderAs(); return; }
  AU.pdf = true; const seq = ++AU.seq; renderAs(); pjStatus("Montando o rascunho…"); const j = await projPost("as_previa", { projeto_id: PJ.dados.projeto.id }); if (seq !== AU.seq) return;
  if (!j.ok) { asSolta(); renderAs(); pjStatus("Rascunho não montado: " + j.error); return; }
  try { const b = await asPdf(j.doc); if (seq !== AU.seq || !AU.pdf) return; AU.url = URL.createObjectURL(b); pjEl("as-quadro").src = AU.url + "#toolbar=0&navpanes=0&view=FitH"; pjEl("as-baixar").onclick = () => ppBaixar(b, j.arquivo); pjEl("as-baixar").disabled = false; pjStatus(""); }
  catch (e) { pjStatus("PDF não gerado: " + (e.message || e)); }
}
// Guarda o PDF emitido; se a rede falhar, "Baixar" na lista gera o mesmo documento e tenta de novo
async function asGuardar(j) {
  const b = await asPdf(j.doc); ppBaixar(b, j.arquivo); if (!j.url) return;
  const { resp } = await netFetch(j.url, { method: "PUT", headers: { "Content-Type": "application/pdf" }, body: b }, 60000); if (!resp.ok) throw new Error(`envio HTTP ${resp.status}`);
  const k = await projPost("as_pdf_subiu", { id: j.id }); if (!k.ok) throw new Error(k.error);
}
async function asEmitir() {
  const n = AU.d.emitidas.length; if (!confirm(n ? `Emitir a revisão ${String(n).padStart(2, "0")} da AS? A anterior continua guardada.` : "Emitir a AS? Ela fica guardada, não muda mais e avisa Logística, Engenharia e Controle de ativo.")) return;
  pjEl("as-emitir").disabled = true; pjStatus("Emitindo…"); const id = PJ.dados.projeto.id, j = await projPost("as_emitir", { projeto_id: id }); if (!j.ok) { renderAs(); pjStatus("Não emitida: " + j.error); return; }
  let falha = ""; try { await asGuardar(j); } catch (e) { falha = ` O PDF ainda não foi guardado (${e.message || e}): toque em "Baixar" na lista das emitidas.`; }
  await abrirProjeto(id); await abrirAs(); pjStatus(`AS ${j.numero}${j.revisao ? `, revisão ${String(j.revisao).padStart(2, "0")},` : ""} emitida.${falha}`); atualizarNotificacoes();
}
// PDF de uma AS emitida: também usado pela tela "Autorizações (AS)" da operação. Devolve o erro ou ""
async function asAbrirPdf(id) {
  const j = await projPost("as_pdf", { id }); if (!j.ok) return j.error;
  if (j.link) { const a = document.createElement("a"); a.href = j.link; a.rel = "noopener"; a.click(); return ""; }
  try { await asGuardar(j); return ""; } catch (e) { return e.message || String(e); }
}
function asCampo(i) {
  const d = AU.d, l = eqEl("label", "pj-campo"), id = asId(i.chave), nome = i.grua ? i.rotulo.split(": ").slice(1).join(": ") : i.rotulo, lista = { lista: i.opcoes.map(o => [o, o]), contato: d.contatos.map(k => [String(k.id), k.rotulo]), empresa: d.empresas.map(k => [String(k.id), k.rotulo]),
    gt: [[d.adefinir, d.adefinir], ...(d.gts[i.grua] || []).map(g => [g.gt, g.gt + (g.situacao ? ` (${g.situacao})` : "")])] }[i.tipo];
  l.htmlFor = id; l.appendChild(eqEl("span", "", nome.charAt(0).toUpperCase() + nome.slice(1) + (i.obrigatoria || !["texto", "numero"].includes(i.tipo) ? "" : " (se houver)"))); const e = document.createElement(lista ? "select" : "input"); e.id = id; e.disabled = !d.podeEditar; if (i.situacao === "falta") e.classList.add("as-falta");
  if (lista) { envOpcao(e, "", "Escolha"); lista.forEach(([v, t]) => envOpcao(e, v, t)); e.value = i.valor ?? ""; e.addEventListener("change", () => asSalvar({ [i.chave]: e.value })); }
  else {
    e.type = i.tipo === "data" ? "date" : "text"; if (i.tipo === "numero") e.inputMode = "numeric"; e.autocomplete = "off"; e.maxLength = 1000; e.value = i.valor ?? "";
    // data digitada pelo teclado passa por anos pela metade (0002, 0020…): só salva com o ano inteiro
    e.addEventListener("change", () => { if (i.tipo === "data" && e.value && e.value < "2000") return; if (e.value.trim() !== (i.valor ?? "")) asSalvar({ [i.chave]: e.value }); });
  }
  l.append(e, eqEl("small", i.situacao === "falta" ? "as-nota-falta" : "", [i.situacao === "falta" ? "Falta." : "", i.nota].filter(Boolean).join(" "))); return l;
}
function renderAs(foco) {
  const d = AU.d, lat = pjEl("as-lat"), box = pjEl("as-corpo"), lado = pjEl("as-lado"), n = d.emitidas.length; [lat, box, lado].forEach(x => x.replaceChildren());
  [...new Set(d.itens.map(i => i.grupo))].forEach(g => { const k = d.falta.filter(f => d.itens.some(i => "as:" + i.chave === f.onde && i.grupo === g)).length; lat.appendChild(pcItem(g, k ? (k > 1 ? `faltam ${k}` : "falta 1") : "pronto", g === AU.grupo && !AU.pdf, () => { AU.grupo = g; asSolta(); renderAs(); }, k)); });
  const cab = eqEl("div", "pp-cab"); cab.append(eqEl("h3", "", AU.pdf ? "Rascunho da AS" : AU.grupo), prBotao(AU.pdf ? "Voltar às respostas" : "Ver rascunho em PDF", asRascunho, "", "as-rascunho")); box.appendChild(cab);
  if (AU.pdf) { box.classList.add("pp-folha"); const f = document.createElement("iframe"); f.id = "as-quadro"; f.title = "Rascunho da AS em PDF"; const b = prBotao("Baixar rascunho", () => {}, "", "as-baixar"); b.disabled = true; cab.appendChild(b); box.appendChild(f); }
  else {
    box.classList.remove("pp-folha"); box.appendChild(eqEl("p", "secao-info", d.podeEditar ? "Só o que é da AS se digita aqui; cada resposta é salva na hora. O resto vem do cadastro, da Engenharia, do Preço, das Condições e da proposta." : "Só leitura."));
    const its = d.itens.filter(i => i.grupo === AU.grupo), grade = l => { const g = eqEl("div", "pr-grade as-grade"); l.forEach(i => g.appendChild(asCampo(i))); box.appendChild(g); }; if (its.some(i => !i.grua)) grade(its.filter(i => !i.grua));
    [...new Set(its.filter(i => i.grua).map(i => i.grua))].forEach(g => { const l = its.filter(i => i.grua === g); box.appendChild(eqEl("h4", "", l[0].rotulo.split(": ")[0])); grade(l); });
    if (d.podeEditar && its.some(i => i.tipo === "contato")) box.appendChild(prBotao("+ Novo contato do cliente", () => editarContato(null, { depois: () => abrirAs() }), "pj-link", "as-novo-contato"));
    box.append(eqEl("h4", "as-forn", "Quem fornece: vem do Preço e das Condições"), eqEl("p", "secao-info", "Mudou o combinado? Peça revisão da proposta no quadro: a AS acompanha."));
    [["Real", "R"], ["Contratante", "C"], ["Não se aplica", "N"]].forEach(([t, k]) => { const l = d.quem.filter(q => q[k]).map(q => q.n + (q[k] === "X" ? "" : ` (${q[k]})`)); const p = eqEl("div", "pr-esp"); p.append(eqEl("strong", "", `${t} (${l.length})`), eqEl("p", "", l.length ? l.join("; ") + "." : "Nada.")); box.appendChild(p); });
  }
  // Situação da mobilização
  const bl = d.motivos.length > 0, cx = eqEl("div", "as-mob " + (bl ? "as-bloqueada" : "as-liberada")); cx.id = "as-mob"; cx.appendChild(eqEl("strong", "", d.cancelada ? "AS cancelada" : bl ? "Mobilização bloqueada" : "Mobilização liberada"));
  if (d.cancelada) cx.appendChild(eqEl("p", "", `${d.cancelada.motivo} (${d.cancelada.por}, ${fmtDataHora(d.cancelada.em)})`)); else if (bl) d.motivos.forEach(m => cx.appendChild(eqEl("p", "", m.charAt(0).toUpperCase() + m.slice(1) + ".")));
  if (d.liberacao && !d.cancelada) cx.appendChild(eqEl("p", "", `Liberada por ${d.liberacao.por}: ${d.liberacao.motivo}`));
  if (d.admin && !d.cancelada) cx.appendChild(d.liberacao ? prBotao("Tirar a liberação", () => asAdmin("bloquear", "Tirar a liberação da mobilização"), "", "as-bloquear") : bl ? prBotao("Liberar com motivo", () => asAdmin("liberar", "Liberar a mobilização", "As carretas passam a poder ser confirmadas. O motivo sai na AS e fica no histórico.", true), "", "as-liberar") : document.createTextNode(""));
  lado.append(cx, eqEl("p", "secao-info", `Situação: ${d.situacao}. Proposta ${d.proposta}, aceita em ${fmtDia(d.aceite.em)} por ${d.aceite.por || "—"}.`));
  const b = prBotao(n ? `Emitir revisão ${String(n).padStart(2, "0")}` : "Emitir AS", asEmitir, "pc-primario", "as-emitir"); b.disabled = !d.podeEditar || !!d.emitir; lado.append(b, eqEl("p", "secao-info", d.emitir || "Uso interno, sem preço. Fica guardada e não muda mais."));
  if (d.falta.length) { const f = eqEl("div", "pc-aviso-falta"); f.id = "as-faltas"; f.appendChild(eqEl("strong", "", `Falta para emitir (${d.falta.length})`)); d.falta.forEach(x => f.appendChild(prBotao(x.t, () => asVai(x.onde), "pj-link"))); lado.appendChild(f); }
  d.avisos.forEach(t => lado.appendChild(eqEl("p", "secao-info", t)));
  if (d.mudancas.length) { const m = eqEl("div", "pr-esp"); m.id = "as-mudou"; m.appendChild(eqEl("strong", "", `Mudou desde a última emissão (${d.mudancas.length})`)); d.mudancas.forEach(x => m.appendChild(eqEl("p", "", `${x.rotulo}: de ${x.antes} para ${x.depois}`))); lado.appendChild(m); }
  if (n) { lado.appendChild(eqEl("h4", "", "Emitidas")); d.emitidas.forEach(e => { const l = eqEl("div", "pr-hist"); l.append(eqEl("div", "", `${e.numero} · rev. ${String(e.rev_doc).padStart(2, "0")} · ${fmtDataHora(e.emitido_em)} · ${e.emitido_por}${e.tem_pdf ? "" : " · PDF não guardado"}`), prBotao("Baixar", async () => { pjStatus("Buscando o PDF…"); const er = await asAbrirPdf(e.id); if (!e.tem_pdf && !er) await abrirAs(); pjStatus(er ? "PDF não aberto: " + er : ""); }, "pj-link")); lado.appendChild(l); }); }
  if (d.admin && n) lado.appendChild(d.cancelada ? prBotao("Desfazer o cancelamento", () => asAdmin("reativar", "Desfazer o cancelamento da AS"), "pj-link", "as-reativar") : prBotao("Cancelar a AS", () => asAdmin("cancelar", "Cancelar a AS", "Nenhuma carreta dela poderá ser confirmada, e ela sai da lista do novo envio.", true), "pj-link", "as-cancelar"));
  const e = foco && pjEl(foco); if (e) { e.focus({ preventScroll: true }); e.scrollIntoView({ block: "nearest" }); }
}

// ---------- Tela de preço de uma máquina ----------
// Preço do cenário em duas partes (v7.13.0): "Do contrato" (uma vez) e uma por grua. Campos, textos e o espelho do cliente vêm prontos do banco; aqui só se desenha.
// PR.ct = digitado do contrato; PR.ms[id] = digitado de cada grua; PR.aba = "c" ou o id da grua; a conta refaz sozinha a cada mudança
async function abrirPreco(m, aba) {
  const cen = m.cenario_id || pjCenario().cen?.id; PR.maq = m; PJ.ultimaMaq = m.id; if (cen) PJ.cenId = cen; pjStatus("Carregando o preço…");
  const j = await prPost("cenario", { cenario_id: cen });
  if (!j.ok) { pjStatus("Preço não carregado: " + j.error); return; }
  pjStatus(""); PR.d = j; PR.res = null; PR.aba = aba || "c"; PR.mudou = false;
  const ini = (nivel, dig) => { const o = { ...dig }; j.campos.forEach(c => { if (c.nivel === nivel && !c.auto && o[c.id] == null) { const v = c.inicial ?? c.padrao; if (v != null) o[c.id] = v; } }); return o; };
  PR.ct = ini("contrato", j.contrato || {}); PR.ms = {}; j.maquinas.forEach(x => { PR.ms[x.id] = ini("maquina", x.digitado || {}); PR.ms[x.id].extras = (x.digitado?.extras || []).map(e => ({ ativo: e.ativo, qtd: e.qtd })); });
  if (PR.aba !== "c" && !PR.ms[PR.aba]) PR.aba = "c";
  if (PJ.dados) renderTopo();
  renderPreco(); pjView("preco"); simularPr(true);
}
// Condição "se" de um campo: a mesma regra é conferida no banco (preco.vale)
function prVale(se, e) {
  return [].concat(se || []).every(s => {
    const v = k => e[k], n = k => Number(String(e[k] ?? 0).replace(",", ".")) || 0;
    if ("igual" in s) return String(v(s.campo) ?? "") === String(s.igual);
    if (s.em) return s.em.includes(String(v(s.campo) ?? "").toLowerCase());
    if (s.comeca) return String(v(s.campo) ?? "").toLowerCase().startsWith(s.comeca.toLowerCase());
    return [].concat(s.campo).some(k => n(k) > s.maior);
  });
}
const prMaq = id => PR.d.maquinas.find(x => String(x.id) === String(id));
const prJunta = id => ({ ...prMaq(id).maquina, movel: String(!!prMaq(id).maquina.movel), ...PR.ct, ...PR.ms[id] });
const prVisivel = (c, id) => (c.nivel === "contrato" ? PR.d.maquinas.some(m => prVale(c.se, prJunta(m.id))) : prVale(c.se, prJunta(id)));
// Campo que a grua herda da anterior quando fica vazio
function prHerdado(c, id) { let v = ""; for (const m of PR.d.maquinas) { const p = PR.ms[m.id][c.id]; if (p) v = p; if (String(m.id) === String(id)) break; } return v; }
// Mensagem no topo e junto dos botões (no celular o topo fica fora da tela)
function prMsg(m) { pjStatus(m); const e = pjEl("pr-msg"); if (e) e.textContent = m || ""; }
const prCampo = id => pjEl("pr-c-" + id);
// Junta o que foi digitado para mandar ao banco; número inválido volta como erro, com o campo
function lerPreco() {
  let erro = null; const le = (dig, nivel) => {
    const o = {};
    PR.d.campos.forEach(c => {
      if (c.nivel !== nivel || c.auto) return; const v = dig[c.id]; if (v == null || String(v).trim() === "") return;
      if (c.tipo !== "num") { o[c.id] = String(v).trim(); return; }
      const n = typeof v === "number" ? v : prLerNum(String(v), c.un === "×" || c.un === "%"); if (isNaN(n) || n < 0) { erro ||= { id: c.id, nivel, texto: `${c.rotulo}: número inválido` }; return; }
      o[c.id] = n;
    });
    return o;
  };
  const e = le(PR.ct, "contrato"), maquinas = Object.fromEntries(Object.entries(PR.ms).map(([id, d]) => [id, { ...le(d, "maquina"), extras: d.extras || [] }]));
  return { e, maquinas, erro };
}
function visibilidadePr() {   // campo condicional apareceu ou sumiu: redesenha sem perder o foco
  const id = document.activeElement?.id, el = document.activeElement, pos = el?.selectionStart; renderPreco(); const n = id && pjEl(id); if (n) { n.focus({ preventScroll: true }); if (pos != null && n.setSelectionRange) try { n.setSelectionRange(pos, pos); } catch { /* campo sem seleção */ } }
}
function renderPreco() {
  PR.assina = prAssina();
  const d = PR.d, box = pjEl("pr-corpo"), lat = pjEl("pr-maq-lista"), noC = PR.aba === "c", m = noC ? null : prMaq(PR.aba), mid = PR.aba; box.replaceChildren(); lat.replaceChildren();
  const falta = id => { const r = PR.res?.maquinas; if (!r) return false; const ids = nivel => PR.d.campos.filter(c => c.nivel === nivel).map(c => `${c.grupo}: ${c.rotulo}`), t = r.flatMap(x => (id === "c" || String(x.id) === String(id) ? x.resultado.faltam || [] : [])), alvo = ids(id === "c" ? "contrato" : "maquina"); return t.some(f => alvo.some(a => f.startsWith(a))); };
  const troca = a => { PR.aba = a; renderPreco(); renderEspelho(); window.scrollTo(0, 0); };
  lat.appendChild(pcItem("Do contrato", "Obra, equipe e despesas", noC, () => troca("c"), falta("c")));
  d.maquinas.forEach(x => lat.appendChild(pcItem(x.nome, [x.maquina.modelo, PR.ms[x.id].meses && `${PR.ms[x.id].meses} meses`].filter(Boolean).join(", "), String(x.id) === String(mid), () => troca(String(x.id)), falta(x.id))));
  pjEl("pr-titulo").textContent = noC ? "Preço do contrato" : `Preço: ${m.nome}`;
  pjEl("pr-sub").textContent = noC ? "O que depende da obra e da equipe. Digitado uma vez, vale para todas as gruas." : `${m.maquina.modelo || "Sem modelo"} · R${d.cenario.revisao} · TPU: ${prVersao(d.versao)}`;
  const aviso = t => box.appendChild(eqEl("p", "env-aviso", t));
  if (d.versao.status === "rascunho") aviso("TPU em rascunho: dá para calcular e conferir, mas a proposta não segue para a aprovação até ela ser publicada.");
  if (m?.mudou) aviso("A máquina mudou depois do último preço: confira e salve de novo.");
  if (noC ? d.maquinas.some(x => x.aproveitado) : m.aproveitado) aviso("Campos preenchidos com o que foi usado na revisão anterior: confira antes de salvar.");
  if (m && !m.maquina.valida) aviso("A configuração desta máquina ainda tem pendências na Engenharia.");
  if (m) box.appendChild(itensPr(m, mid));
  const form = eqEl("div", "pr-form"), nivel = noC ? "contrato" : "maquina"; form.id = "pr-form"; box.appendChild(form);
  const doNivel = d.campos.filter(c => (c.nivel === nivel && !c.no_contrato) || (noC && c.no_contrato)), grupos = [...new Set(d.campos.filter(c => doNivel.includes(c)).map(c => c.grupo))];
  if (!noC) d.campos.filter(c => c.no_contrato).forEach(c => { const v = prHerdado(c, mid); form.appendChild(eqEl("p", "secao-info", `${c.rotulo}: ${v ? c.nomes?.[v] || v : "não escolhida"} (em "Do contrato")`)); });
  grupos.forEach(g => {
    const cs = doNivel.filter(c => c.grupo === g && (c.no_contrato ? prVisivelTodos(c) : prVisivel(c, mid))); if (!cs.length) return;
    const fs = eqEl("fieldset", "pj-etapa"); fs.appendChild(eqEl("legend", "", g)); fs.dataset.grupo = g;
    // Aviso do banco sobre um campo (ponto em que a conta não bate com a de antes): sempre à vista, no alto do bloco
    cs.filter(c => d.alertas?.[c.id]).forEach(c => { const p = eqEl("p", "env-aviso pr-alerta", PR.res?.alertas?.[c.id] || d.alertas[c.id]); p.id = "pr-alerta-" + c.id; fs.appendChild(p); });
    cs.filter(c => c.no_contrato).forEach(c => fs.appendChild(porGrua(c)));
    const quem = cs.filter(c => c.tipo === "quem"), outros = cs.filter(c => c.tipo !== "quem" && !c.no_contrato && !c.de);
    if (outros.length) { const gr = eqEl("div", "pr-grade"); outros.forEach(c => gr.appendChild(campoPr(c, mid))); fs.appendChild(gr); }
    if (quem.length) fs.appendChild(quemPr(quem, cs, mid));
    const vazios = outros.filter(c => c.obrig && !c.auto && c.tipo === "num" && String((noC ? PR.ct : PR.ms[mid])[c.id] ?? "") === ""); if (vazios.length > 1) fs.appendChild(prBotao("Pôr 0 nos vazios deste bloco", () => {
      const dig = noC ? PR.ct : PR.ms[mid]; outros.forEach(c => { if (c.obrig && !c.auto && c.tipo === "num" && (dig[c.id] == null || dig[c.id] === "")) dig[c.id] = 0; }); prMudou(true); }, "pj-link"));
    form.appendChild(fs);
  });
  if (noC && d.iss) { const cx = eqEl("fieldset", "pj-etapa"); cx.id = "pr-iss"; form.prepend(cx); const g1 = form.querySelector("fieldset:not(#pr-iss)"); if (g1) g1.after(cx); desenhaIss(false); }
  const ac = eqEl("div", "env-acoes pj-acoes"); ac.append(prBotao("Salvar preço", salvarPr, "pc-primario", "pr-btn-salvar")); const msg = eqEl("p", "pr-msg"); msg.id = "pr-msg"; msg.setAttribute("role", "status"); ac.appendChild(msg); box.appendChild(ac);
  const res = eqEl("div"); res.id = "pr-resultado"; box.appendChild(res); desenhaResultadoPr();
  if (m?.historico.length) {
    const h = eqEl("details", "pj-hist"); h.id = "pr-historico"; h.appendChild(eqEl("summary", "", `Preços salvos (${m.historico.length})`));
    m.historico.forEach(c => {
      const l = eqEl("div", "pr-hist"); l.appendChild(eqEl("div", "", `${fmtDataHora(c.criado_em)} · ${c.criado_por} · mensal ${c.total_mensal == null ? "pendente" : fmtBRL(c.total_mensal)} · ${prVersao(c.versao)}`));
      l.append(prBotao("Ver", async () => { const j = await prPost("calculo", { id: c.id }); if (j.ok) mostrarResultadoPr(j.calculo.resultado, j.calculo, true); else pjStatus("Erro: " + j.error); }, "pj-link"),
               ...(c.rascunho ? [] : [prBotao("Refazer com a versão original", () => refazerPr(c), "pj-link")]), prBotao("Atualizar para a TPU atual", () => atualizarPr(c), "pj-link"));
      h.appendChild(l);
    });
    box.appendChild(h);
  }
}
// Campos à vista: só quando essa lista muda a tela se redesenha durante a digitação (redesenhar ao sair do campo perderia o clique no campo seguinte)
const prAssina = () => PR.d.campos.filter(c => (PR.aba === "c" ? c.nivel === "contrato" || c.no_contrato : c.nivel === "maquina") && (c.no_contrato ? prVisivelTodos(c) : prVisivel(c, PR.aba))).map(c => c.id).join();
const prVisivelTodos = c => PR.d.maquinas.some(m => prVale(c.se, prJunta(m.id)));
function prMudou(redesenha) { PR.mudou = true; if (redesenha) visibilidadePr(); else marcaVelho(); simularPr(); }
function marcaVelho() { document.querySelectorAll("#pr-resultado, #pr-espelho").forEach(e => e.classList.add("pr-velho")); }
// Um campo: seletor, texto ou número. Muda o digitado; seletor redesenha (pode abrir ou fechar outros)
function entradaPr(c, dig, id) {
  const e = document.createElement(c.tipo === "lista" ? "select" : "input"); e.id = id || "pr-c-" + c.id;
  if (c.tipo === "lista") { envOpcao(e, "", "Escolha"); c.opcoes.forEach(o => envOpcao(e, o, c.nomes?.[o] || o)); } else { e.autocomplete = "off"; if (c.tipo === "num") e.inputMode = "decimal"; }
  const v = c.auto ? prMaq(PR.aba)?.maquina[c.id] : dig[c.id]; e.value = v == null ? "" : typeof v === "number" ? String(v).replace(".", ",") : String(v);
  if (c.auto) { e.readOnly = true; e.tabIndex = -1; e.placeholder = "sem dado: peça à Engenharia"; return e; }
  if (c.tipo === "lista") e.addEventListener("change", () => { dig[c.id] = e.value; prMudou(true); });
  else { e.addEventListener("input", () => { dig[c.id] = e.value; e.classList.remove("pr-falta"); prMudou(prAssina() !== PR.assina); }); }
  return e;
}
function campoPr(c, mid) {
  const l = eqEl("label", "pj-campo"); l.htmlFor = "pr-c-" + c.id; l.appendChild(eqEl("span", "", c.rotulo + (c.un ? ` (${c.un})` : "") + (c.obrig && !c.auto ? " *" : "")));
  l.appendChild(entradaPr(c, c.nivel === "contrato" ? PR.ct : PR.ms[mid])); if (c.dica) l.appendChild(eqEl("small", "", c.dica));
  const ref = eqEl("small", "pr-ref", PR.res?.dicas?.[c.id] || ""); ref.id = "pr-ref-" + c.id; l.appendChild(ref); return l;   // referência calculada pelo banco, só para comparar
}
// Real ou Cliente: uma linha por item. Da Real abre o valor (ou diz o que entra); do cliente sai do preço
function quemPr(quem, cs, mid) {
  const t = eqEl("table", "pj-tabela pr-quem"), tr0 = eqEl("tr"); ["Item", "Quem fornece ou paga", "No preço"].forEach(x => tr0.appendChild(eqEl("th", "", x))); t.appendChild(tr0);
  quem.forEach(c => {
    const dig = c.nivel === "contrato" ? PR.ct : PR.ms[mid], v = dig[c.id] || "", tr = eqEl("tr"), seg = eqEl("div", "pc-seg" + (v ? "" : " pr-aberto")); seg.id = "pr-c-" + c.id; seg.setAttribute("role", "group"); seg.setAttribute("aria-label", c.rotulo);
    [["R", "Real"], ["C", "Cliente"]].forEach(([k, r]) => { const b = eqEl("button", v === k ? "ativa" : "", r); b.type = "button"; b.id = `pr-c-${c.id}-${k}`; b.setAttribute("aria-pressed", String(v === k)); b.addEventListener("click", () => { dig[c.id] = k; prMudou(true); }); seg.appendChild(b); });
    const tdS = eqEl("td"), tdV = eqEl("td"); tdS.appendChild(seg);
    if (v === "R") { const de = cs.filter(x => x.de === c.id); if (de.length) de.forEach(x => tdV.appendChild(campoPr(x, mid))); else tdV.appendChild(eqEl("span", "secao-info", c.efeito || "Entra no preço")); }
    else tdV.appendChild(eqEl("span", "secao-info", v === "C" ? "Fora do preço" : "Responda antes"));
    tr.append(eqEl("td", "", c.rotulo), tdS, tdV); t.appendChild(tr);
  });
  return t;
}
// Campo da grua que se escolhe na parte do contrato (todas lado a lado): vazio = igual à grua anterior
function porGrua(c) {
  const t = eqEl("table", "pj-tabela pr-quem"), h = eqEl("tr"); ["Grua", c.rotulo].forEach(x => h.appendChild(eqEl("th", "", x))); t.appendChild(h);
  PR.d.maquinas.forEach((m, i) => {
    const tr = eqEl("tr"), td = eqEl("td"), e = entradaPr(c, PR.ms[m.id], `pr-c-${c.id}-${m.id}`); e.setAttribute("aria-label", `${c.rotulo}: ${m.nome}`);
    if (c.heranca && i) { const ant = prHerdado(c, PR.d.maquinas[i - 1].id); e.options[0].textContent = `Igual à ${PR.d.maquinas[i - 1].nome}${ant ? ` (${c.nomes?.[ant] || ant})` : ""}`; }
    td.appendChild(e); tr.append(eqEl("td", "", m.nome), td); t.appendChild(tr);
  });
  return t;
}
// Peças da grua com preço na TPU, as que se cotam à parte e os itens acrescentados à mão
function itensPr(x, mid) {
  const m = x.maquina, it = eqEl("details", "pr-itens"), dig = PR.ms[mid]; it.open = !!m.sem_preco.length; it.appendChild(eqEl("summary", "", `Peças com preço: ${m.itens.length}` + (m.sem_preco.length ? ` · sem preço na TPU: ${m.sem_preco.length}` : "")));
  if (m.itens.length) it.appendChild(prTabela(["Qtd", "Item da TPU", "Vem de"], m.itens.map(i => [prNum(i.qtd), i.nome, i.de])));
  if (m.sem_preco.length) { it.appendChild(eqEl("p", "pj-sub", "Fora do preço, cotar à parte:")); const ul = eqEl("ul", "pj-pend"); m.sem_preco.forEach(k => ul.appendChild(eqEl("li", "pj-informe", `${prNum(k.qtd)} × ${k.nome}: ${k.nota}`))); it.appendChild(ul); }
  if (m.cobertos.length) { const ul = eqEl("ul", "pj-pend"); m.cobertos.forEach(k => ul.appendChild(eqEl("li", "", `${prNum(k.qtd)} × ${k.nome}: ${k.nota}`))); it.appendChild(ul); }
  const ex = eqEl("div", "pr-extras"), lista = eqEl("div"), sel = document.createElement("select"), qt = document.createElement("input"); sel.id = "pr-extra"; qt.id = "pr-extra-qtd"; qt.inputMode = "decimal"; qt.placeholder = "Qtd"; qt.className = "pj-qtd";
  sel.setAttribute("aria-label", "Item da TPU"); qt.setAttribute("aria-label", "Quantidade"); envOpcao(sel, "", "Acrescentar item da TPU"); PR.d.extras.forEach(k => envOpcao(sel, k.id, k.nome));
  const desenha = () => { lista.replaceChildren(); dig.extras.forEach((k, i) => { const l = eqEl("p", "pr-extra", `${prNum(k.qtd)} × ${PR.d.extras.find(z => z.id === k.ativo)?.nome || k.ativo} `); l.appendChild(prBotao("Tirar", () => { dig.extras.splice(i, 1); desenha(); prMudou(false); }, "pj-link")); lista.appendChild(l); }); };
  const linha = eqEl("div", "pr-extra-linha"); linha.append(sel, qt, prBotao("Acrescentar", () => {
    const q = Number(qt.value.replace(",", ".")); if (!sel.value || !(q > 0)) { prMsg("Escolha o item e a quantidade."); return; }
    dig.extras.push({ ativo: sel.value, qtd: q }); sel.value = qt.value = ""; pjStatus(""); desenha(); prMudou(false); }));
  ex.append(lista, linha); it.appendChild(ex); desenha(); return it;
}
// Conferência: o que o cliente lê e o que é só interno, sempre do último cálculo
function renderEspelho() {
  const box = pjEl("pr-espelho"), int = pjEl("pr-interno"), r = PR.res; box.replaceChildren(); int.replaceChildren(); box.classList.remove("pr-velho"); int.hidden = !r;
  box.append(eqEl("h4", "", "O que o cliente vai ler"), eqEl("p", "secao-info", "Espelho da proposta. Ninguém digita aqui."));
  if (!r) { box.appendChild(eqEl("p", "secao-info", "Calculando…")); return; }
  r.maquinas.forEach(m => {
    const d = eqEl("div", "pr-esp"); d.appendChild(eqEl("strong", "", `${m.nome}, ${prMaq(m.id)?.maquina.modelo || ""}`));
    m.espelho.forEach(l => { const x = eqEl("div", "pr-esp-l"), t = eqEl("span", "", l.t); t.appendChild(eqEl("small", "", l.s)); x.append(t, eqEl("span", "", l.valor == null ? "falta dado" : fmtBRL(l.valor))); d.appendChild(x); }); box.appendChild(d);
  });
  if (r.nota) { const d = eqEl("div", "pr-esp"); d.appendChild(eqEl("p", "", r.nota)); box.appendChild(d); }
  [["Por conta da Real", r.da_real], ["Por conta do cliente", r.do_cliente]].forEach(([t, l]) => { const d = eqEl("div", "pr-esp"); d.append(eqEl("strong", "", t), eqEl("p", "", l.length ? l.join("; ") + "." : "Nada marcado.")); box.appendChild(d); });
  int.append(eqEl("h4", "", "Só para vocês"), eqEl("p", "", r.interno), eqEl("p", "pr-tot", `Mensal: ${r.mensal == null || !r.completo ? "falta dado" : fmtBRL(r.mensal)} · Eventos: ${r.eventos == null || !r.completo ? "falta dado" : fmtBRL(r.eventos)}`));
  const vistos = new Set(), itens = r.maquinas.flatMap(m => (m.resultado.faltam || []).map(f => { const c = PR.d.campos.find(k => f.startsWith(`${k.grupo}: ${k.rotulo}`)); return { f, c, id: c?.nivel === "maquina" ? String(m.id) : "c", nome: c?.nivel === "maquina" ? m.nome : "" }; })).filter(x => { const k = x.id + x.f; if (vistos.has(k)) return false; vistos.add(k); return true; });
  if (itens.length) {
    const cx = eqEl("div", "pc-aviso-falta"); cx.appendChild(eqEl("strong", "", `Falta responder (${itens.length})`));
    itens.slice(0, 12).forEach(x => cx.appendChild(prBotao((x.nome ? x.nome + ", " : "") + x.f, () => { if (!x.c) return; PR.aba = x.c.no_contrato ? "c" : x.id; renderPreco(); const e = pjEl("pr-c-" + x.c.id) || pjEl(`pr-c-${x.c.id}-${x.id}`) || document.querySelector(`[id^="pr-c-${x.c.id}-"]`); e?.scrollIntoView({ block: "center" }); (e?.matches("input,select") ? e : e?.querySelector("button"))?.focus({ preventScroll: true }); }, "pj-link")));
    if (itens.length > 12) cx.appendChild(eqEl("p", "", `e mais ${itens.length - 12}.`)); int.appendChild(cx);
  }
  const pend = [...new Set(r.maquinas.flatMap(m => m.resultado.pendentes || []))]; pend.forEach(t => int.appendChild(eqEl("p", "pc-aviso-falta", t)));
}
// ---------- ISS da obra (v7.8.0) ----------
// A regra (CNO → código de serviço → alíquota da cidade) é do banco, estoque.iss_da_obra. Aqui: perguntar o CNO, mostrar as alíquotas com a
// data-base, pôr o valor nos campos de ISS e deixar corrigir a cidade.
const ISS_CAMPOS = ["iss_locacao", "iss_montagem"];
const issPct = v => prNum(v) + "%", issVals = g => (g.valores.length ? g.valores.map(x => issPct(x.valor) + (g.valores.length > 1 ? ` (${x.codigo})` : "")).join(" ou ") : "sem alíquota");
function issUsar(v) { ISS_CAMPOS.forEach(k => { PR.ct[k] = v === "" ? "" : Number(v); }); ISS_CAMPOS.map(prCampo).filter(Boolean).forEach(e => { e.value = String(v).replace(".", ","); e.dispatchEvent(new Event("input")); }); }
function issBase(b) {
  const p = eqEl("p", "secao-info pr-base", b?.tabela_de ? `Data-base: tabela do governo de ${fmtDia(b.tabela_de)}, carregada em ${fmtDia(new Date(b.carregada_em).toLocaleDateString("en-CA"))}. ` : "A tabela do governo ainda não foi carregada. ");
  if (/^https:\/\//.test(b?.link || "")) { const a = eqEl("a", "", "Ver se há tabela nova"); a.href = b.link; a.target = "_blank"; a.rel = "noopener"; p.appendChild(a); }
  return p;
}
function issTabela(grupos) {
  return prTabela(["Código", "Alíquota", "De onde vem"], grupos.map(g => {
    const o = eqEl("div", "", g.editada == null ? (g.oficial.length ? "Tabela do governo" : "Não está na tabela do governo") : `${g.por}, ${fmtDataHora(g.em)}: ${g.fonte}` + (g.oficial.length ? `. No governo: ${[...new Set(g.oficial.map(x => issPct(x.valor)))].join(" e ")}` : ""));
    if (g.oficial_mudou) o.appendChild(eqEl("p", "mp-aviso", "A alíquota do governo mudou depois desta edição: confira."));
    return [`${g.grupo}: ${g.nome}`, issVals(g), o];
  }), "pr-v2");
}
// Alíquotas de uma cidade: grava só o que mudou; campo vazio volta para a do governo
function issEditar(c, extra, depois) {
  const nova = !c.id, v = Object.fromEntries((c.grupos || []).map(g => ["g" + g.grupo.replace(".", ""), g.valores.length === 1 ? g.valores[0].valor : null]));
  abrirForm({ titulo: nova ? `ISS de ${c.nome ? `${c.nome}/${c.uf || "?"}` : "cidade nova"}` : `ISS de ${c.nome}/${c.uf}`, sub: "Vale para os próximos preços desta cidade; os já salvos não mudam. A alíquota do governo continua guardada: deixe vazio para voltar a ela.",
    defs: [...(nova ? [{ id: "cidade", rotulo: "Cidade", obrigatorio: true }, { id: "uf", rotulo: "UF", obrigatorio: true }] : []), { id: "g0702", rotulo: "07.02, obra com CNO (%)", tipo: "numero", ponto: true }, { id: "g1104", rotulo: "11.04, sem CNO (%)", tipo: "numero", ponto: true },
      { id: "g1414", rotulo: "14.14, guindaste e içamento (%)", tipo: "numero", ponto: true }, { id: "fonte", rotulo: "De onde veio (lei, site da prefeitura, contabilidade…)", obrigatorio: true }],
    valores: { ...v, cidade: c.nome, uf: c.uf },
    salvar: d => { const val = {}; [["g0702", "07.02"], ["g1104", "11.04"], ["g1414", "14.14"]].forEach(([k, g]) => { if (d[k] !== (v[k] ?? null)) val[g] = d[k]; }); return prPost("iss_editar", { id: c.id || null, cidade: d.cidade, uf: d.uf, valores: val, fonte: d.fonte, ...extra }); },
    feito: "Alíquotas salvas.", depois });
}
function desenhaIss(aplicar) {
  const i = PR.d.iss, box = pjEl("pr-iss"); if (!box) return; box.replaceChildren(eqEl("legend", "", "ISS da obra")); if (!i) { box.hidden = true; return; }
  const troca = novo => { PR.d.iss = novo; desenhaIss(true); prVelho(); };
  box.appendChild(eqEl("p", "pj-sub", "A obra tem CNO (Cadastro Nacional de Obras)?"));
  const ac = eqEl("div", "env-acoes pr-cno"); [["sim", "Sim"], ["nao", "Não"], ["nao_sei", "Não sei"]].forEach(([k, t]) => { const b = prBotao(t, async () => {
    ac.querySelectorAll("button").forEach(x => { x.disabled = true; }); const j = await prPost("obra_cno", { obra_id: i.obra_id, cno: k }); if (!j.ok) { ac.querySelectorAll("button").forEach(x => { x.disabled = false; }); prMsg("CNO não salvo: " + j.error); return; } troca(j.iss); }, "pj-aba" + (i.cno === k ? " ativa" : "")); b.setAttribute("aria-pressed", String(i.cno === k)); ac.appendChild(b); });
  box.appendChild(ac); if (i.cno_numero) box.appendChild(eqEl("p", "secao-info", `CNO ${i.cno_numero}`));
  box.appendChild(eqEl("p", i.confirmar || ["fora", "falta", "sem_cidade"].includes(i.situacao) ? "env-aviso" : "pr-iss-txt", (i.valor != null ? `ISS ${issPct(i.valor)}. ` : "") + i.texto));
  if (i.opcoes.length) { const s = document.createElement("select"); s.id = "pr-iss-op"; s.setAttribute("aria-label", "Código do serviço na nota"); envOpcao(s, "", "Qual código vai na nota?"); i.opcoes.forEach((o, k) => envOpcao(s, k, `${o.codigo}: ${issPct(o.valor)}`)); s.addEventListener("change", () => { if (s.value !== "") issUsar(i.opcoes[s.value].valor); }); box.appendChild(s); }
  if (i.grupos.length) box.appendChild(issTabela(i.grupos));
  if (i.lugar) box.appendChild(prBotao(i.municipio_id ? `Corrigir alíquotas de ${i.lugar}` : `Cadastrar alíquotas de ${i.lugar}`, () => issEditar({ id: i.municipio_id, nome: i.cidade, uf: i.uf, grupos: i.grupos }, { obra_id: i.obra_id }, j => troca(j.iss)), "pj-link", "pr-iss-editar"));
  box.appendChild(issBase(i.base));
  const { e } = lerPreco(), usado = e.iss_locacao; if (aplicar && i.valor != null) issUsar(i.valor); else if (aplicar) issUsar("");
  else if (usado == null && i.valor != null) { const m = PR.mudou; issUsar(i.valor); PR.mudou = m; }   // preencher sozinho não conta como mudança da pessoa
  else if (usado != null && i.valor != null && usado !== Number(i.valor) && !i.opcoes.some(o => Number(o.valor) === usado)) { const p = eqEl("p", "env-aviso", `Este preço está com ISS de ${issPct(usado)}, e a regra indica ${issPct(i.valor)}. `); p.appendChild(prBotao(`Usar ${issPct(i.valor)}`, () => { issUsar(i.valor); p.remove(); }, "pj-link")); box.appendChild(p); }
  box.hidden = !!e.regime && e.regime === "RENTAL";   // RENTAL é sem serviço: sem ISS
}
// Tela "ISS por município": busca, alíquotas, edição e histórico
async function abrirIss(texto = "") {
  pjStatus("Carregando…"); const j = await prPost("iss_buscar", { texto }); if (!j.ok) { pjStatus("Erro: " + j.error); return; } pjStatus(""); pjView("iss");
  const box = pjEl("pr-iss-corpo"), res = eqEl("div"); res.id = "pr-iss-res"; box.replaceChildren(issBase(j.base));
  const b = document.createElement("input"); b.type = "search"; b.id = "pr-iss-busca"; b.placeholder = "Procurar cidade"; b.setAttribute("aria-label", "Procurar cidade"); b.value = texto; let t = null, seq = 0;
  const lista = async v => { const n = ++seq, r = await prPost("iss_buscar", { texto: v }, true); if (n !== seq) return; if (r.ok) mostra(r, v); else pjStatus("Erro: " + r.error); };
  b.addEventListener("input", () => { clearTimeout(t); t = setTimeout(() => lista(b.value.trim()), 350); });
  const de_novo = () => lista(b.value.trim()), mostra = (r, v) => {
    res.replaceChildren(eqEl("p", "pj-sub", v ? `${r.cidades.length === 30 ? "Primeiras 30 cidades" : r.cidades.length + (r.cidades.length === 1 ? " cidade" : " cidades")} com "${v}"` : "Cidades das nossas obras e as corrigidas"));
    r.fora.forEach(c => { const p = eqEl("p", "env-aviso", `${c.cidade}${c.uf ? "/" + c.uf : ""}: temos obra lá, e a cidade não está na tabela. `); p.appendChild(prBotao("Cadastrar alíquotas", () => issEditar({ nome: c.cidade, uf: c.uf }, {}, de_novo), "pj-link")); res.appendChild(p); });
    r.cidades.forEach(c => { const d = eqEl("section", "pr-cidade"); d.append(eqEl("h4", "", `${c.nome}/${c.uf}`), issTabela(c.grupos)); const ac = eqEl("div", "env-acoes"), h = eqEl("div");
      ac.append(prBotao("Corrigir alíquotas", () => issEditar(c, {}, de_novo), "pj-link"), prBotao("Histórico", async () => { if (h.childElementCount) { h.replaceChildren(); return; } const x = await prPost("iss_cidade", { id: c.id }); if (!x.ok) { pjStatus("Erro: " + x.error); return; }
        h.replaceChildren(...(x.cidade.historico.length ? x.cidade.historico.map(e => eqEl("p", "env-sub", `${fmtDataHora(e.em)} · ${e.usuario} · ${e.grupo}: ${e.aliquota == null ? "voltou para a do governo" : issPct(e.aliquota)} · ${e.fonte}`)) : [eqEl("p", "secao-info", "Nenhuma correção.")])); }, "pj-link")); d.append(ac, h); res.appendChild(d); });
  };
  box.append(b, prBotao("+ Cidade fora da tabela", () => issEditar({}, {}, de_novo), "", "pr-iss-nova"), res); mostra(j, texto);
}
// Mudou algum campo: o resultado na tela deixa de valer
function prVelho() { prMudou(false); }
async function simularPr(agora) {
  clearTimeout(PR.timer);
  PR.timer = setTimeout(async () => {
    const { e, maquinas, erro } = lerPreco(), seq = PR.seq = (PR.seq || 0) + 1; if (erro) { prMsg(erro.texto); pjEl("pr-c-" + erro.id)?.classList.add("pr-falta"); return; }
    const j = await prPost("cenario_simular", { cenario_id: PR.d.cenario.id, contrato: e, maquinas }, true); if (seq !== PR.seq || PJ.view !== "preco" || !PR.d) return;
    if (!j.ok) { prMsg("Não calculado: " + j.error); return; }
    PR.res = j; if (/^(Não calculado|.*número inválido)/.test(pjEl("pr-msg")?.textContent || "")) prMsg(""); renderEspelho(); desenhaResultadoPr(); document.querySelectorAll("#pr-form .pr-ref").forEach(x => { x.textContent = j.dicas?.[x.id.slice(7)] || ""; }); document.querySelectorAll("#pr-form .pr-alerta").forEach(x => { x.textContent = j.alertas?.[x.id.slice(10)] || x.textContent; });
    document.querySelectorAll("#pr-maq-lista .pc-item").forEach((b, i) => { const id = i ? PR.d.maquinas[i - 1].id : "c", al = PR.d.campos.filter(c => c.nivel === (i ? "maquina" : "contrato")).map(c => `${c.grupo}: ${c.rotulo}`); b.classList.toggle("pc-falta", j.maquinas.some(m => (!i || m.id === id) && (m.resultado.faltam || []).some(f => al.some(a => f.startsWith(a))))); });
  }, agora ? 0 : 600);
}
async function salvarPr() {
  const { e, maquinas, erro } = lerPreco(); if (erro) { prMsg(erro.texto); pjEl("pr-c-" + erro.id)?.focus(); return; }
  const b = pjEl("pr-btn-salvar"), aba = PR.aba; b.disabled = true; prMsg("Salvando…");
  const j = await prPost("cenario_salvar", { cenario_id: PR.d.cenario.id, contrato: e, maquinas }); b.disabled = false;
  if (!j.ok) { prMsg("Não salvo: " + j.error); return; }
  PR.mudou = false; await abrirPreco(PR.maq, aba); prMsg(PR.d.maquinas.length > 1 ? "Preço salvo para todas as gruas." : "Preço salvo.");
}
// Embaixo do formulário: totais por grua (contrato) ou o orçamento da grua escolhida
function desenhaResultadoPr() {
  const box = pjEl("pr-resultado"), r = PR.res; if (!box) return; box.replaceChildren(); box.classList.remove("pr-velho"); if (!r) return;
  if (PR.aba === "c") {
    if (!r.completo) return;
    box.append(eqEl("p", "pj-sub", PR.mudou ? "Por grua (ainda não salvo)" : "Por grua"), prTabela(["", "Mensal", "Eventos"], [...r.maquinas.map(m => [m.nome, m.resultado.blocos[0].total == null ? "pendente" : fmtBRL(m.resultado.blocos[0].total), m.resultado.blocos[1].total == null ? "pendente" : fmtBRL(m.resultado.blocos[1].total)]),
      { cls: "pr-total", cel: ["Total", r.mensal == null ? "pendente" : fmtBRL(r.mensal), r.eventos == null ? "pendente" : fmtBRL(r.eventos)] }], "pr-num")); return;
  }
  const m = r.maquinas.find(x => String(x.id) === String(PR.aba)), at = prMaq(PR.aba)?.atual; if (m) mostrarResultadoPr(m.resultado, !PR.mudou && at && m.resultado.completo ? at : null);
}
function mostrarResultadoPr(r, calc, rolar) {
  const box = pjEl("pr-resultado"); box.replaceChildren(); box.classList.remove("pr-velho");
  if (!r.completo) {
    box.appendChild(eqEl("p", "pj-sub", "Falta informar:")); const ul = eqEl("ul", "pj-pend"); (r.faltam || []).forEach(t => ul.appendChild(eqEl("li", "pj-informe", t))); box.appendChild(ul);
    if (rolar) box.scrollIntoView({ block: "center" }); return;
  }
  box.appendChild(eqEl("h4", "", calc ? `Preço salvo por ${calc.criado_por} em ${fmtDataHora(calc.criado_em)}` : "Resultado (ainda não salvo)"));
  if (calc) box.appendChild(eqEl("p", "secao-info", `TPU: ${prVersao(calc.versao)}`));
  if (calc?.obs) box.appendChild(eqEl("p", "env-aviso", calc.obs));
  [...(r.pendentes || []), ...(r.avisos || [])].forEach(t => box.appendChild(eqEl("p", "env-aviso", t)));
  r.blocos.forEach(b => {
    box.appendChild(eqEl("p", "pj-sub", b.titulo));
    const qtd = b.linhas.some(l => l.qtd != null), ls = b.linhas.map(l => [l.rotulo, ...(qtd ? [prNum(l.qtd)] : []), l.un || "", l.valor == null ? eqEl("span", "pj-informe", l.informe || "informe") : fmtBRL(l.valor)]);
    if ("total" in b) ls.push({ cls: "pr-total", cel: ["Total", "", "", b.total == null ? "pendente" : fmtBRL(b.total)] });
    box.appendChild(prTabela(["", ...(qtd ? ["Qtd"] : []), "Un.", "Valor"], ls, qtd ? "pr-val4" : "pr-val3"));
  });
  if (r.formacao) box.append(eqEl("p", "pj-sub", "Formação do preço"), prTabela(r.formacao.colunas, r.formacao.linhas.map(l => l.map((v, i) => (i && v != null ? prNum(v, 2) : v ?? "—"))), "pr-num"));
  if (PR.acesso?.admin) box.appendChild(prBotao("Ver a conta aberta (mapa e itemizada)", () => abrirMapa(calc && !PR.mudou ? { id: calc.id } : { cenario_id: PR.d.cenario.id, maquina_id: Number(PR.aba), contrato: lerPreco().e, maquinas: lerPreco().maquinas }, "preco"), "", "pr-ver-conta"));
  const det = eqEl("details", "pr-comp"); det.appendChild(eqEl("summary", "", "Composição"));
  (r.composicao || []).forEach(c => { det.appendChild(eqEl("p", "pj-sub", `${c.titulo}: ${c.total == null ? "pendente" : fmtBRL(c.total)}`));
    det.appendChild(prTabela(["", "Qtd", "Un.", "Unitário", "Total"], c.linhas.map(l => [l.rotulo, l.qtd == null ? "" : prNum(l.qtd), l.un || "", l.unitario == null ? "" : prNum(l.unitario), fmtBRL(l.total)]), "pr-val5")); });
  box.appendChild(det); if (rolar) box.scrollIntoView({ block: "start" });
}
const prDif = ls => prTabela(["", "Antes", "Depois", "Diferença"], ls.map(l => [l.rotulo, l.antes == null ? "—" : fmtBRL(l.antes), l.depois == null ? "—" : fmtBRL(l.depois), l.dif == null ? "—" : fmtBRL(l.dif)]), "pr-num");
async function refazerPr(c) {
  const j = await prPost("refazer", { id: c.id }); if (!j.ok) { pjStatus("Erro: " + j.error); return; }
  mostrarResultadoPr(j.resultado, c, true); const box = pjEl("pr-resultado");
  box.prepend(eqEl("p", j.igual ? "pj-ok" : "pj-erro", j.igual ? `Refeito com a TPU original (${j.versao.nome}): resultado idêntico.` : "Atenção: refeito com a TPU original, o resultado saiu diferente."), ...(j.igual ? [] : [prDif(j.diferenca)]));
}
async function atualizarPr(c) {
  const j = await prPost("atualizar", { id: c.id }); if (!j.ok) { pjStatus("Erro: " + j.error); return; }
  mostrarResultadoPr(j.resultado, null, true); if (!j.resultado.completo) return;
  const box = pjEl("pr-resultado"), alto = eqEl("div", "pr-atual"); alto.appendChild(eqEl("p", "pj-sub", `De ${j.de.nome} para ${prVersao(j.versao)}`));
  alto.appendChild(j.diferenca.length ? prDif(j.diferenca) : eqEl("p", "secao-info", "Nenhum valor muda."));
  alto.appendChild(eqEl("p", "secao-info", "Usa a máquina e os dados daquele preço. O preço antigo continua guardado."));
  alto.appendChild(prBotao("Salvar como preço novo", async ev => { ev.target.disabled = true; const s = await prPost("atualizar", { id: c.id, salvar: true }); if (!s.ok) { ev.target.disabled = false; pjStatus("Não salvo: " + s.error); return; } await abrirPreco(PR.maq, PR.aba); pjStatus("Preço atualizado e salvo."); }));
  box.prepend(alto);
}

// ---------- TPU: versões, valores, ligações e permissões (só o administrador de preços) ----------
const PR_ABAS = [["parametros", "Valores"], ["ativos", "Máquinas e acessórios"], ["gruas", "Por grua"], ["ligacoes", "Peças ligadas"], ["comparar", "Comparar versões"], ["acesso", "Permissões"]];
const PR_FONTES = { base: "Base", movel: "Base sobre trilho", codigo: "Peça", quadro: "Quadro da torre", reforco: "Reforço do quadro" };
const prPct = un => /^fração/.test(un || "");
async function abrirTpu(id) {
  pjStatus("Carregando a TPU…"); const l = await prPost("tpu_listar"); if (!l.ok) { pjStatus("Erro: " + l.error); return; }
  const v = l.versoes.find(x => x.id === (id ?? PR.tpu?.v?.id)) || l.versoes[0]; if (!v) { pjStatus("Nenhuma TPU cadastrada."); return; }
  const j = await prPost("tpu_ver", { id: v.id }); if (!j.ok) { pjStatus("Erro: " + j.error); return; }
  PR.tpu = { versoes: l.versoes, v, d: j, busca: PR.tpu?.busca || "" }; pjStatus(""); renderTpu(); pjView("tpu");
}
function renderTpu() {
  const { versoes, v } = PR.tpu, box = pjEl("pr-tpu-corpo"), rasc = v.status === "rascunho"; box.replaceChildren();
  const l = eqEl("label", "campo-label", "Versão"), sel = document.createElement("select"); l.htmlFor = sel.id = "pr-tpu-versao"; versoes.forEach(x => envOpcao(sel, x.id, prVersao(x))); sel.value = v.id; sel.addEventListener("change", () => abrirTpu(Number(sel.value)));
  box.append(l, sel, eqEl("p", "secao-info", [v.origem, v.obs, `criada por ${v.criado_por} em ${fmtDataHora(v.criado_em)}`, v.publicado_em ? `publicada por ${v.publicado_por} em ${fmtDataHora(v.publicado_em)}` : "", `${v.calculos} preços calculados`].filter(Boolean).join(" · ")));
  if (!rasc) box.appendChild(eqEl("p", "secao-info", "Versão publicada não muda. Para corrigir um valor, crie uma versão nova a partir dela."));
  const ac = eqEl("div", "env-acoes"), faz = async (modo, dados, feito, vai) => { const j = await prPost(modo, dados); if (!j.ok) { pjStatus("Não feito: " + j.error); return; } if (!vai) PR.tpu.v = {}; await abrirTpu(vai ? j.versao.id : undefined); pjStatus(feito); };
  ac.appendChild(prBotao("Nova versão a partir desta", () => { const n = prompt("Nome da nova versão", ""); if (n?.trim()) faz("tpu_nova", { id: v.id, nome: n.trim() }, "Versão criada em rascunho.", true); }, "", "pr-tpu-nova"));
  if (rasc) ac.append(prBotao("Publicar", () => { if (confirm(`Publicar "${v.nome}"? Depois disso ela não muda nunca mais, e os próximos preços passam a usá-la.`)) faz("tpu_publicar", { id: v.id }, "Versão publicada e em uso. Baixe agora o pacote de recuperação e guarde na pasta privada.", true); }, "pj-confirmar", "pr-tpu-publicar"));
  if (rasc && !v.calculos && versoes.length > 1) ac.append(prBotao("Apagar rascunho", () => { if (confirm(`Apagar o rascunho "${v.nome}"? Não dá para desfazer.`)) faz("tpu_excluir", { id: v.id }, "Rascunho apagado."); }, "pj-apagar"));
  if (!rasc && !v.vigente) ac.append(prBotao("Voltar a usar esta", () => { if (confirm(`Usar "${v.nome}" nos próximos preços?`)) faz("tpu_vigente", { id: v.id }, "Esta versão voltou a ser a usada.", true); }));
  ac.append(prBotao("Ver a conta num exemplo", () => abrirMapa({ versao_id: v.id }, "tpu"), "", "pr-tpu-mapa"));
  ac.append(prBotao("Baixar pacote de recuperação", baixarPacote, "", "pr-tpu-pacote")); box.appendChild(ac);
  const abas = eqEl("div", "pj-abas"); abas.setAttribute("role", "tablist");
  PR_ABAS.forEach(([k, t]) => { const b = prBotao(t, () => { PR.aba = k; renderTpu(); }, "pj-aba" + (PR.aba === k ? " ativa" : "")); b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(PR.aba === k)); abas.appendChild(b); }); box.appendChild(abas);
  const corpo = eqEl("div"); corpo.id = "pr-tpu-aba";
  if (["parametros", "ativos", "ligacoes"].includes(PR.aba)) {
    const b = document.createElement("input"); b.type = "search"; b.id = "pr-tpu-busca"; b.placeholder = "Procurar"; b.setAttribute("aria-label", "Procurar"); b.value = PR.tpu.busca; b.addEventListener("input", () => { PR.tpu.busca = b.value; tabelaTpu(corpo, rasc); }); box.appendChild(b);
  }
  box.appendChild(corpo); tabelaTpu(corpo, rasc);
}
async function baixarPacote() {
  const j = await prPost("tpu_pacote", { id: PR.tpu.v.id }); if (!j.ok) { pjStatus("Não baixado: " + j.error); return; }
  const u = URL.createObjectURL(new Blob([JSON.stringify(j.pacote)], { type: "application/json" })), a = document.createElement("a"); a.href = u; a.download = `TPU ${PR.tpu.v.nome.replace(/[\\/:*?"<>|]/g, "-")}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000);
  pjStatus("Pacote baixado. Ele contém todos os valores: guarde na pasta privada e apague da pasta de downloads.");
}
// Salva uma linha da TPU e redesenha
function editarTpu(titulo, sub, defs, valores, tabela, chave, conv, depois) {
  abrirForm({ titulo, sub, defs, valores, salvar: async v => prPost("tpu_salvar", { versao_id: PR.tpu.v.id, tabela, chave, valores: conv ? conv(v) : v }), feito: "Alterado.", depois: depois || (() => abrirTpu(PR.tpu.v.id)) });
}
function formParametro(x, depois) {
  const pct = prPct(x.unidade), un = pct ? x.unidade.replace("fração", "%") : x.unidade || "";
  editarTpu(x.rotulo, [x.grupo, un].filter(Boolean).join(" · "), [{ id: "valor", rotulo: "Valor", tipo: "numero", ponto: pct || x.unidade === "×" }, { id: "obs", rotulo: "Observação" }], { valor: pct ? praPct(x.valor) : x.valor, obs: x.obs }, "parametros", x.chave, v => ({ ...v, valor: pct ? dePct(v.valor) : v.valor }), depois);
}
function formAtivo(x, depois) {
  editarTpu(x.nome, "Mudar o inflator exige o motivo.", [{ id: "usada", rotulo: "Valor da usada (R$)", tipo: "numero" }, { id: "nova", rotulo: "Valor de reposição, nova (R$)", tipo: "numero" }, { id: "nova_fonte", rotulo: "De onde veio o valor de nova (cotação e data)" },
    { id: "parte_nova", rotulo: "Parte nova (%)", tipo: "numero", ponto: true }, { id: "inflator", rotulo: "Inflator", tipo: "numero", ponto: true, obrigatorio: true }, { id: "motivo", rotulo: "Motivo do inflator" }], { ...x, parte_nova: praPct(x.parte_nova) }, "ativos", x.id, v => ({ ...v, parte_nova: dePct(v.parte_nova ?? 0) }), depois);
}
function formGrua(g, depois) { editarTpu(g.modelo, "", PR.tpu.d.colunas_gruas.map(([k, t]) => ({ id: k, rotulo: t, tipo: "numero" })), g, "gruas", g.modelo, null, depois); }
const dePct = v => (v == null ? null : Number((v / 100).toFixed(12))), praPct = v => (v == null ? null : Number((v * 100).toFixed(10)));
function tabelaTpu(box, rasc) {
  const d = PR.tpu.d, b = semAcentoPr(PR.tpu.busca), acha = (...t) => !b || semAcentoPr(t.join(" ")).includes(b); box.replaceChildren();
  // Editar fica junto do nome: a última coluna some no celular
  const ed = (n, f) => { if (!rasc) return n; const c = eqEl("div", "pr-nome", n + " "); c.appendChild(prBotao("Editar", f, "pj-link")); return c; }, quem = x => (x.atualizado_por && x.atualizado_por !== "carga" ? `${x.atualizado_por}, ${fmtDataHora(x.atualizado_em)}` : x.origem || "");
  if (PR.aba === "parametros") {
    [...new Set(d.parametros.map(x => x.grupo))].forEach(g => {
      const ls = d.parametros.filter(x => x.grupo === g && acha(g, x.rotulo)); if (!ls.length) return;
      box.append(eqEl("p", "pj-sub", g), prTabela(["", "Valor", "Unidade", "Origem"], ls.map(x => {
        const pct = prPct(x.unidade), un = pct ? x.unidade.replace("fração", "%") : x.unidade || "";
        return [ed(x.rotulo + (x.obs ? ` (${x.obs})` : ""), () => formParametro(x)),
          x.valor == null ? eqEl("span", "pj-informe", "informe") : prNum(pct ? praPct(x.valor) : x.valor, 6), un, quem(x)];
      }), "pr-v2"));
    });
  } else if (PR.aba === "ativos") {
    box.appendChild(eqEl("p", "secao-info", d.ajuda_ativos || ""));
    [["grua", "Partes giratórias"], ["item", "Acessórios"]].forEach(([tp, t]) => {
      const ls = d.ativos.filter(x => x.tipo === tp && acha(x.nome)); if (!ls.length) return;
      box.append(eqEl("p", "pj-sub", t), prTabela(["", "Usada", "Nova", "Parte nova", "Inflator", "Comercial", "Motivo e origem"], ls.map(x => [ed(x.nome, () => formAtivo(x)), x.usada == null ? "cotar" : fmtBRL(x.usada), x.nova == null ? "—" : fmtBRL(x.nova), prNum(praPct(x.parte_nova), 2) + "%", prNum(x.inflator, 6),
        x.comercial == null ? "—" : fmtBRL(x.comercial), [x.motivo, quem(x)].filter(Boolean).join(" · ")]), "pr-ativos"));
    });
  } else if (PR.aba === "gruas") {
    d.gruas.forEach(g => { const s = eqEl("details", "pr-grua"); s.appendChild(eqEl("summary", "", g.modelo + (g.abas?.length ? "" : " (só na TPU)")));
      s.appendChild(prTabela(null, d.colunas_gruas.map(([k, t]) => [t, g[k] == null ? "—" : prNum(g[k], 6)]), "pr-v2"));
      if (rasc) s.appendChild(prBotao("Editar", () => formGrua(g))); box.appendChild(s); });
  } else if (PR.aba === "ligacoes") {
    const nome = i => d.ativos.find(a => a.id === i)?.nome, itens = d.ativos.filter(a => a.tipo === "item").map(a => ({ id: a.id, rotulo: a.nome }));
    const form = (x, novo) => editarTpu(novo ? "Ligar uma peça" : `${PR_FONTES[x.fonte]}: ${x.chave}`, "Escolha o item de preço, ou deixe vazio e escreva por que não tem.", [...(novo ? [{ id: "chave", rotulo: "Código C da peça", obrigatorio: true }] : []), { id: "ativo_id", rotulo: "Item da TPU", tipo: "lista", opcoes: itens },
      { id: "por_item", rotulo: "Quantas peças formam 1 item", tipo: "numero", obrigatorio: true }, { id: "nota", rotulo: "Observação" }], novo ? { por_item: 1 } : x, "ligacoes", null, v => ({ ...v, fonte: x.fonte, chave: novo ? v.chave : x.chave, so_base: x.so_base || "", coberto: !!x.coberto }));
    if (rasc) box.appendChild(prBotao("+ Ligar uma peça", () => form({ fonte: "codigo" }, true)));
    box.appendChild(prTabela(["Na máquina", "Item da TPU", "Peças por item", "Observação"], d.ligacoes.filter(x => acha(x.chave, nome(x.ativo_id), x.nota)).map(x => [ed(`${PR_FONTES[x.fonte]}: ${x.chave}${x.so_base ? ` (com ${x.so_base})` : ""}`, () => form(x)),
      x.ativo_id ? nome(x.ativo_id) : eqEl("span", "pj-informe", "sem preço"), prNum(x.por_item), x.nota || ""])));
  } else if (PR.aba === "comparar") {
    const s = [0, 1].map(i => { const e = document.createElement("select"); e.id = "pr-cmp-" + i; e.setAttribute("aria-label", i ? "Versão nova" : "Versão antiga"); PR.tpu.versoes.forEach(x => envOpcao(e, x.id, prVersao(x))); return e; }), saida = eqEl("div"); s[1].value = PR.tpu.v.id; if (PR.tpu.v.baseada_em) s[0].value = PR.tpu.v.baseada_em;
    box.append(s[0], s[1], prBotao("Comparar", async () => { const j = await prPost("tpu_comparar", { a: Number(s[0].value), b: Number(s[1].value) }); if (!j.ok) { pjStatus("Erro: " + j.error); return; }
      const f = v => (v == null ? "—" : typeof v === "number" ? prNum(v, 6) : v);
      saida.replaceChildren(j.linhas.length ? prTabela(["", "", j.a.nome, j.b.nome], j.linhas.map(x => [x.tabela, x.rotulo, f(x.antes), f(x.depois)])) : eqEl("p", "secao-info", "As duas versões têm os mesmos valores.")); }, "", "pr-cmp-ok"), saida);
  } else prPost("acesso_listar").then(j => {
    if (PR.aba !== "acesso") return; if (!j.ok) { pjStatus("Erro: " + j.error); return; }
    const desenha = us => { box.replaceChildren(eqEl("p", "secao-info", "Só aparecem logins pessoais do Comercial e administradores. Login genérico (comercial, engenharia…) não recebe esta permissão."));
      const cx = (u, k) => { const c = document.createElement("input"); c.type = "checkbox"; c.checked = u[k]; c.disabled = u.usuario === ENV.usuario || (k === "admin" && !/admin/.test(u.grupos)); c.setAttribute("aria-label", `${u.usuario}: ${k === "preco" ? "vê preços" : "administra a TPU"}`);
        c.addEventListener("change", async () => { const n = { preco: u.preco, admin: u.admin, [k]: c.checked }; if (k === "admin" && c.checked) n.preco = true; if (!n.preco) n.admin = false; const r = await prPost("acesso_salvar", { usuario: u.usuario, ...n }); if (!r.ok) { c.checked = !c.checked; pjStatus("Não feito: " + r.error); return; } desenha(r.usuarios); pjStatus("Permissão alterada."); }); return c; };
      box.appendChild(prTabela(["Login", "Grupos", "Vê preços", "Administra a TPU"], us.map(u => [u.usuario, u.grupos, cx(u, "preco"), cx(u, "admin")]))); };
    desenha(j.usuarios); });
}
// ---------- Conta aberta: mapa (caixas que abrem) e conta detalhada (itemizada) ----------
// A árvore vem pronta do banco e É a própria conta: nó = { id, r: rótulo, op, un, v: valor, f: filhas, o: origem { t, k }, a: atenção }.
// op "ref" repete uma caixa que está aberta em outro lugar. Aqui não há conta nenhuma: só o desenho do que o servidor calculou.
const MP = { pedido: null, volta: "projeto", d: null, defs: null, vista: "mapa", raiz: null, abertos: new Set(), antes: null, busca: "", soAtencao: false };
const MP_ORIGEM = { tpu: ["TPU", "tpu"], grua: ["TPU, desta grua", "tpu"], ativo: ["TPU, valor do bem", "tpu"], digitado: ["Digitado na proposta", "dig"], maquina: ["Vem da máquina", "maq"], fixo: ["Número fixo", "fix"] };
const MP_SINAL = { soma: "+", menos: "−", mult: "×", div: "÷" };
function mpValor(n) {
  const u = n.un || "", v = n.v;
  if (/^R\$/.test(u)) return fmtBRL(v) + u.slice(2);
  if (/^fração/.test(u)) return prNum(v * 100, 4) + "%" + u.slice(6);
  return prNum(v, 4) + (!u || u === "×" ? "" : u === "%" ? u : " " + u);
}
// Sinal que liga a filha i à conta da caixa
const mpSinal = (n, i) => (n.op === "dentro" ? (i ? "÷ (1 − x)" : "") : i ? MP_SINAL[n.op] || "" : "");
// "Custo × Inflator": a conta em palavras
const mpConta = n => (n.f || []).map((f, i) => (n.op === "dentro" ? (i ? `÷ (1 − ${f.r})` : f.r) : `${i ? MP_SINAL[n.op] + " " : ""}${f.r}`)).join(" ");
const mpDef = n => (n.op === "ref" ? MP.defs.get(n.id) || n : n);
const mpAnda = (n, f, nivel = 0) => { f(n, nivel); (n.f || []).forEach(x => mpAnda(x, f, nivel + 1)); };
const mpAtencao = n => { const l = []; mpAnda(n, x => { if (x.a) l.push(x); }); return l; };

async function abrirMapa(pedido, volta) {
  Object.assign(MP, { pedido, volta: volta || MP.volta, abertos: new Set(), antes: null, busca: "", soAtencao: false, raiz: null });
  if (await carregarMapa()) pjView("mapa");
}
async function carregarMapa() {
  pjStatus("Abrindo a conta…"); const j = await prPost("mapa", MP.pedido);
  if (!j.ok) { pjStatus("Conta não aberta: " + j.error); return false; }
  if (!j.resultado.completo) { pjStatus("Falta informar: " + (j.resultado.faltam || []).join("; ")); return false; }
  pjStatus(""); MP.d = j; MP.defs = new Map(); j.resultado.mapa.forEach(b => b.nos.forEach(n => mpAnda(n, x => { if (x.op !== "ref" && (x.f || !MP.defs.has(x.id))) MP.defs.set(x.id, x); })));
  MP.raiz = MP.raiz && MP.defs.has(MP.raiz) ? MP.raiz : j.resultado.mapa[0].nos[0].id;
  renderMapa(); return true;
}
const mpPrecos = () => Object.fromEntries(MP.d.resultado.blocos.flatMap(b => b.linhas.filter(l => l.valor != null).map(l => [l.id, { r: l.rotulo, v: l.valor }])));
function renderMapa() {
  const { d } = MP, box = pjEl("mp-corpo"); box.replaceChildren();
  pjEl("mp-sub").textContent = [d.modelo, d.alvo?.nome, d.alvo ? `R${d.alvo.revisao}` : "", `TPU: ${prVersao(d.versao)}`].filter(Boolean).join(" · ");
  if (MP.antes) {   // efeito da última alteração, linha a linha
    const agora = mpPrecos(), ls = Object.entries(agora).filter(([k, x]) => MP.antes.p[k] && MP.antes.p[k].v !== x.v).map(([k, x]) => [x.r, fmtBRL(MP.antes.p[k].v), fmtBRL(x.v), fmtBRL(x.v - MP.antes.p[k].v)]);
    const e = eqEl("div", "pr-atual"); e.id = "mp-efeito"; e.append(eqEl("p", "pj-sub", `Efeito de mudar "${MP.antes.nome}"`), ls.length ? prTabela(["", "Antes", "Agora", "Diferença"], ls, "pr-num") : eqEl("p", "secao-info", "Nenhum preço deste exemplo mudou.")); box.appendChild(e);
  }
  if (!d.editavel) box.appendChild(eqEl("p", "secao-info", "Esta TPU já foi publicada: dá para ver, não para mudar. Para alterar, crie uma versão nova na tela da TPU."));
  const vistas = eqEl("div", "pj-abas"); [["mapa", "Mapa"], ["itens", "Conta detalhada"]].forEach(([k, t]) => { const b = prBotao(t, () => { MP.vista = k; renderMapa(); }, "pj-aba" + (MP.vista === k ? " ativa" : "")); b.setAttribute("aria-pressed", String(MP.vista === k)); vistas.appendChild(b); }); box.appendChild(vistas);
  const l = eqEl("label", "campo-label", "Preço"), sel = document.createElement("select"); l.htmlFor = sel.id = "mp-raiz";
  d.resultado.mapa.forEach(b => { const g = document.createElement("optgroup"); g.label = b.titulo; b.nos.forEach(n => envOpcao(g, n.id, `${n.r}: ${mpValor(n)}`)); sel.appendChild(g); }); sel.value = MP.raiz;
  sel.addEventListener("change", () => { MP.raiz = sel.value; MP.abertos.clear(); renderMapa(); }); box.append(l, sel);
  const raiz = MP.defs.get(MP.raiz), leg = eqEl("div", "mp-legenda"); [["calc", "Calculado"], ["tpu", "Índice da TPU"], ["dig", "Digitado na proposta"], ["maq", "Vem da máquina"], ["fix", "Número fixo"]].forEach(([c, t]) => { const s = eqEl("span", "", t); s.prepend(eqEl("i", "mp-cor mp-" + c)); leg.appendChild(s); });
  box.appendChild(leg);
  const at = mpAtencao(raiz); if (at.length) box.appendChild(eqEl("p", "env-aviso", `${at.length} ${at.length === 1 ? "ponto de atenção" : "pontos de atenção"} nesta conta, marcados com "Atenção".`));
  const corpo = eqEl("div"); corpo.id = "mp-area"; box.appendChild(corpo);
  if (MP.vista === "mapa") mapaVisual(corpo, raiz); else contaDetalhada(corpo, raiz);
}

// ---- Mapa: cada caixa mostra o valor e a conta em palavras; tocar abre as partes, ligadas pelo sinal
function mapaVisual(corpo, raiz) {
  const ac = eqEl("div", "env-acoes"), rola = eqEl("div", "mp-rola"), caminho = (n, pai) => (pai ? pai + ">" : "") + n.id;
  const redesenha = () => { const x = rola.scrollLeft; rola.replaceChildren(no(raiz, "", null, 0)); rola.scrollLeft = x; };
  const abreTudo = (n, cam, prof) => { const c = caminho(n, cam); if (n.f && prof > 0) { MP.abertos.add(c); n.f.forEach(f => abreTudo(f, c, prof - 1)); } };
  ac.append(prBotao("Abrir tudo", () => { abreTudo(raiz, "", 99); redesenha(); }), prBotao("Fechar tudo", () => { MP.abertos.clear(); abreTudo(raiz, "", 1); redesenha(); }),
            prBotao("Abrir só os pontos de atenção", () => { MP.abertos.clear(); const anda = (n, c) => { const k = caminho(n, c); let tem = !!n.a; (n.f || []).forEach(f => { if (anda(f, k)) tem = true; }); if (tem && n.f) MP.abertos.add(k); return tem; }; anda(raiz, ""); redesenha(); }));
  if (!MP.abertos.size) abreTudo(raiz, "", 2);
  function no(n0, pai, sinal, fatia) {
    const n = n0.op === "ref" ? { ...mpDef(n0), a: n0.a || mpDef(n0).a, ref: true } : n0, c = caminho(n, pai), filhos = n.f || [], aberto = filhos.length > 0 && MP.abertos.has(c), ciclo = pai.split(">").includes(n.id);
    // Na tela larga os 3 primeiros níveis ficam lado a lado; os mais fundos, empilhados (senão a conta foge pela direita)
    const w = eqEl("div", "mp-no" + (pai.split(">").filter(Boolean).length < 3 ? " mp-lado" : "")), tipo = n.o ? (MP_ORIGEM[n.o.t] || ["", "fix"])[1] : "calc", cx = eqEl("div", `mp-caixa mp-${tipo}` + (n.a ? " mp-atencao" : ""));
    if (sinal) w.appendChild(eqEl("span", "mp-sinal", sinal));
    const bt = eqEl(filhos.length ? "button" : "div", "mp-bt"); if (filhos.length) { bt.type = "button"; bt.setAttribute("aria-expanded", String(aberto)); }
    bt.append(eqEl("span", "mp-rot", n.r), eqEl("strong", "", mpValor(n))); if (filhos.length) bt.appendChild(eqEl("small", "", `= ${mpConta(n)}`)); else if (n.o) bt.appendChild(eqEl("small", "", MP_ORIGEM[n.o.t]?.[0] || ""));
    if (fatia > 0) { const b = eqEl("span", "mp-barra"), i = eqEl("i"); i.style.width = `${Math.min(100, fatia * 100)}%`; b.append(i); bt.append(b, eqEl("small", "", `${prNum(fatia * 100, 1)}% da soma`)); }
    if (filhos.length) bt.addEventListener("click", () => { if (aberto) MP.abertos.delete(c); else MP.abertos.add(c); redesenha(); rola.querySelector(`[data-c="${CSS.escape(c)}"] .mp-bt`)?.focus({ preventScroll: true }); });
    cx.dataset.c = c; cx.appendChild(bt); if (n.a) { const d = eqEl("details", "mp-nota"); d.append(eqEl("summary", "", "Atenção"), eqEl("p", "", n.a)); cx.appendChild(d); }
    if (MP.d.editavel && ["tpu", "grua", "ativo"].includes(n.o?.t) && n.o.k) cx.appendChild(prBotao("Editar", () => editarNo(n), "pj-link"));
    w.appendChild(cx);
    if (aberto && !ciclo) { const fs = eqEl("div", "mp-filhos"), soma = n.op === "soma" && n.v > 0 && filhos.length > 1; filhos.forEach((f, i) => fs.appendChild(no(f, c, mpSinal(n, i), soma ? f.v / n.v : 0))); w.appendChild(fs); }
    return w;
  }
  corpo.append(ac, rola); redesenha();
}

// ---- Conta detalhada: a mesma árvore em lista numerada, com origem e peso de cada parcela
function contaDetalhada(corpo, raiz) {
  const linhas = [], onde = new Map();
  const anda = (n0, num, nivel, sinal, parte) => { const n = n0, ja = n.op === "ref" ? onde.get(n.id) : null; if (n.op !== "ref" && n.f && !onde.has(n.id)) onde.set(n.id, num);
    const d = n.op === "ref" && !ja ? mpDef(n) : n; if (d !== n && d.f) onde.set(n.id, num);
    linhas.push({ n: { ...d, a: n.a || d.a }, num, nivel, sinal, parte, ver: ja }); if (!ja) (d.f || []).forEach((f, i) => anda(f, `${num}.${i + 1}`, nivel + 1, mpSinal(d, i), d.op === "soma" && d.v > 0 && d.f.length > 1 ? f.v / d.v : null)); };
  anda(raiz, "1", 0, "", null);
  const b = document.createElement("input"); b.type = "search"; b.id = "mp-busca"; b.placeholder = "Procurar"; b.setAttribute("aria-label", "Procurar na conta"); b.value = MP.busca;
  const cl = eqEl("label", "cad-check"), ck = document.createElement("input"); ck.type = "checkbox"; ck.id = "mp-so-atencao"; ck.checked = MP.soAtencao; cl.append(ck, document.createTextNode("Só pontos de atenção"));
  const area = eqEl("div"), desenha = () => {
    MP.busca = b.value; MP.soAtencao = ck.checked; const q = semAcentoPr(MP.busca), or = MP.d.origens || {};
    const ls = linhas.filter(x => (!MP.soAtencao || x.n.a) && (!q || semAcentoPr(`${x.num} ${x.n.r} ${x.n.a || ""}`).includes(q)));
    area.replaceChildren(ls.length ? prTabela(["Item", "Descrição", "Como se calcula", "Valor", "Peso na soma", "De onde vem"], ls.map(({ n, num, nivel, sinal, parte, ver }) => {
      const nome = eqEl("div", "mp-item"); nome.style.paddingLeft = `${Math.min(nivel, 8) * 12}px`; if (sinal) nome.appendChild(eqEl("span", "mp-sin", sinal + " ")); nome.appendChild(document.createTextNode(n.r)); if (n.a) nome.appendChild(eqEl("p", "mp-aviso", n.a));
      const o = n.o ? eqEl("div") : ""; if (n.o) { const inf = n.o.t === "tpu" ? or[n.o.k] : null; o.appendChild(document.createTextNode([MP_ORIGEM[n.o.t]?.[0], inf?.por ? `alterado por ${inf.por}` : inf?.origem, inf?.obs].filter(Boolean).join(" · ") + " "));
        if (MP.d.editavel && ["tpu", "grua", "ativo"].includes(n.o.t) && n.o.k) o.appendChild(prBotao("Editar", () => editarNo(n), "pj-link")); }
      return { cls: nivel === 0 ? "pr-total" : n.f && !ver ? "mp-pai" : "", cel: [num, nome, ver ? `igual ao item ${ver}` : n.f ? mpConta(n) : "", mpValor(n), parte == null ? "" : prNum(parte * 100, 1) + "%", o] };
    }), "mp-itens") : eqEl("p", "secao-info", "Nada encontrado."));
  };
  b.addEventListener("input", desenha); ck.addEventListener("change", desenha); corpo.append(b, cl, area); desenha();
}

// Editar o índice direto na caixa: grava no rascunho da TPU, refaz a conta e mostra o efeito
async function editarNo(n) {
  const id = MP.d.versao.id; if (PR.tpu?.v?.id !== id || !PR.tpu.d) { const j = await prPost("tpu_ver", { id }); if (!j.ok) { pjStatus("Erro: " + j.error); return; } PR.tpu = { versoes: PR.tpu?.versoes || [], v: j.versao, d: j, busca: "" }; }
  const antes = { nome: n.r, p: mpPrecos() }, depois = async () => { PR.tpu.d = null; MP.antes = antes; await carregarMapa(); pjEl("mp-efeito")?.scrollIntoView({ block: "center" }); };
  const t = PR.tpu.d; if (n.o.t === "tpu") formParametro(t.parametros.find(x => x.chave === n.o.k), depois); else if (n.o.t === "ativo") formAtivo(t.ativos.find(x => x.id === n.o.k), depois); else formGrua(t.gruas.find(x => x.modelo === n.o.k), depois);
}

const semAcentoPr = t => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

window.addEventListener("DOMContentLoaded", () => {
  pjEl("pj-btn-pedir")?.addEventListener("click", () => novaProposta(true));
  pjEl("pj-btn-iniciais")?.addEventListener("click", () => novaProposta(false));
  document.querySelectorAll("#pj-vistas button").forEach(b => b.addEventListener("click", () => { PJ.quadro = b.dataset.quadro; renderQuadro(); }));
  document.querySelectorAll(".pc-bar [data-ir]").forEach(b => b.addEventListener("click", () => pjIr(b.dataset.ir)));
  document.querySelectorAll("#pj-tabs button").forEach(b => b.addEventListener("click", () => pjTab(b.dataset.tab)));
  pjEl("pj-busca")?.addEventListener("input", renderQuadro);
  pjEl("pj-vencidas")?.addEventListener("click", () => { PJ.venc = !PJ.venc; renderQuadro(); });
  pjEl("pj-btn-nova")?.addEventListener("click", () => { pjEl("pj-pedir-erro").hidden = true; pjEl("pj-dlg-nova").showModal(); });
  pjEl("pj-passo-ant")?.addEventListener("click", () => andarPasso(-1));
  pjEl("pj-passo-prox")?.addEventListener("click", () => andarPasso(1));
  pjEl("pj-cli-busca")?.addEventListener("input", renderClientesPc);
  pjEl("pj-cli-novo")?.addEventListener("click", () => { CLI.sel = null; editarCadastro(null, { tipo: "empresa" }); renderClientesPc(); });
  pjEl("pj-acao-ok")?.addEventListener("click", confirmarAcaoCartao);
  pjEl("pj-nota-ok")?.addEventListener("click", salvarNotas);
  // Enter num campo confirma (sem isto o navegador aciona o 1º botão, "Cancelar", e perde o que foi digitado)
  [["pj-dlg-acao", "pj-acao-ok"], ["pj-dlg-form", "pj-form-ok"]].forEach(([d, ok]) => pjEl(d)?.addEventListener("keydown", e => {
    if (e.key === "Enter" && e.target.tagName === "INPUT") { e.preventDefault(); pjEl(ok).click(); }
  }));
  pjEl("pp-baixar")?.addEventListener("click", () => { if (PP.blob) ppBaixar(PP.blob, PP.d.arquivo); });
  pjEl("mp-voltar")?.addEventListener("click", () => { if (MP.volta === "tpu") abrirTpu(MP.d?.versao.id); else if (PR.maq) { if (MP.antes) abrirPreco(PR.maq); else pjView("preco"); } else carregarProjetos(); });
  pjEl("pj-btn-salvar-maq")?.addEventListener("click", salvarMaquinaPj);
  document.querySelectorAll('input[name="pj-inicio"]').forEach(r => r.addEventListener("change", () => {
    if (r.checked && PJ.maq) { PJ.maq.config.inicio = r.value; PJ.passo = r.value === "baixo" ? "Base e apoio" : "Grua"; renderEtapas(); }
  }));
  // Projeto de engenharia: abre a janela de arquivo do computador. O navegador só entrega o nome (nunca a pasta), então o
  // endereço = pasta lembrada + nome. "Copiar como caminho" do Windows traz aspas: são tiradas.
  const semAspas = v => v.trim().replace(/^"(.*)"$/, "$1").trim(), refArq = pjEl("pj-ref-arquivo");
  const juntarRef = () => {
    const nome = refArq.files[0]?.name; if (!nome) return;
    const p = semAspas(pjEl("pj-ref-pasta").value).replace(/[\\/]+$/, "");
    pjEl("pj-ref-texto").value = p ? p + (p.includes("\\") || !p.includes("/") ? "\\" : "/") + nome : nome;
    pjEl("pj-ref-erro").hidden = true;
    if (!p) pjEl("pj-ref-pasta").focus();
  };
  refArq?.addEventListener("change", juntarRef);
  pjEl("pj-ref-pasta")?.addEventListener("input", juntarRef);
  pjEl("pj-ref-escolher")?.addEventListener("click", () => refArq.click());
  pjEl("pj-btn-ref")?.addEventListener("click", () => {
    refArq.value = ""; pjEl("pj-ref-erro").hidden = true;
    pjEl("pj-ref-pasta").value = localStorage.getItem("ce_pasta_projeto") || "";
    pjEl("pj-ref-texto").value = PJ.maq.projeto_ref || ""; pjEl("pj-dlg-ref").returnValue = ""; pjEl("pj-dlg-ref").showModal();
    refArq.click();
  });
  pjEl("pj-ref-ok")?.addEventListener("click", e => {
    const v = semAspas(pjEl("pj-ref-texto").value); pjEl("pj-ref-texto").value = v;
    if (v && !/[\\/]/.test(v)) {   // só o nome não leva a lugar nenhum
      e.preventDefault(); const er = pjEl("pj-ref-erro"); er.textContent = "Falta a pasta: cole o caminho dela acima."; er.hidden = false; pjEl("pj-ref-pasta").focus(); return;
    }
    if (v && !/^https?:/i.test(v)) localStorage.setItem("ce_pasta_projeto", v.replace(/[\\/][^\\/]*$/, ""));
  });
  pjEl("pj-dlg-ref")?.addEventListener("close", () => {
    if (pjEl("pj-dlg-ref").returnValue !== "ok") return;
    PJ.maq.projeto_ref = pjEl("pj-ref-texto").value.trim(); mostrarRefAtual();
    pjStatus("Projeto de engenharia anotado: salve a máquina para gravar.");
  });
  pjEl("btn-sino")?.addEventListener("click", () => {
    const p = pjEl("sino-painel"); p.hidden = !p.hidden; pjEl("btn-sino").setAttribute("aria-expanded", String(!p.hidden));
    if (!p.hidden) renderNotificacoes();
  });
  pjEl("sino-ler-todas")?.addEventListener("click", async () => {
    const ids = NOTIF.lista.filter(n => !n.lida).map(n => n.id);
    if (ids.length) await funcPost("projetos", "notificacoes_ler", { ids }, true);
    NOTIF.lista.forEach(n => { n.lida = true; }); renderNotificacoes(); atualizarNotificacoes();
  });
});
