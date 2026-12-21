// Dashboard "Por máquina": percentual inventariado da máquina completa (lança máxima) de um GT ou de todos os
// GTs de um modelo. Funções puras (sem banco): usadas pela Edge Function "romaneio" (Deno) e pelos testes em Node
// (testes/dashboard.test.js). Os dados chegam já lidos do schema "estoque".
//
// Regra (a mesma da tela Equipamento):
//   · peças da máquina: linhas da RELAÇÃO do modelo com quantidade na máquina (qtd_maquina, ou a qtd da lança
//     máxima) e GT vazio ou igual ao GT; título de grupo (sem código) não entra;
//   · machine cards da peça no GT: pelo Código C da peça e dos compatíveis, com a AJUSTE aplicada (inclusão entra
//     na posição; substituição troca o ID de fábrica pela peça nova; vale o ajuste mais recente de cada ID);
//   · ID inventariado = há registro (código 9 + individual) num dos inventários marcados;
//   · por peça: total = max(IDs achados, qtd); ok = IDs inventariados. Somando GTs e peças dá o percentual.

import { chaveCodigo } from "./configurador.mjs";

export const SUBDIVISOES = [
  { chave: "carro_inferior", nome: "Carro inferior" },
  { chave: "cabine_pivo", nome: "Cabine e pivô" },
  { chave: "contra_lanca", nome: "Contra lança", extras: ["Mecanismo de elevação", "Cabo de aço (em breve)"] },
  { chave: "lanca", nome: "Lança", extras: ["Tirantes, trolley e moitão"] },
];

const norm = v => String(v ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
export const normCod = v => String(v ?? "").trim().replace(/\.0+$/, "").replace(/^0+(?=.)/, "");
export const chaveInv = (c9, id) => `${normCod(c9)}|${normCod(id)}`;
const temCodigo = v => /[0-9A-Za-z]/.test(String(v ?? ""));

// "75m" / "36,7m" → número (para achar a maior lança)
const numLanca = v => { const n = Number(String(v ?? "").replace(/m$/i, "").replace(",", ".").trim()); return isNaN(n) ? -1 : n; };
export function lancaMaxima(aba) {
  if (!aba) return "";
  if (aba.lanca_max) return String(aba.lanca_max);
  return [...(aba.lancas || [])].sort((a, b) => numLanca(b) - numLanca(a))[0] || "";
}

// Quantidade da linha na máquina completa
export function qtdMaquina(it, lancaMax) {
  if (it.qtd_maquina != null && it.qtd_maquina !== "") return Number(it.qtd_maquina) || 0;
  return Number((it.qtd || {})[lancaMax]) || 0;
}

// Machine cards de um GT por Código C, com a AJUSTE aplicada (ajustes em ordem crescente de id)
// machinecards: [{codigo9, id_individual, codigo_c, gt}] · ajustes: [{gt, posicao, c9_antigo, id_antigo, c9_novo, id_novo}]
export function mapaMachineCards(gt, machinecards, ajustes) {
  const g = norm(gt), mapa = {};
  machinecards.filter(m => norm(m.gt) === g).forEach(m => {
    const k = chaveCodigo(m.codigo_c);
    if (!/^C\d{12}$/.test(k)) return;
    (mapa[k] = mapa[k] || []).push({ id: normCod(m.id_individual), codigo9: normCod(m.codigo9) });
  });
  ajustes.filter(a => norm(a.gt) === g).forEach(a => {
    const c9Novo = normCod(a.c9_novo), idNovo = normCod(a.id_novo);
    if (!normCod(a.id_antigo)) {                       // inclusão: peça a mais na posição
      const k = chaveCodigo(a.posicao);
      if (!/^C\d{12}$/.test(k)) return;
      const lista = (mapa[k] = mapa[k] || []);
      if (!lista.some(mc => mc.id === idNovo && mc.codigo9 === c9Novo)) lista.push({ id: idNovo, codigo9: c9Novo, inclusao: true });
      return;
    }
    Object.values(mapa).forEach(l => l.forEach(mc => {
      if (mc.id === normCod(a.id_antigo) && mc.codigo9 === normCod(a.c9_antigo)) mc.ajuste = { id: idNovo, codigo9: c9Novo };
    }));
  });
  return mapa;
}

// dados: { aba: {aba, lancas, lanca_max}, itens: relacao_itens do modelo, gts: [gt], machinecards, ajustes,
//          inventariados: Set de chaveInv(c9, id) já filtrado pelos inventários marcados }
// → { lanca_max, pct, ok, total, gts, subdivisoes: [{chave, nome, extras, ok, total, pct, pecas,
//       grupos: [{grupo, ok, total, pct}] (grupos da RELAÇÃO no bloco, na ordem da planilha),
//       itens: [{gt, grupo, descricao, codigo, qtd, ok, total, ids: [{codigo9, id, ok, compat, ajuste, inclusao}], semMachineCard}],
//       faltantes}],
//     fora: [{descricao, codigo}], avisos }
export function calcularDashboard(dados) {
  const avisos = [];
  const lancaMax = lancaMaxima(dados.aba);
  if (!dados.aba) avisos.push("Modelo sem composição no Supabase (RELAÇÃO não carregada).");
  else if (!lancaMax) avisos.push("Modelo sem lança máxima: informe em Cadastros → Composição da máquina.");
  if (!dados.gts.length) avisos.push("Nenhum GT deste modelo na Validação.");
  const inv = dados.inventariados || new Set();

  const pecas = (dados.itens || []).filter(it => temCodigo(it.codigo_lbr ?? it.codigo))
    .map(it => ({ ...it, codigo: String(it.codigo_lbr ?? it.codigo).trim(), q: qtdMaquina(it, lancaMax),
                  grupoNome: String(it.grupo ?? "").replace(/\s+/g, " ").trim().toUpperCase() || "SEM GRUPO",
                  compat: [it.compat1, it.compat2, it.compat3, it.compat4, ...(it.compat || [])].filter(temCodigo) }))
    .filter(it => it.q > 0);
  if (dados.aba && lancaMax && !pecas.length) avisos.push(`Nenhuma peça com quantidade na lança ${lancaMax}: preencha a Composição da máquina.`);

  const subs = Object.fromEntries(SUBDIVISOES.map(s => [s.chave, { ...s, ok: 0, total: 0, pecas: 0, itens: [], faltantes: [] }]));
  const fora = [];
  pecas.filter(it => !subs[it.subdivisao]).forEach(it => fora.push({ descricao: it.descricao, codigo: it.codigo, qtd: it.q }));

  dados.gts.forEach(gt => {
    const mapa = mapaMachineCards(gt, dados.machinecards || [], dados.ajustes || []);
    pecas.forEach(it => {
      const s = subs[it.subdivisao];
      if (!s) return;
      if (it.gt && norm(it.gt) !== norm(gt)) return;
      const achados = [];
      [it.codigo, ...it.compat].forEach((cod, i) => (mapa[chaveCodigo(cod)] || []).forEach(mc => achados.push({
        ...(mc.ajuste || mc), compat: i > 0 ? String(cod).trim() : "", ajuste: !!mc.ajuste, inclusao: !!mc.inclusao })));
      const ok = achados.filter(mc => inv.has(chaveInv(mc.codigo9, mc.id))).length;
      const total = Math.max(achados.length, it.q);
      s.ok += ok; s.total += total; s.pecas++;
      // Todas as peças (verde = completa, vermelho = falta), como na tela Equipamento
      s.itens.push({ gt, grupo: it.grupoNome, descricao: it.descricao, codigo: it.codigo, qtd: it.q, ok, total,
        ids: achados.map(mc => ({ codigo9: mc.codigo9, id: mc.id, ok: inv.has(chaveInv(mc.codigo9, mc.id)),
                                  compat: mc.compat, ajuste: mc.ajuste, inclusao: mc.inclusao })),
        semMachineCard: Math.max(it.q - achados.length, 0) });
      if (ok < total) {
        s.faltantes.push({ gt, descricao: it.descricao, codigo: it.codigo, qtd: it.q, ok, total,
          ids: achados.filter(mc => !inv.has(chaveInv(mc.codigo9, mc.id))).map(mc => `${mc.codigo9} / ${mc.id}`),
          semMachineCard: Math.max(it.q - achados.length, 0) });
      }
    });
  });

  const pct = (ok, total) => total ? Math.round((ok / total) * 1000) / 10 : 0;
  // Grupos da RELAÇÃO dentro de cada bloco, na ordem da planilha
  const subdivisoes = Object.values(subs).map(s => {
    const grupos = new Map();
    s.itens.forEach(i => {
      const g = grupos.get(i.grupo) || { grupo: i.grupo, ok: 0, total: 0 };
      g.ok += i.ok; g.total += i.total; grupos.set(i.grupo, g);
    });
    return { ...s, pct: pct(s.ok, s.total), grupos: [...grupos.values()].map(g => ({ ...g, pct: pct(g.ok, g.total) })) };
  });
  const ok = subdivisoes.reduce((a, s) => a + s.ok, 0), total = subdivisoes.reduce((a, s) => a + s.total, 0);
  return { lanca_max: lancaMax, pct: pct(ok, total), ok, total, gts: dados.gts, subdivisoes, fora, avisos };
}

// ---------- Dashboard "Torres" e "Base da grua" ----------
// Painel da peça pelo grupo da RELAÇÃO (nunca pela descrição). Dentro das torres, subclasse e tipo vêm do cadastro da
// peça (pecas.torre_subclasse / torre_tipo); comprimento = pecas.comp_m. Status pelo saldo do livro (estoque.saldo):
// Disponível = pátios; não disponível = Em obra (obras + em trânsito numa remessa) + Reservado (envio aberto ainda no
// pátio) + Sinistro.

export const PAINEIS_TIPOS = {
  torres: [
    { chave: "base", nome: "Torre base" },
    { chave: "telescopagem", nome: "Torre telescopáveis" },
    { chave: "torre", nome: "Torre" },
  ],
  base: [
    { chave: "carro_inferior", nome: "Carro inferior / Base cruciforme" },
    { chave: "adaptador", nome: "Adaptador de torre" },
    { chave: "chumbador", nome: "Chumbador" },
  ],
};
export const STATUS_TIPOS = ["disponivel", "em_obra", "reservado", "sinistro"];

const semAcento = v => String(v ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim().toUpperCase();
// Grupo da RELAÇÃO → categoria ("torre", "adaptador", "chumbador", "carro_inferior") ou "" (fora destes painéis)
export function categoriaDoGrupo(grupo) {
  const g = semAcento(grupo);
  if (/ADAPTADOR/.test(g)) return "adaptador";
  if (/^TORRES?$/.test(g)) return "torre";
  if (/^CHUMBADOR/.test(g)) return "chumbador";
  if (/CARRO INFERIOR|^TRUCK|PES FIX|CRUCIF/.test(g)) return "carro_inferior";
  return "";
}
// Categoria de cada Código C: a mais frequente entre as linhas da RELAÇÃO (o mesmo código pode estar em vários modelos)
export function categoriasPorCodigo(itens) {
  const cont = {};
  for (const it of itens) {
    const cat = categoriaDoGrupo(it.grupo), k = chaveCodigo(it.codigo_lbr);
    if (!cat || !/^C\d{12}$/.test(k)) continue;
    const c = (cont[k] = cont[k] || {});
    c[cat] = (c[cat] || 0) + 1;
  }
  return Object.fromEntries(Object.entries(cont).map(([k, c]) => [k, Object.entries(c).sort((a, b) => b[1] - a[1])[0][0]]));
}

// Status por Código C.
// saldo: [{local_id, codigo, qtd}] · locais: [{id, tipo}] · transito: [{codigo, qtd}] (leituras de remessa conferida /
// aguardando nota: ainda no pátio no livro, mas já saíram) · reservado: [{codigo, qtd}] (peças de envio de remessa aberto
// em romaneio planejado/iniciado)
export function statusPorCodigo({ saldo = [], locais = [], transito = [], reservado = [] }) {
  const tipo = Object.fromEntries(locais.map(l => [Number(l.id), l.tipo]));
  const m = {};
  const de = k => (m[k] = m[k] || { patio: 0, em_obra: 0, reservado: 0, sinistro: 0 });
  for (const s of saldo) {
    if (!s.codigo) continue;
    const t = tipo[Number(s.local_id)], q = Number(s.qtd) || 0;
    if (t === "patio") de(s.codigo).patio += q;
    else if (t === "obra") de(s.codigo).em_obra += q;
    else if (t === "sinistro") de(s.codigo).sinistro += q;
  }
  for (const t of transito) if (t.codigo) { const x = de(t.codigo); x.em_obra += Number(t.qtd) || 0; x.patio -= Number(t.qtd) || 0; }
  for (const r of reservado) if (r.codigo) de(r.codigo).reservado += Number(r.qtd) || 0;
  const out = {};
  for (const [k, x] of Object.entries(m)) {
    out[k] = { disponivel: Math.max(0, x.patio - x.reservado), em_obra: Math.max(0, x.em_obra), reservado: x.reservado,
               sinistro: Math.max(0, x.sinistro) };
  }
  return out;
}

const fmtComp = v => {
  const n = Number(v);
  return v == null || v === "" || isNaN(n) || n <= 0 ? "" : `${String(n).replace(".", ",")} m`;
};
const ordemNum = (a, b) => String(a).localeCompare(String(b), "pt-BR", { numeric: true });

// pecas: [{codigo, codigoExib, descricao, categoria, torre_tipo, torre_subclasse, comp_m}] · status: saída de statusPorCodigo
// → { graficos: [{chave, nome, barras: [{rotulo, tipo, comprimento, disponivel, em_obra, reservado, sinistro, total}]}],
//     linhas: [{codigo, codigoExib, descricao, grafico, tipo, comprimento, disponivel, em_obra, reservado, sinistro, total}],
//     semTipo: [códigos de torre sem subclasse/tipo no cadastro] }
export function agruparTipos(painel, pecas, status) {
  const defs = PAINEIS_TIPOS[painel];
  if (!defs) throw new Error(`painel desconhecido: ${painel}`);
  const zero = { disponivel: 0, em_obra: 0, reservado: 0, sinistro: 0 };
  const graficos = defs.map(d => ({ ...d, barras: [] }));
  const linhas = [], semTipo = [];
  for (const p of pecas) {
    let grafico = "";
    if (painel === "torres") {
      if (p.categoria !== "torre") continue;
      // adaptador/gaiola (configurador) não têm gráfico no painel Torres: contam como torre
      grafico = defs.some(d => d.chave === p.torre_subclasse) ? p.torre_subclasse : "torre";
      if (!p.torre_subclasse || !p.torre_tipo) semTipo.push(p.codigoExib || p.codigo);
    } else {
      if (!["carro_inferior", "adaptador", "chumbador"].includes(p.categoria)) continue;
      grafico = p.categoria;
    }
    const st = { ...zero, ...(status[p.codigo] || {}) };
    const total = STATUS_TIPOS.reduce((t, k) => t + st[k], 0);
    const tipo = String(p.torre_tipo ?? "").trim(), comprimento = fmtComp(p.comp_m);
    linhas.push({ codigo: p.codigo, codigoExib: p.codigoExib || p.codigo, descricao: p.descricao || "", grafico, tipo, comprimento, ...st, total });
    if (!total) continue;
    const g = graficos.find(x => x.chave === grafico);
    const rotulo = painel === "torres" ? `${comprimento || "?"} / ${tipo || "sem tipo"}` : (tipo || p.descricao || p.codigoExib || p.codigo);
    let b = g.barras.find(x => x.rotulo === rotulo);
    if (!b) g.barras.push(b = { rotulo, tipo, comprimento, comp: Number(p.comp_m) || 0, ...zero, total: 0 });
    for (const k of STATUS_TIPOS) b[k] += st[k];
    b.total += total;
  }
  for (const g of graficos) {
    g.barras.sort((a, b) => ordemNum(a.tipo || "~", b.tipo || "~") || a.comp - b.comp || ordemNum(a.rotulo, b.rotulo));
    g.barras.forEach(b => delete b.comp);
  }
  linhas.sort((a, b) => a.descricao.localeCompare(b.descricao, "pt-BR", { numeric: true }) || ordemNum(a.codigoExib, b.codigoExib));
  return { graficos, linhas, semTipo };
}
