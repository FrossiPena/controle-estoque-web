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
