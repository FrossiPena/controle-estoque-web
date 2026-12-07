// Teste do livro de movimentos (supabase/functions/_shared/livro.mjs):
//   node testes/livro.test.js
// Locais inventados: 1..4 = pátios, 10/11 = obras, 90 = sinistro, 99 = desconhecido.
const assert = require("assert");
const path = require("path");
const { pathToFileURL } = require("url");

(async () => {
  const m = await import(pathToFileURL(path.join(__dirname, "..", "supabase", "functions", "_shared", "livro.mjs")).href);

  // Normalização
  assert.strictEqual(m.normCod("0123.0"), "123");
  assert.strictEqual(m.idOuNulo("000"), null, "ID 0 = sem ID");
  assert.strictEqual(m.idOuNulo(""), null);
  assert.strictEqual(m.idOuNulo("007"), "7");
  assert.ok(m.mesmaGt("GT 13", "gt13"));
  assert.ok(m.mesmaGt(null, ""));

  const PATIOS = [3, 1, 2, 4], OBRA_A = 10, OBRA_B = 11, SIN = 90, DESC = 99;
  const NOMES = { 1: "Pátio 1", 2: "Pátio 2", 3: "Pátio 3", 4: "Pátio 4", 10: "Obra A", 11: "Obra B", 90: "Sinistro", 99: "Origem desconhecida" };
  const nome = id => NOMES[id];
  let seq = 0;
  const gravar = (livro, linhas) => linhas.forEach(l => livro.push({ ...l, id: ++seq }));
  const saldoDe = (livro, local, c9, gt) => m.calcularSaldo(livro)
    .filter(s => s.local_id === local && s.codigo9 === c9 && (gt === undefined || m.mesmaGt(s.gt, gt)))
    .reduce((t, s) => t + s.qtd, 0);
  const base = (tipo, romaneio) => ({ tipo, envio_id: 1, romaneio_id: romaneio, usuario: "teste", data: "2026-12-01T10:00:00Z" });

  // ---------- Saldo inicial (como a carga da fase 2): pátio 3 com 5 da GT-13, 4 no pool e 2 da GT-20; peça com ID ----------
  const livro = [];
  gravar(livro, [
    { tipo: "saldo_inicial", codigo9: "900", qtd: 5, local_para: 3, gt_para: "GT-13" },
    { tipo: "saldo_inicial", codigo9: "900", qtd: 4, local_para: 3, gt_para: null },
    { tipo: "saldo_inicial", codigo9: "900", qtd: 2, local_para: 3, gt_para: "GT-20" },
    { tipo: "saldo_inicial", codigo9: "955", id_individual: "12", qtd: 1, local_para: 1, gt_para: "GT-13" },
  ].map(l => ({ ...l, data: "2026-11-01T00:00:00Z" })));
  assert.strictEqual(saldoDe(livro, 3, "900"), 11);

  // ---------- Conferência: o que tem na origem passa; o que não tem pede CONFIRMO ----------
  let saldos = m.calcularSaldo(livro);
  assert.ok(m.conferirOrigem({ saldos, codigo9: "900", qtd: 3, locaisOrigem: PATIOS, gt: "GT-13" }).ok);
  let cf = m.conferirOrigem({ saldos, codigo9: "900", qtd: 1, locaisOrigem: PATIOS, jaLidos: 11, gt: "GT-13" });
  assert.ok(!cf.ok, "lido além do saldo do pátio");
  cf = m.conferirOrigem({ saldos, codigo9: "900", qtd: 1, locaisOrigem: PATIOS, jaLidos: 9, gt: "GT-13" });
  assert.ok(cf.ok);
  assert.deepStrictEqual(cf.outraGt, ["GT-20"], "só sobrou da GT-20: avisa a realocação");
  assert.ok(m.conferirOrigem({ saldos, codigo9: "777", qtd: 50, locaisOrigem: PATIOS }).semRegistro, "código sem controle: aceita");
  assert.ok(m.conferirOrigem({ saldos, codigo9: "955", id_individual: "12", locaisOrigem: PATIOS }).ok);
  assert.ok(m.conferirOrigem({ saldos, codigo9: "955", id_individual: "99", locaisOrigem: PATIOS }).semRegistro);
  cf = m.conferirOrigem({ saldos, codigo9: "955", id_individual: "12", locaisOrigem: [OBRA_A] });
  assert.ok(!cf.ok);
  assert.deepStrictEqual(cf.onde, [1]);

  // Pátio nunca contado para o código (só a obra tem saldo, de uma remessa sem origem): sem ID não pede CONFIRMO;
  // depois de contado (saldo inicial no pátio), ler além do saldo pede
  const soObra = [{ local_id: OBRA_A, gt: "GT-13", codigo9: "800", id_individual: null, qtd: 4 }];
  cf = m.conferirOrigem({ saldos: soObra, codigo9: "800", qtd: 1, locaisOrigem: PATIOS, gt: "GT-13", origemContada: false });
  assert.ok(cf.ok && cf.semContagem, "pátio não contado: aceita");
  cf = m.conferirOrigem({ saldos: soObra, codigo9: "800", qtd: 1, locaisOrigem: PATIOS, gt: "GT-13", origemContada: true });
  assert.ok(!cf.ok);
  assert.deepStrictEqual(cf.onde, [OBRA_A]);
  // Com ID a regra não depende da contagem: a peça está na obra
  cf = m.conferirOrigem({ saldos: [{ local_id: OBRA_A, gt: "GT-13", codigo9: "801", id_individual: "5", qtd: 1 }], codigo9: "801",
                          id_individual: "5", locaisOrigem: PATIOS, origemContada: false });
  assert.ok(!cf.ok);

  // ---------- Remessa Pátio → Obra A na GT-13: mesma GT → pool → outra GT → sem saldo ----------
  let r = m.lancamentosRomaneio({
    leituras: [{ codigo9: "900", qtd: 6, codigo: "C900" }, { codigo9: "900", qtd: 6, codigo: "C900" },
               { codigo9: "955", id_individual: "12", qtd: 1, codigo: "C955" }],
    saldos, locaisOrigem: PATIOS, localPara: OBRA_A, gtPara: "GT-13", localDesconhecido: DESC,
    base: base("remessa", 100), nomeLocal: nome,
  });
  const de = r.linhas.map(l => [l.codigo9, l.id_individual, l.qtd, l.local_de, l.gt_de, l.obs]);
  assert.deepStrictEqual(de, [
    ["955", "12", 1, 1, "GT-13", null],
    ["900", null, 5, 3, "GT-13", null],
    ["900", null, 4, 3, null, null],
    ["900", null, 2, 3, "GT-20", "realocada de GT-20 para GT-13"],
    ["900", null, 1, DESC, null, "sem saldo na origem"],
  ]);
  assert.ok(r.linhas.every(l => l.local_para === OBRA_A && l.gt_para === "GT-13" && l.tipo === "remessa"));
  assert.ok(r.avisos.some(a => a.includes("realocada de GT-20")));
  assert.ok(r.avisos.some(a => a.includes("1 unidade(s) sem saldo")));
  const linhasRemessa = r.linhas;
  gravar(livro, r.linhas);
  assert.strictEqual(saldoDe(livro, 3, "900"), 0, "pátio esvaziou, sem ficar negativo");
  assert.strictEqual(saldoDe(livro, OBRA_A, "900", "GT-13"), 12);
  assert.strictEqual(saldoDe(livro, 1, "955"), 0);
  assert.strictEqual(saldoDe(livro, OBRA_A, "955"), 1);
  assert.strictEqual(saldoDe(livro, DESC, "900"), -1, "a falta fica no local desconhecido");

  // ---------- Retorno Obra A → Pátio 4: só 3 unidades voltam ----------
  saldos = m.calcularSaldo(livro);
  r = m.lancamentosRomaneio({ leituras: [{ codigo9: "900", qtd: 3, codigo: "C900" }], saldos, locaisOrigem: [OBRA_A],
                              localPara: 4, gtPara: "GT-13", localDesconhecido: DESC, base: base("retorno", 101) });
  assert.deepStrictEqual(r.linhas.map(l => [l.qtd, l.local_de, l.gt_de, l.local_para]), [[3, OBRA_A, "GT-13", 4]]);
  gravar(livro, r.linhas);
  assert.strictEqual(saldoDe(livro, OBRA_A, "900"), 9);
  assert.strictEqual(saldoDe(livro, 4, "900", "GT-13"), 3, "voltou com o vínculo da GT");

  // ---------- Peça com ID lida longe de onde consta (CONFIRMO): sai de onde estava ----------
  saldos = m.calcularSaldo(livro);
  r = m.lancamentosRomaneio({ leituras: [{ codigo9: "955", id_individual: "12", qtd: 1 }], saldos, locaisOrigem: [OBRA_B],
                              localPara: 2, gtPara: "GT-13", localDesconhecido: DESC, base: base("retorno", 102), nomeLocal: nome });
  assert.deepStrictEqual(r.linhas.map(l => [l.local_de, l.obs]), [[OBRA_A, "constava em Obra A"]]);
  assert.ok(r.avisos[0].includes("constava em Obra A"));

  // ---------- Estorno (reabrir o romaneio 100): espelha e não estorna duas vezes ----------
  const gravadas100 = livro.filter(l => l.romaneio_id === 100);
  assert.strictEqual(gravadas100.length, linhasRemessa.length);
  const est = m.estornos(gravadas100, { usuario: "admin", data: "2026-12-02T00:00:00Z" });
  assert.strictEqual(est.length, 5);
  assert.ok(est.every(e => e.tipo === "estorno" && e.romaneio_id === 100));
  assert.deepStrictEqual([est[1].local_de, est[1].local_para, est[1].gt_de, est[1].gt_para], [OBRA_A, 3, "GT-13", "GT-13"]);
  gravar(livro, est);
  assert.strictEqual(saldoDe(livro, DESC, "900"), 0, "estorno zera também a origem desconhecida");
  assert.strictEqual(saldoDe(livro, 3, "900"), 11, "pátio 3 recebe de volta tudo o que saiu");
  const tempo = m.linhaDoTempo(livro.filter(l => l.codigo9 === "955"), nome);
  assert.deepStrictEqual(tempo.map(t => [t.tipo, t.de, t.para, t.estornada]),
    [["saldo_inicial", null, "Pátio 1", false], ["remessa", "Pátio 1", "Obra A", true], ["estorno", "Obra A", "Pátio 1", false]]);
  assert.strictEqual(saldoDe(livro, OBRA_A, "900"), -3, "o retorno já tinha tirado 3: obra fica negativa (alerta)");
  assert.strictEqual(m.estornos(livro.filter(l => l.romaneio_id === 100), { usuario: "admin" }).length, 0, "nada a estornar de novo");
  // Concluir de novo depois de reabrir: linhas novas, estornáveis de novo
  gravar(livro, linhasRemessa.map(l => ({ ...l })));
  assert.strictEqual(m.estornos(livro.filter(l => l.romaneio_id === 100), { usuario: "admin" }).length, 5);

  // ---------- Sinistro ----------
  const liv2 = [];
  gravar(liv2, [{ tipo: "saldo_inicial", codigo9: "1", qtd: 2, local_para: 3, gt_para: null }]);
  r = m.lancamentosRomaneio({ leituras: [{ codigo9: "1", qtd: 2 }], saldos: m.calcularSaldo(liv2), locaisOrigem: PATIOS,
                              localPara: SIN, gtPara: "GT-5", localDesconhecido: DESC, base: base("sinistro", 200) });
  gravar(liv2, r.linhas);
  assert.strictEqual(saldoDe(liv2, SIN, "1", "GT-5"), 2);
  assert.strictEqual(saldoDe(liv2, 3, "1"), 0);

  // ---------- Leituras sem ID do mesmo código juntam numa linha; com ID, uma linha por peça ----------
  r = m.lancamentosRomaneio({ leituras: [{ codigo9: "5", qtd: 1 }, { codigo9: "5", qtd: 1 }, { codigo9: "5", qtd: 2 },
                                         { codigo9: "6", id_individual: "1" }, { codigo9: "6", id_individual: "2" }],
                              saldos: [], locaisOrigem: PATIOS, localPara: OBRA_B, gtPara: "GT-1", localDesconhecido: DESC,
                              base: base("remessa", 300) });
  assert.deepStrictEqual(r.linhas.map(l => [l.codigo9, l.id_individual, l.qtd]), [["6", "1", 1], ["6", "2", 1], ["5", null, 4]]);

  // ---------- Visões ----------
  const locais = [{ id: 1, tipo: "patio", nome: "Pátio 1", numero: "1" }, { id: 3, tipo: "patio", nome: "Pátio 3", numero: "3" },
                  { id: 4, tipo: "patio", nome: "Pátio 4", numero: "4" }, { id: 10, tipo: "obra", nome: "Obra A" },
                  { id: 99, tipo: "desconhecido", nome: "Origem desconhecida" }];
  const res = m.resumoLocais(m.calcularSaldo(livro), locais);
  assert.ok(!res.some(l => l.tipo === "desconhecido"));
  assert.strictEqual(res[0].tipo, "patio");
  assert.strictEqual(res.find(l => l.local_id === 10).unidades, 10, "9 do 900 (12 − 3 do retorno) + a peça 955");
  const neg = m.resumoLocais([{ local_id: 10, gt: "GT-1", codigo9: "1", qtd: -2 }, { local_id: 10, gt: null, codigo9: "2", qtd: 3 }], locais);
  assert.deepStrictEqual([neg[0].unidades, neg[0].codigos, neg[0].negativos], [3, 1, 1], "saldo negativo aparece como alerta");

  const ident = new Map([["900", { codigo: "C900", codigoExib: "C 900", descricao: "Torre" }], ["955", { codigo: "C955", descricao: "Base" }]]);
  const it = m.itensDoSaldo([{ codigo9: "900", qtd: 3 }, { codigo9: "0900", qtd: 2 }, { codigo9: "955", qtd: 1 },
                             { codigo9: "123", qtd: 4 }, { codigo9: "900", qtd: -1 }], ident);
  assert.deepStrictEqual(it.itens, [{ codigo: "C955", codigoExib: "C955", descricao: "Base", qtd: 1 },
                                    { codigo: "C900", codigoExib: "C 900", descricao: "Torre", qtd: 5 }]);
  assert.strictEqual(it.semCodigo, 4);

  console.log("livro.test.js: ok");
})().catch(e => { console.error(e); process.exit(1); });
