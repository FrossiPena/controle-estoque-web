// AS, autorização de serviço (funções puras; Deno e Node): o que se pergunta, o que falta, quem fornece cada item e o que mudou de uma emissão para a outra.
// As perguntas (estoque.as_campos), as linhas de fornecimento e os textos vêm do banco; aqui só a regra. Resposta por grua usa a chave "campo|número da grua".
import { dataValida } from "./kanban.mjs";

export const ADEFINIR = "A definir no envio";
export const chaveDe = (id, grua) => (grua == null ? id : `${id}|${grua}`);
export const dataBR = v => (v ? String(v).slice(0, 10).split("-").reverse().join("/") : "");
const dois = n => String(n).padStart(2, "0");

// Uma condição vale quando todas as partes valem: { outra: [respostas] } (outra pergunta; "*" = qualquer resposta) ou { "@contexto": true } (terceira, delegada na grua, emitida)
export function vale(se, resp, ctx = {}, grua = null) {
  return Object.entries(se || {}).every(([k, v]) => {
    if (k[0] === "@") { const x = ctx[k.slice(1)]; return (x && typeof x === "object" ? !!x[grua] : !!x) === v; }
    const r = resp[chaveDe(k, grua)] ?? resp[k] ?? ""; return v.some(o => (o === "*" ? r !== "" : o === r));
  });
}

// gruas = [{ numero, nome }]; resp = { chave: valor }; listas = { fonte: [valores] }. Devolve as perguntas que valem, na ordem, com a situação
export function montarCampos(campos, resp, gruas, ctx = {}, listas = {}) {
  const itens = [], poe = (c, g) => {
    const n = g?.numero ?? null; if (!vale(c.se, resp, ctx, n)) return;
    const obriga = c.obrigatoria !== false && vale(c.obriga_se, resp, ctx, n);
    const chave = chaveDe(c.id, g?.numero), valor = resp[chave] ?? null;
    itens.push({ chave, id: c.id, grua: g?.numero ?? null, grupo: c.grupo, rotulo: g ? `${g.nome}: ${c.rotulo}` : c.rotulo, tipo: c.tipo, opcoes: c.fonte ? listas[c.fonte] || [] : c.opcoes || [], obrigatoria: obriga,
      quando: c.quando || null, nota: c.nota || "", valor, situacao: valor != null ? "respondido" : obriga ? "falta" : "opcional" });
  };
  const doGrupo = new Map(); [...campos].filter(c => c.ativo !== false).sort((a, b) => a.ordem - b.ordem).forEach(c => doGrupo.set(c.grupo, [...(doGrupo.get(c.grupo) || []), c]));
  // dentro do grupo: o que é do contrato e depois grua a grua
  for (const l of doGrupo.values()) { l.filter(c => !c.por_grua).forEach(c => poe(c, null)); gruas.forEach(g => l.filter(c => c.por_grua).forEach(c => poe(c, g))); }
  return itens;
}

// Confere o que chegou da tela: { valor } (null = apaga) ou { erro }. extra = { hoje, contatos: [ids], empresas: [ids], gts: [GT] }
export function lerValor(item, v, extra = {}) {
  const t = String(v ?? "").trim(), erro = m => ({ erro: `${item.rotulo}: ${m}` });
  if (!t) return { valor: null };
  if (t.length > 1000) return erro("texto longo demais (até 1000 letras)");
  if (item.tipo === "lista" && !item.opcoes.includes(t)) return erro("opção inválida");
  if (item.tipo === "contato" && !(extra.contatos || []).map(String).includes(t)) return erro("o contato não é deste cliente");
  if (item.tipo === "empresa" && !(extra.empresas || []).map(String).includes(t)) return erro("empresa inválida");
  if (item.tipo === "gt" && t !== ADEFINIR && !(extra.gts || []).includes(t)) return erro("GT inválida para este modelo");
  if (item.tipo === "numero") { const n = Number(t.replace(",", ".")); return Number.isInteger(n) && n > 0 && n < 1000 ? { valor: String(n) } : erro("informe um número inteiro"); }
  if (item.tipo === "data") {
    if (!dataValida(t)) return erro("data inválida");
    if (extra.hoje && item.quando === "passada" && t > extra.hoje) return erro(`${dataBR(t)} ainda não chegou`);
    if (extra.hoje && item.quando === "futura" && t < extra.hoje) return erro(`${dataBR(t)} já passou`);
  }
  return { valor: t };
}

// Último dia do prazo: início 15/03/2027 com 12 meses vai até 14/03/2028. Mês sem o dia do início (31): vai até o fim do mês
export function fimDoPrazo(inicio, meses) {
  if (!dataValida(inicio) || !(meses > 0)) return null;
  const [a, m, d] = inicio.split("-").map(Number), alvo = new Date(Date.UTC(a, m - 1 + Number(meses), 1)), ultimo = new Date(Date.UTC(alvo.getUTCFullYear(), alvo.getUTCMonth() + 1, 0)).getUTCDate();
  return new Date(Date.UTC(alvo.getUTCFullYear(), alvo.getUTCMonth(), d > ultimo ? ultimo + 1 : d) - 864e5).toISOString().slice(0, 10);
}
// Mobilização, montagem e início em ordem, em cada grua
export function datasForaDeOrdem(resp, gruas) {
  return gruas.flatMap(g => { const [a, b, c] = ["mobilizacao", "montagem", "inicio"].map(k => resp[chaveDe(k, g.numero)]); return [a && b && b < a ? `${g.nome}: a montagem está antes da mobilização` : null, (b || a) && c && c < (b || a) ? `${g.nome}: o início está antes da ${b ? "montagem" : "mobilização"}` : null].filter(Boolean); });
}

// Quem fornece cada item. porGrua = [{ nome, x: { id: "R" | "C" | null } }] na ordem das gruas; igual em todas = X, senão os nomes delas
export function quemFornece(linhas, porGrua) {
  return [...linhas].sort((a, b) => a.ordem - b.ordem).map(l => {
    const o = { R: [], C: [], N: [] }; porGrua.forEach(g => o[g.x[l.id] === "R" ? "R" : g.x[l.id] === "C" ? "C" : "N"].push(g.nome));
    return { n: l.rotulo, ...Object.fromEntries(Object.entries(o).filter(([, v]) => v.length).map(([k, v]) => [k, v.length === porGrua.length ? "X" : v.join(", ")])) };
  });
}
export const nomeQuem = { R: "Real Guindastes", C: "Contratante", N: "Não se aplica" };

// ---------- O que mudou entre duas emissões ----------
const texto = v => { const t = v && typeof v === "object" ? v.t : v; return t == null || t === "" ? "–" : String(t); };
// Documento em linhas comparáveis: [onde, rótulo, valor, marca] (marca põe o destaque no próprio documento)
function linhasDe(doc) {
  // com = o rótulo sozinho não diz de onde é ("Responsável", "Montagem"): vai junto o nome do bloco ou da grua
  const out = [], poe = (onde, rot, ler, marca, com) => out.push({ id: `${onde}›${rot}`, rotulo: com ? `${onde}, ${rot}` : rot, valor: texto(ler), marca });
  const pares = (onde, ls, com) => ls.forEach(l => { for (let i = 0; i + 1 < l.length; i += 2) { const k = i + 1; poe(onde, l[i], l[k], () => { l[k] = { t: texto(l[k]), mudou: true }; }, com); } });
  (doc.cab || []).filter(l => !["Situação", "Emissão"].includes(l[0])).forEach(l => poe("Capa", l[0], l[1], () => { l[1] = { t: texto(l[1]), mudou: true }; }));
  pares("Capa", doc.capa || []);
  for (const s of doc.secoes || []) {
    if (s.historico) continue;
    for (const b of s.blocos) {
      const onde = b.sub || b.grua?.nome || s.titulo;
      if (b.pares) pares(onde, b.pares, !!b.sub);
      if (b.grua) pares(onde, b.grua.ficha, true);
      if (b.quem) b.quem.forEach(q => poe(onde, q.n, ["R", "C", "N"].filter(k => q[k]).map(k => nomeQuem[k] + (q[k] === "X" ? "" : ` (${q[k]})`)).join("; "), () => { q.mudou = true; }));
      if (b.tabela) { const [cab, ...ls] = b.tabela; ls.forEach(l => cab.slice(1).forEach((c, i) => poe(onde, `${texto(l[0])}, ${c}`, l[i + 1], () => { l[i + 1] = { t: texto(l[i + 1]), mudou: true }; }))); }
    }
  }
  return out;
}
export function diferencas(antes, depois, marcar = false) {
  const a = new Map(linhasDe(antes).map(l => [l.id, l])), d = linhasDe(depois), difs = [];
  const numero = [texto(antes.numero), texto(depois.numero)]; if (numero[0] !== numero[1]) difs.push({ rotulo: "Número da AS", antes: numero[0], depois: numero[1] });
  for (const l of d) { const v = a.get(l.id); a.delete(l.id); if ((v ? v.valor : "–") !== l.valor) { difs.push({ rotulo: l.rotulo, antes: v ? v.valor : "–", depois: l.valor }); if (marcar) l.marca(); } }
  for (const l of a.values()) if (l.valor !== "–") difs.push({ rotulo: l.rotulo, antes: l.valor, depois: "–" });
  return difs;
}
export const textoMudanca = m => `${m.rotulo}: de ${m.antes === "–" ? "vazio" : m.antes} para ${m.depois === "–" ? "vazio" : m.depois}`;

// Situação que aparece na AS: calculada, nunca digitada
export const situacaoAs = (cancelada, revisoes) => (cancelada ? "Cancelada" : !revisoes ? "Em elaboração" : revisoes === 1 ? "Concluída" : "Revisada");
export const revAs = n => `rev. ${dois(n)}`;
export const nomeArquivoAs = (numero, rev, cliente, obra) => `AS ${numero} ${dois(rev)} ${[cliente, obra].filter(Boolean).join(" ")}`.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\w .-]+/g, "-").replace(/\s+/g, " ").trim().slice(0, 140) + ".pdf";
