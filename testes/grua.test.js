// Teste do configurador de gruas da Engenharia (supabase/functions/_shared/grua.mjs):
//   node testes/grua.test.js
// Encaixe aceito/recusado/sem dado, pilha, altura pela soma das alturas úteis (exemplo do CAD-Planer: carro inferior
// 256HC 4,30 + torre base 12,41 + tramo 4,14 = 20,85 m), "informe" quando falta dado, gaiola, lista de peças e estoque.
const assert = require("assert");

(async () => {
  const g = await import("../supabase/functions/_shared/grua.mjs");

  assert.strictEqual(g.encaixa("185HC;21HC290;256HC", ["256HC"]), true);
  assert.strictEqual(g.encaixa(["256HC", "185HC"], "500HC"), false);
  assert.strictEqual(g.encaixa([], "256HC"), null);
  assert.strictEqual(g.encaixa("256 HC", "256hc"), true, "espaço e caixa não importam");

  const pecas = {
    C028047337111: { codigo: "C028047337111", codigo_exibicao: "C028.047-337.111", descricao: "TORRE BASE 256HC 12,42 M",
                     snu: ["185HC", "21HC290", "256HC"], sno: ["256HC", "185HC"], heff_m: 12.41, torre_tipo: "256HC", torre_subclasse: "base" },
    C028047332111: { codigo: "C028047332111", codigo_exibicao: "C028.047-332.111", descricao: "TORRE 256HC 4,14 M",
                     snu: ["256HC"], sno: ["256HC", "185HC"], heff_m: 4.14, torre_tipo: "256HC", torre_subclasse: "torre" },
    C028047331111: { codigo: "C028047331111", codigo_exibicao: "C028.047-331.111", descricao: "TORRE 256HC 12,42 M",
                     snu: ["256HC"], sno: ["256HC", "185HC"], heff_m: 12.41, torre_tipo: "256HC", torre_subclasse: "torre" },
    C053060335000: { codigo: "C053060335000", codigo_exibicao: "C053.060-335.000", descricao: "ADAPTADOR 24HC1000/24HC630",
                     snu: ["24HC630"], sno: ["24HC1000"], heff_m: 5.8, torre_subclasse: "adaptador" },
    C041003332111: { codigo: "C041003332111", descricao: "TORRE 120HC SEM ALTURA", snu: ["120HC"], sno: ["120HC"], heff_m: null },
    C028092321111: { codigo: "C028092321111", codigo_exibicao: "C028.092-321.111", descricao: "GAIOLA 256HC", sno: ["185HC", "256HC"], torre_subclasse: "gaiola" },
    C028028336111: { codigo: "C028028336111", descricao: "ASA 256HC", snu: ["256HC"], sno: ["256HC"], heff_m: 0.935, torre_subclasse: "telescopagem" },
    CLANCA: { codigo: "CLANCA", descricao: "LANÇA", peso_kg: 1000 },
    CBASE1: { codigo: "CBASE1", descricao: "VIGA DO CARRO INFERIOR" },
    CRADIO: { codigo: "CRADIO", descricao: "RÁDIO" },
  };
  const base = { modelo: "280 EC-H 12 Litronic", nome: "CARRO INFERIOR 256HC", tipo: "carro_inferior", movel: false, heff_m: 4.3,
                 sno: ["185HC", "21HC290", "256HC"] };
  const aceitas = ["21HC290", "256HC"];
  const cfg = { modelo: "280 EC-H 12 Litronic", lanca_m: 75, base: "CARRO INFERIOR 256HC", torre_base: "C028.047-337.111",
                torres: [{ codigo: "C028047332111", qtd: 1 }] };

  // Pilha válida: altura = 4,30 + 12,41 + 4,14
  let { pilha, erros } = g.montarPilha(cfg, { pecas, base, torresAceitas: aceitas });
  assert.deepStrictEqual(erros, []);
  assert.deepStrictEqual(pilha.map(e => e.papel), ["base", "torre_base", "torre"]);
  let v = g.validarPilha(pilha, { torresAceitas: aceitas });
  assert.ok(v.valida, JSON.stringify(v));
  assert.strictEqual(v.altura_m, 20.85);

  // Quantidade repetida soma a altura e confere o encaixe do tramo nele mesmo
  ({ pilha } = g.montarPilha({ ...cfg, torres: [{ codigo: "C028047331111", qtd: 3 }] }, { pecas, base }));
  v = g.validarPilha(pilha, { torresAceitas: aceitas });
  assert.ok(v.valida);
  assert.strictEqual(v.altura_m, Math.round((4.3 + 12.41 + 3 * 12.41) * 1000) / 1000);

  // Encaixe recusado: adaptador 24HC630 sobre torre 256HC, e grua 280 sobre 24HC1000
  ({ pilha } = g.montarPilha({ ...cfg, torres: [{ codigo: "C028047332111", qtd: 1 }, { codigo: "C053060335000", qtd: 1 }] }, { pecas, base }));
  v = g.validarPilha(pilha, { torresAceitas: aceitas });
  assert.ok(!v.valida);
  assert.ok(v.erros.some(e => /ADAPTADOR.*não encaixa sobre.*TORRE 256HC/.test(e)), v.erros.join("\n"));
  assert.ok(v.erros.some(e => /a grua não encaixa/.test(e)));

  // Sem dado: grua sem famílias, peça sem altura útil, base sem cadastro → "informe", sem altura
  ({ pilha } = g.montarPilha(cfg, { pecas, base }));
  v = g.validarPilha(pilha, { torresAceitas: [] });
  assert.ok(!v.valida && v.informe.some(t => /famílias de torre que a grua aceita/.test(t)));
  ({ pilha, erros } = g.montarPilha({ ...cfg, base: "CHUMBADOR X" }, { pecas, base: null }));
  assert.ok(erros.some(e => /informe os dados da base "CHUMBADOR X"/.test(e)));
  v = g.validarPilha(pilha, { torresAceitas: aceitas });
  assert.strictEqual(v.altura_m, null);
  assert.ok(v.informe.some(t => /altura útil de: CHUMBADOR X/.test(t)));
  assert.ok(v.informe.some(t => /informe o encaixe entre CHUMBADOR X/.test(t)));
  v = g.validarPilha([], {});
  assert.ok(!v.valida && v.informe.some(t => /escolha a base/.test(t)));

  // Telescopagem: sem asa/gaiola pede; gaiola de outra família recusa; certa aceita
  ({ pilha } = g.montarPilha({ ...cfg, telescopagem: true }, { pecas, base }));
  v = g.validarPilha(pilha, { torresAceitas: aceitas, telescopagem: true });
  assert.ok(v.informe.some(t => /elemento asa/.test(t)) && v.informe.some(t => /gaiola/.test(t)));
  ({ pilha } = g.montarPilha({ ...cfg, telescopagem: true, asa: "C028028336111" }, { pecas, base }));
  v = g.validarPilha(pilha, { torresAceitas: aceitas, telescopagem: true, gaiola: { codigo: "X", sno: ["500HC"] } });
  assert.ok(v.erros.some(e => /não serve às torres 256HC/.test(e)));
  v = g.validarPilha(pilha, { torresAceitas: aceitas, telescopagem: true, gaiola: pecas.C028092321111 });
  assert.ok(v.valida, JSON.stringify(v));
  assert.strictEqual(v.altura_m, Math.round((20.85 + 0.935) * 1000) / 1000);

  // Opções filtradas pelo encaixe (montagem por cima e por baixo)
  const todas = Object.values(pecas).filter(p => p.snu);
  assert.deepStrictEqual(g.opcoesAcima(todas, base.sno).map(p => p.codigo).sort(),
    ["C028028336111", "C028047331111", "C028047332111", "C028047337111"]);
  assert.deepStrictEqual(g.opcoesAbaixo(todas, ["24HC630"]).map(p => p.codigo), []);
  assert.deepStrictEqual(g.opcoesAbaixo(todas, ["256HC"], p => p.torre_subclasse === "base").map(p => p.codigo), ["C028047337111"]);

  // Resumo
  const r = g.resumoMaquina({ ...cfg, ancorada: true }, g.validarPilha(g.montarPilha(cfg, { pecas, base }).pilha, { torresAceitas: aceitas }), base);
  assert.deepStrictEqual(r, { modelo: "280 EC-H 12 Litronic", lanca_m: 75, altura_m: 20.85, gancho_m: null, ancorada: true, base: "CARRO INFERIOR 256HC", base_rotulo: "CARRO INFERIOR 256HC", base_variante: "",
    tipo_base: "carro_inferior", movel: false, telescopagem: false, valida: true, pendencias: 0, pendencias_lista: [] });

  // Lista: parte fixa da RELAÇÃO na lança (sem grupos escolhidos à parte nem peça de GT) + pilha + base + lastro + opcionais
  const relacaoItens = [
    { codigo: "CLANCA", descricao: "LANÇA", grupo: "LANÇA", qtd: { "75m": 2, "70m": 1 } },
    { codigo: "C028047331111", descricao: "TORRE", grupo: "TORRE", qtd: { "75m": 4 } },
    { codigo: "CGAIOLA", descricao: "GAIOLA", grupo: "GAIOLA TELESCOPAGEM", qtd: { "75m": 1 } },
    { codigo: "CQUADRO", descricao: "QUADRO", grupo: "QUADRO ANCORAGEM", qtd: { "75m": 1 } },
    { codigo: "CGT", descricao: "SÓ DE UMA GT", grupo: "LANÇA", gt: "GT-10", qtd: { "75m": 1 } },
  ];
  const regras = [
    { componente: "base", base: "Carro inferior 256HC", codigo: "CBASE1", quantidade: 4 },
    { componente: "lastro", base: "CARRO INFERIOR 256HC", lastro_t: 96, codigo: "CLASTRO", quantidade: 8 },
  ];
  ({ pilha } = g.montarPilha({ ...cfg, torres: [{ codigo: "C028047331111", qtd: 2 }, { codigo: "C028047332111", qtd: 1 }] }, { pecas, base }));
  const l = g.listaPecas({ ...cfg, lastro_t: 96, opcionais: [{ codigo: "CRADIO", qtd: 1 }, { codigo: "C028047332111", qtd: 1 }] },
                         { relacaoItens, regras, pecas, pilha });
  const q = Object.fromEntries(l.itens.map(i => [i.codigo, i.qtd]));
  assert.deepStrictEqual(q, { CLANCA: 2, C028047337111: 1, C028047331111: 2, C028047332111: 2, CBASE1: 4, CLASTRO: 8, CRADIO: 1 });
  assert.deepStrictEqual(l.itens.find(i => i.codigo === "C028047332111").origens, ["torre", "opcional"]);
  assert.ok(l.avisos.includes("CLASTRO: sem cadastro de produto"));
  assert.ok(g.listaPecas({ modelo: "M", lanca_m: 99 }, { relacaoItens }).avisos.some(a => /Nenhuma peça da RELAÇÃO/.test(a)));

  // Estoque: sem saldo no livro não confere; com saldo mostra a falta
  const est = g.conferirEstoque(l.itens, { CLANCA: { disponivel: 1 }, CBASE1: { disponivel: 9 } }, false);
  assert.deepStrictEqual(est.filter(i => ["CLANCA", "CBASE1", "CRADIO"].includes(i.codigo)).map(i => [i.codigo, i.disponivel, i.falta]),
    [["CLANCA", 1, 1], ["CBASE1", 9, 0], ["CRADIO", 0, 1]]);
  assert.ok(g.conferirEstoque(l.itens, {}, true).every(i => i.disponivel === null && i.falta === null));

  // Altura do gancho: 280 EC-H 12, torre base + 9 torres de 4,14 no carro 256HC. A Base de Dados Grua diz 56,7 m (sobre trilho)
  // e o usuário 56,0 m; gancho_m = 2,07 (deduzido do chumbador)
  for (const [heff, gancho] of [[4.95, 56.7], [4.3, 56.0]]) {
    const c9 = { ...cfg, torres: [{ codigo: "C028047332111", qtd: 9 }] }, b9 = { ...base, heff_m: heff };
    const r9 = g.resumoMaquina(c9, g.validarPilha(g.montarPilha(c9, { pecas, base: b9 }).pilha, { torresAceitas: aceitas }), b9, 2.07);
    assert.strictEqual(Math.round(r9.gancho_m * 10) / 10, gancho, JSON.stringify(r9));
  }

  // Sem torre base: só por escolha explícita, e o encaixe da torre na base continua valendo (500HC no carro 550, CAD-Planer)
  const t500 = { C053002332111: { codigo: "C053002332111", descricao: "TORRE 500HC 5,8 M", snu: ["24HC630", "500HC"], sno: ["24HC630", "500HC"], heff_m: 5.8, torre_tipo: "500HC" }, ...pecas };
  const b550 = { nome: "CARRO INFERIOR 550", tipo: "carro_inferior", movel: false, heff_m: 7.3, sno: ["24HC630", "355HC", "500HC"] };
  const c550 = { modelo: "550", base: "CARRO INFERIOR 550", torres: [{ codigo: "C053002332111", qtd: 5 }] };
  const a550 = ["24HC630", "500HC", "630ECH"], pilha550 = g.montarPilha(c550, { pecas: t500, base: b550 }).pilha;
  v = g.validarPilha(pilha550, { torresAceitas: a550 });
  assert.ok(!v.valida && v.informe.some(t => /escolha a torre base/.test(t)));
  assert.deepStrictEqual(g.resumoMaquina(c550, v, b550).pendencias_lista, v.informe);
  v = g.validarPilha(pilha550, { torresAceitas: a550, semTorreBase: true });
  assert.ok(v.valida && Math.abs(v.altura_m - 36.3) < 1e-9, JSON.stringify(v));   // 7,30 + 5 × 5,80
  // Regra do carro: 500HC dispensa sem precisar marcar; 630 EC-H exige mesmo marcando "sem"
  assert.ok(g.validarPilha(pilha550, { torresAceitas: a550, torreBase: "dispensada" }).valida);
  v = g.validarPilha(pilha550, { torresAceitas: a550, semTorreBase: true, torreBase: "obrigatoria" });
  assert.ok(!v.valida && v.informe.some(t => /CARRO INFERIOR 550 exige/.test(t)), JSON.stringify(v));
  // 630 reforçado (UCr-1000) + torre base 630 + torre 500HC, valores do CAD-Planer: 7,30 + 12,40 + 5,80
  const p630 = { ...t500, C048002336000: { codigo: "C048002336000", descricao: "TORRE BASE 630", snu: ["24HC630r", "500HCL", "540HCL", "630ECH"], sno: ["355HC", "500HC"], heff_m: 12.4, torre_subclasse: "base" } };
  const b630 = { nome: "CARRO INFERIOR 630", rotulo: "Carro inferior 630 EC-H 10 × 10 m", heff_m: 7.3, sno: ["24HC630r", "630ECH"] };
  const pl630 = g.montarPilha({ base: "CARRO INFERIOR 630", torre_base: "C048002336000", torres: [{ codigo: "C053002332111", qtd: 1 }] }, { pecas: p630, base: b630 }).pilha;
  v = g.validarPilha(pl630, { torresAceitas: a550, torreBase: "obrigatoria" });
  assert.ok(v.valida && Math.abs(v.altura_m - 25.5) < 1e-9, JSON.stringify(v));
  assert.strictEqual(pl630[0].rotulo, "Carro inferior 630 EC-H 10 × 10 m");
  v = g.validarPilha(g.montarPilha(c550, { pecas: t500, base }).pilha, { torresAceitas: a550, semTorreBase: true });
  assert.ok(!v.valida && v.erros.some(e => /não encaixa sobre/.test(e)), "sem torre base não dispensa o encaixe");

  // Base com duas versões (carro inferior 256HC do CAD-Planer: estacionária 4,30 m, sobre trilho 4,95 m)
  const versoes = [{ ...base, variante: "estacionária", movel: false, heff_m: 4.3 }, { ...base, variante: "sobre trilho", movel: true, heff_m: 4.95 }];
  assert.strictEqual(g.escolherVariante([base], "").base, base, "versão única dispensa escolha");
  assert.strictEqual(g.escolherVariante([], "x").base, null);
  let ev = g.escolherVariante(versoes, "");
  assert.ok(!ev.base && /escolha a versão da base "CARRO INFERIOR 256HC" \(estacionária ou sobre trilho\)/.test(ev.falta));
  ({ pilha, erros } = g.montarPilha(cfg, { pecas, base: ev.base, baseFalta: ev.falta }));
  assert.ok(erros.some(e => /escolha a versão da base/.test(e)));
  ev = g.escolherVariante(versoes, "sobre trilho");
  ({ pilha, erros } = g.montarPilha({ ...cfg, base_variante: "sobre trilho" }, { pecas, base: ev.base }));
  v = g.validarPilha(pilha, { torresAceitas: aceitas });
  assert.ok(v.valida && Math.abs(v.altura_m - 21.5) < 1e-9, JSON.stringify(v));   // 4,95 + 12,41 + 4,14
  assert.strictEqual(pilha[0].rotulo, "CARRO INFERIOR 256HC (sobre trilho)");
  const rs = g.resumoMaquina({ ...cfg, base_variante: "sobre trilho" }, v, ev.base);
  assert.ok(rs.movel === true && rs.base_variante === "sobre trilho");

  console.log("ok grua: encaixe, pilha, altura, informe, telescopagem, opções, resumo, versão da base, lista e estoque");
})().catch(e => { console.error(e); process.exit(1); });
