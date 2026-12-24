// Proposta em PDF (funções puras; Deno e Node): escolhe as cláusulas pelas respostas de cada grua, troca os campos e monta o documento que a tela só diagrama.
// Os textos vêm do banco; aqui não há nenhum. Um contexto por grua: { rotulo, opcao, x } (x = respostas do preço, das condições e da Engenharia).
const UN = ["zero", "um", "dois", "três", "quatro", "cinco", "seis", "sete", "oito", "nove", "dez", "onze", "doze", "treze", "quatorze", "quinze", "dezesseis", "dezessete", "dezoito", "dezenove"];
const DZ = ["", "", "vinte", "trinta", "quarenta", "cinquenta", "sessenta", "setenta", "oitenta", "noventa"], CT = ["", "cento", "duzentos", "trezentos", "quatrocentos", "quinhentos", "seiscentos", "setecentos", "oitocentos", "novecentos"];
export function extenso(n) {
  if (!Number.isInteger(n) || n < 0 || n > 999) return ""; if (n < 20) return UN[n]; if (n === 100) return "cem";
  const c = Math.floor(n / 100), r = n % 100, d = r < 20 ? (r ? UN[r] : "") : DZ[Math.floor(r / 10)] + (r % 10 ? " e " + UN[r % 10] : ""); return [CT[c], d].filter(Boolean).join(" e ");
}
export const comExtenso = (n, un) => `${String(n).padStart(2, "0")} (${extenso(Number(n))}) ${un}`;
export const numeroGt = (seq, ano, rev) => `GT ${String(seq).padStart(4, "0")}${ano} ${String(rev).padStart(2, "0")}`;
const MES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
export const dataPorExtenso = iso => { const [a, m, d] = iso.split("-").map(Number); return `${d} de ${MES[m - 1]} de ${a}`; };

// & = e, | = ou, !nome, nome=valor
export function vale(cond, x) {
  return !cond || cond.split("|").some(e => e.split("&").every(t => { const nao = t[0] === "!", [k, v] = t.replace(/^!/, "").split("="), r = v === undefined ? !!x[k] : String(x[k] ?? "") === v; return nao ? !r : r; }));
}
export const camposDe = t => [...t.matchAll(/\{\{(\w+)\}\}/g)].map(m => m[1]);
export const faltaTexto = k => `[falta: ${k}]`;
export const troca = (t, x, falta, nomes = {}) => t.replace(/\{\{(\w+)\}\}/g, (_, k) => { if (x[k] == null || x[k] === "") { falta?.add(k); return faltaTexto(nomes[k] || k); } return String(x[k]); }).replace(/\s{2,}/g, " ").trim();

// Uma cláusula vale para algumas gruas ou para todas; texto diferente entre gruas sai uma vez para cada, com o nome delas
export function clausulas(lista, gruas, falta, nomes) {
  const secoes = [], opcoes = [...new Set(gruas.map(g => g.opcao).filter(Boolean))];
  const quais = gs => { if (gs.length === gruas.length) return ""; const inteiras = opcoes.filter(o => gruas.filter(g => g.opcao === o).every(g => gs.includes(g))), r = [...inteiras, ...gs.filter(g => !inteiras.includes(g.opcao)).map(g => (g.opcao ? `${g.opcao}, ` : "") + g.rotulo)];
    return r.length > 1 ? r.slice(0, -1).join("; ") + " e " + r.at(-1) : r[0]; };
  for (const c of [...lista].sort((a, b) => a.item - b.item || a.sub.localeCompare(b.sub) || a.ordem - b.ordem)) {
    const textos = new Map(); gruas.filter(g => vale(c.condicao, g.x)).forEach(g => { const t = troca(c.texto, g.x, falta, nomes); textos.set(t, [...(textos.get(t) || []), g]); });
    for (const [t, gs] of textos) { let s = secoes.at(-1); if (!s || s.n !== c.item || s.sub !== c.sub) secoes.push(s = { n: c.item, sub: c.sub, itens: [] }); const q = quais(gs), fim = t.match(/[;:.]$/)?.[0] || ""; s.itens.push({ nivel: c.nivel, t: q ? `${fim ? t.slice(0, -1) : t} (somente ${q})${fim}` : t }); }
  }
  return secoes;
}
// Quem recebe cada item da equipe (operador, equipe de montagem), separado entre a empresa e o cliente
export function pessoas(x, itens) {
  const o = {}; for (const [nome, op, eq] of itens) for (const [p, v] of [["r", "R"], ["c", "C"]]) { const a = x[op] === v, b = x[eq] === v; o[`${p}_${nome}`] = a && b ? "operador e equipe de montagem e manutenção" : a ? "operador" : b ? "equipe de montagem e manutenção" : ""; } return o;
}
// Gruas iguais (mesma ficha, carga e preços) saem num quadro só, com a quantidade. ids = máquinas do quadro (a AS lê dali o que o cliente aceitou)
export function agrupar(gruas) {
  const m = new Map(); for (const g of gruas) { const { nome, id, desenho: _d, ...resto } = g, k = JSON.stringify(resto); if (m.has(k)) { const a = m.get(k); a.nomes.push(nome); a.ids.push(id); a.quantidade++; } else m.set(k, { ...g, nomes: [nome], ids: [id], quantidade: 1 }); }
  return [...m.values()].map(({ nomes, id: _i, ...g }) => ({ ...g, nome: nomes.length > 1 ? nomes.slice(0, -1).join("; ") + " e " + nomes.at(-1) : nomes[0] }));
}
export const nomeArquivo = (numero, cliente, obra, cidade, uf) => `${numero} ${[cliente, obra, [cidade, uf].filter(Boolean).join(" - ")].filter(Boolean).join(" ")}`.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\w .-]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 140) + ".pdf";
