// Livro de movimentos (Movimentação v2): regras puras, usadas pela função "romaneio" (Deno) e testadas em Node
// (testes/livro.test.js). O banco guarda as linhas (estoque.livro) e soma o saldo (view estoque.saldo); aqui se decide
// de onde sai cada peça, o que vira estorno e como se mostra.
//
// Saldo por (local, GT, código 9, ID). GT null = pool (sem vínculo). ID null = peça sem ID (conta por quantidade).
// Consumo do saldo na origem: peça com ID → a própria peça; depois, sem ID: mesma GT → pool → outra GT (realocação,
// avisada). O que faltar sai do local "desconhecido" (antes da carga inicial nada tem saldo: nenhum pátio fica negativo).
// Peça com ID que o saldo diz estar em outro lugar sai de lá (leitura com CONFIRMO; vira divergência para conferir).

export const normCod = v => String(v ?? "").trim().replace(/\.0+$/, "").replace(/^0+(?=.)/, "");
// ID individual: "", "0", "000" = sem ID
export function idOuNulo(v) {
  const s = normCod(v);
  return !s || s === "0" ? null : s;
}
export const normGt = v => String(v ?? "").replace(/\s+/g, "").toUpperCase();
export const mesmaGt = (a, b) => normGt(a) === normGt(b);
const chave = (local, gt, c9, id) => `${local}|${normGt(gt)}|${c9}|${id ?? ""}`;

// ---------- Saldo ----------
// Mesmo cálculo da view estoque.saldo (para teste e para simular antes de gravar)
export function calcularSaldo(linhas) {
  const m = new Map();
  const soma = (local, gt, l, q) => {
    if (local == null) return;
    const k = chave(local, gt, l.codigo9, l.id_individual ?? null);
    const s = m.get(k) || { local_id: local, gt: gt ?? null, codigo9: l.codigo9, id_individual: l.id_individual ?? null, qtd: 0 };
    s.qtd += q;
    m.set(k, s);
  };
  for (const l of linhas) {
    soma(l.local_para, l.gt_para, l, Number(l.qtd));
    soma(l.local_de, l.gt_de, l, -Number(l.qtd));
  }
  return [...m.values()].filter(s => s.qtd !== 0);
}

// ---------- Conferência (leitura no romaneio) ----------
// saldos: linhas do saldo do código lido (qualquer local); locaisOrigem: ids aceitos como origem (pátios na remessa,
// a obra de origem no retorno/transferência); jaLidos: unidades sem ID deste código já lidas no envio (ainda não
// lançadas). Peça sem ID só é cobrada se a origem já foi contada para o código (origemContada: saldo inicial ou ajuste
// de inventário lá): unidades numa obra não dizem nada de um pátio que nunca foi contado. Sem registro = aceita.
export function conferirOrigem({ saldos, codigo9, id_individual, qtd = 1, locaisOrigem, jaLidos = 0, gt = null, origemContada = true }) {
  const c9 = normCod(codigo9), id = idOuNulo(id_individual);
  const origem = new Set(locaisOrigem.map(Number));
  const doCodigo = saldos.filter(s => normCod(s.codigo9) === c9 && Number(s.qtd) > 0);
  if (id) {
    const aqui = doCodigo.filter(s => idOuNulo(s.id_individual) === id);
    if (!aqui.length) return { ok: true, semRegistro: true };
    const naOrigem = aqui.find(s => origem.has(Number(s.local_id)));
    if (naOrigem) return { ok: true, gt: naOrigem.gt ?? null };
    return { ok: false, onde: aqui.map(s => Number(s.local_id)) };
  }
  const semId = doCodigo.filter(s => idOuNulo(s.id_individual) == null);
  if (!semId.length) return { ok: true, semRegistro: true };
  if (!origemContada) return { ok: true, semContagem: true };
  const naOrigem = semId.filter(s => origem.has(Number(s.local_id)));
  const disp = naOrigem.reduce((t, s) => t + Number(s.qtd), 0) - jaLidos;
  if (disp >= qtd) {
    const daGt = naOrigem.filter(s => gt && mesmaGt(s.gt, gt)).reduce((t, s) => t + Number(s.qtd), 0)
               + naOrigem.filter(s => s.gt == null).reduce((t, s) => t + Number(s.qtd), 0);
    // Só tem de outra GT: vai, mas avisa que será realocada
    return { ok: true, disponivel: disp, outraGt: daGt - jaLidos < qtd
      ? [...new Set(naOrigem.filter(s => s.gt != null && !mesmaGt(s.gt, gt)).map(s => s.gt))] : [] };
  }
  return { ok: false, disponivel: Math.max(disp, 0),
           onde: [...new Set(semId.filter(s => !origem.has(Number(s.local_id))).map(s => Number(s.local_id)))] };
}

// ---------- Consumo do saldo ----------
// Tira "qtd" do saldo (mutável: chamadas seguidas no mesmo romaneio não usam a mesma unidade duas vezes).
// Devolve as partes [{ local_id, gt, qtd, como }]; como: id | mesma_gt | pool | outra_gt | fora_da_origem | sem_saldo.
export function consumirSaldo(saldos, { codigo9, id_individual, qtd, gt, locaisOrigem, localDesconhecido }) {
  const c9 = normCod(codigo9), id = idOuNulo(id_individual);
  const ordemLocal = new Map(locaisOrigem.map((l, i) => [Number(l), i]));
  const naOrigem = s => ordemLocal.has(Number(s.local_id));
  const porLocal = (a, b) => ordemLocal.get(Number(a.local_id)) - ordemLocal.get(Number(b.local_id));
  const partes = [];
  let falta = Number(qtd);
  const tirar = (s, como) => {
    const q = Math.min(falta, Number(s.qtd));
    if (q <= 0) return;
    s.qtd = Number(s.qtd) - q; falta -= q;
    partes.push({ local_id: Number(s.local_id), gt: s.gt ?? null, qtd: q, como });
  };
  const doCodigo = saldos.filter(s => normCod(s.codigo9) === c9 && Number(s.qtd) > 0);
  if (id) {
    const propria = doCodigo.filter(s => idOuNulo(s.id_individual) === id);
    const aqui = propria.filter(naOrigem).sort(porLocal)[0];
    if (aqui) tirar(aqui, "id");
    else if (propria[0]) tirar(propria[0], "fora_da_origem");
  }
  if (falta > 0) {
    const semId = doCodigo.filter(s => idOuNulo(s.id_individual) == null && naOrigem(s)).sort(porLocal);
    for (const s of semId.filter(s => gt && s.gt != null && mesmaGt(s.gt, gt))) if (falta > 0) tirar(s, "mesma_gt");
    for (const s of semId.filter(s => s.gt == null)) if (falta > 0) tirar(s, "pool");
    for (const s of semId.filter(s => s.gt != null && !(gt && mesmaGt(s.gt, gt)))) if (falta > 0) tirar(s, "outra_gt");
  }
  if (falta > 0) partes.push({ local_id: Number(localDesconhecido), gt: null, qtd: falta, como: "sem_saldo" });
  return partes;
}

// ---------- Lançamentos de um romaneio ----------
// leituras: [{ codigo9, id_individual, qtd, codigo }]; base: { tipo, envio_id, romaneio_id, nota_fiscal, usuario, data }
// Linhas prontas para estoque.livro (sem id) + avisos para o histórico do romaneio.
export function lancamentosRomaneio({ leituras, saldos, locaisOrigem, localPara, gtPara, localDesconhecido, base, nomeLocal = String }) {
  const copia = saldos.map(s => ({ ...s, qtd: Number(s.qtd) }));
  const linhas = [], avisos = [];
  const juntar = new Map();
  // Peças com ID primeiro (pegam a própria unidade antes que uma leitura sem ID a consuma como pool)
  const ordem = [...leituras].sort((a, b) => (idOuNulo(a.id_individual) ? 0 : 1) - (idOuNulo(b.id_individual) ? 0 : 1));
  for (const l of ordem) {
    const id = idOuNulo(l.id_individual), c9 = normCod(l.codigo9);
    const partes = consumirSaldo(copia, { codigo9: c9, id_individual: id, qtd: Number(l.qtd) || 1, gt: gtPara,
                                          locaisOrigem, localDesconhecido });
    for (const p of partes) {
      const obs = p.como === "outra_gt" ? `realocada de ${p.gt} para ${gtPara ?? "pool"}`
        : p.como === "fora_da_origem" ? `constava em ${nomeLocal(p.local_id)}`
        : p.como === "sem_saldo" ? "sem saldo na origem" : null;
      if (obs && p.como !== "sem_saldo") avisos.push(`${c9}${id ? " / ID " + id : ""}: ${obs}`);
      const linha = { ...base, codigo9: c9, codigo_c: l.codigo || null, id_individual: id, qtd: p.qtd,
                      local_de: p.local_id, gt_de: p.gt, local_para: localPara, gt_para: gtPara ?? null, obs };
      if (id) { linhas.push(linha); continue; }
      const k = [c9, linha.codigo_c, p.local_id, normGt(p.gt), obs].join("|");
      if (juntar.has(k)) juntar.get(k).qtd += p.qtd;
      else { juntar.set(k, linha); linhas.push(linha); }
    }
  }
  const semSaldo = linhas.filter(l => l.obs === "sem saldo na origem").reduce((t, l) => t + l.qtd, 0);
  if (semSaldo) avisos.push(`${semSaldo} unidade(s) sem saldo na origem (lançadas de "origem desconhecida")`);
  return { linhas, avisos };
}

// Estorno: linha espelhada de cada linha ainda não estornada (nem ela mesma um estorno)
export function estornos(linhas, base) {
  const estornadas = new Set(linhas.filter(l => l.estorno_de != null).map(l => Number(l.estorno_de)));
  return linhas.filter(l => l.tipo !== "estorno" && !estornadas.has(Number(l.id))).map(l => ({
    ...base, tipo: "estorno", codigo9: l.codigo9, codigo_c: l.codigo_c ?? null, id_individual: l.id_individual ?? null,
    qtd: Number(l.qtd), local_de: l.local_para ?? null, gt_de: l.gt_para ?? null, local_para: l.local_de ?? null,
    gt_para: l.gt_de ?? null, envio_id: l.envio_id ?? null, romaneio_id: l.romaneio_id ?? null,
    nota_fiscal: l.nota_fiscal ?? null, estorno_de: Number(l.id), obs: base.obs ?? `estorno de ${l.tipo}`,
  }));
}

// ---------- Visões ----------
const ORDEM_TIPO = { patio: 0, obra: 1, sinistro: 2, baixa: 3, desconhecido: 4 };
// Locais com saldo: unidades (positivas), códigos, GTs e negativos (alerta). "desconhecido" fica de fora.
export function resumoLocais(saldos, locais) {
  const porId = new Map(locais.map(l => [Number(l.id), l]));
  const m = new Map();
  for (const s of saldos) {
    const l = porId.get(Number(s.local_id));
    if (!l || l.tipo === "desconhecido") continue;
    const r = m.get(l.id) || { local_id: Number(l.id), nome: l.nome, tipo: l.tipo, numero: l.numero ?? null,
                               unidades: 0, codigos: new Set(), gts: new Set(), negativos: 0 };
    const q = Number(s.qtd);
    if (q > 0) { r.unidades += q; r.codigos.add(s.codigo9); r.gts.add(s.gt == null ? "" : normGt(s.gt)); }
    else r.negativos++;
    m.set(l.id, r);
  }
  return [...m.values()].map(r => ({ ...r, codigos: r.codigos.size, gts: r.gts.size }))
    .sort((a, b) => ORDEM_TIPO[a.tipo] - ORDEM_TIPO[b.tipo] || String(a.numero ?? "").localeCompare(String(b.numero ?? ""), "pt-BR", { numeric: true })
                    || a.nome.localeCompare(b.nome, "pt-BR"));
}

// Itens (por Código C) a partir do saldo de um local: lista do retorno/transferência.
// ident: Map código 9 → { codigo, codigoExib, descricao }
export function itensDoSaldo(saldos, ident) {
  const m = new Map();
  let semCodigo = 0;
  for (const s of saldos) {
    const q = Number(s.qtd);
    if (q <= 0) continue;
    const i = ident.get(normCod(s.codigo9));
    if (!i?.codigo) { semCodigo += q; continue; }
    const it = m.get(i.codigo) || { codigo: i.codigo, codigoExib: i.codigoExib || i.codigo, descricao: i.descricao || "", qtd: 0 };
    it.qtd += q;
    m.set(i.codigo, it);
  }
  return { itens: [...m.values()].sort((a, b) => a.descricao.localeCompare(b.descricao, "pt-BR") || a.codigo.localeCompare(b.codigo)),
           semCodigo };
}

// Linha do tempo de um código (ou de uma peça com ID): linhas do livro em ordem, com nomes e a marca de estornada
export function linhaDoTempo(linhas, nomeLocal = String) {
  const estornadas = new Set(linhas.filter(l => l.estorno_de != null).map(l => Number(l.estorno_de)));
  return [...linhas].sort((a, b) => new Date(a.data) - new Date(b.data) || Number(a.id) - Number(b.id)).map(l => ({
    id: Number(l.id), data: l.data, tipo: l.tipo, qtd: Number(l.qtd), codigo9: l.codigo9, id_individual: l.id_individual ?? null,
    de: l.local_de == null ? null : nomeLocal(l.local_de), para: l.local_para == null ? null : nomeLocal(l.local_para),
    gt_de: l.gt_de ?? null, gt_para: l.gt_para ?? null, envio_id: l.envio_id ?? null, romaneio_id: l.romaneio_id ?? null,
    nota_fiscal: l.nota_fiscal ?? null, usuario: l.usuario ?? null, obs: l.obs ?? null, estornada: estornadas.has(Number(l.id)),
  }));
}
