// Movimentação de peças: posição atual e histórico de cada peça física (código 9 + ID). Funções puras (sem banco):
// usadas pela Edge Function "romaneio" (Deno) e pelos testes em Node (testes/movimentacao.test.js).
//
// Não existe saldo gravado: a posição é o evento mais recente da peça (view estoque.pecas_eventos):
//   · inventário (movimentacoes não apagada) → Real Guindastes, pátio lido (local "patio:N");
//   · romaneio concluído → destino do envio ("obra:<id>"; retorno = "real", pátio a definir no próximo inventário);
//   · romaneio sinistrado → "sinistro";
//   · romaneio conferido/aguardando nota → "em trânsito" (conta = false: mostra, mas a posição continua a anterior).
// Romaneio reaberto ou excluído some da view: o movimento se desfaz sozinho. Peça com ID "0" não entra (não é única).
// Mesmo instante: o romaneio vence o inventário.

export const normCod = v => String(v ?? "").trim().replace(/\.0+$/, "").replace(/^0+(?=.)/, "");
export const chavePeca = (c9, id) => `${normCod(c9)}|${normCod(id)}`;
// Peça identificável: tem código 9 e ID diferente de "0"; código de viga ("V.") fica fora
export const pecaRastreavel = (c9, id) => {
  const a = normCod(c9), b = normCod(id);
  return !!a && !!b && b !== "0" && !/^V\./i.test(a);
};

export const LOCAL_REAL = "real";
export const LOCAL_SINISTRO = "sinistro";
export const localObra = id => `obra:${id}`;

const ms = d => (d instanceof Date ? d.getTime() : new Date(d).getTime()) || 0;
const pesoFonte = e => (e.tipo === "inventario" ? 0 : 1);
// Mais recente primeiro; empate de data: romaneio antes do inventário
export function historico(eventos) {
  return [...(eventos || [])].sort((a, b) => ms(b.data) - ms(a.data) || pesoFonte(b) - pesoFonte(a) || (b.seq || 0) - (a.seq || 0));
}

// → { posicao: evento que conta mais recente | null (sem registro), emTransito: evento | null (só se for mais novo) }
export function posicaoAtual(eventos) {
  const h = historico(eventos);
  const posicao = h.find(e => e.conta !== false) || null;
  const t = h.find(e => e.conta === false) || null;
  const emTransito = t && (!posicao || ms(t.data) >= ms(posicao.data)) ? t : null;
  return { posicao, emTransito };
}

// Eventos de várias peças → Map chave → { codigo9, id_individual, posicao, emTransito }
export function posicoesPorPeca(eventos) {
  const por = new Map();
  for (const e of eventos || []) {
    const k = chavePeca(e.codigo9, e.id_individual);
    if (!por.has(k)) por.set(k, []);
    por.get(k).push(e);
  }
  const out = new Map();
  for (const [k, evs] of por) {
    out.set(k, { codigo9: normCod(evs[0].codigo9), id_individual: normCod(evs[0].id_individual), ...posicaoAtual(evs) });
  }
  return out;
}

// Peças cuja posição atual é o local (ex.: "obra:12")
export function pecasNoLocal(eventos, localId) {
  return [...posicoesPorPeca(eventos).values()].filter(p => p.posicao && p.posicao.local_id === localId);
}

const ORDEM_TIPO = { patio: 0, real: 1, obra: 2, sinistro: 3 };
// Locais com a quantidade de peças (pátios, Real sem pátio, obras, sinistro) + quantas estão em trânsito
export function resumoLocais(eventos) {
  const locais = new Map();
  let emTransito = 0;
  for (const p of posicoesPorPeca(eventos).values()) {
    if (p.emTransito) emTransito++;
    if (!p.posicao) continue;
    const e = p.posicao;
    if (!locais.has(e.local_id)) locais.set(e.local_id, { local_id: e.local_id, local_tipo: e.local_tipo, local_nome: e.local_nome, pecas: 0 });
    locais.get(e.local_id).pecas++;
  }
  const lista = [...locais.values()].sort((a, b) => (ORDEM_TIPO[a.local_tipo] ?? 9) - (ORDEM_TIPO[b.local_tipo] ?? 9) ||
    String(a.local_nome).localeCompare(String(b.local_nome), "pt-BR", { numeric: true }));
  return { locais: lista, emTransito };
}

// A peça está onde o envio diz que ela sai? Remessa sai da Real (sem registro = Real); retorno/transferência saem
// da obra de origem. → { ok, onde: texto da posição atual }
export function origemConfere(pos, envio) {
  const e = pos && pos.posicao;
  const onde = e ? e.local_nome : "Real Guindastes (sem registro)";
  if ((envio.tipo || "remessa") === "remessa") return { ok: !e || e.local_tipo === "patio" || e.local_tipo === "real", onde };
  return { ok: !!e && e.local_id === localObra(envio.origem_cliente_id), onde };
}

// Peças (já identificadas: {codigo, codigoExib, descricao}) → itens para distribuirVeiculos, um por Código C
export function itensDasPecas(pecas) {
  const ag = new Map();
  for (const p of pecas || []) {
    if (!p.codigo) continue;
    if (!ag.has(p.codigo)) ag.set(p.codigo, { codigo: p.codigo, codigoExib: p.codigoExib || p.codigo, descricao: p.descricao || "", qtd: 0 });
    ag.get(p.codigo).qtd++;
  }
  return [...ag.values()].sort((a, b) => String(a.descricao).localeCompare(String(b.descricao), "pt-BR"));
}
