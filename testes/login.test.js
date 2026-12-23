// Login único (v7.9.0) no navegador, com Supabase e Google simulados:  node testes/login.test.js
const assert = require("assert");
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const { rotaGoogle } = require("./google-simulado");
const RAIZ = path.join(__dirname, "..");
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };
const servidor = http.createServer((req, res) => {
  const arq = path.join(RAIZ, decodeURIComponent(new URL(req.url, "http://x").pathname));
  if (!arq.startsWith(RAIZ) || !fs.existsSync(arq) || fs.statSync(arq).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "Content-Type": TIPOS[path.extname(arq)] || "application/octet-stream" });
  fs.createReadStream(arq).pipe(res);
});
const SENHA = "senha-de-teste", CAB = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*" };

(async () => {
  await new Promise(r => servidor.listen(0, r));
  const url = `http://localhost:${servidor.address().port}/index.html`;
  const b = await chromium.launch();
  // Auth de mentira: cada refresh token vale uma vez, como no Supabase
  const S = { n: 0, validos: new Set(), usados: [], tokens: [], saidas: 0, fora: false, erro: null, negar: 0, google: [], resposta: null, urls: [] };
  const abrir = async (guardado) => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
    if (guardado) await ctx.addInitScript(g => { if (!localStorage.getItem("ce_auth")) localStorage.setItem("ce_auth", JSON.stringify(g)); }, guardado);
    ctx.on("request", r => S.urls.push(r.url()));
    await ctx.route("https://unpkg.com/**", r => r.fulfill({ body: "", contentType: "text/javascript" }));
    await ctx.route("https://*.supabase.co/**", r => {
      const req = r.request(), u = new URL(req.url()), manda = (o, status = 200) => r.fulfill({ status, headers: CAB, contentType: "application/json", body: JSON.stringify(o) });
      if (req.method() === "OPTIONS") return r.fulfill({ status: 204, headers: CAB });
      if (S.fora) return r.abort();
      if (u.pathname === "/auth/v1/logout") { S.saidas++; return r.fulfill({ status: 204, headers: CAB }); }
      if (u.pathname === "/auth/v1/token") {
        const c = JSON.parse(req.postData()), tipo = u.searchParams.get("grant_type");
        if (S.erro) return manda(S.erro[1], S.erro[0]);
        if (tipo === "password" && c.password !== SENHA) return manda({ error_code: "invalid_credentials", msg: "Invalid login credentials" }, 400);
        if (tipo === "refresh_token") { S.usados.push(c.refresh_token); if (!S.validos.delete(c.refresh_token)) return manda({ error_code: "refresh_token_not_found", msg: "Invalid Refresh Token" }, 400); }
        S.n++; S.validos.add("r" + S.n); S.tokens.push([tipo, c.email]);
        return manda({ access_token: "tok" + S.n, refresh_token: "r" + S.n, expires_in: 3600 });
      }
      if (u.pathname === "/functions/v1/romaneio" && JSON.parse(req.postData()).modo === "me") return manda({ ok: true, usuario: "maria", papeis: ["ativo"], telas: { consulta: "editar", cadastro: "editar", equipamento: "editar" }, cadastros: {} });
      return manda({ ok: !u.pathname.endsWith("/romaneio"), error: "fora do teste" });
    });
    const diretos = await rotaGoogle(ctx, (destino, p, req) => {
      S.google.push({ destino, ...p, token: req.headers().authorization });
      if (S.negar > 0) { S.negar--; return { ok: false, auth: false }; }
      if (p.mode === "log_mov" && S.resposta) return S.resposta;
      return p.mode === "log_mov" ? { ok: true, appended: true, row: 90, sheet: "Mov", dataHora: "x" } : { ok: true, gruas: [], numInv: "5", mapa: {} };
    });
    const page = await ctx.newPage(), erros = [];
    page.on("pageerror", e => erros.push(e.message)); page.on("dialog", d => d.dismiss());
    await page.goto(url);
    return { ctx, page, erros, diretos, guardado: () => page.evaluate(() => localStorage.getItem("ce_auth")) };
  };
  const entrar = async (page, user, pass) => { await page.fill("#login-user", user); await page.fill("#login-pass", pass); await page.click("#btn-entrar"); };
  const registrar = async page => {
    await page.evaluate(() => { showScreen("cadastro"); document.getElementById("status-msg").innerText = ""; });
    await page.uncheck("#gps-check"); await page.fill("#campo1_cad", "146000231"); await page.fill("#campo2_cad", "1103");
    await page.click("#btn-registrar");
    await page.waitForFunction(() => /Registrado|Não registrado|Sem confirmação|Falha/.test(document.getElementById("status-msg").innerText));
    return page.textContent("#status-msg");
  };
  try {
    // A) aparelho com o login antigo: a senha guardada é apagada e a pessoa entra de novo
    let a = await abrir({ user: "maria", pass: "senha-antiga" }), page = a.page;
    assert.ok(await page.isVisible("#login-screen"));
    assert.match(await page.textContent("#login-msg"), /O login mudou/);
    assert.strictEqual(await a.guardado(), null);
    if (process.env.FOTO) await page.screenshot({ path: process.env.FOTO });
    console.log("ok - login antigo: apaga a senha do aparelho e pede para entrar");

    // B) senha errada, conta bloqueada, sem internet; depois entra
    await entrar(page, "Maria", "errada"); await page.waitForFunction(() => /inválidos/.test(document.getElementById("login-msg").innerText));
    S.erro = [400, { error_code: "user_banned", msg: "User is banned" }];
    await entrar(page, "Maria", SENHA); await page.waitForFunction(() => /bloqueada/.test(document.getElementById("login-msg").innerText));
    S.erro = null; S.fora = true;
    await entrar(page, "Maria", SENHA); await page.waitForFunction(() => /Não consegui falar/.test(document.getElementById("login-msg").innerText));
    S.fora = false;
    await entrar(page, "Maria", SENHA); await page.waitForSelector("#login-screen", { state: "hidden" });
    assert.deepStrictEqual(S.tokens, [["password", "maria@estoque.realguindastes.com"]]);
    assert.deepStrictEqual(JSON.parse(await a.guardado()), { user: "maria", refresh: "r1" });
    assert.strictEqual(await page.inputValue("#login-pass"), "");
    await page.waitForFunction(() => document.getElementById("user-perfil").textContent === "Controle de ativo");
    console.log("ok - entra só pelo Supabase; no aparelho fica a sessão, não a senha");

    // C) registro pelo intermediário, com o token
    assert.match(await registrar(page), /Registrado com sucesso/);
    let g = S.google.find(x => x.mode === "log_mov");
    assert.deepStrictEqual([g.destino, g.campo1, g.token, g.user, g.pass, g.t], ["inventario", "146000231", "Bearer tok1", undefined, undefined, undefined]);
    console.log("ok - registro vai ao intermediário com o login, sem usuário e senha");

    // D) mensagens: recusa certa × sem confirmação; nunca repete sozinho
    const tentar = async r => { S.resposta = r; S.google.length = 0; const t = await registrar(page); assert.strictEqual(S.google.filter(x => x.mode === "log_mov").length, 1); return t; };
    assert.match(await tentar({ ok: false, google: true, semPermissao: true, error: "o seu grupo não pode gravar aqui" }), /Não registrado: o seu grupo não pode gravar aqui/);
    assert.match(await tentar({ ok: false, google: true, incerto: true, error: "o Google não respondeu" }), /Sem confirmação do servidor.*antes de registrar de novo/);
    assert.match(await tentar({ __cru: "<html>504</html>", status: 504 }), /Sem confirmação do servidor/);
    assert.match(await tentar({ __cru: "queda" }), /Sem confirmação do servidor/);
    S.resposta = null;
    console.log("ok - diz quando nada foi gravado e quando é preciso conferir antes de repetir");

    // E) token recusado: renova uma vez e reenvia; sessão continua
    S.google.length = 0; S.negar = 1;
    assert.match(await registrar(page), /Registrado com sucesso/);
    const envios = S.google.filter(x => x.mode === "log_mov").map(x => x.token);
    assert.ok(envios.length >= 1 && envios.at(-1) !== "Bearer tok1", envios.join());
    assert.strictEqual(JSON.parse(await a.guardado()).refresh, "r" + S.n);
    console.log("ok - login vencido: renova, guarda o código novo e reenvia");

    // F) recarregar: entra sozinho com a sessão guardada; duas abas renovando ao mesmo tempo não se derrubam
    await page.reload(); await page.waitForFunction(() => document.getElementById("user-perfil").textContent === "Controle de ativo");
    assert.ok(await page.isHidden("#login-screen"));
    const aba2 = await a.ctx.newPage(); await aba2.goto(url); await aba2.waitForFunction(() => document.getElementById("user-perfil").textContent === "Controle de ativo");
    S.usados.length = 0;
    await Promise.all([page, aba2].map(p => p.evaluate(() => { SB.token = ""; return Promise.all([sbEntrar(), sbEntrar()]); })));
    assert.strictEqual(new Set(S.usados).size, 2); assert.strictEqual(S.usados.length, 2);
    assert.ok(await page.isHidden("#login-screen") && await aba2.isHidden("#login-screen"));
    console.log("ok - recarregar mantém o login; duas abas não se atropelam");

    // G) Supabase fora do ar: ninguém é deslogado, e a tela diz que não registrou
    S.fora = true; await page.evaluate(() => { SB.token = ""; });
    assert.match(await registrar(page), /Não registrado: sem conexão com o login/);
    assert.ok(await page.isHidden("#login-screen")); assert.ok(JSON.parse(await a.guardado()).refresh);
    assert.strictEqual(await page.getAttribute("#net-status", "data-estado"), "erro");
    S.fora = false; assert.match(await registrar(page), /Registrado com sucesso/);
    console.log("ok - Supabase fora do ar não desloga; volta a registrar quando ele volta");

    // H) sessão encerrada no servidor (conta apagada, por exemplo): volta para o login
    S.validos.clear(); await page.evaluate(() => { SB.token = ""; return apiGet(ENDPOINT_CONSULTA + "?mode=gruas_lista").catch(() => {}); });
    await page.waitForSelector("#login-screen", { state: "visible" });
    assert.match(await page.textContent("#login-msg"), /Sua sessão terminou/); assert.strictEqual(await a.guardado(), null);
    console.log("ok - sessão encerrada no servidor volta para o login");

    // I) sair encerra a sessão no servidor e apaga do aparelho
    await entrar(page, "maria", SENHA); await page.waitForSelector("#login-screen", { state: "hidden" });
    await page.evaluate(() => sair()); await page.waitForTimeout(200);
    assert.strictEqual(S.saidas, 1); assert.strictEqual(await a.guardado(), null);
    console.log("ok - sair encerra a sessão");

    assert.ok(!S.urls.some(u => u.includes(SENHA) || /[?&](user|pass)=/.test(u)), "usuário ou senha em endereço");
    assert.deepStrictEqual(a.diretos, [], "o app não fala direto com o Google");
    assert.deepStrictEqual(a.erros, [], "erros de JavaScript na página");
    console.log("\nlogin OK");
  } finally { await b.close(); servidor.close(); }
})().catch(e => { console.error(e); process.exit(1); });
