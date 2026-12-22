// Desenho da grua montada (v7.5.0): empilha os SVG das peças (CAD-Planer, mm, bucket desenhos/2D) pela altura útil. Função pura: Deno e Node.
// Cada SVG traz data-ox/data-oy = onde fica a origem da peça (eixo da torre, encaixe de baixo); ver migracao/desenhos_2d.mjs.
const esc = s => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const n1 = v => (Math.round(v * 10) / 10).toFixed(1).replace(".", ",");

export function lerPeca(svg) {
  const vb = /viewBox="0 0 (-?[\d.]+) (-?[\d.]+)"/.exec(svg || ""), ox = /data-ox="(-?[\d.]+)"/.exec(svg || ""), oy = /data-oy="(-?[\d.]+)"/.exec(svg || "");
  if (!vb || !ox || !oy) return null;
  const miolo = svg.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "").replace(/<title>[\s\S]*?<\/title>/, "").replace(/ stroke-width="[^"]*"/g, "");
  return { w: +vb[1], h: +vb[2], ox: +ox[1], oy: +oy[1], miolo };
}

// camadas: de baixo para cima [{ rotulo, heff_m, qtd, svg }] · cotas: { gancho_m, topo_m (topo da torre), lanca_m }
// Peça sem desenho vira uma caixa tracejada na altura certa (largura só ilustrativa) e sai em "sem".
export function montarDesenho(camadas, cotas = {}, { id = "g", titulo = "Grua montada" } = {}) {
  if (!camadas.length || camadas.some(c => c.heff_m == null && c !== camadas[camadas.length - 1])) return { svg: null, sem: [] };
  const defs = [], usos = [], sem = [], mapa = new Map();
  let z = 0, x0 = -2000, x1 = 2000, y0 = 0, y1 = 0;
  const caixa = (a, b, c, d) => { x0 = Math.min(x0, a); x1 = Math.max(x1, b); y0 = Math.min(y0, c); y1 = Math.max(y1, d); };
  for (const c of camadas) {
    const h = Math.round((c.heff_m || 0) * 1000), p = lerPeca(c.svg);
    if (p && !mapa.has(c.svg)) { mapa.set(c.svg, `${id}${mapa.size}`); defs.push(`<g id="${mapa.get(c.svg)}">${p.miolo}</g>`); }
    if (!p) sem.push(c.rotulo);
    for (let i = 0; i < (c.qtd || 1); i++) {
      if (p) {
        usos.push(`<use href="#${mapa.get(c.svg)}" x="${-p.ox}" y="${-z - p.oy}"/>`);
        caixa(-p.ox + 60, p.w - p.ox - 60, -z - p.oy + 60, -z - p.oy + p.h - 60);
      } else if (h) {
        usos.push(`<rect x="-1000" y="${-z - h}" width="2000" height="${h}" stroke-dasharray="300 200"/>`);
        caixa(-1000, 1000, -z - h, -z);
      }
      z += h;
    }
  }
  const tam = Math.max(x1 - x0, y1 - y0), f = Math.round(tam / 34), e = tam / 1500;
  const cot = [], linha = (a, b, c, d, extra = "") => cot.push(`<path d="M${Math.round(a)} ${Math.round(b)}L${Math.round(c)} ${Math.round(d)}"${extra}/>`);
  const texto = (x, y, t, gira) => cot.push(`<text x="${Math.round(x)}" y="${Math.round(y)}"${gira ? ` transform="rotate(-90 ${Math.round(x)} ${Math.round(y)})"` : ""}>${esc(t)}</text>`);
  const tique = f / 3;
  const vertical = (x, h, rot) => { linha(x, 0, x, -h); linha(x - tique, 0, x + tique, 0); linha(x - tique, -h, x + tique, -h); texto(x - f * 0.45, -h / 2, rot, true); };
  const topoY = y0;
  if (cotas.topo_m != null) vertical(x0 - f * 0.4, cotas.topo_m * 1000, `topo da torre ${n1(cotas.topo_m)} m`);
  if (cotas.gancho_m != null) {
    const x = cotas.lanca_m ? Math.max(cotas.lanca_m * 1000, x1) : x1;
    vertical(x + f * 1.6, cotas.gancho_m * 1000, `altura do gancho ${n1(cotas.gancho_m)} m`);
  }
  if (cotas.lanca_m) {
    const y = topoY - f * 0.9, L = cotas.lanca_m * 1000;
    linha(0, y, L, y); linha(0, y - tique, 0, y + tique); linha(L, y - tique, L, y + tique);
    texto(L / 2, y - f * 0.35, `lança ${String(cotas.lanca_m).replace(".", ",")} m`);
  }
  const vx0 = x0 - f * 2.2, vx1 = Math.max(x1, (cotas.lanca_m || 0) * 1000) + f * 2.6, vy0 = topoY - f * 2.6, vy1 = Math.max(y1, 0) + f * 0.8;
  const W = Math.round(vx1 - vx0), H = Math.round(vy1 - vy0);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${Math.round(vx0)} ${Math.round(vy0)} ${W} ${H}" role="img" aria-label="${esc(titulo)}">` +
    `<defs>${defs.join("")}</defs>` +
    `<path d="M${Math.round(vx0)} 0L${Math.round(vx1)} 0" stroke="#7b8aa5" stroke-width="${Math.round(e * 1.5)}"/>` +
    `<g fill="none" stroke="#10233f" stroke-width="${Math.round(e)}" stroke-linecap="round">${usos.join("")}</g>` +
    `<g stroke="#0c447c" stroke-width="${Math.round(e * 1.3)}" fill="none">${cot.filter(x => x.startsWith("<path")).join("")}</g>` +
    `<g fill="#10233f" font-family="Arial, sans-serif" font-size="${f}" text-anchor="middle">${cot.filter(x => x.startsWith("<text")).join("")}</g></svg>`;
  return { svg, sem: [...new Set(sem)] };
}

const perto = (a, b) => a != null && b != null && Math.abs(Number(a) - Number(b)) < 0.01;
// Lança do desenho: a mesma da máquina, ou a da curva (81,5 m com 2 cabos = 80 m com 4); senão quem configura escolhe na lista.
export function escolherLanca(linhas, { versao, lanca_m, lanca_curva, escolhida }) {
  const versoes = [...new Set(linhas.map(l => l.versao))], falta = [];
  const v = versoes.length === 1 ? versoes[0] : versoes.includes(versao) ? versao : null;
  if (versoes.length && v == null) falta.push(`escolha a versão do desenho (${versoes.join(" ou ")})`);
  const ls = linhas.filter(l => l.versao === (v ?? versoes[0])).sort((a, b) => a.lanca_m - b.lanca_m);
  const exata = ls.find(l => perto(l.lanca_m, lanca_m)) || ls.find(l => perto(l.lanca_m, lanca_curva));
  const l = exata || ls.find(x => perto(x.lanca_m, escolhida)) || null;
  if (!l && ls.length) falta.push("escolha a lança do desenho: o catálogo não tem uma com esse comprimento exato");
  return { linha: v == null ? null : l, versoes, lancas: ls.map(x => Number(x.lanca_m)), precisaLanca: !exata && ls.length > 0, falta };
}
