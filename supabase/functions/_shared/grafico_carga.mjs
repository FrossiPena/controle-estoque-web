// Gráfico de carga (raio × carga) da curva da máquina (estoque.curvas_carga, fabricante). Funções puras: Deno e Node.
const perto = (a, b) => a != null && b != null && Math.abs(Number(a) - Number(b)) < 0.01;
export const kg = v => String(Math.round(Number(v))).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
const br = v => String(Number(v)).replace(".", ",");
export const rotuloCurva = c => [c.lm ? `LM${c.lm}` : "", c.cabos ? `${c.cabos} cabos` : "", `máx. ${kg(c.carga_max_kg)} kg`, `ponta ${kg(c.carga_ponta_kg)} kg a ${br(c.raio_max_m ?? c.lanca_m)} m`].filter(Boolean).join(" · ");

// Curvas que servem à lança da máquina. Bate pelo comprimento da curva ou pelo raio máximo (550: lança 81,5 m = raio 80 m com 4 cabos).
// Curva do mesmo modelo com outra numeração de comprimento (630: 81,4 m com 2 cabos × 80 m com 4) entra pela posição na lista,
// só quando as duas têm a mesma quantidade de lanças. Sem correspondência: quem configura escolhe a lança (escolhida).
export function curvasDaLanca(linhas, lanca_m, escolhida = null) {
  const grupos = new Map();
  [...linhas].sort((a, b) => a.lanca_m - b.lanca_m).forEach(l => { if (!grupos.has(l.lk_index)) grupos.set(l.lk_index, []); grupos.get(l.lk_index).push(l); });
  const acha = alvo => {
    const direta = new Map();
    for (const [k, g] of grupos) { const i = g.findIndex(l => perto(l.lanca_m, alvo) || perto(l.raio_max_m, alvo)); if (i >= 0) direta.set(k, i); }
    return direta;
  };
  let d = acha(lanca_m);
  const exata = d.size > 0;
  if (!exata && escolhida != null) d = acha(escolhida);
  if (!d.size) return { curvas: [], exata, lancas: [...new Set(linhas.map(l => Number(l.lanca_m)))].sort((a, b) => a - b) };
  const lancas = [...new Set(linhas.map(l => Number(l.lanca_m)))].sort((a, b) => a - b), curvas = [];
  // o mesmo comprimento de curva (81,5) puxa as outras curvas dele
  const comp = [...d].map(([k, i]) => Number(grupos.get(k)[i].lanca_m));
  for (const [k, g] of grupos) {
    let i = d.has(k) ? d.get(k) : g.findIndex(l => comp.some(c => perto(l.lanca_m, c)));
    if (i < 0) { const ref = [...d].find(([r]) => grupos.get(r).length === g.length); if (ref) i = ref[1]; }
    if (i >= 0) curvas.push(g[i]);
  }
  return { curvas: curvas.sort((a, b) => a.lk_index - b.lk_index), exata, lancas };
}

// Tabela: só pontos que existem na curva (de 5 em 5 m, o fim da carga máxima e a ponta); nada é interpolado
export function tabelaCarga(c) {
  const fim = Number(c.raio_max_m ?? c.lanca_m), kn = Number(c.raio_carga_max_m), ini = Number(c.raio_min_m ?? 0);
  return c.pontos.filter(([r]) => r >= ini && (perto(r, kn) || perto(r, fim) || (r % 5 === 0 && r > kn))).map(([raio_m, carga_kg]) => ({ raio_m, carga_kg }));
}

const passo = max => { const b = 10 ** Math.floor(Math.log10(max / 4)); return [1, 2, 2.5, 5, 10].map(k => k * b).find(s => max / s <= 5.01) || 10 * b; };
export const AREA = { W: 640, H: 340, e: 64, d: 18, t: 34, b: 44 };
export function graficoCarga(c, titulo = "") {
  const { W, H, e, d, t, b } = AREA, fim = Number(c.raio_max_m ?? c.lanca_m), max = Number(c.carga_max_kg), ini = Number(c.raio_min_m ?? 0);
  const py = passo(max), topo = Math.ceil(max / py - 1e-9) * py, rx = Math.ceil(fim / 10) * 10;
  const X = r => Math.round((e + (W - e - d) * r / rx) * 10) / 10, Y = v => Math.round((H - b - (H - b - t) * v / topo) * 10) / 10;
  const pts = c.pontos.filter(([r]) => r <= fim + 0.01), carga0 = pts.filter(([r]) => r <= ini).pop()?.[1] ?? pts[0][1];
  const curva = [[ini, carga0], ...pts.filter(([r]) => r > ini)];
  let g = "", tx = "";
  for (let v = 0; v <= topo + 1e-6; v += py) { g += `M${e} ${Y(v)}L${W - d} ${Y(v)}`; tx += `<text x="${e - 8}" y="${Y(v) + 4}" text-anchor="end">${kg(v)}</text>`; }
  for (let r = 0; r <= rx; r += 10) tx += `<text x="${X(r)}" y="${H - b + 18}" text-anchor="middle">${r}</text>`;
  const kn = Number(c.raio_carga_max_m), marca = (r, v, tt, ax, dx, dy) => `<circle cx="${X(r)}" cy="${Y(v)}" r="4.5" fill="#0c447c" stroke="#fff" stroke-width="2"/><text x="${X(r) + dx}" y="${Y(v) + dy}" text-anchor="${ax}" fill="#10233f" font-weight="bold">${tt}</text>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${`Gráfico de carga ${titulo}`.replace(/[<>&"]/g, " ")}">` +
    `<path d="${g}" stroke="#dbe4f3" stroke-width="1" fill="none"/>` +
    `<path d="${curva.map(([r, v], i) => `${i ? "L" : "M"}${X(r)} ${Y(v)}`).join("")}" fill="none" stroke="#0c447c" stroke-width="2" stroke-linejoin="round"/>` +
    `<g font-family="Arial, sans-serif" font-size="12" fill="#4a5a75">${tx}<text x="${e - 8}" y="${t - 16}" text-anchor="end">kg</text><text x="${W - d}" y="${H - 6}" text-anchor="end">raio (m)</text>` +
    marca(kn, max, `${kg(max)} kg até ${br(kn)} m`, "start", 10, -4) + marca(fim, c.carga_ponta_kg, `${kg(c.carga_ponta_kg)} kg a ${br(fim)} m`, "end", -4, 20) + `</g></svg>`;
  return { svg, tabela: tabelaCarga(c), pontos: curva, escala: { e, larg: W - e - d, rx, W } };
}
