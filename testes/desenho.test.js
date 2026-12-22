// Desenho da grua montada e gráfico de carga: node testes/desenho.test.js   (peças e curva inventadas/transcritas; sem o bucket)
const assert = require("assert");
(async () => {
  const D = await import("../supabase/functions/_shared/desenho.mjs"), G = await import("../supabase/functions/_shared/grafico_carga.mjs");
  const { svgDaPeca } = await import("../migracao/desenhos_2d.mjs");
  // Peça de -1000 a 1000 e 0 a 4140 mm (a altura do desenho não manda: quem empilha é a altura útil)
  const torre = svgDaPeca("T", [[-1000, 0, -1000, 4140], [1000, 0, 1000, 4200]], [], []), base = svgDaPeca("B", [[-3000, 0, 3000, 4300]], [], []);
  const lanca = svgDaPeca("L", [[-15000, 0, 60000, 0]], [], []);
  assert.deepStrictEqual((({ ox, oy }) => [ox, oy])(D.lerPeca(torre)), [1060, 4260]);
  const camadas = [{ rotulo: "base", heff_m: 4.3, qtd: 1, svg: base }, { rotulo: "torre", heff_m: 4.14, qtd: 9, svg: torre }, { rotulo: "asa X", heff_m: 2.5, qtd: 1, svg: null },
                   { rotulo: "giratória", heff_m: 0.775, qtd: 1, svg: torre }, { rotulo: "lança", heff_m: null, qtd: 1, svg: lanca }];
  const r = D.montarDesenho(camadas, { gancho_m: 46.1, topo_m: 44.06, lanca_m: 60 });
  assert.strictEqual((r.svg.match(/<use /g) || []).length, 1 + 9 + 1 + 1);
  assert.strictEqual((r.svg.match(/<g id=/g) || []).length, 3, "peça repetida usa a mesma geometria");
  assert.ok(r.svg.includes(`y="${-4300 - 8 * 4140 - 4260}"`), "9ª torre em cima de base + 8");
  assert.ok(r.svg.includes(`y="${-(4300 + 9 * 4140 + 2500 + 775) - D.lerPeca(lanca).oy}"`), "lança em cima da giratória, contando a peça sem desenho");
  assert.deepStrictEqual(r.sem, ["asa X"]);
  assert.match(r.svg, /altura do gancho 46,1 m/); assert.match(r.svg, /topo da torre 44,1 m/); assert.match(r.svg, /lança 60 m/); assert.match(r.svg, /stroke-dasharray/);
  assert.ok(!/NaN|undefined/.test(r.svg));
  assert.strictEqual(D.montarDesenho([{ rotulo: "x", heff_m: null }, ...camadas]).svg, null, "sem altura útil não monta");
  assert.ok(!/altura do gancho/.test(D.montarDesenho(camadas, { gancho_m: null, topo_m: 44, lanca_m: 60 }).svg), "sem dado, sem cota");

  // Bases: fica a vista do eixo; a desenhada longe da origem vai para o eixo com o topo na altura útil
  const { normalizarBase } = await import("../migracao/desenhos_2d.mjs");
  assert.deepStrictEqual(normalizarBase([[-4000, 0, 4100, 4500], [-14000, 0, -6000, 4500], [-14000, 0, 4100, 0]], [], 4500).linhas, [[-4000, 0, 4100, 4500]]);
  const longe = normalizarBase([[500000, 200000, 512000, 209605], [-900000, 0, 500000, 200000], [470000, 200000, 480000, 209605]], [[506000, 205000, 100, 0, 360]], 9605);
  assert.deepStrictEqual(longe, { linhas: [[-6000, 0, 6000, 9605]], arcos: [[0, 5000, 100, 0, 360]] });

  const ls = [["com cabine", 50], ["com cabine", 25], ["sem cabine", 50]].map(([versao, lanca_m]) => ({ versao, lanca_m }));
  let e = D.escolherLanca(ls, { lanca_m: 50 });
  assert.ok(!e.linha && /com cabine ou sem cabine/.test(e.falta[0]));
  assert.strictEqual(D.escolherLanca(ls, { lanca_m: 50, versao: "sem cabine" }).linha.versao, "sem cabine");
  e = D.escolherLanca([{ versao: "", lanca_m: 25 }, { versao: "", lanca_m: 81.5 }], { lanca_m: 24.4 });
  assert.ok(!e.linha && e.precisaLanca);
  assert.strictEqual(D.escolherLanca([{ versao: "", lanca_m: 81.5 }], { lanca_m: 80, lanca_curva: 81.5 }).linha.lanca_m, 81.5);

  // 280 EC-H 12, LM1, 60 m (CAD-Planer): só pontos da curva
  const c = { lk_index: 1, lm: 1, cabos: "2", lanca_m: 60, raio_max_m: 60, raio_min_m: 2.6, raio_carga_max_m: 24.25, carga_max_kg: 12000, carga_ponta_kg: 4100,
    pontos: [[0, 12000], [24, 12000], [24.25, 12000], [25, 11597], [30, 9440], [35, 7906], [37, 7410], [40, 6760], [45, 5871], [50, 5162], [55, 4582], [59, 4190], [60, 4100]] };
  const g = G.graficoCarga(c, "280");
  assert.deepStrictEqual(g.tabela.map(x => [x.raio_m, x.carga_kg]), [[24.25, 12000], [25, 11597], [30, 9440], [35, 7906], [40, 6760], [45, 5871], [50, 5162], [55, 4582], [60, 4100]]);
  assert.match(g.svg, /12\.000 kg até 24,25 m/); assert.match(g.svg, /4\.100 kg a 60 m/); assert.ok(!/NaN|undefined/.test(g.svg));
  assert.strictEqual(G.rotuloCurva(c), "LM1 · 2 cabos · máx. 12.000 kg · ponta 4.100 kg a 60 m");

  const k = (lk_index, lanca_m, raio_max_m = lanca_m) => ({ lk_index, lanca_m, raio_max_m });
  const v = (ls, l, x) => G.curvasDaLanca(ls, l, x).curvas.map(q => `${q.lk_index}:${q.lanca_m}`);
  // 550: 80 m = lança 81,5 com 4 cabos (raio 80); a de 2 cabos do mesmo comprimento vem junto
  assert.deepStrictEqual(v([k(1, 71.5), k(1, 81.5), k(3, 71.5, 70), k(3, 81.5, 80)], 80), ["1:81.5", "3:81.5"]);
  // 630: listas do mesmo tamanho, comprimentos diferentes por cabo → mesma posição
  assert.deepStrictEqual(v([k(1, 61.4), k(1, 81.4), k(3, 60), k(3, 80)], 60), ["1:61.4", "3:60"]);
  // 132: LM2 não existe para 25 m; 202: lança especial não entra na de 50 m
  assert.deepStrictEqual(v([k(1, 25), k(1, 50), k(2, 50)], 25), ["1:25"]);
  assert.deepStrictEqual(v([k(1, 45), k(1, 50), k(1, 55), k(3, 47.5), k(3, 52.5)], 50), ["1:50"]);
  // 550 da RELAÇÃO 36,7 m: não bate com nada; só com a escolha
  assert.deepStrictEqual(v([k(1, 35.93), k(1, 41.5)], 36.7), []);
  assert.deepStrictEqual(v([k(1, 35.93), k(1, 41.5)], 36.7, 35.93), ["1:35.93"]);
  console.log("ok desenho: empilhamento, cotas, peça sem desenho, escolha da lança; gráfico de carga: pontos, tabela e curva da lança");
})().catch(e => { console.error(e); process.exit(1); });
