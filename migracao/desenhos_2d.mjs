// Desenhos 2D (vista de frente) das peças do CAD-Planer → um SVG por peça, só das que temos (pecas.cad_pid).
//   node migracao/desenhos_2d.mjs <pasta da cópia do banco cadl5> 50100000,60120000,…
// Lê LINE / ARC / TEXT (mm, ligados pelo número da peça) com o SqlTool do próprio CAD-Planer (somente leitura) e grava
// migracao/saida/2d/<número>.svg (fora do Git: desenho da Liebherr, uso interno). Depois sobe para o bucket privado
// "desenhos", pasta 2D/v2/ (cp não sobrescreve: desenho regerado vai para pasta nova). data-ox/data-oy = onde fica a origem (eixo da torre, encaixe de baixo): _shared/desenho.mjs monta a grua com isso.
// Escala 1:40 no tamanho físico; coordenadas inteiras em mm; y para cima vira y para baixo.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const JAVA = "C:/Program Files/Liebherr/CAD-Planer-5.1.0.0/jre/bin/java";
const NUM = /-?\d+(?:\.\d+)?(?:E-?\d+)?/g;

export function svgDaPeca(nome, linhas, arcos, textos) {
  const pts = [];
  linhas.forEach(([a, b, c, d]) => pts.push([a, b], [c, d]));
  arcos.forEach(([x, y, r]) => pts.push([x - r, y - r], [x + r, y + r]));
  textos.forEach(([x, y, h]) => pts.push([x, y], [x, y + h]));
  if (!pts.length) return null;
  const x0 = Math.min(...pts.map(p => p[0])), x1 = Math.max(...pts.map(p => p[0]));
  const y0 = Math.min(...pts.map(p => p[1])), y1 = Math.max(...pts.map(p => p[1]));
  const m = 60, W = x1 - x0 + 2 * m, H = y1 - y0 + 2 * m;
  const X = v => Math.round(v - x0 + m), Y = v => Math.round(y1 - v + m);
  let d = linhas.map(([a, b, c, e]) => `M${X(a)} ${Y(b)}L${X(c)} ${Y(e)}`).join("");
  // Arco do DXF: centro, raio, ângulos em graus no sentido anti-horário; com o y invertido o sentido vira horário (sweep 0)
  for (const [cx, cy, r, f0, f1] of arcos) {
    const ini = f0 * Math.PI / 180;
    let fim = f1 * Math.PI / 180;
    if (fim <= ini) fim += 2 * Math.PI;
    const ponto = t => `${X(cx + r * Math.cos(t))} ${Y(cy + r * Math.sin(t))}`, R = `${Math.round(r * 10) / 10} ${Math.round(r * 10) / 10}`;
    if (fim - ini > 2 * Math.PI - 1e-6) {   // círculo completo: duas metades (arco de 360° com início = fim não aparece)
      d += `M${ponto(0)}A${R} 0 1 0 ${ponto(Math.PI)}A${R} 0 1 0 ${ponto(0)}`;
      continue;
    }
    d += `M${ponto(ini)}A${R} 0 ${fim - ini > Math.PI ? 1 : 0} 0 ${ponto(fim)}`;
  }
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const txt = textos.map(([x, y, h, t]) => `<text x="${X(x)}" y="${Y(y)}" font-size="${Math.round(h)}">${esc(t)}</text>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Math.round(W)} ${Math.round(H)}" width="${Math.round(W / 40)}mm" height="${Math.round(H / 40)}mm" data-ox="${X(0)}" data-oy="${Y(0)}">` +
    `<title>${esc(nome)} (CAD-Planer, vista de frente, mm)</title>` +
    `<path d="${d}" fill="none" stroke="#10233f" stroke-width="8" stroke-linecap="round"/>` +
    (txt ? `<g fill="#10233f" font-family="Arial">${txt}</g>` : "") + `</svg>\n`;
}

// Base (PID 2…, 3…, 4…): fica só a vista que está no eixo da torre (sobre trilho e cruciforme trazem uma segunda vista à esquerda).
// A 30260000 (1000 EC-H) está desenhada longe da origem no CAD-Planer: vai para o eixo, com o topo na altura útil, como em todas as outras
// bases (topo do desenho = HEFF). A 40200000 está também em outra escala, que não se conhece: sai "sem desenho".
export function normalizarBase(linhas, arcos, heff) {
  const cxL = ([a, b, c, d]) => [Math.min(a, c), Math.max(a, c), Math.min(b, d), Math.max(b, d)], cxA = ([x, y, r]) => [x - r, x + r, y - r, y + r];
  let els = [...linhas.map(l => ({ l, c: cxL(l) })), ...arcos.map(a => ({ a, c: cxA(a) }))];
  if (Math.max(...els.map(e => Math.abs(e.c[0]))) > 1e5) {
    els = els.filter(e => e.c[1] - e.c[0] < 30000 && e.c[3] - e.c[2] < 30000);   // traços soltos de centenas de metros
    let gr = [];
    for (const e of els) {   // vistas = grupos separados por mais de 1 m
      const toca = gr.filter(g => e.c[0] <= g.c[1] + 1000 && e.c[1] >= g.c[0] - 1000 && e.c[2] <= g.c[3] + 1000 && e.c[3] >= g.c[2] - 1000);
      const n = { els: [e], c: [...e.c] };
      toca.forEach(g => { n.els.push(...g.els); n.c = [Math.min(n.c[0], g.c[0]), Math.max(n.c[1], g.c[1]), Math.min(n.c[2], g.c[2]), Math.max(n.c[3], g.c[3])]; });
      gr = gr.filter(g => !toca.includes(g)).concat(n);
    }
    const g = gr.filter(x => x.c[3] - x.c[2] > heff * 0.8 && x.c[3] - x.c[2] < heff * 1.3 && x.c[1] - x.c[0] < 20000).sort((a, b) => b.c[0] - a.c[0])[0];
    if (!g) return null;
    const dx = -(g.c[0] + g.c[1]) / 2, dy = heff - g.c[3];
    els = g.els.map(e => e.l ? { l: [e.l[0] + dx, e.l[1] + dy, e.l[2] + dx, e.l[3] + dy] } : { a: [e.a[0] + dx, e.a[1] + dy, ...e.a.slice(2)] });
  } else {
    const dir = Math.max(...els.map(e => e.c[1]));
    els = els.filter(e => e.c[0] >= -(dir + 400));
  }
  return { linhas: els.filter(e => e.l).map(e => e.l), arcos: els.filter(e => e.a).map(e => e.a) };
}

// Saída do SqlTool em tabela de texto, em seções marcadas com \p ===NOME
function secoes(texto) {
  const out = {}; let atual = null;
  for (const l of texto.split(/\r?\n/)) {
    const m = l.match(/^===(\w+)/);
    if (m) { atual = out[m[1]] = []; continue; }
    if (atual && /^\s*\d/.test(l)) atual.push(l.trim());
  }
  return out;
}
const nums = (l, n) => (l.match(NUM) || []).slice(0, n).map(Number);

function main() {
  const [dirBanco, lista] = process.argv.slice(2);
  if (!dirBanco || !lista) { console.error("uso: node migracao/desenhos_2d.mjs <pasta do cadl5> <números separados por vírgula>"); process.exit(1); }
  const pids = [...new Set(lista.split(",").map(s => s.trim()).filter(s => /^\d+$/.test(s)))];
  const raiz = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
  const saida = path.join(raiz, "migracao", "saida", "2d");
  fs.mkdirSync(saida, { recursive: true });
  const ids = pids.join(",");
  const sql = [`\\p ===NOMES`, `SELECT PID, MIN(NAMEDE) FROM PARTS WHERE ANSICHT=0 AND PID IN (${ids}) GROUP BY PID;`,
    `\\p ===HEFF`, `SELECT PID, MAX(HEFF) FROM PARTS WHERE ANSICHT=0 AND PID IN (${ids}) GROUP BY PID;`,
    `\\p ===LINE`, `SELECT ID, X0, Y0, X1, Y1 FROM LINE WHERE ID IN (${ids});`,
    `\\p ===ARC`, `SELECT ID, X0, Y0, R, PHI0, PHI1 FROM ARC WHERE ID IN (${ids});`,
    `\\p ===TEXT`, `SELECT ID, X0, Y0, H, TXT FROM TEXT WHERE ID IN (${ids});`].join("\n");
  const arqSql = path.join(saida, "_consulta.sql");
  fs.writeFileSync(arqSql, sql);
  const out = execFileSync(JAVA, ["-Dfile.encoding=UTF-8", "-cp", `${dirBanco}/hsqldb2-3-2.jar;${dirBanco}/sqltool.jar`,
    "org.hsqldb.cmdline.SqlTool", `--inlineRc=url=jdbc:hsqldb:file:${dirBanco}/cadl5;readonly=true,user=SA,password=`, arqSql],
    { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
  fs.unlinkSync(arqSql);
  const s = secoes(out);
  const nomes = Object.fromEntries((s.NOMES || []).map(l => { const m = l.match(/^(\d+)\s+(.*)$/); return [m[1], m[2].trim()]; }));
  const por = (sec, n) => { const g = {}; (s[sec] || []).forEach(l => { const v = nums(l, n); (g[v[0]] = g[v[0]] || []).push(v.slice(1)); }); return g; };
  const L = por("LINE", 5), A = por("ARC", 6);
  const T = {}, H = Object.fromEntries((s.HEFF || []).map(l => nums(l, 2)));
  (s.TEXT || []).forEach(l => { const v = nums(l, 4); const resto = l.replace(/^(\S+\s+){4}/, "");
    (T[v[0]] = T[v[0]] || []).push([v[1], v[2], v[3], resto]); });
  let gerados = 0, maior = 0;
  const sem = [];
  for (const pid of pids) {
    let li = L[pid] || [], ar = A[pid] || [], te = T[pid] || [];
    if (/^[234]\d{7}$/.test(pid) && li.length) {
      const n = normalizarBase(li, ar, H[pid]);
      if (!n) { sem.push(pid); continue; }
      li = n.linhas; ar = n.arcos; te = [];   // os textos das bases são das vistas descartadas ou anotações
    }
    const svg = svgDaPeca(nomes[pid] || pid, li, ar, te);
    if (!svg) { sem.push(pid); continue; }
    fs.writeFileSync(path.join(saida, `${pid}.svg`), svg);
    gerados++; maior = Math.max(maior, Buffer.byteLength(svg));
  }
  console.log(`${gerados} SVG(s) em ${saida}; maior ${(maior / 1024).toFixed(1)} kB; sem desenho: ${sem.join(", ") || "nenhum"}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
