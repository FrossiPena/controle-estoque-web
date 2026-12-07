// Teste do cálculo do dashboard "Por máquina" (supabase/functions/_shared/dashboard.mjs):
//   node testes/dashboard.test.js
// Dados inventados: um modelo com lança máxima 75m, dois GTs, ajuste, inclusão e compatível.
const assert = require("assert");
const path = require("path");
const { pathToFileURL } = require("url");

(async () => {
  const { calcularDashboard, lancaMaxima, qtdMaquina, mapaMachineCards, chaveInv } =
    await import(pathToFileURL(path.join(__dirname, "..", "supabase", "functions", "_shared", "dashboard.mjs")).href);

  // Lança máxima: a informada; senão a maior
  assert.strictEqual(lancaMaxima({ lancas: ["70m", "75m", "36,7m"] }), "75m");
  assert.strictEqual(lancaMaxima({ lancas: ["70m"], lanca_max: "60m" }), "60m");
  assert.strictEqual(lancaMaxima({ lancas: [] }), "");
  assert.strictEqual(qtdMaquina({ qtd: { "75m": 2 } }, "75m"), 2);
  assert.strictEqual(qtdMaquina({ qtd: { "75m": 2 }, qtd_maquina: 3 }, "75m"), 3);
  assert.strictEqual(qtdMaquina({ qtd: {}, qtd_maquina: 0 }, "75m"), 0);

  const aba = { aba: "Grua 75", lancas: ["75m", "70m"], lanca_max: null };
  const it = (linha, codigo, descricao, subdivisao, qtd, extra = {}) =>
    ({ linha_planilha: linha, codigo_lbr: codigo, descricao, grupo: "", gt: "", subdivisao, qtd, qtd_maquina: null, ...extra });
  const itens = [
    it(4, "", "LANÇA", "lanca", {}),                                                          // título de grupo
    it(5, "C051.023-611.111", "LANÇA 1 - PÉ", "lanca", { "75m": 1, "70m": 1 }, { grupo: "LANÇA" }),
    it(6, "C051.001-621.111", "LANÇA 2", "lanca", { "75m": 2 }, { compat1: "C051.001-622.111", grupo: " Tirantes  da lança " }),
    it(7, "C051.001-699.111", "LANÇA SÓ 70", "lanca", { "70m": 1 }),                           // fora da lança máx.
    it(8, "C051.045-411.000", "CABINE", "cabine_pivo", { "75m": 1 }),
    it(9, "C028.047-310.000", "CARRO INFERIOR", "carro_inferior", {}, { qtd_maquina: 1 }),     // qtd da composição
    it(10, "C051.035-711.211", "CONTRALANÇA PONTA", "contra_lanca", { "75m": 1 }, { gt: "GT-02" }), // só no GT-02
    it(11, "C028.047-331.111", "TORRE 12,41", "fora", { "75m": 1 }),
  ];
  const mc = (gt, codigo_c, codigo9, id) => ({ gt, codigo_c, codigo9, id_individual: id });
  const machinecards = [
    mc("GT-01", "C051.023-611.111", "100", "1"),
    mc("GT-01", "C051.001-621.111", "200", "1"),
    mc("GT-01", "C051.001-622.111", "201", "1"),           // compatível da LANÇA 2
    mc("GT-01", "C051.045-411.000", "400", "1"),
    mc("GT-01", "C028.047-310.000", "500", "1"),
    mc("GT-02", "C051.023-611.111", "100", "2"),
    mc("GT-02", "C051.035-711.211", "700", "2"),
    mc("GT-03", "C051.023-611.111", "100", "3"),           // outro modelo/GT: não entra
  ];
  const ajustes = [
    { gt: "GT-01", posicao: "C051.045-411.000", c9_antigo: "400", id_antigo: "1", c9_novo: "401", id_novo: "9" },   // substituição
    { gt: "GT-02", posicao: "C051.001-621.111", c9_antigo: "", id_antigo: "", c9_novo: "200", id_novo: "22" },       // inclusão
  ];

  const mapa1 = mapaMachineCards("GT-01", machinecards, ajustes);
  assert.deepStrictEqual(mapa1.C051045411000[0].ajuste, { id: "9", codigo9: "401" });
  const mapa2 = mapaMachineCards("gt-02", machinecards, ajustes);
  assert.ok(mapa2.C051001621111.some(m => m.inclusao && m.id === "22"));

  // Inventariados: LANÇA 1 (GT-01 e GT-02), LANÇA 2 compatível (GT-01), cabine pela peça nova do ajuste (GT-01)
  const inventariados = new Set([chaveInv("100", "1"), chaveInv("0100", "02"), chaveInv("201", "1"), chaveInv("401", "9"),
                                  chaveInv("400", "1") /* ID de fábrica substituído: não conta */]);

  // Um GT
  let r = calcularDashboard({ aba, itens, gts: ["GT-01"], machinecards, ajustes, inventariados });
  assert.strictEqual(r.lanca_max, "75m");
  const sub = k => r.subdivisoes.find(s => s.chave === k);
  // Lança: LANÇA 1 1/1; LANÇA 2 qtd 2: IDs 200/1 (não) e 201/1 (sim) → 1/2
  assert.deepStrictEqual([sub("lanca").ok, sub("lanca").total], [2, 3]);
  assert.deepStrictEqual([sub("cabine_pivo").ok, sub("cabine_pivo").total], [1, 1]);
  assert.deepStrictEqual([sub("carro_inferior").ok, sub("carro_inferior").total], [0, 1]);
  assert.deepStrictEqual([sub("contra_lanca").ok, sub("contra_lanca").total], [0, 0], "peça só do GT-02 não entra no GT-01");
  assert.strictEqual(r.ok, 3); assert.strictEqual(r.total, 5); assert.strictEqual(r.pct, 60);
  assert.deepStrictEqual(r.fora.map(f => f.descricao), ["TORRE 12,41"]);
  assert.ok(sub("lanca").faltantes.some(f => f.descricao === "LANÇA 2" && f.ids.includes("200 / 1")));
  // Todas as peças com cada ID marcado (verde/vermelho na tela), compatível e ajuste indicados
  assert.deepStrictEqual(sub("lanca").itens.map(i => [i.descricao, i.ok, i.total]), [["LANÇA 1 - PÉ", 1, 1], ["LANÇA 2", 1, 2]]);
  assert.deepStrictEqual(sub("lanca").itens[1].ids.map(m => [m.id, m.codigo9, m.ok, m.compat]),
    [["1", "200", false, ""], ["1", "201", true, "C051.001-622.111"]]);
  // Grupos da RELAÇÃO dentro do bloco, na ordem da planilha
  assert.deepStrictEqual(sub("lanca").grupos, [{ grupo: "LANÇA", ok: 1, total: 1, pct: 100 }, { grupo: "TIRANTES DA LANÇA", ok: 1, total: 2, pct: 50 }]);
  assert.deepStrictEqual(sub("lanca").itens.map(i => i.grupo), ["LANÇA", "TIRANTES DA LANÇA"]);
  assert.deepStrictEqual(sub("cabine_pivo").itens[0].ids, [{ codigo9: "401", id: "9", ok: true, compat: "", ajuste: true, inclusao: false }]);

  // Todos os GTs do modelo (GT-01 + GT-02)
  r = calcularDashboard({ aba, itens, gts: ["GT-01", "GT-02"], machinecards, ajustes, inventariados });
  // GT-02: LANÇA 1 ok (100/2), LANÇA 2 inclusão 200/22 sem inventário (total 2), cabine 0/1, carro 0/1, contralança 0/1
  assert.strictEqual(r.total, 5 + 1 + 2 + 1 + 1 + 1);
  assert.strictEqual(r.ok, 3 + 1);
  assert.strictEqual(r.subdivisoes.find(s => s.chave === "contra_lanca").faltantes[0].gt, "GT-02");

  // Nenhum inventário marcado → 0%
  r = calcularDashboard({ aba, itens, gts: ["GT-01"], machinecards, ajustes, inventariados: new Set() });
  assert.strictEqual(r.pct, 0); assert.strictEqual(r.total, 5);

  // Modelo sem lança e sem composição → avisos
  r = calcularDashboard({ aba: { aba: "X", lancas: [] }, itens, gts: ["GT-01"], machinecards, ajustes, inventariados });
  assert.ok(r.avisos.some(a => /lança máxima/.test(a)));
  r = calcularDashboard({ aba: { aba: "X", lancas: [], lanca_max: "60m" }, itens: itens.map(i => ({ ...i, qtd_maquina: null })),
                         gts: ["GT-01"], machinecards, ajustes, inventariados });
  assert.ok(r.avisos.some(a => /Nenhuma peça com quantidade na lança 60m/.test(a)));
  r = calcularDashboard({ aba: null, itens: [], gts: [], machinecards, ajustes });
  assert.ok(r.avisos.length >= 2); assert.strictEqual(r.pct, 0);

  console.log("dashboard.test.js: OK");
})().catch(e => { console.error(e); process.exit(1); });
