// Teste das abas "Torres" e "Base da grua" (supabase/functions/_shared/dashboard.mjs): node testes/dashboard-tipos.test.js
const assert = require("assert");
const path = require("path");
const { pathToFileURL } = require("url");
(async () => {
  const { categoriaDoGrupo, categoriasPorCodigo, statusPorCodigo, agruparTipos } =
    await import(pathToFileURL(path.join(__dirname, "..", "supabase", "functions", "_shared", "dashboard.mjs")).href);
  assert.strictEqual(categoriaDoGrupo("TORRE"), "torre");
  assert.strictEqual(categoriaDoGrupo("PONTA DA TORRE"), "");
  assert.strictEqual(categoriaDoGrupo("Adaptador de torre"), "adaptador");
  assert.strictEqual(categoriaDoGrupo("CHUMBADOR"), "chumbador");
  assert.strictEqual(categoriaDoGrupo("PÉS FIXOS CARRO INFERIOR 120HC"), "carro_inferior");
  assert.strictEqual(categoriaDoGrupo("BASE CRUCIFORME"), "carro_inferior");
  const cats = categoriasPorCodigo([{ grupo: "TORRE", codigo_lbr: "C028.047-332.111" }, { grupo: "TORRE", codigo_lbr: "C028.047-332.111" },
                                    { grupo: "CHUMBADOR", codigo_lbr: "C028.047-332.111" }, { grupo: "LANÇA", codigo_lbr: "C051.001-621.111" }]);
  assert.deepStrictEqual(cats, { C028047332111: "torre" });
  const locais = [{ id: 1, tipo: "patio" }, { id: 2, tipo: "obra" }, { id: 3, tipo: "sinistro" }, { id: 9, tipo: "desconhecido" }];
  const st = statusPorCodigo({ locais,
    saldo: [{ local_id: 1, codigo: "A", qtd: 10 }, { local_id: 2, codigo: "A", qtd: 4 }, { local_id: 3, codigo: "A", qtd: 1 },
            { local_id: 9, codigo: "A", qtd: -7 }],
    transito: [{ codigo: "A", qtd: 2 }], reservado: [{ codigo: "A", qtd: 3 }] });
  assert.deepStrictEqual(st.A, { disponivel: 5, em_obra: 6, reservado: 3, sinistro: 1 });
  const pecas = [
    { codigo: "A", codigoExib: "C028.047-332.111", descricao: "TORRE 4,14", categoria: "torre", comp_m: 4.14, torre_tipo: "256HC", torre_subclasse: "torre" },
    { codigo: "B", descricao: "BASE 12,42", categoria: "torre", comp_m: 12.42, torre_tipo: null, torre_subclasse: null },
    { codigo: "C", descricao: "CHUMBADOR 256HC", categoria: "chumbador", torre_tipo: "256HC" },
  ];
  const r = agruparTipos("torres", pecas, st);
  assert.deepStrictEqual(r.graficos.find(g => g.chave === "torre").barras.map(b => [b.rotulo, b.total]), [["4,14 m / 256HC", 15]]);
  assert.deepStrictEqual(r.semTipo, ["B"]);
  assert.strictEqual(r.linhas.length, 2);
  const b = agruparTipos("base", pecas, {});
  assert.deepStrictEqual(b.linhas.map(l => [l.grafico, l.total]), [["chumbador", 0]]);
  console.log("dashboard-tipos.test.js: OK");
})().catch(e => { console.error(e); process.exit(1); });
