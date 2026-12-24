// Diagramação do PDF da proposta (pdfmake, carregado só na hora). Recebe o documento pronto do servidor (proposta_previa / proposta_emitir) e só desenha: nenhum texto de cláusula nem valor nasce aqui.
// O mesmo documento dá sempre o mesmo PDF. No rascunho, o que falta sai marcado em amarelo.
const AZUL = "#002060", CLARO = "#e8edf6", LINHA = "#9aa7bf", NOVA = "#fff2a8";
const rom = n => ["", "i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x"][n] ?? (n < 20 ? "x" + rom(n - 10) : n < 30 ? "xx" + rom(n - 20) : n < 40 ? "xxx" + rom(n - 30) : n < 50 ? "xl" + rom(n - 40) : "l" + rom(n - 50));
const letra = n => String.fromCharCode(96 + n);
const fina = { hLineWidth: () => .5, vLineWidth: () => .5, hLineColor: () => LINHA, vLineColor: () => LINHA, paddingTop: () => 2.5, paddingBottom: () => 2.5, paddingLeft: () => 5, paddingRight: () => 5 };
const titulo = (n, t) => ({ table: { widths: ["*"], body: [[{ text: `${n}) ${t}`, bold: true, color: AZUL }]] }, layout: { ...fina, fillColor: () => CLARO, hLineColor: () => AZUL, vLineColor: () => AZUL }, margin: [0, 12, 0, 6], headlineLevel: 1 });
// "[falta: …]" em destaque
const realce = t => (typeof t === "string" && t.includes("[falta") ? t.split(/(\[falta[^\]]*\])/).filter(Boolean).map(p => (p.startsWith("[falta") ? { text: p, background: NOVA } : p)) : t);
// Barra e hífen não abrem espaço nem quebram linha no meio (o texto é justificado)
const cola = t => realce(typeof t === "string" ? t.replace(/(\S)([\/-])(?=\S)/g, "$1\u2060$2\u2060") : t);
// Lista em até 4 níveis: a) i) (1) •. "de" = nível em que começa
function lista(itens, de) {
  const c = [0, 0, 0, 0], fmt = [n => letra(n) + ")", n => rom(n) + ")", n => `(${n})`, () => "•"];
  const nos = itens.map((it, i) => {
    const k = Math.min(3, de + it.nivel - 1); c[k]++; for (let z = k + 1; z < 4; z++) c[z] = 0; const filho = itens[i + 1] && itens[i + 1].nivel > it.nivel;
    return { columns: [{ width: 24, text: fmt[k](c[k]), alignment: "right" }, { width: "*", text: cola(it.t), alignment: "justify" }], columnGap: 6, margin: [k * 16, 0, 0, 3], unbreakable: it.t.length < 700, _filho: filho };
  });
  // título de subitem anda junto do primeiro filho
  const out = []; for (let i = 0; i < nos.length; i++) { const g = [nos[i]]; while (nos[i]._filho && nos[i + 1]) g.push(nos[++i]); out.push(g.length > 1 ? { stack: g, unbreakable: true } : g[0]); } return out;
}
const faixa = t => ({ text: t, bold: true, color: "#fff", fillColor: AZUL, alignment: "center", margin: [0, 1, 0, 1] });

export function documento(d) {
  const corpo = [];
  corpo.push({ text: [d.cidade + ", ", { text: d.data, bold: true }], alignment: "right", margin: [0, 6, 0, 18] }, { text: "À" }, { text: d.cliente.nome || "[falta: cliente]", bold: true }, { text: [{ text: "CNPJ: ", bold: true }, d.cliente.cnpj], margin: [0, 0, 0, 12] },
    ...d.cliente.contato.map(([a, b]) => ({ text: realce(`${a}: ${b}`) })), { text: "Prezado Senhor(a),", margin: [0, 26, 0, 10] }, { text: cola(d.abertura), alignment: "justify", margin: [0, 0, 0, 12] });
  d.capa.forEach(b => { corpo.push({ canvas: [{ type: "line", x1: 0, y1: 0, x2: 515, y2: 0, lineWidth: .5, lineColor: LINHA }], margin: [0, 6, 0, 8] }, { text: b.titulo, bold: true, color: AZUL, margin: [0, 0, 0, 6] }, ...b.textos.map(t => ({ text: cola(t), alignment: "justify", margin: [0, 0, 0, 7] }))); if (b.figura) corpo.push({ image: "figura", width: 230, alignment: "center", margin: [0, 6, 0, 0] }); });
  corpo.push({ ...titulo(1, d.titulos[1]), pageBreak: "before" }, { text: cola(d.objetivo), alignment: "justify" }, titulo(2, d.titulos[2]), ...lista(d.periodo, 0), ...d.notas_periodo.map(t => ({ text: cola(t), fontSize: 9, alignment: "justify", margin: [22, 2, 0, 2] })));
  // 3) Equipamentos: ficha à esquerda, desenho à direita, tabela de carga embaixo
  corpo.push(titulo(3, d.titulos[3]));
  d.gruas.forEach((g, i) => {
    const ficha = { table: { widths: [118, "*"], body: [[{ ...faixa(g.modelo), colSpan: 2 }, {}], ...g.ficha.map(([a, b]) => [{ text: a, color: "#33415c" }, { text: realce(b), bold: true }])] }, layout: fina };
    const cg = g.carga?.pontos || [], faixaCarga = !cg.length ? null : { table: { widths: [62, ...cg.map(() => "*")], body: [[{ text: "Raio (m)", bold: true, fillColor: CLARO }, ...cg.map(p => ({ text: p[0], alignment: "center", fillColor: CLARO, bold: true }))], [{ text: "Carga (kg)", bold: true }, ...cg.map(p => ({ text: p[1], alignment: "center" }))]] }, layout: { ...fina, paddingLeft: () => 2, paddingRight: () => 2 }, fontSize: 9, margin: [0, 0, 0, 0] };
    corpo.push({ stack: [{ text: g.nome, bold: true, margin: [0, i ? 12 : 2, 0, 4] }, g.desenho ? { columns: [{ width: 285, stack: [ficha] }, { width: "*", svg: g.desenho, font: "Carlito", fit: [220, 200], alignment: "center" }], columnGap: 10 } : ficha, ...(faixaCarga ? [{ text: `Tabela de carga, ${g.carga.rotulo}`, bold: true, margin: [0, 8, 0, 3] }, faixaCarga] : []), ...(g.nota ? [{ text: g.nota, fontSize: 9, margin: [0, 3, 0, 0] }] : [])], unbreakable: true });
  });
  // 4) Preços
  corpo.push({ ...titulo(4, d.titulos[4]), pageBreak: "before" });
  d.gruas.forEach((g, i) => corpo.push({ text: g.nome + (g.quantidade > 1 ? `, ${g.quantidade} equipamentos iguais` : ""), bold: true, margin: [0, i ? 14 : 2, 0, 4], headlineLevel: 2 }, { table: { headerRows: 2, dontBreakRows: true, widths: [165, 34, 36, 78, "*"], body: [[{ ...faixa(`${g.modelo} (por equipamento)`), colSpan: 5 }, {}, {}, {}, {}], ["Descrição", "Quant.", "Un.", "Valor unitário", "Observações"].map(faixa),
    ...(g.precos.length ? g.precos : [["[falta: preço desta grua]", "", "", "", ""]]).map(p => [{ text: realce(p[0]), }, { text: p[1], alignment: "center", bold: true }, { text: p[2], alignment: "center" }, { text: p[3], alignment: "right", bold: true }, { text: p[4], alignment: "center", fontSize: 9 }])] }, layout: { ...fina, fillColor: r => (r > 1 && r % 2 === 0 ? CLARO : null) }, fontSize: 9.5 }));
  d.notas_preco.forEach(t => corpo.push({ text: t, fontSize: 9, alignment: "justify", margin: [0, 3, 0, 0] }));
  // cláusulas 4 (notas) a 11
  let ult = 4, sub = 0; d.clausulas.forEach(s => {
    if (s.n !== ult) { corpo.push(titulo(s.n, d.titulos[s.n])); ult = s.n; sub = 0; }
    if (s.sub) { sub++; corpo.push({ text: `${letra(sub)}) ${s.sub}${s.n === 5 ? ":" : ""}`, bold: true, margin: [0, sub > 1 || s.n === 4 ? 10 : 2, 0, 5], headlineLevel: 2 }); }
    corpo.push(...lista(s.itens, s.sub ? 1 : 0)); });
  corpo.push({ unbreakable: true, margin: [0, 24, 0, 0], stack: [{ text: realce(d.assina.nome), bold: true }, ...d.assina.linhas.map(t => ({ text: realce(t) })), { table: { widths: ["*"], body: [[{ stack: [{ text: "Aceite do cliente", bold: true, color: AZUL, margin: [0, 0, 0, 6] }, { text: d.aceite, alignment: "justify", margin: [0, 0, 0, 16] }, ...["Local e data", "Nome e cargo", "Assinatura"].map(t => ({ columns: [{ width: 70, text: t + ":" }, { width: "*", canvas: [{ type: "line", x1: 0, y1: 10, x2: 400, y2: 10, lineWidth: .5 }] }], margin: [0, 0, 0, 14] }))], margin: [6, 6, 6, 2] }]] }, layout: { ...fina, hLineColor: () => AZUL, vLineColor: () => AZUL }, margin: [0, 18, 0, 0] }] });
  return {
    pageSize: "A4", pageMargins: [40, 82, 40, 62], defaultStyle: { font: "Carlito", fontSize: 10.5, lineHeight: 1.08 }, images: d.imagens, content: corpo, info: { title: `Proposta ${d.numero}`, author: "Real Guindastes e Equipamentos Ltda" }, ...(d.marca_dagua ? { watermark: { text: d.marca_dagua, color: "#8a94a8", opacity: .13, bold: true, angle: -45, fontSize: 46 } } : {}),
    header: p => ({ margin: [40, 18, 40, 0], stack: [{ table: { widths: [104, 58, "*", 78], body: [[{ stack: [{ image: "logo", width: 88 }, { text: d.form, fontSize: 7, margin: [0, 1, 0, 0] }], rowSpan: 2 }, { text: "PROPOSTA", bold: true, alignment: "center", margin: [0, 4, 0, 0] }, { text: d.numero, bold: true, alignment: "center", margin: [0, 4, 0, 0] }, { text: "TÉC & COM", bold: true, alignment: "center", margin: [0, 4, 0, 0] }], [{}, { text: "CLIENTE", bold: true, alignment: "center", margin: [0, 4, 0, 0] }, { text: d.cliente.curto, bold: true, alignment: "center", margin: [0, 4, 0, 0] }, { text: `PÁGINA ${String(p).padStart(2, "0")}`, bold: true, alignment: "center", margin: [0, 4, 0, 0] }]] }, layout: { ...fina, paddingTop: () => 1, paddingBottom: () => 1 }, fontSize: 9 }, { canvas: [{ type: "rect", x: -40, y: 5, w: 595, h: 2.5, color: AZUL }] }] }),
    footer: (p, t) => ({ margin: [40, 8, 40, 0], stack: [{ canvas: [{ type: "rect", x: -40, y: 0, w: 595, h: 1.5, color: AZUL }] }, { columns: [{ width: 80, text: `${p} de ${t}`, fontSize: 8, color: "#4a5872", margin: [0, 6, 0, 0] }, { width: "*", alignment: "right", margin: [0, 4, 0, 0], stack: d.rodape.map((r, i) => ({ text: r, bold: !i, fontSize: i ? 8 : 9.5, color: AZUL })) }] }] }),
    pageBreakBefore: (no, { getFollowingNodesOnPage, getNodesOnNextPage }) => { const f = typeof getFollowingNodesOnPage === "function" ? getFollowingNodesOnPage() : []; return !!no.headlineLevel && !f.length; },
  };
}

// Biblioteca e fonte só entram quando alguém abre uma proposta
let pronta = null;
const carregar = () => (pronta ||= new Promise((ok, erro) => {
  const e = document.createElement("script"); e.src = new URL("vendor/pdfmake.min.js", import.meta.url).href; e.onerror = () => { pronta = null; erro(new Error("não foi possível carregar o gerador de PDF")); };
  e.onload = () => { const f = n => new URL(`vendor/carlito-${n}.woff`, import.meta.url).href; window.pdfMake.addFonts({ Carlito: { normal: f(400), bold: f(700), italics: f(400), bolditalics: f(700) } }); ok(window.pdfMake); }; document.head.appendChild(e);
}));
export async function gerarDe(definicao) { const lib = await carregar(); return await lib.createPdf(definicao).getBlob(); }   // também usado pela AS (as-pdf.js)
export const gerarPdf = doc => gerarDe(documento(doc));
