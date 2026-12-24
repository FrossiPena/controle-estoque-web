// Diagramação do PDF da AS (autorização de serviço). Recebe o documento pronto do servidor (as_previa / as_emitir / as_pdf) e só desenha: título, aviso e rodapé vêm dele.
// Quem gera o arquivo é o proposta-pdf.js (gerarDe), com a mesma biblioteca e fonte. Em amarelo: o que mudou desde a emissão anterior e, no rascunho, o que falta.
const AZUL = "#002060", CLARO = "#e8edf6", LINHA = "#9aa7bf", AMARELO = "#fff2a8", VERMELHO = "#a4161a", CINZA = "#4a5872";
const fina = { hLineWidth: () => .5, vLineWidth: () => .5, hLineColor: () => LINHA, vLineColor: () => LINHA, paddingTop: () => 2, paddingBottom: () => 2, paddingLeft: () => 4, paddingRight: () => 4 };
const titulo = (n, t) => ({ table: { widths: ["*"], body: [[{ text: `${n}. ${t}`, bold: true, color: "#fff", fillColor: AZUL, fontSize: 10.5 }]] }, layout: { ...fina, hLineColor: () => AZUL, vLineColor: () => AZUL }, margin: [0, 7, 0, 0], headlineLevel: 1 });
const sub = t => ({ text: t, bold: true, color: AZUL, margin: [0, 5, 0, 2], headlineLevel: 2 });
const rotulo = t => ({ text: t, color: CINZA, fontSize: 8.5, fillColor: "#f5f7fb" });
// valor = texto ou { t, mudou }
const cru = v => (v && typeof v === "object" ? v : { t: v });
const valor = (v, x = {}) => { const o = cru(v), t = o.t == null || o.t === "" ? "–" : String(o.t); return { text: t, bold: true, ...(o.mudou || t.includes("[falta") ? { fillColor: AMARELO } : {}), ...x }; };
// cada linha: [rótulo, valor] (largura toda) ou [rótulo, valor, rótulo, valor]
const pares = ls => ({ table: { widths: [112, "*", 92, "*"], dontBreakRows: true, body: ls.map(l => (l.length === 2 ? [rotulo(l[0]), valor(l[1], { colSpan: 3 }), {}, {}] : [rotulo(l[0]), valor(l[1]), rotulo(l[2]), valor(l[3])])) }, layout: fina });
const cabeca = t => t.map((x, i) => ({ text: x, bold: true, fontSize: 8.5, fillColor: CLARO, color: AZUL, alignment: i ? "center" : "left" }));

function grua(g) {
  const cg = g.carga || [], ficha = { table: { widths: [96, "*"], body: g.ficha.map(([a, v]) => [rotulo(a), valor(v)]) }, layout: fina };
  return { stack: [sub(g.nome), g.desenho ? { columns: [{ width: "*", stack: [ficha] }, { width: 150, svg: g.desenho, font: "Carlito", fit: [150, 176], alignment: "center" }], columnGap: 8 } : ficha,
    ...(cg.length ? [{ table: { widths: [66, ...cg.map(() => "*")], body: [[rotulo("Raio (m)"), ...cg.map(p => ({ text: p[0], fontSize: 8.5, alignment: "center" }))], [rotulo("Carga (kg)"), ...cg.map(p => ({ text: p[1], fontSize: 8.5, alignment: "center", bold: true }))]] }, layout: { ...fina, paddingLeft: () => 2, paddingRight: () => 2 }, margin: [0, 4, 0, 2] }] : [])], unbreakable: true };
}
const quem = ls => ({ table: { headerRows: 1, dontBreakRows: true, widths: ["*", 78, 78, 72], body: [cabeca(["Item", "Real Guindastes", "Contratante", "Não se aplica"]), ...ls.map(q => [{ text: q.n, fontSize: 8.8, ...(q.mudou ? { fillColor: AMARELO } : {}) },
  ...["R", "C", "N"].map(k => ({ text: q[k] || "", alignment: "center", bold: true, fontSize: 8.8, ...(q.mudou ? { fillColor: AMARELO } : k === "R" && q.R ? { fillColor: "#dfe8ff" } : {}) }))])] }, layout: { ...fina, paddingTop: () => .7, paddingBottom: () => .7 }, margin: [0, 3, 0, 0] });

export function documento(d) {
  const c = [];
  if (d.bloqueio?.length) c.push({ table: { widths: ["*"], body: [[{ stack: [{ text: d.titulo_bloqueio, bold: true, fontSize: 12 }, ...d.bloqueio.map(t => ({ text: t, fontSize: 9.5 }))], color: "#fff", fillColor: VERMELHO, margin: [4, 3, 4, 3] }]] }, layout: "noBorders", margin: [0, 2, 0, 4] });
  if (d.liberacao) c.push({ text: d.liberacao, fontSize: 9, margin: [0, 2, 0, 4] });
  c.push(pares(d.capa));
  for (const s of d.secoes) {
    const bl = [titulo(s.n, s.titulo)];
    for (const b of s.blocos) {
      if (b.sub) bl.push(sub(b.sub));
      if (b.pares) bl.push(pares(b.pares));
      if (b.texto) bl.push({ text: b.texto, fontSize: 8.5, color: CINZA, margin: [0, 3, 0, 2], alignment: "justify" });
      if (b.grua) bl.push(grua(b.grua));
      if (b.tabela) bl.push({ table: { headerRows: 1, dontBreakRows: true, widths: b.larguras, body: [cabeca(b.tabela[0]), ...b.tabela.slice(1).map(l => l.map((v, i) => valor(v, i && l.length > 4 ? { alignment: "center" } : {})))] }, layout: fina, margin: [0, 3, 0, 0] });
      if (b.quem) bl.push(quem(b.quem));
    }
    if (s.nova_pagina) bl[0] = { ...bl[0], pageBreak: "before" };
    c.push(...bl);
  }
  return {
    pageSize: "A4", pageMargins: [36, 80, 36, 34], defaultStyle: { font: "Carlito", fontSize: 9.5, lineHeight: 1.05 }, images: d.imagens, content: c, info: { title: `AS ${d.numero} ${d.rev}`, author: d.autor },
    ...(d.marca_dagua ? { watermark: { text: d.marca_dagua, color: "#8a94a8", opacity: .13, bold: true, angle: -45, fontSize: 46 } } : {}),
    header: (p, t) => ({ margin: [36, 16, 36, 0], stack: [{ table: { widths: [96, "*", 128], body: [[{ image: "logo", width: 84, margin: [0, 2, 0, 0] }, { stack: [{ text: d.titulo, bold: true, color: AZUL, fontSize: 13 }, { text: d.obra, fontSize: 9 }], alignment: "center", margin: [0, 3, 0, 0] },
      { stack: [{ text: d.numero, bold: true, fontSize: 11 }, { text: `${d.rev} · ${d.uso}`, fontSize: 7.5 }, { text: `${d.form} · ${p} de ${t}`, fontSize: 7.5, color: CINZA }], alignment: "center", ...(d.numero.includes("[falta") ? { fillColor: AMARELO } : {}) }]] }, layout: fina },
      { table: { widths: ["*", "*", "*", "*", "*"], body: [d.cab.map(([a, v]) => ({ text: [{ text: a + ": ", color: CINZA }, { text: String(cru(v).t || "–"), bold: true }], fontSize: 8, ...(cru(v).mudou || String(cru(v).t).includes("[falta") ? { fillColor: AMARELO } : {}) }))] }, layout: { ...fina, hLineWidth: i => (i ? .5 : 0) } }] }),
    footer: () => ({ text: d.rodape, fontSize: 7.5, color: CINZA, alignment: "center", margin: [36, 10, 36, 0] }),
    pageBreakBefore: (no, { getFollowingNodesOnPage }) => { const f = typeof getFollowingNodesOnPage === "function" ? getFollowingNodesOnPage() : []; return !!no.headlineLevel && !f.length; },
  };
}
