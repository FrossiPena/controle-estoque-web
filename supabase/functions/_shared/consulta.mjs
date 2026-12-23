// Consultar ítem pelo Supabase (v7.10.0). Funções puras (Deno e Node): repetem as respostas do consolidado.gs (i_por_h, gruas, exata,
// desc_pt) e do inventario.gs (ultimo_inv) a partir das tabelas copiadas das planilhas. Regra aprovada pelo usuário em 2026-12-23:
// mesmas respostas do Google; a única mudança é a descrição em português, que sai da aba do modelo onde a peça está.
const txt = v => String(v ?? "").trim();
const normNome = v => String(v ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
export const normCod = v => txt(v).replace(/\.0+$/, "").replace(/^0+(?=.)/, "");
// "C 051.001-621.111 002" → "C051001621111" (ignora o sufixo); fora do padrão → ""
export const chaveC = v => (txt(v).toUpperCase().replace(/[^0-9A-Z]/g, "").match(/^C\d{12}/) || [""])[0];
export const formataC = ch => { const d = String(ch || "").replace(/^C/, "");
  return d.length === 12 ? `C${d.slice(0, 3)}.${d.slice(3, 6)}-${d.slice(6, 9)}.${d.slice(9, 12)}` : String(ch || ""); };
const unicos = l => [...new Set(l.filter(Boolean))];
const codigosDaLinha = r => unicos([r.codigo_lbr, r.compat1, r.compat2, r.compat3, r.compat4].map(chaveC));

const ajustesValidos = ajustes => (ajustes || []).map(a => ({ gt: txt(a.gt), modelo: txt(a.modelo), posicao: txt(a.posicao),
  idAntigo: normCod(a.id_antigo), c9Novo: normCod(a.c9_novo), idNovo: normCod(a.id_novo), chave: chaveC(a.codigo_c_novo || a.posicao) }))
  .filter(a => a.gt && a.idNovo);

// Desenhos compatíveis com a peça: as linhas da RELAÇÃO (código + COMPATÍVEL 1..4) onde ela aparece, só nas abas dos modelos dos seus GTs
// relacao = linhas da RELAÇÃO dessas abas; devolve as chaves para buscar na MachineCards
export function grupoCompativel({ c9, linhas, relacao, validacao, ajustes }) {
  const aj = ajustesValidos(ajustes), n = normCod(c9);
  const minhas = new Set([...linhas.map(l => chaveC(l.codigo_c)), ...aj.filter(a => a.c9Novo === n).map(a => a.chave)].filter(Boolean));
  const modelos = modelosDaPeca({ c9, linhas, validacao, ajustes });
  const grupo = new Set();
  relacao.filter(r => modelos.has(normNome(r.aba))).forEach(r => {
    const cods = codigosDaLinha(r);
    if (cods.some(c => minhas.has(c))) cods.forEach(c => { if (!minhas.has(c)) grupo.add(c); });
  });
  return grupo;
}

// Modelos (abas) dos GTs onde a peça está: direto pela MachineCards ou por ajuste
export function modelosDaPeca({ c9, linhas, validacao, ajustes }) {
  const modeloDe = new Map((validacao || []).map(v => [normNome(v.gt), normNome(v.modelo)]));
  const n = normCod(c9);
  return new Set([...linhas.map(l => modeloDe.get(normNome(l.gt))),
    ...ajustesValidos(ajustes).filter(a => a.c9Novo === n).map(a => normNome(a.modelo))].filter(Boolean));
}

// Descrição em português: linha da RELAÇÃO com o desenho da peça. Vale a aba do modelo do GT exato (código 9 + individual); sem ele, a dos
// modelos onde a peça está; sem nenhuma, a primeira aba da planilha. Código fora do padrão C (WIW…, FAW…) compara o texto, como o script.
export function descricaoPt({ linhas, relacao, abas, validacao, gtExato, modelos }) {
  const bruto = txt(linhas.find(l => txt(l.codigo_c))?.codigo_c), ch = chaveC(bruto), texto = bruto.slice(0, 16).trim();
  if (!ch && !/[0-9]/.test(texto)) return null;   // "-" ou vazio não é código
  const ordem = new Map((abas || []).map((a, i) => [a.aba, a.ordem ?? i]));
  const achadas = relacao.filter(r => ch ? chaveC(r.codigo_lbr) === ch : txt(r.codigo_lbr).startsWith(texto))
    .sort((a, b) => (ordem.get(a.aba) ?? 999) - (ordem.get(b.aba) ?? 999) || a.linha_planilha - b.linha_planilha);
  const doGt = gtExato ? normNome((validacao || []).find(v => normNome(v.gt) === normNome(gtExato))?.modelo) : "";
  const r = achadas.find(x => doGt && normNome(x.aba) === doGt) || achadas.find(x => modelos.has(normNome(x.aba))) || achadas[0];
  return r ? { descricao: txt(r.descricao), aba: r.aba, linha: r.linha_planilha } : null;
}

// linhas = MachineCards com este código 9 (na ordem da planilha); compatMc = MachineCards com os desenhos do grupoCompativel
export function montarConsulta({ c9, id, linhas, relacao, abas, validacao, ajustes, compatMc, grupo }) {
  const n = normCod(c9), idN = normCod(id), aj = ajustesValidos(ajustes);
  const gruasC = unicos(linhas.map(l => txt(l.col_c))), gruasM = unicos(linhas.map(l => txt(l.gt)));

  const exatas = idN ? linhas.filter(l => normCod(l.id_individual) === idN).map(l => txt(l.gt)).filter(Boolean) : [];
  const ajEx = idN ? aj.filter(a => a.c9Novo === n && a.idNovo === idN).pop() : null;   // vale o ajuste mais recente
  if (ajEx && !exatas.includes(ajEx.gt)) exatas.push(ajEx.gt);

  const diretos = new Set(gruasM.map(normNome)), visto = new Set(), compat = [];
  const addCompat = (gt, chave, codigo9, ajuste) => {
    const k = normNome(gt) + "|" + chave;
    if (!txt(gt) || diretos.has(normNome(gt)) || visto.has(k)) return;
    visto.add(k); compat.push({ gt: txt(gt), codigoC: formataC(chave), codigo9, ...(ajuste ? { ajuste: true } : {}) });
  };
  (compatMc || []).forEach(l => { const ch = chaveC(l.codigo_c); if (grupo.has(ch)) addCompat(l.gt, ch, normCod(l.codigo9), false); });

  const porAjuste = [], vistoAj = new Set();
  aj.forEach(a => {
    if (a.c9Novo === n) {
      if (diretos.has(normNome(a.gt)) || vistoAj.has(normNome(a.gt))) return;
      vistoAj.add(normNome(a.gt)); porAjuste.push({ gt: a.gt, posicao: a.posicao, inclusao: !a.idAntigo });
    } else if (grupo.has(a.chave)) addCompat(a.gt, a.chave, a.c9Novo, true);
  });

  const pt = descricaoPt({ linhas, relacao, abas, validacao, gtExato: exatas[0] || "", modelos: modelosDaPeca({ c9, linhas, validacao, ajustes }) });
  return { resultado: txt(linhas[0]?.descricao), gruasC, gruasM, compat, ajustes: porAjuste, exata: exatas[0] || "", exatas,
           descricao: pt?.descricao || "", aba: pt?.aba || "" };
}

// Linha do inventário no formato do script (rowToData_); m.data_local = "aaaa-mm-dd hh:mm:ss" na hora de Brasília
export const dadosInventario = m => ({ campo1: txt(m.campo1), campo2: txt(m.campo2), loc: txt(m.loc), rua: txt(m.rua), andar: txt(m.andar), gps: txt(m.gps),
  dataHora: txt(m.data_local), numInv: txt(m.num_inv), fotoUrl: txt(m.foto1), fotoUrl2: txt(m.foto2), fotoUrl3: txt(m.foto3), fotoUrl4: txt(m.foto4),
  obs: txt(m.obs), usuario: txt(m.usuario) });
