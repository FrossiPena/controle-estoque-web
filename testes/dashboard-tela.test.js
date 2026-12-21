// Teste da tela Dashboard, de Cadastros → Composição da máquina e dos Quadros de ancoragem, no navegador:
//   node testes/dashboard-tela.test.js
// Supabase simulado (Auth + função "romaneio" em memória; dashboard_maquina usa o cálculo de verdade,
// supabase/functions/_shared/dashboard.mjs, com dados inventados).
const assert = require("assert");
const http = require("http"), fs = require("fs"), path = require("path");
const { pathToFileURL } = require("url");
const { chromium } = require("playwright");

const RAIZ = path.join(__dirname, "..");
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };
const servidor = http.createServer((req, res) => {
  const arq = path.join(RAIZ, decodeURIComponent(new URL(req.url, "http://x").pathname));
  if (!arq.startsWith(RAIZ) || !fs.existsSync(arq) || fs.statSync(arq).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "Content-Type": TIPOS[path.extname(arq)] || "application/octet-stream" });
  fs.createReadStream(arq).pipe(res);
});

(async () => {
  const { calcularDashboard, chaveInv, agruparTipos, statusPorCodigo } =
    await import(pathToFileURL(path.join(RAIZ, "supabase", "functions", "_shared", "dashboard.mjs")).href);

  // ---------- Dados inventados ----------
  const M = "Grua Y 12";
  const abas = { [M]: { aba: M, lancas: ["75m", "70m"], lanca_max: null } };
  const itens = [
    { linha_planilha: 4, codigo_lbr: "", descricao: "LANÇA", grupo: "", gt: "", qtd: {}, qtd_maquina: null, subdivisao: "lanca" },
    { linha_planilha: 5, codigo_lbr: "C051.023-611.111", descricao: "LANÇA 1 - PÉ", grupo: "LANÇA", gt: "", qtd: { "75m": 1 }, qtd_maquina: null, subdivisao: "lanca" },
    { linha_planilha: 6, codigo_lbr: "C051.045-411.000", descricao: "CABINE", grupo: "MESA DE GIRO", gt: "", qtd: { "75m": 1 }, qtd_maquina: null, subdivisao: "cabine_pivo" },
    { linha_planilha: 7, codigo_lbr: "C028.047-310.000", descricao: "CARRO INFERIOR", grupo: "CARRO INFERIOR", gt: "", qtd: {}, qtd_maquina: 1, subdivisao: "carro_inferior" },
    { linha_planilha: 8, codigo_lbr: "C028.047-331.111", descricao: "TORRE 12,41", grupo: "TORRE", gt: "", qtd: { "75m": 2 }, qtd_maquina: null, subdivisao: "fora" },
  ];
  const gts = [{ gt: "GT-01", modelo: M }, { gt: "GT-02", modelo: M }];
  const machinecards = [
    { gt: "GT-01", codigo_c: "C051.023-611.111", codigo9: "100", id_individual: "1" },
    { gt: "GT-01", codigo_c: "C051.045-411.000", codigo9: "400", id_individual: "1" },
    { gt: "GT-02", codigo_c: "C051.023-611.111", codigo9: "100", id_individual: "2" },
  ];
  // Inventário 5: LANÇA 1 do GT-01; inventário 6: LANÇA 1 do GT-02 e cabine do GT-01
  const movs = [{ num_inv: "5", c9: "100", id: "1" }, { num_inv: "6", c9: "100", id: "2" }, { num_inv: "6", c9: "400", id: "1" }];

  // Quadros de ancoragem (acessorio_conjuntos): 63LC + 85LC cadastrado (suporte interno sem quantidade, com observação), 120HC vazio
  let prox = 100;
  const comp = (nome, codigo9, codigo_c, qtd, obs) => ({ id: prox++, nome, codigo9, codigo_c, qtd, obs });
  const quadros = [
    { id: 1, classe: "63LC + 85LC", torres: ["63LC", "85LC"], codigo9: "90801479", codigo_c: "C070.070-374.000", obs: null, componentes: [
      comp("Banda A", "901267130", "C062.070-374.111", 1, null),
      comp("Banda B (fechamento)", "901266030", "C062.070-374.211", 1, null),
      comp("Reforço de ancoragem", "90801481", "C070.070-374.400", 4, null),
      comp("Suporte interno", "901266230", "C062.070-374.311", null, "Informe a quantidade por quadro")] },
    { id: 2, classe: "120HC", torres: ["120HC"], codigo9: null, codigo_c: null, obs: null, componentes: [
      comp("Banda A", null, null, null, null), comp("Banda B (fechamento)", null, null, null, null),
      comp("Reforço de ancoragem", null, null, null, null)] },
  ];
  // Leituras do inventário (Movimentacoes) das peças do quadro 63LC + 85LC: ids 100 Banda A, 101 Banda B, 102 Reforço, 103 Suporte
  const lq = (componente_id, codigo9, individual, num_inv, loc, rua, linha) =>
    ({ linha, codigo9, componente_id, individual, loc, rua, andar: "", num_inv, datahora: "2026-12-10T11:40:00Z", usuario: "real" });
  const leiturasQuadros = [
    lq(100, "901267130", "14", "5", "3", "", 30), lq(100, "901267130", "11", "5", "3", "", 29), lq(100, "901267130", "14", "5", "3", "", 28),
    lq(101, "901266030", null, "5", "3", "", 27), lq(101, "901266030", null, "5", "3", "", 26),
    ...Array.from({ length: 8 }, (_, i) => lq(102, "90801481", null, "5", "3", "36", 20 - i)),
    ...Array.from({ length: 8 }, (_, i) => lq(103, "901266230", null, "5", "3", "", 12 - i)),
    ...Array.from({ length: 3 }, (_, i) => lq(100, "901267130", null, "1", "3", "36", 5 - i)),
  ];
  const S = { chamadas: [], salvos: [] };
  const MODOS = {
    dashboard_opcoes: () => ({ modelos: Object.values(abas).map(a => ({ ...a, lanca_max: a.lanca_max || "75m" })), gts,
      numinvs: [{ num_inv: "6", registros: 2 }, { num_inv: "5", registros: 1 }] }),
    dashboard_maquina: (p) => {
      const doModelo = gts.filter(g => g.modelo === p.modelo).map(g => g.gt);
      const sel = p.gt ? doModelo.filter(g => g === p.gt) : doModelo;
      const inventariados = new Set(movs.filter(m => p.numinvs.includes(m.num_inv)).map(m => chaveInv(m.c9, m.id)));
      return { modelo: p.modelo, ...calcularDashboard({ aba: abas[p.modelo], itens, gts: sel, machinecards, ajustes: [], inventariados }) };
    },
    // Torres/Base: duas torres com tipo, uma sem tipo, um chumbador; saldo no pátio, obra e sinistro + reservado
    dashboard_tipos: (p) => {
      const pecas = [
        { codigo: "C028047332111", codigoExib: "C028.047-332.111", descricao: "ELEMENTO DE TORRE 4.14M - 256 HC", categoria: "torre", comp_m: 4.14, torre_tipo: "256HC", torre_subclasse: "torre" },
        { codigo: "C028047337111", codigoExib: "C028.047-337.111", descricao: "ELEMENTO DE TORRE BASE 12,42M - 256HC", categoria: "torre", comp_m: 12.42, torre_tipo: "256HC", torre_subclasse: "base" },
        { codigo: "C053002332111", codigoExib: "C053.002-332.111", descricao: "ELEMENTO DE TORRE 5,8M 500 HC", categoria: "torre", comp_m: 5.8 },
        { codigo: "C055339501000", codigoExib: "C055.339-501.000", descricao: "CHUMBADOR 256HC", categoria: "chumbador", torre_tipo: "256HC" },
      ];
      const status = statusPorCodigo({ locais: [{ id: 1, tipo: "patio" }, { id: 2, tipo: "obra" }, { id: 3, tipo: "sinistro" }],
        saldo: [{ local_id: 1, codigo: "C028047332111", qtd: 10 }, { local_id: 2, codigo: "C028047332111", qtd: 4 },
                { local_id: 3, codigo: "C028047332111", qtd: 1 }, { local_id: 1, codigo: "C028047337111", qtd: 2 },
                { local_id: 1, codigo: "C055339501000", qtd: 3 }],
        reservado: [{ codigo: "C028047332111", qtd: 3 }] });
      return { painel: p.painel, ...agruparTipos(p.painel, pecas, status), livroVazio: false };
    },
    conjuntos_listar: (p) => ({ tipo: p.tipo, leituras: p.leituras ? leiturasQuadros : undefined, conjuntos: quadros.map(k => ({ ...k, componentes: k.componentes.map(c => ({ ...c })) })),
      torresConhecidas: ["120HC", "63LC", "85LC"], podeEditar: true }),
    conjuntos_salvar: (p) => {
      S.salvos.push(p);
      const k = quadros.find(x => x.id === p.id);
      Object.assign(k, { torres: p.torres, codigo9: p.codigo9 || null, codigo_c: p.codigo_c || null, obs: p.obs || null });
      k.componentes = p.componentes.filter(c => !c.excluir).map(c => ({ id: c.id || prox++, nome: c.nome, codigo9: c.codigo9 || null,
        codigo_c: c.codigo_c || null, qtd: c.qtd === "" ? null : Number(c.qtd), obs: c.obs || null }));
      return { avisos: [] };
    },
    me: () => ({ usuario: "real", papeis: ["engenharia"], telas: { consulta: "ver", equipamento: "ver", acessorios: "ver", dashboard: "ver", estoquelocal: "ver", projetos: "editar", cadastros: "editar" },
                 cadastros: { pecas: "editar", composicao: "editar", quadros: "editar" } }),
    opcoes: () => ({ modelos: [], gts: [], bases: [], torres: [], lastros: [], frota: [], clientes: [], transportadoras: [], motoristas: [], placas: [] }),
    composicao_listar: (p) => ({ aba: p.modelo, lancas: abas[p.modelo].lancas, lanca_max: abas[p.modelo].lanca_max, lanca_ref: "75m",
      itens, podeEditar: true }),
    composicao_salvar: (p) => {
      S.salvos.push(p);
      if ("lanca_max" in p) abas[p.modelo].lanca_max = p.lanca_max || null;
      (p.itens || []).forEach(d => Object.assign(itens.find(i => i.linha_planilha === d.linha_planilha), d,
        "qtd_maquina" in d ? { qtd_maquina: d.qtd_maquina === "" ? null : Number(d.qtd_maquina) } : {}));
      return { alteradas: (p.itens || []).length + ("lanca_max" in p ? 1 : 0) };
    },
  };

  await new Promise(r => servidor.listen(0, r));
  const url = `http://localhost:${servidor.address().port}/index.html`;
  const b = await chromium.launch();
  try {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
    await ctx.addInitScript(() => { if (!localStorage.getItem("ce_auth")) localStorage.setItem("ce_auth", JSON.stringify({ user: "real", pass: "x" })); });
    await ctx.route("https://unpkg.com/**", r => r.fulfill({ body: "", contentType: "text/javascript" }));
    await ctx.route("https://script.google.com/**", r => r.fulfill({ body: JSON.stringify({ ok: true, version: "mock", gts: [] }), contentType: "application/json" }));
    await ctx.route("https://*.supabase.co/**", r => {
      const req = r.request(), u = new URL(req.url());
      const cab = { "Access-Control-Allow-Origin": "*" };
      if (req.method() === "OPTIONS") return r.fulfill({ status: 204, headers: { ...cab, "Access-Control-Allow-Headers": "*" } });
      if (u.pathname === "/auth/v1/token") return r.fulfill({ headers: cab, contentType: "application/json", body: JSON.stringify({ access_token: "tok", expires_in: 3600 }) });
      if (u.pathname === "/functions/v1/romaneio") {
        const p = JSON.parse(req.postData());
        S.chamadas.push(p);
        const fn = MODOS[p.modo];
        const out = fn ? fn(p) : { ok: false, error: "modo " + p.modo };
        return r.fulfill({ headers: cab, contentType: "application/json", body: JSON.stringify(out.ok === false ? out : { ok: true, ...out }) });
      }
      r.fulfill({ status: 404, body: "" });
    });

    const page = await ctx.newPage();
    const erros = [];
    page.on("pageerror", e => erros.push(e.message));
    await page.goto(url);
    const texto = sel => page.locator(sel).innerText();

    // A) Menu → Dashboard; abas futuras desabilitadas
    assert.strictEqual(await page.locator('.nav button[data-screen="dashboard"]').count(), 1);
    await page.evaluate(() => showScreen("dashboard"));
    await page.waitForFunction(() => !document.getElementById("db-modelo").disabled);
    assert.strictEqual(await page.locator(".db-aba:disabled").count(), 2, "Por localização e Quantitativo ainda em breve");
    assert.match(await texto("#db-inv-resumo"), /Inventário 5, 6/, "todos os inventários marcados, em ordem");
    console.log("ok - Dashboard abre com modelos e inventários (todos marcados)");

    // B) Modelo inteiro (todos os GTs): GT-01 (lança 1/1, cabine 1/1, carro 0/1) + GT-02 (lança 1/1, cabine 0/1, carro 0/1)
    await page.selectOption("#db-modelo", M);
    await page.waitForFunction(() => !document.getElementById("db-resultado").hidden);
    assert.strictEqual(await page.locator("#db-gt option").count(), 3);
    assert.match(await texto("#db-gauge"), /50%/);
    assert.match(await texto("#db-legenda"), /3 de 6 peças inventariadas · 2 GTs \(GT-01, GT-02\) · lança 75m/);
    assert.ok(await page.isHidden("#db-detalhes"));
    await page.click("#db-btn-detalhes");
    assert.ok(await page.isVisible("#db-detalhes"));
    const subs = await page.locator(".db-sub:not(.db-fora) .db-sub-nome").allInnerTexts();
    assert.deepStrictEqual(subs, ["Carro inferior", "Cabine e pivô", "Contra lança", "Lança"]);
    assert.match(await texto("#db-detalhes"), /Lança\s*100% · 2\/2/);
    assert.match(await texto("#db-detalhes"), /Cabo de aço \(em breve\)/);
    // Peças da subdivisão como no Equipamento: verde = inventariada, vermelho = falta
    // Dentro de cada bloco, os grupos da RELAÇÃO; dentro do grupo, as peças (verde = inventariada, vermelho = falta)
    const abrir = async loc => { await loc.locator(":scope > summary").click(); return loc; };
    const lancaSub = await abrir(page.locator(".db-sub").nth(3));
    assert.deepStrictEqual(await lancaSub.locator(".db-grupo-nome").allInnerTexts(), ["LANÇA"]);
    assert.match(await lancaSub.locator(".db-grupo summary").innerText(), /100% · 2\/2/);
    await abrir(lancaSub.locator(".db-grupo").first());
    assert.strictEqual(await lancaSub.locator(".eq-item.eq-item-ok").count(), 2, "LANÇA 1 do GT-01 e do GT-02 verdes");
    assert.strictEqual(await lancaSub.locator(".eq-id.eq-id-ok").count(), 2);
    const cabine = await abrir(page.locator(".db-sub").nth(1));
    assert.deepStrictEqual(await cabine.locator(".db-grupo-nome").allInnerTexts(), ["MESA DE GIRO"]);
    await abrir(cabine.locator(".db-grupo").first());
    assert.deepStrictEqual(await cabine.locator(".eq-item").evaluateAll(els => els.map(e => e.classList.contains("eq-item-ok"))), [true, false]);
    assert.strictEqual(await cabine.locator(".eq-item-falta .eq-aviso").innerText(), "Sem machine card no GT");
    const carroSub = await abrir(page.locator(".db-sub").nth(0));
    await abrir(carroSub.locator(".db-grupo").first());
    assert.strictEqual(await carroSub.locator(".eq-item.eq-item-falta").count(), 2);
    assert.match(await page.locator(".db-fora summary").innerText(), /Fora do cálculo \(1\)/);
    console.log("ok - Modelo inteiro soma os GTs: meia pizza, legenda e detalhes por subdivisão");

    // C) Um GT e desmarcar um inventário
    await page.selectOption("#db-gt", "GT-01");
    await page.waitForFunction(() => /2 de 3/.test(document.getElementById("db-legenda").textContent));
    await page.click("#db-inv summary");
    await page.locator('#db-inv-opcoes input[value="6"]').uncheck();
    await page.waitForFunction(() => /1 de 3/.test(document.getElementById("db-legenda").textContent));
    assert.match(await texto("#db-gauge"), /33,3%/);
    assert.deepStrictEqual(S.chamadas.filter(c => c.modo === "dashboard_maquina").pop().numinvs, ["5"]);
    console.log("ok - GT único e inventários marcados mudam o percentual");

    // C2) Abas Torres e Base da grua: barras empilhadas e tabela com pesquisa
    await page.click("#db-aba-torres");
    await page.waitForSelector("#db-tipos-graficos .db-grafico");
    assert.ok(await page.isHidden("#db-painel-maquina"));
    const titulos = await page.locator(".db-grafico-titulo").allTextContents();
    assert.deepStrictEqual(titulos, ["Torre base", "Torre telescopáveis", "Torre"]);
    const barraTorre = page.locator(".db-grafico").nth(2).locator(".db-barra-tipo").first();
    assert.strictEqual(await barraTorre.locator(".db-barra-rotulo").textContent(), "4,14 m / 256HC");
    assert.deepStrictEqual(await barraTorre.locator(".db-seg").allTextContents(), ["7", "4", "3", "1"]);
    assert.strictEqual(await barraTorre.locator(".db-barra-total").textContent(), "15");
    assert.match(await texto("#db-tipos-avisos"), /1 torre\(s\) sem subclasse\/tipo/);
    assert.strictEqual(await page.locator("#db-tipos-tabela tbody tr").count(), 3);
    await page.fill("#db-tipos-busca", "base 12");
    assert.strictEqual(await page.locator("#db-tipos-tabela tbody tr").count(), 1);
    assert.deepStrictEqual(await page.locator("#db-tipos-tabela tbody tr td.db-num").allTextContents(), ["2", "0", "0", "0"]);
    await page.click("#db-aba-base");
    await page.waitForFunction(() => document.querySelectorAll(".db-grafico-titulo")[2]?.textContent === "Chumbador");
    assert.deepStrictEqual(S.chamadas.filter(c => c.modo === "dashboard_tipos").map(c => c.painel), ["torres", "base"]);
    await page.click("#db-aba-maquina");
    assert.ok(await page.isVisible("#db-painel-maquina"));
    console.log("ok - Abas Torres e Base da grua: barras empilhadas, aviso de torre sem tipo e pesquisa na tabela");

    // D) Cadastros → Composição da máquina: lança máxima, quantidade e subdivisão
    await page.evaluate(() => showScreen("cadastros"));
    await page.waitForFunction(() => /grupos: Engenharia/.test(document.getElementById("cad-status").textContent));
    await page.selectOption("#cad-tabela", "composicao");
    assert.ok(await page.isHidden("#cad-busca"));
    await page.selectOption("#comp-modelo", M);
    await page.waitForSelector("#comp-salvar");
    assert.strictEqual(await page.locator(".comp-item").count(), 4, "título de grupo não é linha editável");
    await page.fill("#comp-lanca-max", "70m");
    const carro = page.locator('.comp-item[data-linha="7"]');
    await carro.locator(".comp-qtd").fill("2");
    await page.locator('.comp-item[data-linha="8"] .comp-sub').selectOption("lanca");
    await page.click("#comp-salvar");
    await page.waitForFunction(() => /Salvo/.test(document.getElementById("comp-msg")?.textContent || ""));
    assert.deepStrictEqual(S.salvos.pop(), { modo: "composicao_salvar", modelo: M, lanca_max: "70m",
      itens: [{ linha_planilha: 7, qtd_maquina: "2" }, { linha_planilha: 8, subdivisao: "lanca" }] });
    await page.selectOption("#cad-tabela", "pecas");
    assert.ok(await page.isVisible("#cad-busca"), "outros cadastros voltam a ter a busca");
    console.log("ok - Composição da máquina salva lança máxima, quantidade e subdivisão (só o que mudou)");

    // F) Cadastro Acessórios → Quadro de ancoragem: classe → peça → código 9 no Inventário ítem
    await page.evaluate(() => showScreen("cadacess"));
    await page.selectOption("#ca-tipo", "quadro");
    assert.ok(await page.isHidden("#vc-box") && await page.isVisible("#qa-box"));
    await page.waitForFunction(() => document.querySelectorAll("#qa-classe option").length === 3);
    assert.strictEqual(S.chamadas.filter(c => c.modo === "conjuntos_listar").pop().tipo, "quadro_ancoragem");
    await page.selectOption("#qa-classe", "120HC");
    await page.selectOption("#qa-comp", { label: "Banda A" });
    assert.match(await texto("#qa-msg"), /Informe o código 9 de Banda A \(120HC\)/, "sem código cadastrado bloqueia");
    assert.ok(await page.isDisabled("#qa-usar"));
    await page.selectOption("#qa-classe", "63LC + 85LC");
    assert.match(await texto("#qa-conjunto"), /Torres: 63LC; 85LC · Conjunto \(não bipável\): 90801479 · C070\.070-374\.000/);
    assert.deepStrictEqual((await page.locator("#qa-comp option").allInnerTexts()).slice(1),
      ["Banda A (1 por quadro)", "Banda B (fechamento) (1 por quadro)", "Reforço de ancoragem (4 por quadro)", "Suporte interno"]);
    await page.selectOption("#qa-comp", { label: "Suporte interno" });
    assert.match(await texto("#qa-msg"), /Informe a quantidade por quadro/, "observação do cadastro aparece como aviso");
    await page.selectOption("#qa-comp", { label: "Reforço de ancoragem (4 por quadro)" });
    await page.fill("#qa-ind", "03");
    assert.match(await texto("#qa-codigo"), /90801481 · C070\.070-374\.400/);
    await page.click("#qa-usar");
    assert.ok(await page.isVisible("#screen-cadastro"));
    assert.strictEqual(await page.inputValue("#campo1_cad"), "90801481");
    assert.strictEqual(await page.inputValue("#campo2_cad"), "3");
    await page.evaluate(() => verificarPecaCadastro("90801481", "3"));
    assert.match(await texto("#cad-mc"), /Acessório: Reforço de ancoragem do quadro de ancoragem 63LC \+ 85LC/);
    assert.strictEqual(await page.locator("#cad-mc button").count(), 0, "quadro não oferece Criar ajuste");
    console.log("ok - Cadastro Acessórios → Quadro de ancoragem leva o código 9 da peça ao Inventário ítem");

    // G) Cadastros → Quadros de ancoragem: edita, acrescenta e tira peças do conjunto
    await page.evaluate(() => showScreen("cadastros"));
    await page.selectOption("#cad-tabela", "quadros");
    await page.waitForFunction(() => document.querySelectorAll(".qa-cad").length === 2);
    assert.ok(await page.isHidden("#cad-busca"));
    const hc = page.locator('.qa-cad[data-classe="120HC"]');
    assert.strictEqual(await page.inputValue('.qa-cad[data-classe="63LC + 85LC"] .qa-cj-torres'), "63LC; 85LC");
    await hc.locator(".qa-cj-torres").fill("120HC; 140HC");
    await hc.locator(".qa-comp-lin").nth(0).locator(".qa-c9").fill("111222333");
    await hc.locator(".qa-comp-lin").nth(0).locator(".qa-qtd").fill("1");
    await hc.locator(".qa-comp-lin").nth(2).locator(".qa-tirar").click();
    await hc.locator("button", { hasText: "+ Peça" }).click();
    await hc.locator(".qa-comp-lin").last().locator(".qa-nome").fill("Suporte interno");
    await hc.locator("button", { hasText: "Salvar 120HC" }).click();
    await page.waitForFunction(() => /Salvo/.test(document.querySelector('.qa-cad[data-classe="120HC"] .qa-cad-msg')?.textContent || ""));
    const salvo = S.salvos.pop();
    assert.strictEqual(salvo.modo, "conjuntos_salvar");
    assert.strictEqual(salvo.id, 2);
    assert.deepStrictEqual(salvo.torres, ["120HC", "140HC"]);
    assert.deepStrictEqual(salvo.componentes.map(c => [c.nome, c.codigo9, c.qtd, !!c.id, !!c.excluir]), [
      ["Banda A", "111222333", "1", true, false], ["Banda B (fechamento)", "", "", true, false],
      ["Reforço de ancoragem", "", "", true, true], ["Suporte interno", "", "", false, false]]);
    assert.deepStrictEqual(await page.locator('.qa-cad[data-classe="120HC"] .qa-nome').evaluateAll(l => l.map(i => i.value)),
      ["Banda A", "Banda B (fechamento)", "Suporte interno"]);
    console.log("ok - Cadastros → Quadros de ancoragem salva, acrescenta e tira peças do conjunto");

    // H) Acessórios → Quadros de ancoragem: onde cada peça foi lida e quadros completos por inventário
    await page.evaluate(() => showScreen("acessorios"));
    assert.strictEqual(await page.inputValue("#ac-tipo"), "vigas");
    assert.ok(await page.isVisible("#ac-vigas") && await page.isHidden("#ac-quadros"));
    await page.selectOption("#ac-tipo", "quadros");
    await page.waitForFunction(() => document.querySelectorAll("#aq-lista .eq-item").length > 0);
    assert.ok(await page.isHidden("#ac-vigas"));
    assert.strictEqual(S.chamadas.filter(c => c.modo === "conjuntos_listar").pop().leituras, true);
    assert.deepStrictEqual(await page.locator("#aq-inv option").evaluateAll(o => o.map(x => x.value)), ["5", "1", ""], "mais novo primeiro");
    assert.strictEqual(await page.inputValue("#aq-inv"), "5");
    assert.match(await texto("#aq-resumo"), /Informe quantidade por quadro de Suporte interno/, "sem quantidade não conta quadros");
    assert.match(await texto("#aq-resumo"), /Quadro 120HC[\s\S]*Informe código 9 de Banda B/, "120HC editado no bloco G: Banda B sem código");
    // Banda A 14 lida duas vezes = uma peça; sem individual agrupado por local
    const cards = await page.locator("#aq-lista .eq-item").allInnerTexts();
    assert.strictEqual(cards.length, 5);
    assert.match(cards[0], /Banda A · quadro 63LC \+ 85LC[\s\S]*Pátio 3[\s\S]*Individual 14[\s\S]*lida 2 vezes/);
    assert.ok(cards.some(c => /Reforço de ancoragem[\s\S]*Pátio 3 · rua 36[\s\S]*8 peça\(s\) sem individual/.test(c)));
    assert.ok(cards.some(c => /Banda B[\s\S]*2 peça\(s\) sem individual/.test(c)));
    // Com a quantidade do suporte interno: 2 Bandas A, 2 Bandas B, 8 reforços, 8 suportes = 2 quadros
    quadros[0].componentes[3].qtd = 4;
    await page.selectOption("#ac-tipo", "vigas");
    await page.selectOption("#ac-tipo", "quadros");
    await page.waitForFunction(() => /2 quadro\(s\) completo/.test(document.getElementById("aq-resumo").innerText));
    const linhaA = await page.locator("#aq-resumo .aq-tabela").first().locator("tbody tr").first().locator("td").allInnerTexts();
    assert.deepStrictEqual(linhaA, ["Banda A", "1", "2", "0", "1"]);
    await page.selectOption("#aq-inv", "1");
    assert.match(await texto("#aq-resumo"), /0 quadro\(s\) completo\(s\) no inventário 1/);
    assert.match(await texto("#aq-lista"), /3 peça\(s\) sem individual/);
    await page.selectOption("#aq-inv", "");
    assert.match(await texto("#aq-resumo"), /Escolha um inventário/);
    assert.strictEqual(await page.locator("#aq-lista .eq-item").count(), 6);
    await page.selectOption("#aq-classe", "120HC");
    assert.match(await texto("#aq-lista"), /Nenhuma peça de quadro lida/);
    await page.selectOption("#aq-classe", "");
    await page.selectOption("#aq-inv", "5");
    await page.locator("#aq-lista .vg-id", { hasText: "Individual 11" }).click();
    assert.ok(await page.isVisible("#screen-consulta"));
    assert.strictEqual(await page.inputValue("#campo1"), "901267130");
    assert.strictEqual(await page.inputValue("#campo2"), "11");
    console.log("ok - Acessórios → Quadros de ancoragem: onde foram lidos e quadros completos");

    // I) Painéis → aba Acessórios: quadros completos pelo inventário mais recente
    await page.evaluate(() => showScreen("dashboard"));
    await page.click("#db-aba-acess");
    await page.waitForFunction(() => /quadro\(s\) completo/.test(document.getElementById("db-aq-resumo").innerText));
    assert.ok(await page.isHidden("#db-painel-maquina") && await page.isHidden("#db-painel-tipos"));
    assert.match(await texto("#db-aq-resumo"), /2 quadro\(s\) completo\(s\) no inventário 5/);
    await page.click("#db-aba-torres");
    assert.ok(await page.isHidden("#db-painel-acess") && await page.isVisible("#db-painel-tipos"));
    console.log("ok - Painéis → Acessórios: quadros completos por classe");

    // E) Usuário consulta não vê o Dashboard
    await page.evaluate(() => { AUTH.user = "consulta"; atualizarUsuarioUI(); });
    assert.ok(await page.isHidden('.nav button[data-screen="dashboard"]'));

    assert.deepStrictEqual(erros, []);
    console.log("dashboard-tela.test.js: OK");
  } finally {
    await b.close();
    servidor.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
