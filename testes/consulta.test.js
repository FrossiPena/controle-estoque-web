// Consultar ítem pelo Supabase (v7.10.0): node testes/consulta.test.js
// 1) regra: _shared/consulta.mjs responde igual ao script do Google simulado; 2) script planilhas.mjs; 3) tela: um pedido só, data da cópia, reserva no Google.
const assert = require("assert"), fs = require("fs"), os = require("os"), path = require("path"), http = require("http");
const { execFileSync } = require("child_process");
const { pathToFileURL } = require("url");
const { chromium } = require("playwright");
const XLSX = require("xlsx");
const { criarMock } = require("./mock-consolidado");
const { rotaGoogle, GUARDADO, TOKEN } = require("./google-simulado");
const RAIZ = path.join(__dirname, "..");
const mod = f => import(pathToFileURL(path.join(RAIZ, "supabase", "functions", "_shared", f)).href);
let n = 0; const ok = t => { n++; console.log("ok -", t); };

// Tabelas do Supabase a partir das planilhas simuladas (como o converter.mjs faz)
function tabelas(m) {
  const mc = m.abas["MachineCards Consolidado"].rows.slice(1).map((r, i) => ({ id: i + 2, col_c: r[2], codigo9: r[7], descricao: r[8], id_individual: r[10], codigo_c: r[11], gt: r[12] }));
  const ajustes = m.abas.AJUSTE.rows.slice(1).map(r => ({ gt: r[2], modelo: r[3], posicao: r[4], id_antigo: r[7], c9_novo: r[8], id_novo: r[9], codigo_c_novo: r[12] }));
  const validacao = m.aba("Validação").rows.slice(3).filter(r => r[2]).map(r => ({ gt: r[2], modelo: r[3] }));
  const modelos = m.relSheets.filter(s => (s.rows[1] || []).includes("CÓDIGO LBR"));
  const abas = modelos.map((s, i) => ({ aba: s.getName(), ordem: i + 1 })), relacao = [];
  modelos.forEach(s => { const cab = s.rows[1], cc = cab.map((h, i) => /^compat/i.test(String(h)) ? i : -1).filter(i => i >= 0), cC = cab.indexOf("CÓDIGO LBR");
    s.rows.slice(2).forEach((r, i) => relacao.push({ aba: s.getName(), linha_planilha: i + 3, descricao: r[1], codigo_lbr: r[cC], compat1: r[cc[0]], compat2: r[cc[1]], compat3: r[cc[2]], compat4: r[cc[3]] })); });
  return { mc, ajustes, validacao, abas, relacao };
}
async function responder(T) {
  const C = await mod("consulta.mjs");
  return (c9, id) => {
    const linhas = T.mc.filter(l => C.normCod(l.codigo9) === C.normCod(c9)), base = { c9, linhas, relacao: T.relacao, validacao: T.validacao, ajustes: T.ajustes };
    const grupo = C.grupoCompativel(base);
    return { ok: true, codigo9: C.normCod(c9), encontrado: linhas.length > 0, ...C.montarConsulta({ ...base, id, abas: T.abas, grupo, compatMc: T.mc.filter(l => grupo.has(C.chaveC(l.codigo_c))) }) };
  };
}
const conj = l => (l || []).map(x => JSON.stringify(x, Object.keys(x).sort())).sort();

async function regra() {
  const m = criarMock(), T = tabelas(m), consulta = await responder(T);
  let pecas = 0;
  T.mc.forEach(l => {
    const h = String(l.codigo9), k = String(l.id_individual), g = m.q({ mode: "gruas", h }), f = consulta(h, k);
    assert.deepStrictEqual([f.gruasC, f.gruasM], [g.gruasC, g.gruasM]);
    assert.deepStrictEqual(conj(f.compat), conj(g.compat)); assert.deepStrictEqual(conj(f.ajustes), conj(g.ajustes));
    assert.deepStrictEqual(f.exatas, m.q({ mode: "exata", h, k }).exatas); assert.strictEqual(f.resultado, m.q({ mode: "i_por_h", h }).resultado);
    pecas++;
  });
  const aj = consulta("958152101", "993");
  assert.strictEqual(aj.exata, "GT-13"); assert.deepStrictEqual(aj.exatas, m.q({ mode: "exata", h: "958152101", k: "993" }).exatas);
  ok(`mesmas respostas do script do Google (${pecas} peças: modelos, GTs, compatíveis, ajustes e GT exato)`);

  // Descrição: aba do modelo do GT exato > modelos da peça > primeira aba; código fora do padrão C; "-" não é código
  const { descricaoPt } = await mod("consulta.mjs");
  const relacao = [{ aba: "110", linha_planilha: 5, codigo_lbr: "C025.001-311.411", descricao: "VIGA 120HC" }, { aba: "160", linha_planilha: 9, codigo_lbr: "C025.001-311.411", descricao: "VIGA 140HC" },
    { aba: "160", linha_planilha: 32, codigo_lbr: "FAW000ZR010-000", descricao: "TRUCK" }, { aba: "110", linha_planilha: 3, codigo_lbr: "-", descricao: "GUINDASTE" }];
  const abas = [{ aba: "110", ordem: 1 }, { aba: "160", ordem: 2 }], validacao = [{ gt: "GT-07", modelo: "160" }, { gt: "GT-08", modelo: "110" }];
  const pt = (codigo_c, gtExato, ...modelos) => descricaoPt({ linhas: [{ codigo_c }], relacao, abas, validacao, gtExato, modelos: new Set(modelos) })?.descricao;
  assert.strictEqual(pt("C025.001-311.411 002", "GT-07", "110", "160"), "VIGA 140HC");
  assert.strictEqual(pt("C025.001-311.411", "", "160"), "VIGA 140HC");
  assert.strictEqual(pt("C 025.001-311.411", "GT-41"), "VIGA 120HC");
  assert.strictEqual(pt("FAW000ZR010-000 001", "GT-07", "160"), "TRUCK");
  assert.strictEqual(pt("-", "GT-08", "110"), undefined); assert.strictEqual(pt("C099.999-999.999", ""), undefined);
  ok("descrição em português pela aba do modelo onde a peça está");
}

function planilhas() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "plan-")), banco = path.join(dir, "banco"), saida = path.join(dir, "saida"); fs.mkdirSync(banco);
  const salvar = (nome, abas) => { const wb = XLSX.utils.book_new(); Object.entries(abas).forEach(([a, r]) => XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(r), a)); XLSX.writeFile(wb, path.join(dir, nome)); return path.join(dir, nome); };
  const mc = (c9, id, c, gt, d) => ["", "", "550ECH", "", "", "", "", c9, d, "", id, c, gt];
  const con = salvar("con.xlsx", { "MachineCards Consolidado": [Array(13).fill("cab"), mc("111", "1", "C001.001-001.111", "GT-01", "PÉ"), mc("222", "7", "C002.002-002.111", "GT-02", "D'ÁGUA")], AJUSTE: [["DATAHORA"]] });
  const cab = ["", "DESCRIÇÃO", "COMPATÍVEL 1", "COMPATÍVEL 2", "COMPATÍVEL 3", "COMPATÍVEL 4", "PESO", "CÓDIGO LBR", "", "COMPRIMENTO", "GT", "36,7m"];
  const pe = (d, c) => ["", d, "", "", "", "", 10, c, "", "", "", 1];
  const rel = salvar("rel.xlsx", { "Gruas lista": [[], [], [], ["", "", "", "550"]], "Validação": [[], [], [], ["", "", "GT-01", "550"]], "550": [["x"], cab, pe("GRUA", "-"), pe("LANÇA", ""), pe("NOVA", "C009.009-009.111"), pe("PÉ", "C001.001-001.111")] });
  const j = (t, l) => fs.writeFileSync(path.join(banco, t + ".json"), JSON.stringify(l));
  const it = (l, d, c, x = {}) => ({ aba: "550", linha_planilha: l, grupo: "", descricao: d, codigo_lbr: c, compat1: null, compat2: null, compat3: null, compat4: null, peso: "10", comprimento: null, gt: null, qtd: { "36,7m": 1 }, extra: {}, qtd_maquina: null, ...x });
  j("machinecards", [{ id: 2, col_c: "550ECH", codigo9: "111", descricao: "PÉ", id_individual: "1", codigo_c: "C001.001-001.111", gt: "GT-01" }]);
  j("ajustes", [{ id: 9, gt: "GT-01", posicao: "C001.001-001.111", c9_novo: "5", id_novo: "6" }]);
  j("gruas_lista", [{ linha_planilha: 4, modelo: "550" }]); j("validacao", [{ linha_planilha: 4, gt: "GT-01", modelo: "550" }]);
  j("relacao_abas", [{ aba: "550", linha1: ["x", ...Array(11).fill("")], cabecalho: cab, colunas_compat: [3, 4, 5, 6], lancas: ["36,7m"] }]);
  j("relacao_itens", [it(3, "GRUA", "-"), it(4, "LANÇA", null, { grupo: "LANÇA" }), it(5, "PÉ", "C001.001-001.111", { grupo: "CORRIGIDO", qtd_maquina: 4 })]);
  const txt = execFileSync(process.execPath, [path.join("migracao", "planilhas.mjs"), con, rel, "--data", "2026-12-23", "--banco", banco, "--saida", saida], { cwd: RAIZ }).toString();
  const sql = fs.readFileSync(path.join(saida, "carga.sql"), "utf8");
  assert.match(txt, /MachineCards: 2 linhas na planilha, 1 no banco → 1 novas, 0 mudaram, 0 sumiram/); assert.match(txt, /\+ linha 3: GT-02 · 222 nº 7/);
  assert.match(txt, /linha 9: GT-01 .*\(não será apagada\)/); assert.doesNotMatch(sql, /delete from estoque\.ajustes/);
  assert.match(sql, /'D''ÁGUA'/); assert.match(sql, /'2026-12-23'/); assert.match(txt, /RELAÇÃO \(abas\): .* 0 mudaram/);
  const linhaPe = sql.split("\n").find(l => /relacao_itens/.test(l) && /'PÉ'/.test(l));   // desceu da linha 5 para a 6: leva a quantidade e o grupo
  assert.match(linhaPe, /'550', '6', 'CORRIGIDO', 'PÉ'/); assert.match(linhaPe, /, 4\);$/); assert.match(sql.split("\n").find(l => /'NOVA'/.test(l)), /, null\);$/);
  const semMc = salvar("errado.xlsx", { Outra: [["x"]] });
  assert.throws(() => execFileSync(process.execPath, [path.join("migracao", "planilhas.mjs"), semMc, rel, "--data", "2026-12-23", "--banco", banco, "--saida", saida], { cwd: RAIZ, stdio: "pipe" }), e => /PAREI: não achei a aba de "MachineCards"/.test(e.stderr.toString()));
  assert.ok(!fs.existsSync(path.join(saida, "carga.sql")), "arquivo errado não pode deixar carga pronta");
  fs.rmSync(dir, { recursive: true });
  ok("planilhas.mjs: mostra as mudanças e preserva grupo e quantidade corrigidos no banco");
}

async function tela() {
  const m = criarMock(), consulta = await responder(tabelas(m)), { telasDoUsuario, cadastrosDoUsuario } = await mod("acesso.mjs");
  const servidor = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(q.url.split("?")[0])); try { r.writeHead(200, { "Content-Type": { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" }[path.extname(f)] || "application/octet-stream" }); r.end(fs.readFileSync(f)); } catch { r.writeHead(404); r.end(); } });
  await new Promise(r => servidor.listen(0, r)); const b = await chromium.launch();
  try {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); await ctx.addInitScript(g => localStorage.setItem("ce_auth", JSON.stringify(g)), GUARDADO());
    const page = await ctx.newPage(), erros = [], pedidos = [], google = []; let modo = "normal", solta = null; page.on("pageerror", e => erros.push(e.message));
    await ctx.route("https://unpkg.com/**", r => r.fulfill({ body: "", contentType: "text/javascript" }));
    await ctx.route("https://*.supabase.co/**", async r => {
      const req = r.request(), u = new URL(req.url()), cab = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*" }, manda = o => r.fulfill({ headers: cab, contentType: "application/json", body: JSON.stringify(o) });
      if (req.method() === "OPTIONS") return r.fulfill({ status: 204, headers: cab });
      if (u.pathname === "/auth/v1/token") return manda(TOKEN());
      const p = JSON.parse(req.postData() || "{}");
      if (p.modo === "me") return manda({ ok: true, usuario: "real", papeis: ["admin"], telas: telasDoUsuario(["admin"]), cadastros: cadastrosDoUsuario(["admin"]) });
      if (p.modo !== "consulta_item") return manda({ ok: false, error: "fora do teste" });
      pedidos.push(p);
      if (modo === "falha") return r.fulfill({ status: 503, headers: cab, body: "{}" });
      if (modo === "lenta") await new Promise(s => { solta = s; });
      const c9 = p.codigo9 || (p.codigo_c.replace(/\D/g, "") === "051001640111" ? "146000555" : "");
      if (!c9) return manda({ ok: true, codigo9: "", encontrado: false });
      const ultimo = c9 === "146000231" ? { row: 1901, data: { loc: "1", rua: "A", andar: "2", dataHora: "2026-11-04 09:40:00", usuario: "real", fotoUrl: "https://drive.google.com/file/d/x/view" } } : null;
      manda({ ...consulta(c9, p.id_individual), ultimo: p.id_individual ? ultimo : null, copia: { machinecards: "2026-12-23", relacao: "2026-12-23" }, historico: p.id_individual ? { codigo9: c9, peca: null, onde: [], emTransito: [], historico: [] } : null });
    });
    await rotaGoogle(ctx, (destino, p) => { google.push(p.mode); return destino === "inventario" ? { ok: true, found: false, numinvs: [], chaves: {} } : m.post(p); });
    await page.goto(`http://localhost:${servidor.address().port}/index.html`); await page.waitForFunction(() => window.SB || document.getElementById("cons-manual"));
    await page.evaluate(() => showScreen("consulta")); await page.click("#cons-manual summary");
    const consultar = async (c9, id, c = "") => { await page.fill("#campo1", c9); await page.fill("#campo2", id); await page.fill("#codigo-c-input", c); await page.click("#btn-consultar-consulta"); };
    const val = id => page.inputValue("#" + id), fonte = t => page.waitForFunction(x => document.getElementById("cons-fonte").textContent.includes(x), t);

    google.length = 0; await consultar("146000231", "01103"); await fonte("Planilhas de 23/12/2026");
    assert.strictEqual(await val("correspondencia-exata"), "GT-26"); assert.match(await val("gruas-aplicaveis"), /Aplicações \(M\): GT-26, GT-09/);
    assert.strictEqual(await val("resultado-google"), "LANÇA 1 - PÉ (MC)"); assert.ok(await val("descricao-pt")); assert.strictEqual(await val("ult-rua"), "A");
    assert.match(await page.textContent("#ult-status"), /Linha 1901/); assert.ok(await page.isEnabled("#btn-ult-foto1"));
    assert.deepStrictEqual(pedidos, [{ modo: "consulta_item", codigo9: "146000231", id_individual: "1103" }]); assert.deepStrictEqual(google, []);
    ok("tela: um pedido só ao Supabase, nada ao Google, com a data da cópia");

    await consultar("", "", "051001640111"); await page.waitForFunction(() => document.getElementById("campo1").value === "146000555"); await fonte("Planilhas de");
    assert.strictEqual(await val("resultado-google"), "PEÇA NOVA 640 (MC)"); assert.match(await page.textContent("#ult-status"), /Informe o Código individual/);
    await consultar("", "", "999999999999"); await page.waitForFunction(() => /Código C não encontrado/.test(document.getElementById("ult-status").textContent)); assert.strictEqual(await val("descricao-pt"), "Não encontrado");
    ok("tela: busca pelo Código C");

    modo = "lenta"; await consultar("146000231", "1103"); while (!solta) await new Promise(r => setTimeout(r, 20));
    modo = "normal"; await consultar("958152101", "993"); await fonte("Planilhas de"); assert.strictEqual(await val("correspondencia-exata"), "GT-13");
    solta(); await page.waitForTimeout(300); assert.strictEqual(await val("correspondencia-exata"), "GT-13"); assert.match(await val("gruas-aplicaveis"), /Por ajuste: GT-13 \(inclusão\)/);
    ok("tela: resposta atrasada de outra peça não entra");

    modo = "falha"; google.length = 0; await consultar("146000042", "1201"); await fonte("lido direto das planilhas do Google");
    await page.waitForFunction(() => document.getElementById("correspondencia-exata").value === "GT-26" && /Compatíveis: GT-09/.test(document.getElementById("gruas-aplicaveis").value));
    assert.deepStrictEqual([...google].sort(), ["desc_pt", "exata", "gruas", "i_por_h", "ultimo_inv"]);
    ok("tela: Supabase fora do ar, lê do Google e avisa");
    if (process.env.FOTO) { modo = "normal"; await consultar("146000231", "1103"); await fonte("Planilhas de"); await page.locator("#cons-fonte").scrollIntoViewIfNeeded(); await page.screenshot({ path: process.env.FOTO }); }
    assert.deepStrictEqual(erros, []);
  } finally { await b.close(); servidor.close(); }
}

(async () => { await regra(); planilhas(); await tela(); console.log(`${n} testes OK`); })().catch(e => { console.error(e); process.exit(1); });
