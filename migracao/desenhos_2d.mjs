// Desenhos 2D (vista de frente) das peças do CAD-Planer → um SVG por peça, só das que temos (pecas.cad_pid).
//   node migracao/desenhos_2d.mjs <pasta da cópia do banco cadl5> 50100000,60120000,…
// Lê LINE / ARC / TEXT (mm, ligados pelo número da peça) com o SqlTool do próprio CAD-Planer (somente leitura) e grava
// migracao/saida/2d/<número>.svg (fora do Git: desenho da Liebherr, uso interno). Depois sobe para o bucket privado
// "desenhos", pasta 2D/. Escala 1:40 no tamanho físico; coordenadas inteiras em mm; y para cima vira y para baixo.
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
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Math.round(W)} ${Math.round(H)}" width="${Math.round(W / 40)}mm" height="${Math.round(H / 40)}mm">` +
    `<title>${esc(nome)} (CAD-Planer, vista de frente, mm)</title>` +
    `<path d="${d}" fill="none" stroke="#10233f" stroke-width="8" stroke-linecap="round"/>` +
    (txt ? `<g fill="#10233f" font-family="Arial">${txt}</g>` : "") + `</svg>\n`;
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
  const T = {};
  (s.TEXT || []).forEach(l => { const v = nums(l, 4); const resto = l.replace(/^(\S+\s+){4}/, "");
    (T[v[0]] = T[v[0]] || []).push([v[1], v[2], v[3], resto]); });
  let gerados = 0, maior = 0;
  const sem = [];
  for (const pid of pids) {
    const svg = svgDaPeca(nomes[pid] || pid, L[pid] || [], A[pid] || [], T[pid] || []);
    if (!svg) { sem.push(pid); continue; }
    fs.writeFileSync(path.join(saida, `${pid}.svg`), svg);
    gerados++; maior = Math.max(maior, Buffer.byteLength(svg));
  }
  console.log(`${gerados} SVG(s) em ${saida}; maior ${(maior / 1024).toFixed(1)} kB; sem desenho: ${sem.join(", ") || "nenhum"}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
