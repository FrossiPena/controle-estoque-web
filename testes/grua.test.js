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

  // Contrapeso: vale a tabela por lança (config_regras), nunca a RELAÇÃO; sem tabela para a lança, avisa em vez de sair calado
  const rCp = [...relacaoItens, { codigo: "CPESOA", descricao: "CONTRA-PESO A", grupo: "CONTRA-PESO", qtd: { "75m": 9 } }], tCp = (codigo, quantidade, lanca_m = 75) => ({ componente: "contrapeso", codigo, quantidade, lanca_m });
  const cp = (regras, lanca = 75, aviso) => { const r = g.listaPecas({ modelo: "M", lanca_m: lanca }, { relacaoItens: rCp, regras, avisoContrapeso: aviso }); return { q: Object.fromEntries(r.itens.filter(i => i.codigo.startsWith("CPESO")).map(i => [i.codigo, i.qtd])), av: r.avisos.filter(a => /ontrapeso/.test(a)) }; };
  assert.deepStrictEqual(cp([tCp("CPESOA", 7), tCp("CPESOB", 1), tCp("CPESOA", 5, 70)]), { q: { CPESOA: 7, CPESOB: 1 }, av: [] });
  assert.deepStrictEqual(cp([tCp("CPESOA", 7, 70)]), { q: {}, av: ["Sem contrapeso cadastrado para a lança de 75 m: conferir no manual da grua"] });
  assert.deepStrictEqual(cp([tCp("CPESOA", 7)], 75, "conferir contrapeso no manual").av, ["conferir contrapeso no manual"]);
  assert.deepStrictEqual(cp([tCp("CPESOA", 7), tCp("CPESOA", 7)]), { q: { CPESOA: 7 }, av: [] });   // duas unidades com a mesma tabela (85 EC-B): conta uma vez
  assert.strictEqual(cp([tCp("CPESOA", 7), tCp("CPESOA", 6)]).av.length, 1);                      // tabelas diferentes: avisa, não soma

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
  // Chumbador 630 (0,20 m): torre base 630 obrigatória; máximo de 12 torres na 550 e 10 na 630 (usuário). A 500HC não vai direto nele
  const ch630 = { nome: "CHUMBADOR 630", heff_m: 0.2, sno: ["24HC630r", "630ECH"] };
  for (const [max, gancho, h0] of [[12, 0.77, 13.4], [10, 1.07, 13.7]]) {
    const lim = [{ base: "CHUMBADOR 630", torres_base: ["C048002336000"], torre_tipo: "500HC", multiplo_m: 5.8, max_torres: max }];
    const com = n => g.montarComLimite({ base: ch630.nome, torre_base: "C048002336000", torres: n ? [{ codigo: "C053002332111", qtd: n }] : [] }, { pecas: p630, base: ch630 }, lim, "obrigatoria");
    const z = com(0); assert.strictEqual(Math.round(g.resumoMaquina(z.config, g.validarPilha(z.pilha, { torresAceitas: a550 }), null, gancho).gancho_m * 10) / 10, h0);
    assert.deepStrictEqual([com(max).limite.situacao, com(max + 1).limite.situacao], ["ok", "excede"]);
  }
  v = g.validarPilha(g.montarPilha({ base: ch630.nome, sem_torre_base: true, torres: [{ codigo: "C053002332111", qtd: 1 }] }, { pecas: p630, base: ch630 }).pilha, { torresAceitas: a550, semTorreBase: true, torreBase: "obrigatoria" });
  assert.ok(!v.valida && v.erros.some(e => /não encaixa/.test(e)) && v.informe.some(t => /exige/.test(t)));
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
  // Metros de trilho: só com base sobre trilho; sem eles a máquina fica pendente
  assert.deepStrictEqual([g.faltaTrilho({}, ev.base), g.faltaTrilho({ trilho_m: 24 }, ev.base), g.faltaTrilho({}, versoes[0])].map(l => l.length), [1, 0, 0]);
  assert.strictEqual(g.resumoMaquina({ ...cfg, trilho_m: 24 }, v, ev.base).trilho_m, 24);
  assert.ok(!("trilho_m" in g.resumoMaquina({ ...cfg, trilho_m: 24 }, v, versoes[0])));

  // ---------- Limite de torres: modelo E base E torre base ----------
  // Tabela do catálogo da 110 EC-B com torre 120HC (imagem do usuário): altura com zero torres e máximo, por base e torre base
  const t120 = {
    C041002336111: { codigo: "C041002336111", snu: ["120HC"], sno: ["120HC"], heff_m: 6.85, torre_tipo: "120HC", torre_subclasse: "base" },
    C041003336111: { codigo: "C041003336111", snu: ["120HC"], sno: ["120HC"], heff_m: 10, torre_tipo: "120HC", torre_subclasse: "base" },
    C041002332111: { codigo: "C041002332111", snu: ["120HC"], sno: ["120HC"], heff_m: 2.5, torre_tipo: "120HC", torre_subclasse: "torre" },
    C041003332111: { codigo: "C041003332111", snu: ["120HC"], sno: ["120HC"], heff_m: 5, torre_tipo: "120HC", torre_subclasse: "torre" },
    C067001335111: { codigo: "C067001335111", snu: ["120HC"], sno: ["120HC"], heff_m: 2.5, torre_tipo: "120HC", torre_subclasse: "telescopagem" },
    CADAPT: { codigo: "CADAPT", snu: ["256HC"], sno: ["120HC"], heff_m: 0.44, torre_subclasse: "adaptador" },
  };
  const T25 = "C041002332111", T50 = "C041003332111";
  const L = (base, tb, max, mais = {}) => ({ base, torres_base: tb, torre_tipo: "120HC", multiplo_m: 2.5, min_torres: 0, max_torres: max, torres_acima_quadro: 16, ...mais });
  const lim110 = [L("CARRO INFERIOR 120HC", ["C041002336111"], 15), L("CARRO INFERIOR 120HC", ["C041003336111"], 15),
                  L("CHUMBADOR 120HC", ["C041002336111"], 16), L("CHUMBADOR 120HC", ["C041003336111"], 15)];
  const bs = (nome, heff_m) => ({ nome, heff_m, sno: ["120HC"] });
  const monta = (base, tb, torres, mais = {}) => g.montarComLimite({ base: base.nome, torre_base: tb, torres, ...mais }, { pecas: t120, base }, lim110);
  const h = m => { const x = g.resumoMaquina(m.config, g.validarPilha(m.pilha, { torresAceitas: ["120HC"] }), null, -0.88, m.limite); return Math.round(x.gancho_m * 10) / 10; };
  const movel = bs("CARRO INFERIOR 120HC", 4.5), estac = bs("CARRO INFERIOR 120HC", 4), chumb = bs("CHUMBADOR 120HC", 0.22);
  for (const [b, tb, h0, hmax, max] of [[movel, "C041002336111", 10.5, 48, 15], [movel, "C041003336111", 13.6, 51.1, 15], [estac, "C041002336111", 10, 47.5, 15],
    [estac, "C041003336111", 13.1, 50.6, 15], [chumb, "C041002336111", 6.2, 46.2, 16], [chumb, "C041003336111", 9.3, 46.8, 15]]) {
    assert.strictEqual(h(monta(b, tb, [])), h0, `${b.nome} ${b.heff_m} ${tb}: zero torres`);
    const m = monta(b, tb, [{ codigo: T25, qtd: max }]);
    assert.strictEqual(h(m), hmax, `${b.nome} ${b.heff_m} ${tb}: máximo`);
    assert.deepStrictEqual([m.limite.situacao, m.limite.n, m.limite.max, !!m.config.ancorada], ["ok", max, max, false]);
    assert.strictEqual(monta(b, tb, [{ codigo: T25, qtd: max + 1 }]).limite.situacao, "excede");
  }
  // Exemplo do usuário: estacionário, torre base de 10 m, 10 torres de 2,5 m = 38,1 m; e 10 × 2,5 m = 5 × 5,0 m
  const dez = monta(estac, "C041003336111", [{ codigo: T25, qtd: 10 }]), cinco = monta(estac, "C041.003-336.111", [{ codigo: T50, qtd: 5 }]);
  assert.deepStrictEqual([h(dez), h(cinco)], [38.1, 38.1]);
  assert.deepStrictEqual(dez.limite, cinco.limite, "equivalentes");
  assert.strictEqual(cinco.limite.n, 10);
  // Passou do máximo: ancorada e telescopada sozinha, asa entra na pilha mas não conta no limite, quadros = (n − máx.) ÷ torres acima, para cima
  let mx = monta(estac, "C041003336111", [{ codigo: T50, qtd: 8 }], { asa: "C067001335111" });
  assert.ok(mx.config.ancorada && mx.config.telescopagem && mx.pilha.some(e => e.papel === "asa"));
  assert.deepStrictEqual([mx.limite.n, mx.limite.quadros], [16, 1]);
  assert.ok(g.avisosLimite(mx).some(a => /pede 1, a configuração tem 0/.test(a)));
  assert.strictEqual(monta(estac, "C041003336111", [{ codigo: T25, qtd: 31 }]).limite.quadros, 1);
  assert.strictEqual(monta(estac, "C041003336111", [{ codigo: T25, qtd: 32 }]).limite.quadros, 2);
  // Telescopada abaixo do máximo continua sendo escolha: não vira ancorada
  mx = monta(estac, "C041003336111", [{ codigo: T25, qtd: 4 }], { telescopagem: true, asa: "C067001335111" });
  assert.deepStrictEqual([mx.limite.situacao, mx.limite.n, !!mx.config.ancorada, mx.config.telescopagem], ["ok", 4, false, true]);
  mx = monta(estac, "C041003336111", [{ codigo: T25, qtd: 15 }], { telescopagem: true, asa: "C067001335111" });
  assert.deepStrictEqual([mx.limite.situacao, mx.limite.n], ["ok", 15], "15 torres + asa = no limite");
  // 160 EC-B (exemplo do usuário): 14,3 m de catálogo com zero torres e a asa; 12 torres de 2,5 m = 44,3 m, no limite
  const l160 = [L("CARRO INFERIOR 120HC", ["C041003336111"], 12, { min_torres: null })];
  for (const [n, alt, sit] of [[0, 14.3, "ok"], [12, 44.3, "ok"], [13, 46.8, "excede"]]) {
    const m = g.montarComLimite({ base: "CARRO INFERIOR 120HC", torre_base: "C041003336111", com_asa: true, asa: "C067001335111", torres: [{ codigo: T25, qtd: n }].filter(t => t.qtd) }, { pecas: t120, base: estac }, l160);
    const x = g.resumoMaquina(m.config, g.validarPilha(m.pilha, { torresAceitas: ["120HC"] }), null, -2.2, m.limite);
    assert.deepStrictEqual([Math.round(x.gancho_m * 10) / 10, m.limite.situacao, m.limite.n], [alt, sit, n]);
  }
  // Asa da configuração padrão: entra sem telescopar; sem ela só avisa
  assert.ok(monta(estac, "C041003336111", [], { com_asa: true, asa: "C067001335111" }).pilha.some(e => e.papel === "asa"));
  assert.ok(!monta(estac, "C041003336111", [], { asa: "C067001335111" }).pilha.some(e => e.papel === "asa"));
  mx = monta(estac, "C041003336111", [{ codigo: T25, qtd: 2 }], { com_asa: true });
  assert.ok(g.avisosLimite(mx).some(a => /configuração padrão desta grua leva a asa/.test(a)));
  // Telescopada com transição e sem asa: não bloqueia, avisa; sem transição, pede a asa
  const gai = { codigo: "G", sno: ["120HC"] }, op = { torresAceitas: ["120HC"], telescopagem: true, gaiola: gai };
  const b256 = { nome: "CARRO INFERIOR 256HC", heff_m: 4.3, sno: ["256HC"] };
  mx = g.montarComLimite({ base: b256.nome, sem_torre_base: true, telescopagem: true, torres: [{ codigo: "CADAPT", qtd: 1 }, { codigo: T25, qtd: 2 }] }, { pecas: t120, base: b256 }, lim110);
  v = g.validarPilha(mx.pilha, { ...op, semTorreBase: true });
  assert.ok(v.valida, JSON.stringify(v));
  assert.ok(g.avisosLimite(mx).some(a => /sem elemento asa/.test(a)));
  assert.ok(g.validarPilha(monta(estac, "C041003336111", [{ codigo: T25, qtd: 2 }], { telescopagem: true }).pilha, op).informe.some(t => /elemento asa/.test(t)));
  // Gaiola na mesa de giro (550, 280…): telescopa sem asa, mas a gaiola continua obrigatória
  const semAsaP = monta(estac, "C041003336111", [{ codigo: T25, qtd: 2 }], { telescopagem: true, sem_asa: true }).pilha;
  assert.ok(g.validarPilha(semAsaP, { ...op, asaDispensada: true }).valida);
  assert.deepStrictEqual(g.validarPilha(semAsaP, { ...op, gaiola: null, asaDispensada: true }).informe, ["escolha a gaiola de telescopagem"]);
  // Ancorada: gaiola junto, quadro obrigatório, reforço opcional e lembretes
  mx = monta(estac, "C041003336111", [{ codigo: T25, qtd: 2 }], { ancorada: true });
  assert.ok(mx.config.telescopagem && g.faltaQuadro(mx.config).length === 1);
  assert.deepStrictEqual(g.faltaQuadro({ ancorada: true, quadros: [{ qtd: 1 }] }), []);
  assert.deepStrictEqual(g.faltaQuadro({}), []);
  assert.ok(g.ehReforco("Reforço de ancoragem") && !g.ehReforco("Banda A"));
  assert.deepStrictEqual(g.lembretesAncoragem({ ancorada: true }), ["Ancoragem, confira se vai precisar de: reforços do quadro, vigas ou tirantes, sapatas."]);
  assert.deepStrictEqual(g.lembretesAncoragem({ ancorada: true, quadros: [{ reforco: true }], opcionais: [{ descricao: "Tirante de arcoragem" }, { descricao: "Sapata laje" }] }), []);
  // Busca de outras peças: por família da torre, pela raiz do desenho
  const cjs = [{ tipo: "quadro_ancoragem", classe: "24HC1000", torres: ["24HC1000"], pecas: [{ nome: "Reforço de ancoragem", codigo_c: "C075.092-378.111" }] },
    { tipo: "quadro_ancoragem", classe: "500HC", torres: ["500HC"], pecas: [{ nome: "Banda A", codigo_c: "C053.501-374.111" }, { nome: "Reforço de ancoragem", codigo_c: "C032.001-378.112" }] },
    { tipo: "equipamento_telescopagem", classe: "24HC1000", torres: ["24HC1000"], pecas: [{ nome: "Sistema hidráulico", codigo_c: "C075.091-340.000" }] }];
  const mot = (codigo, fs, sub) => g.motivoOpcional({ codigo, torre_subclasse: sub }, cjs, fs);
  assert.match(mot("C075092378100", ["500HC"]), /não serve às torres desta máquina \(é da 24HC1000\)/);   // o caso relatado na 550
  assert.match(mot("C075092378100", ["24HC1000"]), /Com reforços/);
  assert.match(mot("C053501374111", ["500HC"]), /quadro completo/);
  assert.match(mot("C075091340000", ["24HC1000"]), /já vem com a gaiola/);
  assert.match(mot("X", ["500HC"], "gaiola"), /Telescopagem/);
  assert.strictEqual(mot("CRADIO", ["500HC"]), ""); assert.strictEqual(mot("C075092378100", []), "", "sem torre escolhida não julga");
  assert.ok(g.ehReforco("Opcional: sistema hidráulico para -40 °C"));
  // Transição: não classifica, mesmo com torres de sobra; sem tabela, sem máximo e abaixo do mínimo
  mx = monta(estac, "C041003336111", [{ codigo: "CADAPT", qtd: 1 }, { codigo: T25, qtd: 30 }]);
  assert.deepStrictEqual([mx.limite.situacao, !!mx.config.ancorada], ["transicao", false]);
  mx = monta(bs("CARRO INFERIOR 256HC", 4.3), "C041003336111", [{ codigo: T25, qtd: 30 }]);
  assert.deepStrictEqual([mx.limite.situacao, !!mx.config.ancorada], ["sem_tabela", false]);
  assert.ok(g.avisosLimite(mx).some(a => /Sem limite de torres/.test(a)));
  assert.strictEqual(g.montarComLimite({ base: "CARRO INFERIOR 120HC", torres: [] }, { pecas: t120, base: estac }, lim110).limite, null, "torre base não decidida");
  const uma = (mais, torres) => g.montarComLimite({ base: "B", sem_torre_base: true, torres }, { pecas: t120, base: bs("B", 1) }, [L("B", [], 3, mais)]);
  assert.strictEqual(uma({ max_torres: null }, [{ codigo: T25, qtd: 9 }]).limite.situacao, "sem_maximo");
  assert.strictEqual(uma({ min_torres: 1 }, []).limite.situacao, "abaixo");
  assert.strictEqual(uma({ torres_acima_quadro: null }, [{ codigo: T25, qtd: 9 }]).limite.quadros, null);
  // Duas torres base empilhadas (160 e 130 na planilha: 140HC-S + 140HC no carro 140HC). O carro 120HC não aceita a 140HC-S
  const S140 = "C041003338111", N140 = "C041070338111";
  const p140 = { ...t120, [S140]: { codigo: S140, snu: ["140HC-S"], sno: ["120HC", "140HC"], heff_m: 10, torre_tipo: "140HC-S", torre_subclasse: "base" },
                 [N140]: { codigo: N140, snu: ["120HC", "140HC"], sno: ["120HC", "140HC"], heff_m: 10, torre_tipo: "140HC", torre_subclasse: "base" } };
  const c140 = { nome: "CARRO INFERIOR 140HC", heff_m: 4, sno: ["120HC", "140HC", "140HC-S"] }, c120 = { nome: "CARRO INFERIOR 120HC", heff_m: 4, sno: ["120HC", "140HC"] };
  const l140 = [L(c140.nome, [S140], 11, { torres_base_2: [N140], min_torres: null }), L(c140.nome, [N140], 12, { min_torres: null })];
  const m140 = (b, cfg) => { const m = g.montarComLimite({ base: b.nome, com_asa: true, asa: "C067001335111", ...cfg }, { pecas: p140, base: b }, l140);
    const val = g.validarPilha(m.pilha, { torresAceitas: ["120HC"] }); return { m, val, h: Math.round(g.resumoMaquina(m.config, val, null, -2.2, m.limite).gancho_m * 10) / 10 }; };
  let d = m140(c140, { torre_base: S140, torre_base_2: N140, torres: [] });
  assert.deepStrictEqual([d.val.valida, d.h, d.m.limite.max], [true, 24.3, 11], JSON.stringify(d.val));   // planilha: 24,3 com a asa
  d = m140(c140, { torre_base: N140, torres: [{ codigo: T25, qtd: 12 }] });
  assert.deepStrictEqual([d.val.valida, d.h, d.m.limite.situacao], [true, 44.3, "ok"]);
  assert.ok(m140(c120, { torre_base: S140, torres: [] }).val.erros.some(e => /não encaixa/.test(e)), "140HC-S fora do carro 120HC");
  assert.ok(m140(c120, { torre_base: N140, torres: [] }).val.valida, "140HC no carro 120HC");
  assert.strictEqual(m140(c140, { torre_base: S140, torres: [] }).m.limite.situacao, "sem_tabela", "só a 140HC-S: outra combinação");
  assert.strictEqual(m140(c140, { torre_base: "", torre_base_2: N140, torres: [] }).m.pilha.length, 2, "segunda sem a primeira não entra (base + asa)");

  // Linha só de uma versão da base vence a geral
  const lv = [L("B", [], 3), L("B", [], 5, { variante: "sobre trilho" })];
  assert.strictEqual(g.acharLimite(lv, { base: "b", variante: "sobre trilho" }).max_torres, 5);
  assert.strictEqual(g.acharLimite(lv, { base: "b", variante: "estacionária" }).max_torres, 3);

  // Automontável: sem pilha; lança da lista do modelo e altura do gancho informada (alturas inventadas)
  const am = c => g.montarAutomontavel({ modelo: "71 k Automontável", ...c }, { lancas: ["45m", "31m"] });
  let a = am({ lanca_m: 45, gancho_digitado: "20,5" });
  assert.deepStrictEqual([a.validacao.valida, a.resumo.valida, a.resumo.gancho_m, a.resumo.altura_m, a.resumo.base, a.resumo.base_rotulo, a.resumo.movel, a.resumo.ancorada], [true, true, 20.5, null, "", "Própria da grua", false, false]);
  a = am({});
  assert.deepStrictEqual([a.resumo.valida, a.resumo.pendencias, a.resumo.gancho_m], [false, 2, null]); assert.match(a.validacao.informe.join(), /escolha a lança.*informe a altura do gancho/);
  assert.match(am({ lanca_m: 50, gancho_digitado: 20 }).validacao.erros.join(), /lança de 50 m não existe/);
  assert.ok(!am({ lanca_m: 45, gancho_digitado: 0 }).validacao.valida, "altura zero não vale");

  console.log("ok grua: automontável, limite de torres, encaixe, pilha, altura, informe, telescopagem, opções, resumo, versão da base, lista e estoque");
})().catch(e => { console.error(e); process.exit(1); });
