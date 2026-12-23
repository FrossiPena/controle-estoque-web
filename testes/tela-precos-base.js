// Abre o app no navegador com Supabase simulado e UM projeto pronto, para testar as telas de preço e TPU.
// precos(modo, p, usuario) responde pela função "precos" (cada teste traz a sua; aqui não há nenhum valor de verdade).
const http = require("http"), fs = require("fs"), path = require("path");
const { pathToFileURL } = require("url");
const { chromium } = require("playwright");
const { rotaGoogle, GUARDADO, TOKEN } = require("./google-simulado");
const RAIZ = path.join(__dirname, "..");
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };

module.exports = async function abrirApp({ precos, usuario = "ana.teste", papeis = ["comercial"], maquinas, etapa = "elaboracao", largura = 1366, trava = () => "", prj = {} }) {
  const sh = n => import(pathToFileURL(path.join(RAIZ, "supabase", "functions", "_shared", n)).href);
  const { telasDoUsuario, cadastrosDoUsuario } = await sh("acesso.mjs"), K = await sh("kanban.mjs");
  const servidor = http.createServer((req, res) => {
    const arq = path.join(RAIZ, decodeURIComponent(new URL(req.url, "http://x").pathname));
    if (!arq.startsWith(RAIZ) || !fs.existsSync(arq) || fs.statSync(arq).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "Content-Type": TIPOS[path.extname(arq)] || "application/octet-stream" }); fs.createReadStream(arq).pipe(res);
  });
  const S = { usuario, papeis, chamadas: [], pr: { id: 10, obra_id: 1, proposta_numero: 1, etapa, status: "configurado", criado_por: "ana.teste" } };
  const me = () => ({ usuario: S.usuario, papeis: S.papeis, telas: telasDoUsuario(S.papeis), cadastros: cadastrosDoUsuario(S.papeis) });
  const obra = { id: 1, nome: "Obra Sul", cliente: "Construtora X" }, com = () => S.papeis.some(x => ["comercial", "admin"].includes(x));
  const PRJ = {
    me, notificacoes_listar: () => ({ notificacoes: [], naoLidas: 0 }),
    projetos_listar: () => ({ etapas: K.ETAPAS, colunasEng: K.COLUNAS_ENG, projetos: [{ ...S.pr, obra: obra.nome, cliente: obra.cliente, irmaos: [], alertas: [], colunaEng: K.colunaEngenharia(S.pr), acoes: K.acoesDoCartao(S.pr, S.papeis) }], obras: [], podePedir: com(), podeEditar: S.papeis.includes("engenharia") }),
    projeto_abrir: () => ({ crm: null, condicoes: prj.condicoes?.() ?? null, projeto: S.pr, obra, historico: [], podeEditar: false, podeAnotar: false, podeRevisar: false, etapas: K.ETAPAS, acoes: K.acoesDoCartao(S.pr, S.papeis),
      revisoes: [{ id: 2, numero: 1, status: "confirmada", confirmado_por: "eng", confirmado_em: new Date().toISOString(), criado_em: new Date().toISOString(), cenarios: [{ id: 2, numero: 1, nome: "Cenário 1", maquinas }] }] }),
    cartao_mover: p => {
      const t = ["aprovacao", "aprovar"].includes(p.acao) ? trava() : ""; if (t) return { ok: false, error: "a proposta não segue por causa do preço. " + t };
      const r = K.aplicarAcao(S.pr, p.acao, p.texto || "", S.papeis, p.campos || {}, "2026-12-22"); if (!r.mudancas) return { ok: false, error: r.erro }; Object.assign(S.pr, r.mudancas); return { id: 10 };
    },
    ...prj,
  };
  await new Promise(r => servidor.listen(0, r));
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: largura, height: 844 }, acceptDownloads: true });
  await ctx.addInitScript(g => { if (!localStorage.getItem("ce_auth")) localStorage.setItem("ce_auth", JSON.stringify(g)); }, GUARDADO(usuario));
  await ctx.route("https://unpkg.com/**", r => r.fulfill({ body: "", contentType: "text/javascript" }));
  await ctx.route("https://*.supabase.co/**", async r => {
    const req = r.request(), u = new URL(req.url()), cab = { "Access-Control-Allow-Origin": "*" };
    const manda = o => r.fulfill({ headers: cab, contentType: "application/json", body: JSON.stringify(o) });
    if (req.method() === "OPTIONS") return r.fulfill({ status: 204, headers: { ...cab, "Access-Control-Allow-Headers": "*" } });
    if (u.pathname === "/auth/v1/token") return manda(TOKEN());
    if (u.pathname.startsWith("/storage/")) { S.subiu = (req.postDataBuffer() || Buffer.alloc(0)).length; return r.fulfill({ headers: cab, body: "{}" }); }
    const f = u.pathname.split("/").pop(), p = JSON.parse(req.postData() || "{}"); S.chamadas.push(`${f}.${p.modo}`);
    let o; if (f === "precos") o = await precos(p.modo, p, S.usuario); else o = f === "projetos" ? PRJ[p.modo]?.(p) : p.modo === "me" ? me() : null;
    manda(!o ? { ok: false, error: "modo " + p.modo } : o.ok === false ? o : { ok: true, ...o });
  });
  await rotaGoogle(ctx);
  const page = await ctx.newPage(), erros = []; page.on("pageerror", e => erros.push(e.message)); page.on("dialog", d => d.type() === "prompt" ? d.accept(S.resposta || "") : S.confirma === false ? d.dismiss() : d.accept());
  await page.goto(`http://localhost:${servidor.address().port}/index.html`);
  const projetos = async () => { await page.evaluate(() => showScreen("projetos")); await page.waitForSelector(".kb-card", { state: "attached" }); };
  return { page, S, erros, projetos, async abrirProjeto() { await projetos(); await page.evaluate(() => abrirProjeto(10)); await page.waitForSelector("#pj-detalhe:not([hidden]) .pj-maq"); }, async fechar() { await b.close(); servidor.close(); } };
};
