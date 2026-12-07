// Teste da posição/histórico das peças (supabase/functions/_shared/movimentacao.mjs):
//   node testes/movimentacao.test.js
// Eventos inventados no formato da view estoque.pecas_eventos.
const assert = require("assert");
const path = require("path");
const { pathToFileURL } = require("url");

(async () => {
  const m = await import(pathToFileURL(path.join(__dirname, "..", "supabase", "functions", "_shared", "movimentacao.mjs")).href);

  // Normalização igual à das leituras e do inventário
  assert.strictEqual(m.chavePeca("0123.0", "007"), "123|7");
  assert.strictEqual(m.chavePeca("123", "7"), "123|7");
  assert.ok(m.pecaRastreavel("953847601", "12"));
  assert.ok(!m.pecaRastreavel("953847601", "0"), "ID 0 não identifica a peça");
  assert.ok(!m.pecaRastreavel("953847601", "000"));
  assert.ok(!m.pecaRastreavel("V.V.T.334.9760.70.70-66", "66"), "viga fica fora");

  const inv = (c9, id, data, patio, seq = 1) => ({ fonte: "inventario", seq, codigo9: c9, id_individual: id, data, tipo: "inventario",
    conta: true, local_tipo: "patio", local_id: `patio:${patio}`, local_nome: `Real Guindastes · Pátio ${patio}` });
  const rom = (c9, id, data, tipo, local, extra = {}) => ({ fonte: "romaneio", seq: 1, codigo9: c9, id_individual: id, data, tipo,
    conta: tipo !== "em_transito", ...local, ...extra });
  const OBRA_A = { local_tipo: "obra", local_id: "obra:10", local_nome: "Obra A" };
  const OBRA_B = { local_tipo: "obra", local_id: "obra:11", local_nome: "Obra B" };
  const REAL = { local_tipo: "real", local_id: "real", local_nome: "Real Guindastes (pátio a definir)" };
  const SIN = { local_tipo: "sinistro", local_id: "sinistro", local_nome: "Sinistro" };

  // Sem registro: posição nula; remessa aceita (Real), retorno não
  let pos = m.posicaoAtual([]);
  assert.strictEqual(pos.posicao, null);
  assert.ok(m.origemConfere(pos, { tipo: "remessa" }).ok);
  assert.ok(!m.origemConfere(pos, { tipo: "retorno", origem_cliente_id: 10 }).ok);

  // Inventário → remessa para a obra A → (esqueceram o retorno) → inventário no pátio 3
  const a = [
    inv("900", "5", "2026-11-01T10:00:00Z", 1),
    rom("900", "5", "2026-11-10T10:00:00Z", "remessa", OBRA_A),
  ];
  pos = m.posicaoAtual(a);
  assert.strictEqual(pos.posicao.local_id, "obra:10");
  assert.ok(!m.origemConfere(pos, { tipo: "remessa" }).ok, "na obra: remessa pede CONFIRMO");
  assert.ok(m.origemConfere(pos, { tipo: "retorno", origem_cliente_id: 10 }).ok);
  assert.ok(m.origemConfere(pos, { tipo: "transferencia", origem_cliente_id: 10 }).ok);
  assert.ok(!m.origemConfere(pos, { tipo: "transferencia", origem_cliente_id: 11 }).ok);
  a.push(inv("900", "5", "2026-12-01T10:00:00Z", 3, 2));
  pos = m.posicaoAtual(a);
  assert.strictEqual(pos.posicao.local_id, "patio:3", "inventário mais novo sobrescreve");
  assert.deepStrictEqual(m.historico(a).map(e => e.tipo), ["inventario", "remessa", "inventario"]);

  // Mesmo instante: o romaneio vence
  pos = m.posicaoAtual([inv("1", "1", "2026-11-10T10:00:00Z", 2), rom("1", "1", "2026-11-10T10:00:00Z", "remessa", OBRA_A)]);
  assert.strictEqual(pos.posicao.local_id, "obra:10");

  // Em trânsito: não muda a posição; só aparece se for mais novo que ela
  pos = m.posicaoAtual([inv("2", "1", "2026-11-01T00:00:00Z", 1), rom("2", "1", "2026-11-05T00:00:00Z", "em_transito", OBRA_B)]);
  assert.strictEqual(pos.posicao.local_id, "patio:1");
  assert.strictEqual(pos.emTransito.local_id, "obra:11");
  pos = m.posicaoAtual([rom("2", "1", "2026-11-05T00:00:00Z", "em_transito", OBRA_B), inv("2", "1", "2026-11-09T00:00:00Z", 4)]);
  assert.strictEqual(pos.emTransito, null, "inventário depois do trânsito: vale o inventário");

  // Retorno e transferência; sinistro
  pos = m.posicaoAtual([rom("3", "1", "2026-11-01", "remessa", OBRA_A), rom("3", "1", "2026-11-20", "transferencia", OBRA_B)]);
  assert.strictEqual(pos.posicao.local_nome, "Obra B");
  pos = m.posicaoAtual([rom("3", "1", "2026-11-01", "remessa", OBRA_A), rom("3", "1", "2026-11-20", "retorno", REAL)]);
  assert.strictEqual(pos.posicao.local_id, "real");
  assert.ok(m.origemConfere(pos, { tipo: "remessa" }).ok, "voltou para a Real: pode sair de novo");
  pos = m.posicaoAtual([inv("4", "1", "2026-11-01", 1), rom("4", "1", "2026-11-03", "sinistro", SIN)]);
  assert.strictEqual(pos.posicao.local_id, "sinistro");

  // Romaneio reaberto/excluído não vem da view: nada a desfazer aqui (só o inventário conta)
  pos = m.posicaoAtual([inv("5", "1", "2026-11-01", 2)]);
  assert.strictEqual(pos.posicao.local_id, "patio:2");

  // Várias peças: locais e peças de uma obra
  const todos = [
    inv("900", "5", "2026-11-01T10:00:00Z", 1),
    rom("900", "5", "2026-11-10T10:00:00Z", "remessa", OBRA_A),
    rom("901", "6", "2026-11-10T10:00:00Z", "remessa", OBRA_A),
    inv("902", "7", "2026-11-02", 3),
    rom("903", "8", "2026-11-04", "sinistro", SIN),
    inv("904", "9", "2026-11-02", 3),
    rom("904", "9", "2026-11-06", "em_transito", OBRA_B),
  ];
  const r = m.resumoLocais(todos);
  assert.deepStrictEqual(r.locais.map(l => [l.local_id, l.pecas]), [["patio:3", 2], ["obra:10", 2], ["sinistro", 1]]);
  assert.strictEqual(r.emTransito, 1);
  assert.deepStrictEqual(m.pecasNoLocal(todos, "obra:10").map(p => `${p.codigo9}|${p.id_individual}`).sort(), ["900|5", "901|6"]);

  // Itens do retorno: um por Código C
  assert.deepStrictEqual(m.itensDasPecas([
    { codigo: "C1", codigoExib: "C 1", descricao: "Lança" }, { codigo: "C1", descricao: "Lança" }, { codigo: "C2", descricao: "Base" }, { codigo: "" },
  ]), [{ codigo: "C2", codigoExib: "C2", descricao: "Base", qtd: 1 }, { codigo: "C1", codigoExib: "C 1", descricao: "Lança", qtd: 2 }]);

  console.log("movimentacao.test.js: ok");
})().catch(e => { console.error(e); process.exit(1); });
