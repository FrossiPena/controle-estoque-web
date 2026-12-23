// Intermediário do Google (supabase/functions/_shared/google.mjs) e script do Inventário, sem rede:
//   node testes/google.test.js
const assert = require("assert");
const fs = require("fs"), path = require("path"), vm = require("vm");
const { pathToFileURL } = require("url");
const RAIZ = path.join(__dirname, "..");
const CHAVE = "chave-de-teste-com-mais-de-32-caracteres";
let n = 0;
const ok = async (nome, fn) => { await fn(); n++; console.log("ok -", nome); };

// Script do Inventário com uma planilha de mentira (só o necessário para gravar, ler e subir foto)
function criarInventario(props = { USUARIOS: "real:x", MESTRE: CHAVE }) {
  const linhas = [];
  const faixa = (r, c, nr = 1, nc = 1) => ({
    getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => (linhas[r - 1 + i] || [])[c - 1 + j] ?? "")),
    getValue: () => (linhas[r - 1] || [])[c - 1] ?? "",
    setValues(v) { v.forEach((l, i) => { linhas[r - 1 + i] = linhas[r - 1 + i] || []; l.forEach((x, j) => { linhas[r - 1 + i][c - 1 + j] = x; }); }); return this; },
    setValue(v) { linhas[r - 1] = linhas[r - 1] || []; linhas[r - 1][c - 1] = v; return this; },
    setNumberFormat() { return this; }, setFontWeight() { return this; }, clearContent() { return this; },
  });
  const sh = { getLastRow: () => linhas.length, getMaxRows: () => 1000, getMaxColumns: () => 14, getLastColumn: () => 14, getName: () => "Movimentacoes", getRange: faixa,
    appendRow: l => linhas.push(l), insertRowsAfter() {}, insertColumnsAfter() {}, setFrozenRows() {}, getDataRange: () => faixa(1, 1, linhas.length, 14) };
  const ctx = {
    ContentService: { createTextOutput: t => ({ setMimeType: () => JSON.parse(t) }), MimeType: { JSON: 1 } },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] ?? null }) },
    SpreadsheetApp: { openById: () => ({ getSheetByName: () => sh, insertSheet: () => sh }), flush() {} },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {} }) },
    DriveApp: { getFolderById: () => ({ getFilesByName: () => ({ hasNext: () => false }), createFile: () => ({ setSharing() {}, getId: () => "foto1" }) }), Access: {}, Permission: {} },
    Utilities: { formatDate: () => "2026-12-22 16:00:00", base64Decode: () => [], newBlob: () => ({}) },
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(RAIZ, "apps-script", "inventario.gs"), "utf8"), ctx);
  return { linhas, props, get: p => ctx.doGet({ parameter: p }), post: p => ctx.doPost({ postData: { contents: JSON.stringify(p) } }) };
}

(async () => {
  const G = await import(pathToFileURL(path.join(RAIZ, "supabase", "functions", "_shared", "google.mjs")).href);
  const resposta = (corpo, status = 200) => ({ status, text: async () => (typeof corpo === "string" ? corpo : JSON.stringify(corpo)) });
  const base = { destino: "inventario", modo: "log_mov", grava: true, dados: {}, usuario: "maria", chave: CHAVE };
  const chamar = async (x, buscar) => JSON.parse(await G.repassar({ ...base, ...x, buscar }));

  await ok("todo modo que o app usa está liberado, e nenhum outro", async () => {
    const app = fs.readFileSync(path.join(RAIZ, "app.js"), "utf8");
    const usados = new Set([...app.matchAll(/ENDPOINT_(CONSULTA|REGISTRO)\}\?mode=([a-z_]+)/g)].map(m => (m[1] === "CONSULTA" ? "consolidado" : "inventario") + "." + m[2]));
    ["consolidado.gravar_ajuste", "inventario.upload_foto"].forEach(x => { assert.ok(app.includes(`mode: "${x.split(".")[1]}"`)); usados.add(x); });
    const liberados = Object.entries(G.DESTINOS).flatMap(([d, v]) => [...v.ler, ...Object.keys(v.gravar)].map(m => d + "." + m));
    assert.deepStrictEqual([...usados].sort(), liberados.sort());
    for (const p of [{}, { destino: "outro", mode: "log_mov" }, { destino: "__proto__", mode: "x" }, { destino: "inventario", mode: "toString" },
      { destino: "inventario", mode: "gravar_ajuste" }, { destino: "inventario", mode: "diag_drive" }]) assert.ok(G.lerPedido(p).erro, JSON.stringify(p));
  });

  await ok("todo modo que grava nos scripts passa pela conferência de grupo", async () => {
    for (const [d, arq] of [["inventario", "inventario.gs"], ["consolidado", "consolidado.gs"]]) {
      const gs = fs.readFileSync(path.join(RAIZ, "apps-script", arq), "utf8");
      const gravam = JSON.parse(/const MODOS_GRAVACAO = (\[[^\]]*\])/.exec(gs)[1]).concat(d === "inventario" ? ["upload_foto"] : []);
      assert.deepStrictEqual(Object.keys(G.DESTINOS[d].gravar).sort(), gravam.sort());
      assert.ok(gs.includes(`MESTRE_MIN = ${G.MESTRE_MIN};`));
    }
  });

  await ok("grupos: ativo grava o inventário; logística só o ajuste da conferência; os outros e sem grupo, nada", async () => {
    const tudo = Object.entries(G.DESTINOS).flatMap(([d, v]) => Object.keys(v.gravar).map(m => [d, m]));
    const quem = papeis => tudo.filter(([d, m]) => G.podeGravar(papeis, d, m)).map(x => x[1]).sort();
    const todos = tudo.map(x => x[1]).sort();
    assert.deepStrictEqual(quem(["admin"]), todos);
    assert.deepStrictEqual(quem(["ativo"]), todos);
    assert.deepStrictEqual(quem(["logistica"]), ["gravar_ajuste"]);
    for (const p of [["comercial"], ["engenharia"], ["consulta"], []]) assert.deepStrictEqual(quem(p), [], p.join());
  });

  await ok("só conta do domínio do app vale: real@outro.com não é o real, em nenhuma função", async () => {
    const A = await import(pathToFileURL(path.join(RAIZ, "supabase", "functions", "_shared", "acesso.mjs")).href);
    assert.strictEqual(A.usuarioDoEmail("Real@estoque.realguindastes.com"), "real");
    for (const e of ["real@outro.com", "real@estoque.realguindastes.com.br", "real@x@estoque.realguindastes.com", "@estoque.realguindastes.com", "real", "", null]) assert.strictEqual(A.usuarioDoEmail(e), "", String(e));
    assert.ok(fs.readFileSync(path.join(RAIZ, "app.js"), "utf8").includes(`SUPABASE_EMAIL_DOMINIO = "${A.DOMINIO_LOGIN}"`));
    const funcoes = fs.readdirSync(path.join(RAIZ, "supabase", "functions")).filter(f => f !== "_shared");
    for (const f of funcoes) {
      const ts = fs.readFileSync(path.join(RAIZ, "supabase", "functions", f, "index.ts"), "utf8");
      assert.ok(ts.includes("usuarioDoEmail(") && !/split\("@"\)/.test(ts), f);
    }
  });

  await ok("repassa por POST, com a chave no corpo e o nome conferido (o que o app mandar com esses nomes não vale)", async () => {
    let visto = null;
    const r = await chamar({ dados: { destino: "inventario", mode: "clear_lin", campo1: "1", usuario: "chefe", mestre: "falsa", user: "a", pass: "b" } },
      async (url, opt) => { visto = { url, ...opt, corpo: JSON.parse(opt.body) }; return resposta({ ok: true, row: 9 }); });
    assert.deepStrictEqual(r, { ok: true, row: 9 });
    assert.strictEqual(visto.method, "POST"); assert.ok(!visto.url.includes("?") && !visto.url.includes(CHAVE));
    assert.deepStrictEqual(visto.corpo, { mode: "log_mov", campo1: "1", usuario: "maria", mestre: CHAVE });
  });

  await ok("falhas: não repete, não mostra a chave, não desloga e avisa quando pode ter gravado", async () => {
    let vezes = 0; const conta = f => async (...a) => { vezes++; return f(...a); };
    const casos = [
      [conta(async () => { throw new Error("rede " + CHAVE); }), true, /não respondeu \(Inventário\).*antes de repetir/],
      [conta(async () => resposta("<html>erro do Google</html>", 500)), true, /fora do padrão \(Inventário, HTTP 500\).*antes de repetir/],
      [conta(async () => resposta({ ok: false, auth: false, error: "acesso negado" })), undefined, /recusou a chave mestre/],
    ];
    for (const [f, incerto, re] of casos) {
      vezes = 0; const r = await chamar({}, f);
      assert.strictEqual(vezes, 1); assert.strictEqual(r.ok, false); assert.strictEqual(r.auth, undefined); assert.strictEqual(r.incerto, incerto);
      assert.match(r.error, re); assert.ok(!JSON.stringify(r).includes(CHAVE));
    }
    const leitura = await chamar({ modo: "get_lin", grava: false }, async () => { throw new Error("x"); });
    assert.ok(!leitura.incerto && !/repetir/.test(leitura.error));
    vezes = 0; const sem = await chamar({ chave: "curta" }, conta(async () => resposta({ ok: true })));
    assert.strictEqual(vezes, 0); assert.match(sem.error, /MESTRE_GOOGLE/); assert.ok(!sem.incerto);
  });

  await ok("script do Inventário pelo intermediário: grava o nome da pessoa, foto e recusas", async () => {
    const inv = criarInventario();
    const pelo = usuario => async (url, opt) => resposta(inv.post(JSON.parse(opt.body)));
    const r = await chamar({ usuario: "maria", dados: { campo1: "146000231", campo2: "1103", loc: "2", numInv: "7", obs: "a+b & ção" } }, pelo());
    assert.ok(r.ok && r.appended, JSON.stringify(r));
    const l = inv.linhas[r.row - 1];
    assert.deepStrictEqual([l[0], l[7], l[12], l[13]].map(String), ["146000231", "7", "a+b & ção", "maria"]);
    const f = await chamar({ modo: "upload_foto", dados: { row: r.row, slot: 2, mime: "image/jpeg", base64: "AAAA" } }, pelo());
    assert.ok(f.ok && f.slot === 2, JSON.stringify(f)); assert.match(inv.linhas[r.row - 1][9], /drive\.google\.com/);
    for (const modo of ["log_mov", "upload_foto", "clear_lin"]) assert.ok((await chamar({ modo, usuario: "consulta" }, pelo())).semPermissao, modo);
    assert.strictEqual(inv.post({ mode: "ultimo_numinv", mestre: "errada", usuario: "maria" }).auth, false);
    // troca do login: o app antigo continua até a lista ser apagada
    assert.ok(inv.get({ mode: "login", user: "real", pass: "x" }).ok);
    assert.ok(inv.post({ mode: "upload_foto", user: "real", pass: "x", row: r.row, slot: 1, base64: "AAAA" }).ok);
    inv.props.USUARIOS = null;
    assert.strictEqual(inv.get({ mode: "login", user: "real", pass: "x" }).auth, false);
    assert.strictEqual(inv.post({ mode: "upload_foto", user: "real", pass: "x", row: 2, base64: "A" }).auth, false);
    assert.deepStrictEqual(await G.conferirScripts(CHAVE, async (url, opt) => resposta(inv.post(JSON.parse(opt.body)))),
      { inventario: { aceito: true, versao: "v5.11-inv" }, consolidado: { aceito: true, versao: "v5.11-inv" } });
  });

  console.log(`\n${n} testes OK`);
})().catch(e => { console.error(e); process.exit(1); });
