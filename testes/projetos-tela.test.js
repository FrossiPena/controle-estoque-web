// Teste dos grupos de acesso e da tela Projetos (Comercial → Engenharia), no navegador:
//   node testes/projetos-tela.test.js
// Supabase simulado: funções "romaneio" (me, cadastros, estoque) e "projetos" em memória; o configurador usa o
// _shared/grua.mjs de verdade. Confere: menu por grupo; Comercial cadastra obra com o pedido marcado → aviso no sino
// da Engenharia; Engenharia começa R1, monta a máquina por cima (encaixe, altura 20,85 m, lista), anota o projeto,
// salva e confirma; Comercial recebe o aviso e vê só leitura; nova revisão copia a anterior.
const assert = require("assert");
const http = require("http"), fs = require("fs"), path = require("path");
const { pathToFileURL } = require("url");
const { chromium } = require("playwright");
const { rotaGoogle, GUARDADO, TOKEN } = require("./google-simulado");

const RAIZ = path.join(__dirname, "..");
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };
const servidor = http.createServer((req, res) => {
  const arq = path.join(RAIZ, decodeURIComponent(new URL(req.url, "http://x").pathname));
  if (!arq.startsWith(RAIZ) || !fs.existsSync(arq) || fs.statSync(arq).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "Content-Type": TIPOS[path.extname(arq)] || "application/octet-stream" });
  fs.createReadStream(arq).pipe(res);
});
const sh = n => pathToFileURL(path.join(RAIZ, "supabase", "functions", "_shared", n)).href;

(async () => {
  const { telasDoUsuario, cadastrosDoUsuario } = await import(sh("acesso.mjs"));
  const G = await import(sh("grua.mjs"));
  const K = await import("../supabase/functions/_shared/kanban.mjs");

  // ---------- Dados inventados (medidas do exemplo do CAD-Planer: 4,30 + 12,41 + 4,14) ----------
  const M = "280 EC-H 12 Litronic";
  const pecas = [
    { codigo: "C028047337111", codigo_exibicao: "C028.047-337.111", descricao: "TORRE BASE 256HC", snu: ["185HC", "21HC290", "256HC"], sno: ["256HC", "185HC"], heff_m: 12.41, torre_tipo: "256HC", torre_subclasse: "base" },
    { codigo: "C028047332111", codigo_exibicao: "C028.047-332.111", descricao: "TORRE 256HC 4,14", snu: ["256HC"], sno: ["256HC", "185HC"], heff_m: 4.14, torre_tipo: "256HC", torre_subclasse: "torre" },
    { codigo: "C028092321111", codigo_exibicao: "C028.092-321.111", descricao: "GAIOLA TELESCOPAGEM 256HC", sno: ["185HC", "256HC"], snu: [], torre_subclasse: "gaiola" },
    { codigo: "C053060335000", codigo_exibicao: "C053.060-335.000", descricao: "ADAPTADOR 24HC1000/24HC630", snu: ["24HC630"], sno: ["24HC1000"], heff_m: 5.8, torre_subclasse: "adaptador" },
  ];
  const porCod = Object.fromEntries(pecas.map(p => [p.codigo, p]));
  // Como a função projetos v1.1 devolve: base com duas versões (estacionária / sobre trilho) em "variantes"
  const snoB = ["185HC", "21HC290", "256HC"];
  const bases = [{ nome: "CARRO INFERIOR 256HC", rotulo: "Carro inferior 256HC 6 × 6 m", tipo: "carro_inferior", movel: null, heff_m: null, sno: snoB, variantes: [
    { variante: "estacionária", tipo: "carro_inferior", movel: false, heff_m: 4.3, sno: snoB },
    { variante: "sobre trilho", tipo: "carro_inferior", movel: true, heff_m: 4.95, sno: snoB }] },
    { nome: "CARRO INFERIOR 630", rotulo: "Carro inferior 630 EC-H 10 × 10 m", torre_base: "obrigatoria", tipo: "carro_inferior", movel: false, heff_m: 7.3, sno: ["630ECH"], variantes: [] }];
  const DES = await import(sh("desenho.mjs")), GRAF = await import(sh("grafico_carga.mjs"));
  const { svgDaPeca } = await import(pathToFileURL(path.join(RAIZ, "migracao", "desenhos_2d.mjs")).href);
  const curva = { lk_index: 1, lm: 1, cabos: "2", lanca_m: 75, raio_max_m: 75, raio_min_m: 2.6, raio_carga_max_m: 20, carga_max_kg: 12000, carga_ponta_kg: 2500, pontos: [[0, 12000], [20, 12000], [40, 6000], [75, 2500]] };
  const QUADROS = [{ id: 4, classe: "256HC", torres: ["256HC"], pecas: [{ nome: "Banda A", codigo_c: "C051.001-374.111", qtd: 2 }, { nome: "Banda B (fechamento)", codigo_c: "C051.001-374.121", qtd: 1 }, { nome: "Reforço de ancoragem", codigo_c: "C028.006-378.100", qtd: 4, opcional: true }] }];
  const baseDe = config => G.escolherVariante((bases.find(b => b.nome === config.base)?.variantes || []).map(v => ({ nome: config.base, rotulo: "Carro inferior 256HC 6 × 6 m", ...v })), config.base_variante);
  const relacaoItens = [{ codigo: "CLANCA", descricao: "LANÇA 1", grupo: "LANÇA", qtd: { "75m": 2 } }];
  const HOJE = new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
  const D = n => new Date(Date.parse(HOJE) + n * 864e5).toISOString().slice(0, 10);
  const S = { contatos: [], ativs: [], avisoDias: null, papeis: ["comercial"], usuario: "ana", clientes: [{ id: 7, tipo: "empresa", nome: "Construtora X", cnpj: "11222333000181", ativo: true }],
              projetos: [], revs: [], cens: [], maqs: [], notifs: [], lidas: new Set(), chamadas: [], seq: 100 };
  const novoId = () => ++S.seq;
  // Limite da planilha do usuário para 280 EC-H 12 no carro 256HC com torre base de 12,4 m: 9 torres de 4,14 m, 8 acima do quadro
  const limites = [{ base: "CARRO INFERIOR 256HC", torres_base: ["C028047337111"], torre_tipo: "256HC", multiplo_m: 4.14, max_torres: 9, torres_acima_quadro: 8 }];
  const AUTO = { aba: "71 k Automontável", lancas: ["45m", "31m"], torres_aceitas: [], automontavel: true };
  const calcular = pedido => {
    if (pedido.modelo === AUTO.aba) { const ma = G.montarAutomontavel(pedido, { ...AUTO, extra: G.faltaGt(pedido, ["GT-02"]) }); Object.assign(ma.resumo, { gt_obra: pedido.gt_obra || null, gt_motivo: pedido.gt_motivo || null }); return { pilha: [], ...ma, pecas: [], avisos: ["Grua automontável: a lista de peças dela não está cadastrada."] }; }
    const ev = baseDe(pedido);
    const mc = G.montarComLimite(pedido, { pecas: porCod, base: ev.base, baseFalta: ev.falta }, limites), { config, pilha, erros } = mc;
    const v = G.validarPilha(pilha, { torresAceitas: ["21HC290", "256HC"], telescopagem: !!config.telescopagem, gaiola: config.gaiola ? porCod[config.gaiola] : null, ancorada: !!config.ancorada, semTorreBase: !!config.sem_torre_base });
    v.erros.unshift(...erros); v.informe.push(...G.faltaQuadro(config), ...G.faltaTrilho(config, ev.base)); if (config.modelo) v.informe.push(...G.faltaGt(config, ["GT-09", "GT-13"]));
    if (!config.modelo) v.informe.unshift("escolha o modelo da grua");
    if (config.lanca_m == null) v.informe.unshift("escolha a lança");
    v.valida = !v.erros.length && !v.informe.length;
    const resumo = { ...G.resumoMaquina(config, v, ev.base, 2.07, mc.limite), gt_obra: config.gt_obra || null, gt_motivo: config.gt_motivo || null };
    const lista = G.listaPecas(config, { relacaoItens: config.modelo ? relacaoItens : [], regras: [], pecas: porCod, pilha });
    return { pilha, validacao: v, resumo, pecas: lista.itens, avisos: [...G.avisosLimite(mc), ...G.lembretesAncoragem(config), ...lista.avisos] };
  };
  const obraDe = id => { const o = S.clientes.find(c => c.id === id); const c = S.clientes.find(x => x.id === o.pai_id); return { ...o, cliente: c?.nome }; };
  const notificar = (grupo, titulo, projeto_id) => S.notifs.unshift({ id: novoId(), grupo, tipo: "x", titulo, texto: "", projeto_id, criado_em: new Date().toISOString() });

  const ROM = {
    me: () => ({ usuario: S.usuario, papeis: S.papeis, telas: telasDoUsuario(S.papeis), cadastros: cadastrosDoUsuario(S.papeis) }),
    opcoes: () => ({ modelos: [], gts: [], bases: [], torres: [], lastros: [], frota: [], clientes: S.clientes, transportadoras: [], motoristas: [], placas: [] }),
    cad_listar: () => ({ colunas: ["id", "tipo", "nome", "pai_id", "cnpj", "cidade", "uf", "cno", "cno_numero", "endereco_envio", "inscricao_estadual", "nota_remessa", "obs", "ativo"], linhas: S.clientes, total: S.clientes.length, podeEditar: S.papeis.includes("comercial") }),
    cad_salvar: (p) => { const e = S.clientes.find(x => x.id === Number(p.dados.id)); if (e) { Object.assign(e, p.dados, { id: e.id, pai_id: p.dados.pai_id ? Number(p.dados.pai_id) : null }); return { linha: e }; } const l = { id: novoId(), ...p.dados, pai_id: p.dados.pai_id ? Number(p.dados.pai_id) : null }; S.clientes.push(l); return { linha: l }; },
    estoque_codigos: () => ({ semSaldo: true, status: {} }),
  };
  const PRJ = {
    pedido_criar: (p) => {
      const pr = { id: novoId(), obra_id: Number(p.obra_id), status: p.pedir === false ? "dados_iniciais" : "solicitado",
        etapa: p.pedir === false ? "dados_iniciais" : "aguardando_engenharia", proposta_numero: 1, pedido_obs: p.obs, criado_por: S.usuario, criado_em: new Date().toISOString() };
      S.projetos.push(pr); if (p.pedir !== false) notificar("engenharia", `Dimensionar: ${obraDe(pr.obra_id).nome}`, pr.id); return { projeto: pr };
    },
    projetos_listar: () => ({ hoje: HOJE, etapas: K.ETAPAS, colunasEng: K.COLUNAS_ENG, projetos: S.projetos.map(p => ({ ...p, irmaos: [],
      emEspera: K.emEspera(p, HOJE), alertas: K.alertasDoCartao(p, HOJE), obra: obraDe(p.obra_id).nome, cliente: obraDe(p.obra_id).cliente,
      origem_numero: S.projetos.find(x => x.id === p.origem_id)?.proposta_numero, colunaEng: K.colunaEngenharia(p), acoes: K.acoesDoCartao(p, S.papeis),
      revisoes: S.revs.filter(r => r.projeto_id === p.id).length, maquinas: 0 })),
      obras: S.clientes.filter(o => o.tipo === "obra" && !S.projetos.some(p => p.obra_id === o.id)), podeEditar: S.papeis.some(x => ["engenharia", "admin"].includes(x)), podePedir: S.papeis.some(x => ["comercial", "admin"].includes(x)) }),
    // Mesmas regras da função (kanban.mjs); fork e retorno copiam a última revisão
    cartao_mover: (p) => {
      const pr = S.projetos.find(x => x.id === p.id), r = K.aplicarAcao(pr, p.acao, p.texto, S.papeis, p.campos, HOJE);
      if (r.erro) return { ok: false, error: r.erro };
      if (p.acao === "sem_mudanca") { const u = S.revs.filter(x => x.projeto_id === pr.id).pop(); PRJ.revisao_confirmar({ revisao_id: u.id, confirmar_sem_projeto: true }); pr.so_comercial = false; return { id: pr.id, novo: null }; }
      let novo = null;
      if (p.acao === "fork") {
        novo = novoId();
        S.projetos.push({ ...pr, id: novo, etapa: "aguardando_engenharia", status: "solicitado", origem_id: pr.id, proposta_numero: S.projetos.length + 1, nota: p.texto });
        S.revs.push({ id: novoId(), projeto_id: novo, numero: 1, status: "rascunho", criado_por: S.usuario, criado_em: new Date().toISOString() });
      } else if (p.texto) pr.nota = p.texto;
      if (p.acao === "retornar") PRJ.revisao_nova({ projeto_id: pr.id });
      Object.assign(pr, r.mudancas);
      return { id: novo || pr.id, novo };
    },
    projeto_abrir: (p) => {
      const pr = S.projetos.find(x => x.id === p.id);
      const obra = obraDe(pr.obra_id);
      const crm = S.papeis.some(x => ["comercial", "admin"].includes(x)) ? { contatos: S.contatos.filter(k => k.ativo !== false), atividades: S.ativs.filter(a => a.projeto_id === pr.id), empreendimento: pr.empreendimento || null, irmaos: [],
        responsaveis: [], empreendimentos: [], tipos: K.TIPOS_ATIVIDADE, podeEditar: !K.ENCERRADAS.includes(pr.etapa), alertas: K.alertasDoCartao(pr, HOJE) } : null;
      return { crm, hoje: HOJE, projeto: pr, obra, historico: [], podeEditar: S.papeis.includes("engenharia"), podeAnotar: true, etapas: K.ETAPAS, acoes: K.acoesDoCartao(pr, S.papeis),
        podeRevisar: S.papeis.includes("engenharia") && ["aguardando_engenharia", "elaboracao"].includes(pr.etapa),
        revisoes: S.revs.filter(r => r.projeto_id === pr.id).map(r => ({ ...r, cenarios: S.cens.filter(c => c.revisao_id === r.id)
          .map(c => ({ ...c, maquinas: S.maqs.filter(m => m.cenario_id === c.id) })) })) };
    },
    crm_salvar: ({ modo, id, ...d }) => { Object.assign(S.projetos.find(x => x.id === id), d); return { id }; },
    contatos_cliente: () => ({ contatos: S.contatos.map(k => ({ ...k, dono: "Construtora X", da_obra: false })) }),
    contato_salvar: ({ modo, projeto_id, ...d }) => {
      if (d.id) { Object.assign(S.contatos.find(k => k.id === d.id), d); return { id: d.id }; }
      const k = { ...d, id: novoId(), da_obra: d.dono === "obra" }; S.contatos.push(k); return { id: k.id };
    },
    atividade_salvar: ({ modo, id, concluir_acao, proxima_acao, proxima_acao_em, ...d }) => {
      const pr = S.projetos.find(x => x.id === id);
      if (concluir_acao && pr.etapa === "followup" && !proxima_acao) return { ok: false, error: "em Follow-up a proposta precisa de próxima ação com data" };
      if (concluir_acao) Object.assign(pr, { proxima_acao, proxima_acao_em });
      S.ativs.unshift({ ...d, id: novoId(), projeto_id: id, usuario: S.usuario }); return { id };
    },
    crm_indicadores: () => ({ etapas: K.ETAPAS.map(e => ({ ...e, n: S.projetos.filter(p => p.etapa === e.id).length, valor: e.id === "followup" ? 98215.28 : null, sem_valor: 0, dias: e.id === "envio" ? 2.5 : null, passagens: 0 })),
      ganhas: { n: 1, valor: null }, perdidas: [{ motivo: "Preço", n: 2, valor: 1000 }], avisoDias: S.avisoDias, podeConfigurar: S.papeis.includes("admin") }),
    crm_config_salvar: (p) => { S.avisoDias = p.aviso_validade_dias === "" ? null : Number(p.aviso_validade_dias); return { avisoDias: S.avisoDias }; },
    revisao_excluir: (p) => {
      const r = S.revs.find(x => x.id === p.id);
      if (r.status !== "rascunho") return { ok: false, error: "já confirmada" };
      S.revs = S.revs.filter(x => x !== r);
      Object.assign(S.projetos.find(x => x.id === r.projeto_id), r.volta ? { status: "configurado", etapa: "elaboracao" } : { status: "solicitado" });
      return { excluida: r.numero, volta: r.volta };
    },
    revisao_nova: (p) => {
      const ant = S.revs.filter(r => r.projeto_id === p.projeto_id).pop();
      const r = { id: novoId(), projeto_id: p.projeto_id, numero: ant ? ant.numero + 1 : 1, status: "rascunho", criado_por: S.usuario, criado_em: new Date().toISOString() };
      S.revs.push(r);
      r.volta = !!ant && p.copiar !== undefined;   // aberta pela Engenharia por cima de uma confirmada
      if (ant && p.copiar !== false) S.cens.filter(c => c.revisao_id === ant.id).forEach(c => {
        const n = { ...c, id: novoId(), revisao_id: r.id }; S.cens.push(n);
        S.maqs.filter(m => m.cenario_id === c.id).forEach(m => S.maqs.push({ ...m, id: novoId(), cenario_id: n.id }));
      });
      else S.cens.push({ id: novoId(), revisao_id: r.id, numero: 1, nome: "Cenário 1" });
      Object.assign(S.projetos.find(x => x.id === p.projeto_id), { status: "em_engenharia", etapa: "aguardando_engenharia" });
      return { revisao: r };
    },
    configurador_opcoes: (p) => p.modelo === AUTO.aba ? { modelos: [AUTO], gts: [{ gt: "GT-02", situacao: null }], bases: [], lastros: [], pecas: [], quadros: [], ancoragem: [] } : p.modelo ? { modelos: [{ aba: M, lancas: ["75m", "50m"], torres_aceitas: ["21HC290", "256HC"] }], gts: [{ gt: "GT-09", situacao: "ativa" }, { gt: "GT-13", situacao: null }], bases, lastros: [], pecas, quadros: QUADROS, ancoragem: [{ codigo: "TIR", codigo_exibicao: "TIR", descricao: "Tirante de arcoragem", sapata: false }] }
      : { modelos: [AUTO, { aba: M, lancas: ["75m", "50m"], torres_aceitas: ["21HC290", "256HC"] }] },
    peca_buscar: (p) => ({ pecas: [{ codigo: "TIR", codigo_exibicao: "TIR", descricao: "Tirante de arcoragem", motivo: "" }, { codigo: "R1000", codigo_exibicao: "C075.092-378.100", descricao: "REFORÇO", motivo: p.familias.includes("256HC") ? "não serve às torres desta máquina (é da 24HC1000)" : "" }] }),
    configurador_calcular: (p) => calcular(p.config),
    maquina_desenho: (p) => {
      const cfg = p.id ? S.maqs.find(m => m.id === p.id).config : p.config, r = calcular(cfg), op = [curva, { ...curva, lk_index: 2, lm: 2, carga_ponta_kg: 2800 }];
      const c = op.find(k => k.lk_index === cfg.curva), svg = svgDaPeca("X", [[-1000, 0, 1000, 4000]], [], []);
      const d = DES.montarDesenho(r.pilha.map(e => ({ ...e, svg: e.papel === "base" ? null : svg })), { gancho_m: r.resumo.gancho_m, topo_m: r.resumo.altura_m, lanca_m: cfg.lanca_m });
      return { desenho: { ...d, falta: [], versoes: [], lancas: [] }, grafico: { ...(c ? { ...GRAF.graficoCarga(c), rotulo: GRAF.rotuloCurva(c) } : {}), falta: c ? [] : ["escolha a curva de carga"], lancas: [],
        curvas: op.map(k => ({ id: k.lk_index, rotulo: GRAF.rotuloCurva(k) })) } };
    },
    maquina_salvar: (p) => {
      const r = calcular(p.config);
      const m = { id: novoId(), cenario_id: p.cenario_id, numero: 1, nome: p.nome || "Grua 1", config: p.config, resumo: r.resumo, pecas: r.pecas, projeto_ref: p.projeto_ref };
      S.maqs.push(m); return { maquina: m, ...r };
    },
    anotacao_salvar: (p) => {
      const x = (p.alvo === "maquina" ? S.maqs : S.cens).find(y => y.id === p.id), n = { nota_interna: p.nota_interna || null, nota_cliente: p.nota_cliente || null };
      Object.assign(x, n); return n;
    },
    revisao_confirmar: (p) => {
      const r = S.revs.find(x => x.id === p.revisao_id);
      if (S.recusa) return { ok: false, error: "máquina com pendência", invalidas: [S.recusa] };
      const semRef = S.maqs.filter(m => S.cens.some(c => c.id === m.cenario_id && c.revisao_id === r.id) && !m.projeto_ref);
      if (semRef.length && !p.confirmar_sem_projeto) return { ok: false, error: "sem projeto", semProjeto: semRef.map(m => m.nome) };
      Object.assign(r, { status: "confirmada", confirmado_por: S.usuario, confirmado_em: new Date().toISOString() });
      Object.assign(S.projetos.find(x => x.id === r.projeto_id), { status: "configurado", etapa: "elaboracao" });
      notificar("comercial", "Configuração pronta: Obra Sul", r.projeto_id);
      return { confirmada: true };
    },
    notificacoes_listar: () => {
      const l = S.notifs.filter(n => S.papeis.includes(n.grupo)).map(n => ({ ...n, lida: S.lidas.has(S.usuario + n.id) }));
      return { notificacoes: l, naoLidas: l.filter(n => !n.lida).length };
    },
    notificacoes_ler: (p) => { p.ids.forEach(i => S.lidas.add(S.usuario + i)); return { lidas: p.ids.length }; },
  };

  await new Promise(r => servidor.listen(0, r));
  const url = `http://localhost:${servidor.address().port}/index.html`;
  const b = await chromium.launch();
  try {
    const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } });
    await ctx.addInitScript(g => { if (!localStorage.getItem("ce_auth")) localStorage.setItem("ce_auth", JSON.stringify(g)); }, GUARDADO("ana"));
    await ctx.route("https://unpkg.com/**", r => r.fulfill({ body: "", contentType: "text/javascript" }));
    await ctx.route("https://*.supabase.co/**", r => {
      const req = r.request(), u = new URL(req.url());
      const cab = { "Access-Control-Allow-Origin": "*" };
      if (req.method() === "OPTIONS") return r.fulfill({ status: 204, headers: { ...cab, "Access-Control-Allow-Headers": "*" } });
      if (u.pathname === "/auth/v1/token") return r.fulfill({ headers: cab, contentType: "application/json", body: JSON.stringify(TOKEN()) });
      const funcs = { "/functions/v1/romaneio": ROM, "/functions/v1/projetos": PRJ };
      if (funcs[u.pathname]) {
        const p = JSON.parse(req.postData());
        S.chamadas.push(p.modo);
        const fn = funcs[u.pathname][p.modo];
        const out = fn ? fn(p) : { ok: false, error: "modo " + p.modo };
        return r.fulfill({ headers: cab, contentType: "application/json", body: JSON.stringify(out.ok === false ? out : { ok: true, ...out }) });
      }
      r.fulfill({ status: 404, body: "" });
    });

    await rotaGoogle(ctx);
    const page = await ctx.newPage();
    const erros = [];
    page.on("pageerror", e => erros.push(e.message));
    page.on("dialog", d => d.type() === "confirm" ? d.accept() : d.dismiss());
    await page.goto(url);
    const texto = sel => page.locator(sel).innerText();
    const menu = () => page.$$eval(".nav button:not([hidden])", l => l.map(x => x.dataset.screen));
    const passo = nome => page.click(`#pj-passos [data-passo="${nome}"]`), vista = v => page.click(`#pj-conf-vistas [data-v="${v}"]`);
    const completa = () => page.waitForFunction(() => /Configuração completa/.test(document.getElementById("pj-conf-falta").textContent));
    const naConf = re => page.waitForFunction(r => new RegExp(r).test(document.getElementById("pj-conf-falta").textContent), re), numeros = async () => (await texto("#pj-maq-dica")).replace(/\s+/g, " ").trim();
    const altura = v => page.waitForFunction(x => document.querySelector("#pj-maq-dica strong")?.textContent === x, v);
    const entrar = async (usuario, papeis, perfil) => {
      Object.assign(S, { usuario, papeis });
      await page.evaluate(u => { AUTH.user = u; carregarAcesso(); }, usuario);
      await page.waitForFunction(t => document.getElementById("user-perfil").textContent === t, perfil);
    };

    // A) Comercial: menu do grupo; obra nova com o pedido já marcado → pedido à Engenharia
    await page.waitForFunction(() => document.getElementById("user-perfil").textContent === "Comercial");
    assert.deepStrictEqual(await menu(), ["consulta", "equipamento", "acessorios", "autorizacoes", "dashboard", "estoquelocal", "projetos", "cadastros"]);
    assert.ok(await page.isVisible("#btn-sino"), "Comercial tem o sino");
    await page.evaluate(() => showScreen("cadastros"));
    await page.waitForFunction(() => /Comercial/.test(document.getElementById("cad-status").textContent));
    assert.deepStrictEqual(await page.$$eval("#cad-tabela option:not([disabled])", l => l.map(o => o.value)), ["clientes", "gruas"]);
    await page.waitForSelector("#cad-lista .env-card");
    await page.click("#cad-btn-novo");
    await page.selectOption("#cad-f-tipo", "obra");
    assert.ok(await page.isChecked("#cad-pedir"), "pedido vem marcado");
    await page.selectOption("#cad-f-pai_id", "7");
    await page.fill("#cad-f-nome", "Obra Sul");
    await page.fill("#cad-pedido-obs", "Altura livre de 40 m");
    assert.equal(await page.inputValue("#cad-f-ativo"), "true"); await page.selectOption("#cad-f-cno", "sim"); await page.fill("#cad-f-cno_numero", "123");   // nasce ativa; CNO na obra (ISS)
    await page.click("#cad-btn-salvar");
    await page.waitForFunction(() => /Pedido de dimensionamento enviado à Engenharia/.test(document.getElementById("cad-status").textContent));
    assert.strictEqual(S.projetos.length, 1);
    assert.strictEqual(S.projetos[0].pedido_obs, "Altura livre de 40 m");
    console.log("ok - Comercial: menu do grupo, obra nova com o pedido marcado → pedido à Engenharia");

    // Clientes e obras na tela de PC: o formulário de Cadastros é emprestado e devolvido
    await page.evaluate(() => showScreen("projetos")); await page.waitForSelector("#pj-quadro .kb-card");
    await page.click('.pc-bar [data-ir="clientes"]'); await page.waitForSelector("#pj-cli-form #cad-f-nome");
    assert.deepStrictEqual(await page.$$eval("#pj-cli-lista .pc-item", l => l.map(x => x.innerText.replace(/\n/g, " "))), ["Construtora X 1 obra", "Obra Sul"]);
    assert.strictEqual(await page.inputValue("#pj-cli-form #cad-f-nome"), "Construtora X");
    await page.fill("#cad-f-inscricao_estadual", "123.456"); await page.fill("#cad-f-nota_remessa", "Montadora Y, CNPJ 11.222.333/0001-81"); await page.click("#cad-btn-salvar");
    await page.waitForFunction(() => /Salvo/.test(document.getElementById("cad-status").textContent) && document.querySelector("#pj-cli-form #cad-f-inscricao_estadual")?.value === "123.456");
    assert.strictEqual(S.clientes[0].inscricao_estadual, "123.456");
    await page.fill("#pj-cli-busca", "sul"); await page.click("#pj-cli-lista .pc-obra"); assert.strictEqual(await page.inputValue("#cad-f-cno"), "sim");
    await page.fill("#pj-cli-busca", "nada disso"); assert.match(await texto("#pj-cli-lista"), /Nenhum cliente/); await page.fill("#pj-cli-busca", "");
    if (process.env.FOTO) await page.screenshot({ path: process.env.FOTO.replace(".png", "-cli.png"), fullPage: true });
    await page.waitForSelector("#pj-cli-contatos:not([hidden])"); await page.click("#pj-cli-contato"); await page.fill("#pj-form-campos-nome", "Maria"); await page.click("#pj-form-ok");
    await page.waitForFunction(() => /Maria/.test(document.getElementById("pj-cli-contatos").textContent)); S.contatos.length = 0;
    await page.click('#pj-cli-props .pc-item:has-text("Obra Sul, proposta 1")'); await page.waitForSelector("#pj-detalhe:not([hidden])");
    await page.evaluate(() => showScreen("cadastros")); await page.waitForSelector("#screen-cadastros #cad-form", { state: "attached" }); assert.strictEqual(await page.locator("#pj-cli-form #cad-form").count(), 0, "formulário devolvido");
    console.log("ok - Clientes e obras: lista, dados fiscais, obra, contato, propostas e devolução do formulário");

    // B) Engenharia: aviso no sino, abre o projeto e começa R1
    await entrar("beto", ["engenharia"], "Engenharia");
    assert.deepStrictEqual(await menu(), ["consulta", "equipamento", "acessorios", "autorizacoes", "dashboard", "estoquelocal", "projetos", "cadastros"]);
    await page.waitForFunction(() => document.getElementById("sino-n").textContent === "1");
    await page.click("#btn-sino");
    assert.match(await texto("#sino-lista"), /Dimensionar: Obra Sul/);
    await page.click("#sino-lista .sino-item");
    await page.waitForSelector("#pj-detalhe:not([hidden])");
    assert.match(await texto("#pj-cabecalho"), /Obra Sul[\s\S]*Construtora X · Proposta 1/);
    await page.waitForFunction(() => document.getElementById("sino-n").hidden, null, { timeout: 5000 });
    await page.click("#pj-btn-revisao");
    await page.waitForSelector("#pj-revisao .pj-add-maq");
    assert.match(await texto("#pj-revisoes"), /R1/); assert.match(await texto("#pj-falta"), /Nenhuma máquina configurada/);
    assert.ok(await page.isVisible(".pc-bar") && await page.isHidden('.pc-bar [data-ir="tpu"]') && await page.isHidden('.pc-bar [data-ir="indicadores"]'), "barra da Engenharia sem TPU nem indicadores");
    console.log("ok - Engenharia: aviso no sino abre o projeto; R1 com Cenário 1");

    // Cabe em 1366 e em 1920, sem barra de rolagem lateral, em todas as telas por onde o teste passa
    const cabe = async tela => { for (const w of [1366, 1920]) { await page.setViewportSize({ width: w, height: 900 }); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${tela} em ${w}`); } await page.setViewportSize({ width: 1366, height: 900 }); };
    await cabe("resumo");

    // Automontável: só modelo, lança e altura do gancho; trocar de modelo limpa a altura informada
    await page.click("#pj-revisao .pj-add-maq");
    await page.waitForSelector("#pj-maquina:not([hidden])");
    await page.selectOption("#pj-modelo", "71 k Automontável");
    await page.waitForSelector("#pj-gancho", { state: "attached" });
    assert.deepStrictEqual(await page.$$eval("#pj-etapas legend", l => l.map(x => x.textContent)), ["Grua", "Altura", "Opcionais", "GT da obra"]);
    assert.ok(await page.isHidden(".pj-inicio") && !(await page.locator("#pj-ancorada").count()), "sem ordem de montagem nem ancoragem");
    assert.ok(await page.isHidden("#pj-gancho"), "um passo por vez");
    await page.selectOption("#pj-lanca", "45");
    await naConf("informe a altura do gancho");
    await page.click("#pj-passo-prox"); assert.ok(await page.isVisible("#pj-gancho"), "Próximo leva à altura");
    await page.fill("#pj-gancho", "20.5"); await page.press("#pj-gancho", "Tab");
    await naConf("escolha a GT da obra"); await passo("GT da obra"); await page.selectOption("#pj-gt", "AS"); await completa();
    assert.strictEqual(await numeros(), "Altura do gancho 20,5 m Lança 45 m");
    if (process.env.FOTO) await page.screenshot({ path: process.env.FOTO.replace(".png", "-auto.png"), fullPage: true });
    await page.click("#pj-btn-salvar-maq");
    await page.waitForSelector("#pj-detalhe:not([hidden]) .pj-maq");
    assert.match(await texto("#pj-revisao .pj-maq"), /71 k Automontável[\s\S]*45 m[\s\S]*20,5 m[\s\S]*Própria da grua[\s\S]*Completa, GT na AS/);
    assert.deepStrictEqual(Object.keys(S.maqs[0].config).sort(), ["gancho_digitado", "gt_motivo", "gt_obra", "inicio", "lanca_m", "modelo", "opcionais"]);
    S.maqs.length = 0; await page.evaluate(() => abrirProjeto(PJ.dados.projeto.id, PJ.revId));
    await page.waitForFunction(() => !document.querySelector("#pj-revisao .pj-maq"));
    console.log("ok - grua automontável no configurador");

    // C) Configurador pela parte superior: modelo → lança → torre → torre base → base
    await page.click("#pj-revisao .pj-add-maq");
    await page.waitForSelector("#pj-maquina:not([hidden])");
    assert.deepStrictEqual(await page.$$eval("#pj-etapas legend", l => l.map(x => x.textContent)),
      ["Grua", "Torres e adaptadores", "Torre base", "Base e apoio", "Ancoragem e telescopagem", "Opcionais", "GT da obra"]);
    await page.selectOption("#pj-modelo", M);
    await page.waitForFunction(() => document.querySelectorAll("#pj-lanca option").length === 3);
    await page.selectOption("#pj-lanca", "75");
    // GT da obra: escolhida pela Engenharia pede o motivo
    await passo("GT da obra"); assert.deepStrictEqual(await page.$$eval("#pj-gt option", l => l.map(o => o.textContent)), ["Escolha", "A operação define na AS", "GT-09 (ativa)", "GT-13"]);
    await page.selectOption("#pj-gt", "GT-13"); await naConf("diga por que a GT-13 foi escolhida"); await page.fill("#pj-gt-motivo", "Já está na região"); await page.press("#pj-gt-motivo", "Tab");
    await page.waitForFunction(() => /GT-13$/.test(document.querySelector('#pj-passos [data-passo="GT da obra"]').textContent));
    await passo("Torres e adaptadores");
    // Lista separada pelo encaixe com a grua (aceita 21HC290; 256HC): o adaptador 24HC1000 fica em "Não compatíveis"
    assert.deepStrictEqual(await page.$$eval(".pj-tl-tit", l => l.map(x => x.textContent)), ["Compatíveis (1)", "Não compatíveis (1)"]);
    assert.ok(await page.isHidden("#pj-ta-C053060335000"), "não compatíveis recolhidas");
    // + três vezes, − duas: o foco fica no botão e a quantidade acompanha
    for (const t of ["pj-ta", "pj-ta", "pj-ta", "pj-tm", "pj-tm"]) await page.click(`#${t}-C028047332111`);
    assert.strictEqual(await page.inputValue("#pj-tq-C028047332111"), "1");
    assert.strictEqual(await page.evaluate(() => document.activeElement.id), "pj-tm-C028047332111");
    await passo("Torre base"); await page.selectOption("#pj-torre-base", "C028047337111");
    await passo("Base e apoio"); await page.selectOption("#pj-base", "CARRO INFERIOR 256HC");
    // Base com duas versões: o configurador pergunta qual (sem escolha, a máquina fica pendente)
    await naConf("escolha a versão da base");
    assert.deepStrictEqual(await page.$$eval("#pj-base-versao option", l => l.map(o => o.textContent)),
      ["Escolha a versão", "estacionária (útil 4,3 m)", "sobre trilho (útil 4,95 m)"]);
    // Sobre trilho pede os metros; estacionária não
    assert.strictEqual(await page.locator("#pj-trilho").count(), 0); await page.selectOption("#pj-base-versao", "sobre trilho"); await naConf("informe os metros de trilho");
    await page.fill("#pj-trilho", "24"); await page.press("#pj-trilho", "Tab"); await completa(); await vista("resumo"); assert.match(await texto("#pj-resultado"), /Trilho\s*24 m/);
    await passo("Base e apoio"); await page.selectOption("#pj-base-versao", "estacionária"); await page.waitForFunction(() => !document.getElementById("pj-trilho")); await altura("22,9 m"); await completa(); await vista("resumo");
    const res = await texto("#pj-resultado");
    assert.match(res, /Altura até o topo da torre\s*20,85 m/);
    assert.strictEqual(await numeros(), "Altura do gancho 22,9 m Torres 1 de 9 Lança 75 m"); await naConf("Torres: 1 de 9 .*dentro do limite"); await passo("Torres e adaptadores");
    if (process.env.FOTO) { await page.$eval("#pj-ta-C028047332111", x => x.scrollIntoView({ block: "center" })); await page.screenshot({ path: process.env.FOTO.replace(".png", "-torres.png") }); }
    // Quantidade digitada
    await page.fill("#pj-tq-C028047332111", "3"); await page.press("#pj-tq-C028047332111", "Tab");
    await altura("31,2 m");   // 4,30 + 12,41 + 3 × 4,14
    await page.fill("#pj-tq-C028047332111", "1"); await page.press("#pj-tq-C028047332111", "Tab");
    await altura("22,9 m");
    // Passou do máximo (9): o app marca ancorada e telescopada, trava as duas e pede asa, gaiola e quadro; voltando, desmarca
    await page.fill("#pj-tq-C028047332111", "10"); await page.press("#pj-tq-C028047332111", "Tab");
    await naConf("10 de 9 .*passou do limite, ancorada e telescopada, 1 quadro"); assert.match(await texto('#pj-passos [data-passo="Ancoragem e telescopagem"]'), /Ancorada e telescopada/); await passo("Ancoragem e telescopagem");
    for (const i of ["#pj-ancorada", "#pj-telesc"]) assert.ok(await page.isChecked(i) && await page.isDisabled(i), i);
    assert.match(await texto("#pj-conf-falta"), /elemento asa/);
    // Ancorou: gaiola da família e quadro completo entram sozinhos; reforço, viga e sapata são lembrados
    assert.strictEqual(await page.inputValue("#pj-gaiola"), "C028092321111");
    assert.strictEqual(await page.inputValue('#pj-etapas [aria-label="Quadros 256HC"]'), "1");
    assert.match(await texto("#pj-etapas"), /Quadro completo 256HC\s*Cada quadro: 2 × Banda A C051\.001-374\.111 \+ 1 × Banda B/);
    await vista("pecas"); assert.match(await texto("#pj-pecas"), /confira se vai precisar de: reforços do quadro, vigas ou tirantes, sapatas/);
    await passo("Opcionais"); await page.fill("#pj-opc-busca", "ref");
    await page.waitForSelector(".cad-sugestao:disabled");
    assert.match(await texto(".cad-sugestao:disabled"), /C075\.092-378\.100.*não serve às torres desta máquina/);
    assert.strictEqual(await page.locator(".cad-sugestao:not(:disabled)").count(), 1);
    await passo("Ancoragem e telescopagem"); await page.check("#pj-reforco-4"); await page.selectOption("#pj-anc-viga", "TIR");
    await page.waitForFunction(() => /confira se vai precisar de: sapatas\./.test(document.getElementById("pj-pecas").textContent)); await passo("Opcionais");
    await page.click('#pj-etapas .pj-opcionais .pj-link:text("Tirar")');
    if (process.env.FOTO) { await page.$eval("#pj-ancorada", x => x.scrollIntoView({ block: "start" })); await page.screenshot({ path: process.env.FOTO.replace(".png", "-anc.png") }); }
    if (process.env.FOTO) { await page.$eval("#pj-maq-dica", x => x.scrollIntoView({ block: "start" })); await page.screenshot({ path: process.env.FOTO.replace(".png", "-limite.png") }); }
    await passo("Torres e adaptadores"); await page.fill("#pj-tq-C028047332111", "1"); await page.press("#pj-tq-C028047332111", "Tab");
    await altura("22,9 m"); await page.waitForFunction(() => !document.getElementById("pj-telesc").checked);
    for (const i of ["#pj-ancorada", "#pj-telesc"]) assert.ok(!await page.isChecked(i) && !await page.isDisabled(i), i);
    assert.match(res, /Estacionária/);
    assert.match(res, /Carro inferior 256HC 6 × 6 m \(estacionária\)/, "nome com a bitola");
    assert.match(await texto("#pj-pecas"), /Estoque sem saldo lançado/);
    assert.deepStrictEqual(await page.$$eval("#pj-lista-pecas tr td:first-child", l => l.map(x => x.textContent)),
      ["CLANCA", "C028.047-337.111", "C028.047-332.111"]);
    // Base que não encaixa: separada e sem poder escolher (torre base 256HC; e, sem torre base, o carro 630 exige uma)
    const nao = () => page.$$eval('#pj-base optgroup[label="Não encaixam"] option', l => l.map(o => [o.textContent, o.disabled]));
    assert.deepStrictEqual(await nao(), [["não encaixa: Carro inferior 630 EC-H 10 × 10 m (útil 7,3 m)", true]]);
    await passo("Torre base"); await page.selectOption("#pj-torre-base", "sem");
    assert.match((await nao())[0][0], /^exige torre base/);
    await page.selectOption("#pj-torre-base", "C028047337111");
    // Desenho e gráfico na conferência; a curva é escolha da Engenharia; passar o mouse lê a carga
    await vista("desenho");
    await page.waitForFunction(() => document.querySelector("#pj-desenho .pj-svg svg use") && /altura do gancho 22,9 m/.test(document.getElementById("pj-desenho").innerText));
    assert.match(await texto("#pj-desenho"), /altura do gancho 22,9 m[\s\S]*Sem desenho no catálogo[\s\S]*Carro inferior 256HC/);
    await vista("carga"); assert.match(await texto("#pj-carga"), /escolha a curva de carga/);
    await page.selectOption("#pj-curva", "2");
    await page.waitForSelector("#pj-carga .pj-graf svg");
    assert.match(await texto("#pj-carga .pj-carga"), /20 m\s*12\.000 kg\s*40 m\s*6\.000 kg\s*75 m\s*2\.500 kg/);
    await page.$eval("#pj-carga .pj-graf", x => x.scrollIntoView({ block: "center" }));
    const cx = await page.locator("#pj-carga .pj-graf svg").boundingBox();
    await page.mouse.move(cx.x + cx.width * 0.55, cx.y + 60);
    assert.strictEqual(await texto(".pj-graf-leitura"), "40 m: 6.000 kg");
    if (process.env.FOTO) await page.screenshot({ path: process.env.FOTO.replace(".png", "-des.png"), fullPage: true });
    // Segunda torre base, em cima da primeira
    await page.selectOption("#pj-torre-base-2", "C028047337111");
    await altura("35,3 m");   // 4,30 + 2 × 12,41 + 4,14 + 2,07
    await page.selectOption("#pj-torre-base-2", ""); await altura("22,9 m");
    // Sem torre base: opção explícita; a escolha volta depois
    await page.selectOption("#pj-torre-base", "sem");
    await altura("10,5 m");   // 4,30 + 4,14 + 2,07
    await page.selectOption("#pj-torre-base", "C028047337111"); await altura("22,9 m");
    // Trocar o início para a parte inferior reordena as etapas e mantém as escolhas
    await page.check('input[name="pj-inicio"][value="baixo"]');
    assert.strictEqual(await page.$eval("#pj-etapas legend", x => x.textContent), "Base e apoio"); await passo("Torres e adaptadores");
    assert.strictEqual(await page.inputValue("#pj-torre-base"), "C028047337111");
    // Adaptador que não encaixa: pendência vinda do cálculo
    await page.click(".pj-tl-nao summary");
    await page.click("#pj-ta-C053060335000");
    await naConf("não encaixa sobre");
    assert.strictEqual(await page.locator(".pj-ordem li").count(), 2, "ordem de montagem com dois tipos");
    await page.click("#pj-tm-C053060335000"); await completa();
    await cabe("configurador");
    // Sair com mudança não salva pergunta; desistir mantém a tela
    const saiu = []; page.removeAllListeners("dialog"); page.once("dialog", d => { saiu.push(d.message()); d.dismiss(); });
    await page.click('#pj-tabs [data-tab="detalhe"]'); assert.match(saiu[0], /não foram salvas/); assert.ok(await page.isVisible("#pj-maquina"), "continua no configurador");
    console.log("ok - configurador: etapas por cima e por baixo, encaixe, versão da base, altura 20,85 m, lista e estoque sem saldo");

    // Transição de família (dados do cadastro): torre 120HC sob grua 120HC, sobre base 256HC → o adaptador entra no vão certo
    const transicao = await page.evaluate(() => {
      const guarda = PJ.mod;
      PJ.mod = { pecas: [
        { codigo: "T256", snu: ["21HC290", "256HC"], sno: ["185HC", "21HC290", "256HC"] }, { codigo: "T120", snu: ["120HC", "140HC", "16HC175"], sno: ["120HC", "16HC175"] },
        { codigo: "AD", snu: ["185HC", "21HC290", "256HC"], sno: ["120HC", "140HC", "80HC"] }, { codigo: "T500", snu: ["24HC630", "500HC"], sno: ["500HC"] }] };
      const base = ["256HC", "185HC"], grua = ["120HC", "140HC", "16HC175"], out = {};
      for (const inicio of ["cima", "baixo"]) {
        const cfg = { inicio, torres: [] };
        out[inicio + "Nao"] = pjMelhorVao(pjPeca("T500"), cfg, base, grua).nota;
        for (const k of ["T256", "T120", "AD"]) cfg.torres.splice(pjMelhorVao(pjPeca(k), cfg, base, grua).i, 0, { codigo: k, qtd: 1 });
        out[inicio] = cfg.torres.map(t => t.codigo).join(" ");
        out[inicio + "Fim"] = pjMelhorVao(pjPeca("T500"), cfg, base, grua).nota;
      }
      PJ.mod = guarda; return out;
    });
    assert.deepStrictEqual(transicao, { cimaNao: 0, cima: "T256 AD T120", cimaFim: 0, baixoNao: 0, baixo: "T256 AD T120", baixoFim: 0 });
    console.log("ok - torres em lista: − / +, quantidade digitada, dica de altura e adaptador no vão certo");

    // D) Projeto de engenharia (só texto), salvar e confirmar a revisão
    // O botão abre a janela de arquivo; o navegador dá só o nome, a pasta é colada uma vez e lembrada; o arquivo não é enviado
    const escolhe = async () => { const [fc] = await Promise.all([page.waitForEvent("filechooser"), page.click("#pj-btn-ref")]); await fc.setFiles({ name: "grua1.pdf", mimeType: "application/pdf", buffer: Buffer.from("x") }); };
    await escolhe();
    assert.strictEqual(await page.inputValue("#pj-ref-texto"), "grua1.pdf");
    await page.click("#pj-ref-ok");
    assert.ok(await page.isVisible("#pj-ref-erro"), "só o nome não basta");
    await page.fill("#pj-ref-pasta", '"\\\\servidor\\projetos\\obra-sul\\"');
    assert.strictEqual(await page.inputValue("#pj-ref-texto"), "\\\\servidor\\projetos\\obra-sul\\grua1.pdf");
    await page.click("#pj-ref-ok");
    await escolhe();
    assert.strictEqual(await page.inputValue("#pj-ref-texto"), "\\\\servidor\\projetos\\obra-sul\\grua1.pdf", "pasta lembrada");
    await page.fill("#pj-ref-texto", '"\\\\servidor\\projetos\\obra-sul\\grua1.pdf"');   // "Copiar como caminho" do Windows
    if (process.env.FOTO) await page.screenshot({ path: process.env.FOTO.replace(".png", "-ref.png") });
    await page.click("#pj-ref-ok");
    await page.waitForFunction(() => /grua1/.test(document.getElementById("pj-ref-atual").textContent));
    assert.match(await texto("#pj-ref-atual"), /servidor\\projetos\\obra-sul\\grua1\.pdf/);
    await page.fill("#pj-maq-nome", "Grua 1");
    await page.click("#pj-btn-salvar-maq");
    await page.waitForSelector("#pj-detalhe:not([hidden]) .pj-maq");
    assert.match(await texto("#pj-revisao .pj-maq"), /Grua 1[\s\S]*280 EC-H 12 Litronic[\s\S]*75 m[\s\S]*22,9 m[\s\S]*Carro inferior 256HC 6 × 6 m[\s\S]*Completa, GT-13/);
    assert.match(await texto("#pj-falta"), /a revisão pode ser confirmada/);
    await page.click("#pj-revisao .pj-maq-det > summary"); await page.waitForSelector("#pj-revisao .pj-svg svg"); assert.match(await texto("#pj-revisao .pj-maq"), /20,85 m[\s\S]*GT-13 · Já está na região[\s\S]*grua1\.pdf/);
    // Anotações: interna e ao cliente, na máquina e no cenário
    const anota = async (sel, cli, int) => {
      await page.click(`${sel} .pj-link:text("+ Anotação")`);
      await page.fill("#pj-nota-cliente", cli); await page.fill("#pj-nota-interna", int);
      await page.click("#pj-nota-ok");
      await page.waitForFunction(() => !document.getElementById("pj-dlg-nota").open);
    };
    await anota("#pj-revisao .pj-maq .pj-notas", "Montagem com guindaste de 200 t", "Margem apertada");
    await anota("#pj-revisao .pj-cenario > .pj-notas", "Cenário com duas gruas", "");
    assert.match(await texto("#pj-revisao .pj-maq"), /Ao cliente\s+Montagem com guindaste de 200 t\s+Interna, não divulgar\s+Margem apertada/);
    assert.match(await texto("#pj-revisao .pj-cenario > .pj-notas"), /Cenário com duas gruas/);
    // Recusa: o motivo aparece junto do botão
    S.recusa = "Cenário 1 · Grua 1: escolha a torre base";
    await page.click("#pj-btn-confirmar");
    await page.waitForFunction(() => /Falta resolver[\s\S]*escolha a torre base/.test(document.getElementById("pj-conf-msg").textContent));
    S.recusa = null;
    await page.click("#pj-btn-confirmar");
    await page.waitForFunction(() => /confirmada. O Comercial foi avisado/.test(document.getElementById("pj-status").textContent));
    assert.match(await texto("#pj-revisoes"), /R1 ✓/);
    assert.ok(await page.isHidden("#pj-revisao .pj-add-maq"), "revisão confirmada não se edita");
    console.log("ok - projeto de engenharia por caminho de rede; salvar; confirmar a revisão");

    // E) Comercial: aviso de configuração pronta e só leitura
    await entrar("ana", ["comercial"], "Comercial");
    await page.evaluate(() => pjView("lista"));   // a tela da Engenharia não fica na frente
    await page.waitForFunction(() => document.getElementById("sino-n").textContent === "1");
    await page.click("#btn-sino");
    assert.match(await texto("#sino-lista"), /Configuração pronta: Obra Sul/);
    await page.click("#sino-lista .sino-item.nao-lida");
    await page.waitForSelector("#pj-detalhe:not([hidden]) .pj-maq");
    assert.strictEqual(await page.locator("#pj-btn-revisao").count(), 0, "Comercial não cria revisão");
    await page.click('#pj-revisao .pj-maq [aria-label="Ver configuração"]');
    await page.waitForSelector("#pj-maquina:not([hidden])");
    assert.ok(await page.isDisabled("#pj-modelo") && await page.isHidden("#pj-btn-salvar-maq"), "configurador só leitura");
    console.log("ok - Comercial: aviso da configuração pronta e configurador só leitura");

    // F) Nova revisão copia a anterior (cenário e máquina)
    await entrar("beto", ["engenharia"], "Engenharia");
    await page.evaluate(() => abrirProjeto(PJ.dados.projeto.id));
    await page.waitForSelector("#pj-btn-revisao");
    assert.strictEqual(await page.locator("#pj-btn-apagar-rev").count(), 0, "confirmada não se apaga");
    assert.deepStrictEqual(await page.$$eval("#pj-revisoes .pj-nova", l => l.map(x => x.textContent)), ["+ Nova revisão", "+ Nova revisão copiando a R1"]);
    // Em branco, por engano: apaga e a proposta volta à Elaboração; desistir na pergunta não apaga
    await page.click("#pj-btn-revisao-branco");
    await page.waitForSelector("#pj-btn-apagar-rev");
    assert.strictEqual(await page.locator("#pj-revisao .pj-maq").count(), 0, "em branco");
    const perguntas = []; let aceita = false;
    const resp = d => { perguntas.push(d.message()); return aceita ? d.accept() : d.dismiss(); };
    page.removeAllListeners("dialog"); page.on("dialog", resp);
    await page.click("#pj-btn-apagar-rev");
    assert.ok(/Apagar a revisão R2\?/.test(perguntas[0]) && !S.chamadas.includes("revisao_excluir"));
    if (process.env.FOTO) await page.screenshot({ path: process.env.FOTO.replace(".png", "-rev.png"), fullPage: true });
    aceita = true; await page.click("#pj-btn-apagar-rev");
    await page.waitForFunction(() => /R2 apagada\. A proposta voltou à Elaboração/.test(document.getElementById("pj-status").textContent));
    assert.ok(!/R2/.test(await texto("#pj-revisoes")));
    await page.click("#pj-btn-revisao");
    await page.waitForFunction(() => /R2/.test(document.getElementById("pj-revisoes").textContent) && document.querySelector("#pj-revisao .pj-maq"));
    assert.match(await texto("#pj-revisao"), /rascunho[\s\S]*Grua 1/);
    console.log("ok - nova revisão R2 copia cenário e máquina da R1");

    // G) Kanban: pendência da Engenharia, resposta do Comercial, aprovação do admin, revisão com fork e perda
    const col = async id => (await texto(`#pj-quadro [data-col="${id}"]`)).replace(/\s+/g, " ");
    // Tocar no cartão abre a proposta ao lado do quadro, com as passagens permitidas
    const abreLado = async coluna => { const k = `#pj-quadro [data-col="${coluna}"] .kb-abrir`; if (await page.getAttribute(k, "aria-pressed") !== "true") await page.click(k); await page.waitForSelector("#pj-lado:not([hidden]) #pj-lado-abrir"); };
    const age = async (coluna, acao, txt, campos) => {
      const antes = S.chamadas.filter(x => x === "projetos_listar").length;
      await abreLado(coluna); await page.click(`#pj-lado [data-acao="${acao}"]`);
      for (const [k, v] of Object.entries(campos || {})) {
        const sel = `#pj-acao-campos-${k}`;
        if (v === true) await page.check(sel); else if (await page.$eval(sel, e => e.tagName) === "SELECT") await page.selectOption(sel, v); else await page.fill(sel, v);
      }
      if (txt != null) await page.fill("#pj-acao-texto", txt);
      if (txt != null || campos) await page.click("#pj-acao-ok");
      while (S.chamadas.filter(x => x === "projetos_listar").length === antes) await page.waitForTimeout(20);
      await page.waitForFunction(() => !document.getElementById("pj-dlg-acao").open && /feito|paralelo/.test(document.getElementById("pj-status").textContent));
    };
    await page.evaluate(() => carregarProjetos());
    await page.waitForSelector('#pj-quadro [data-col="recebido"] .kb-card');
    assert.deepStrictEqual(await page.$$eval("#pj-quadro .kb-col", l => l.map(x => x.dataset.col)), ["recebido", "pendencia", "devolvido"], "Engenharia abre no quadro dela");
    await cabe("quadro");
    // Texto obrigatório: sem ele nada é enviado
    await abreLado("recebido"); await page.click('#pj-lado [data-acao="pendencia"]');
    await page.click("#pj-acao-ok");
    assert.ok(await page.isVisible("#pj-acao-erro") && !S.chamadas.includes("cartao_mover"));
    await page.click('#pj-dlg-acao button[value="cancelar"]');
    await age("recebido", "pendencia", "Falta a sondagem");
    assert.match(await col("pendencia"), /Obra Sul Construtora X.*Pendência do Comercial/); assert.match(await texto("#pj-lado"), /Falta a sondagem/);
    await entrar("ana", ["comercial"], "Comercial");
    await page.evaluate(() => carregarProjetos());
    await page.waitForFunction(() => document.querySelectorAll("#pj-quadro .kb-col").length === 10);
    assert.strictEqual(await page.locator("#pj-quadro .kb-fechada").count(), 9, "coluna vazia recolhe");
    await page.click('#pj-quadro [data-col="envio"] .kb-tit'); assert.strictEqual(await page.locator("#pj-quadro .kb-fechada").count(), 8, "e abre ao tocar");
    await age("aguardando_engenharia", "responder", "Sondagem enviada");
    // A Engenharia confirma (já testado em D) → Elaboração
    Object.assign(S.projetos[0], { etapa: "elaboracao", status: "configurado" }); S.revs.forEach(r => Object.assign(r, { status: "confirmada", confirmado_por: "beto", confirmado_em: new Date().toISOString() }));
    await page.evaluate(() => carregarProjetos());
    await page.waitForSelector('#pj-quadro [data-col="elaboracao"] .kb-card');
    await age("elaboracao", "aprovacao", "");
    await abreLado("aguardando_aprovacao"); assert.strictEqual(await page.locator('#pj-lado [data-acao="aprovar"]').count(), 0, "Comercial não aprova");
    await entrar("real", ["admin"], "Administrador");
    await page.evaluate(() => carregarProjetos());
    await page.waitForSelector('#pj-lado [data-acao="aprovar"]');
    // Admin: pedido feito num quadro aparece no outro (Dados iniciais → Recebido do comercial)
    S.projetos.push({ ...S.projetos[0], id: novoId(), etapa: "dados_iniciais", status: "dados_iniciais", proposta_numero: 9, nota: null });
    await page.evaluate(() => carregarProjetos());
    await page.waitForSelector('#pj-quadro [data-col="dados_iniciais"] .kb-card');
    await age("dados_iniciais", "pedir", "Teste");
    await page.click('#pj-vistas [data-quadro="engenharia"]');
    assert.match(await col("recebido"), /Proposta 9/);
    await page.click('#pj-vistas [data-quadro="comercial"]');
    S.projetos.pop();
    await page.evaluate(() => carregarProjetos());
    await page.waitForFunction(() => !/Proposta 9/.test(document.getElementById("pj-quadro").textContent));
    await age("aguardando_aprovacao", "aprovar");
    // Enviada: validade sugerida (15 dias do FORM.246), próxima ação obrigatória; Enter confirma em vez de cancelar
    await abreLado("envio"); await page.click('#pj-lado [data-acao="enviada"]');
    assert.ok(await page.isHidden("#pj-acao-texto"), "sem texto livre nesta passagem");
    assert.strictEqual(await page.inputValue("#pj-acao-campos-validade_em"), D(15));
    await page.click("#pj-acao-ok");
    assert.match(await texto("#pj-acao-erro"), /Informe: Próxima ação/);
    await page.fill("#pj-acao-campos-proxima_acao_em", D(-1));
    await page.fill("#pj-acao-campos-proxima_acao", "Ligar para o João");
    await page.press("#pj-acao-campos-proxima_acao", "Enter");
    await page.waitForFunction(() => /já passou/.test(document.getElementById("pj-acao-erro").textContent));
    await page.click('#pj-dlg-acao button[value="cancelar"]');
    await age("envio", "enviada", null, { proxima_acao: "Ligar para o João", proxima_acao_em: D(3) });
    assert.match(await col("followup"), new RegExp(`Ligar para o João, ${D(3).split("-").reverse().join("/")}`));

    // Acompanhamento no projeto: contato como A/C, valor, atividade que cumpre a ação, espera
    const caixa = async (botao, campos) => {
      await page.click(botao);
      for (const [k, v] of Object.entries(campos)) {
        const sel = `#pj-form-campos-${k}`;
        if (v === true) await page.check(sel); else if (await page.$eval(sel, e => e.tagName) === "SELECT") await page.selectOption(sel, v); else await page.fill(sel, v);
      }
      await page.click("#pj-form-ok");
    };
    const fechou = () => page.waitForFunction(() => !document.getElementById("pj-dlg-form").open && /salvo|registrada/.test(document.getElementById("pj-status").textContent));
    await abreLado("followup"); await page.click("#pj-lado-abrir");
    await page.waitForSelector("#pj-crm:not([hidden])");
    await caixa("#pj-btn-contato", { nome: "João Silva", cargo: "Suprimentos", telefone: "(31) 99999-0000", email: "joao@x.com" }); await fechou();
    assert.match(await texto("#pj-contatos"), /João Silva[\s\S]*Suprimentos · do cliente/);
    await page.click('#pj-contatos .pj-link:text("Usar como A/C")');
    await page.waitForFunction(() => /A\/C da proposta\s*João Silva/.test(document.querySelector("#pj-crm dl").innerText));
    await caixa("#pj-btn-crm", { responsavel: "Fulana", valor_total: "R$ 98.215,28" }); await fechou();
    assert.strictEqual(S.projetos[0].valor_total, 98215.28);
    assert.match((await texto("#pj-crm dl")).replace(/\u00a0/g, " "), /R\$ 98\.215,28/);
    if (process.env.FOTO) await page.screenshot({ path: process.env.FOTO.replace(".png", "-crm.png"), fullPage: true });
    // Cancelar fecha mesmo com campo obrigatório vazio, sem gravar (vale para as quatro janelas)
    await page.click("#pj-btn-atividade");
    await page.waitForSelector("#pj-dlg-form[open]");
    await page.click('#pj-dlg-form button[value="cancelar"]');
    await page.waitForFunction(() => !document.getElementById("pj-dlg-form").open, null, { timeout: 3000 });
    assert.strictEqual(S.ativs.length, 0, "cancelar não grava");
    assert.strictEqual(await page.locator('dialog button[value="cancelar"]:not([formnovalidate])').count(), 0);
    await caixa("#pj-btn-atividade", { tipo: "ligacao", texto: "Recebeu e vai avaliar", concluir_acao: true });
    await page.waitForFunction(() => /precisa de próxima ação/.test(document.getElementById("pj-form-erro").textContent));
    assert.strictEqual(await page.inputValue("#pj-form-campos-texto"), "Recebeu e vai avaliar", "o texto fica na caixa");
    await page.fill("#pj-form-campos-proxima_acao", "Visitar a obra"); await page.fill("#pj-form-campos-proxima_acao_em", D(7));
    await page.click("#pj-form-ok"); await fechou();
    assert.match(await texto("#pj-atividades"), /Ligação[\s\S]*Recebeu e vai avaliar/);
    assert.match(await texto("#pj-crm dl"), /Visitar a obra/);
    // Registro rápido: só o que aconteceu, com a data de hoje
    await page.fill("#pj-ativ-texto", "Mandou o projeto"); await page.click("#pj-ativ-ok"); await page.waitForFunction(() => /Mandou o projeto/.test(document.getElementById("pj-atividades").textContent)); assert.strictEqual(S.ativs[0].quando, HOJE);
    // Ação atrasada fica em vermelho; em espera sai da frente
    S.projetos[0].proxima_acao_em = D(-2);
    await page.click('.pc-bar [data-ir="lista"]');
    await page.waitForSelector('#pj-quadro [data-col="followup"] .kb-vencido');
    assert.match(await col("followup"), /Ação atrasada 2 dia\(s\): Visitar a obra/);
    S.projetos[0].espera_ate = D(30);
    await page.evaluate(() => carregarProjetos());
    await page.waitForSelector('#pj-quadro [data-col="followup"] .kb-espera');
    assert.ok(await page.isHidden('#pj-quadro [data-col="followup"] .kb-card') && await page.locator(".kb-vencido").count() === 0, "em espera: recolhida e sem alerta");
    Object.assign(S.projetos[0], { espera_ate: null, proxima_acao_em: D(7) });
    // Indicadores e ajuste do aviso (só o admin)
    assert.match(await texto("#pj-vencidas"), /vencida \(0\)|vencida \(1\)/); await page.click('.pc-bar [data-ir="indicadores"]');
    await page.waitForSelector("#pj-indicadores .pj-ind");
    assert.match((await texto("#pj-indicadores")).replace(/\u00a0/g, " "), /Follow-up\s+\d+\s+R\$ 98\.215,28[\s\S]*1 com aceite do cliente · 2 perdida\(s\)[\s\S]*só no dia em que vence/);
    if (process.env.FOTO) await page.screenshot({ path: process.env.FOTO.replace(".png", "-ind.png"), fullPage: true });
    await page.fill("#pj-aviso-dias", "5"); await page.click("#pj-btn-aviso");
    await page.waitForFunction(() => /5 dia\(s\) antes/.test(document.getElementById("pj-indicadores").textContent));
    await page.click('.pc-bar [data-ir="lista"]');
    await page.waitForSelector('#pj-quadro [data-col="followup"] > .kb-card');
    console.log("ok - CRM: próxima ação, contato A/C, valor, atividade, atraso, espera e indicadores");

    // Revisão só de preço: a Engenharia devolve com 1 toque
    await age("followup", "revisar", "Desconto pedido");
    await age("revisao", "retornar", "Só o preço", { so_comercial: true });
    await entrar("beto", ["engenharia"], "Engenharia");
    await page.evaluate(() => { PJ.quadro = "engenharia"; return carregarProjetos(); });
    await page.waitForSelector('#pj-lado [data-acao="sem_mudanca"]');
    assert.ok(await page.isHidden('.pc-bar [data-ir="indicadores"]'), "Engenharia não vê indicadores");
    await age("recebido", "sem_mudanca");
    await abreLado("devolvido"); await page.click("#pj-lado-abrir");
    await page.waitForSelector("#pj-detalhe:not([hidden])");
    assert.ok(await page.isHidden("#pj-crm"), "Engenharia não vê o acompanhamento comercial");
    await entrar("real", ["admin"], "Administrador");
    Object.assign(S.projetos[0], { etapa: "followup" });
    await page.evaluate(() => { PJ.quadro = "comercial"; return carregarProjetos(); });
    await page.waitForSelector('#pj-quadro [data-col="followup"] .kb-card');
    console.log("ok - revisão só de preço: devolvida pela Engenharia com 1 toque");
    await age("followup", "revisar", "Cliente quer lança maior");
    await age("revisao", "fork", "Opção com lança de 75 m");
    assert.match(await col("followup"), /Obra Sul/, "a atual volta para onde estava");
    assert.match(await col("aguardando_engenharia"), /Proposta 2, fork da 1/); await abreLado("aguardando_engenharia"); assert.match(await texto("#pj-lado"), /Opção com lança de 75 m/);
    // Arrastar no computador: Follow-up → Preparar AS; coluna que não vale (Emitir AS) ignora
    await page.setViewportSize({ width: 1500, height: 900 });
    const cartao = '#pj-quadro [data-col="followup"] .kb-card';
    await page.dragAndDrop(cartao, '#pj-quadro [data-col="emitir_as"] .kb-tit');
    assert.match(await col("followup"), /Obra Sul/);
    // Aceite: só com a proposta oficial emitida; com duas opções, pergunta qual; o documento é obrigatório
    Object.assign(S.projetos[0], { opcoes_proposta: [{ id: "7", rotulo: "Opção 1" }, { id: "8", rotulo: "Opção 2" }] }); await page.evaluate(() => carregarProjetos()); await page.waitForSelector(cartao);
    await page.dragAndDrop(cartao, '#pj-quadro [data-col="preparar_as"] .kb-tit');
    await page.fill("#pj-acao-campos-aceite_por", "João Silva"); await page.selectOption("#pj-acao-campos-opcao", "8"); await page.click("#pj-acao-ok"); assert.match(await texto("#pj-acao-erro"), /documento de aceite/);
    await page.fill("#pj-acao-campos-aceite_doc", "\\\\srv\\aceite.pdf"); await page.click("#pj-acao-ok");
    await page.waitForSelector('#pj-quadro [data-col="preparar_as"] .kb-card');
    assert.deepStrictEqual([S.projetos[0].aceite_em, S.projetos[0].aceite_por, S.projetos[0].aceite_doc], [HOJE, "João Silva", "\\\\srv\\aceite.pdf"]);
    if (process.env.FOTO) await page.screenshot({ path: process.env.FOTO, fullPage: true });
    // Celular: só o aviso; o resto do app continua
    await page.setViewportSize({ width: 390, height: 844 });
    assert.ok(await page.isVisible(".pc-aviso") && await page.isHidden("#pj-quadro") && await page.isHidden(".pc-bar"), "tela pequena: abra no PC");
    await page.setViewportSize({ width: 1366, height: 900 });
    await age("aguardando_engenharia", "perder", "10% acima", { motivo_tipo: "preco", concorrente: "Grua Y" });
    assert.match(await col("perdido"), /Proposta 2/); await abreLado("perdido"); assert.match(await texto("#pj-lado"), /Preço: 10% acima/);
    assert.strictEqual(await page.locator('#pj-lado [data-acao="emitir"]').count(), 0);
    console.log("ok - Kanban: pendência, resposta, aprovação do admin, fork em paralelo, arrastar e perda com motivo");

    // H) Ativo e sem grupo
    await entrar("caio", ["ativo"], "Controle de ativo");
    assert.deepStrictEqual(await menu(), ["consulta", "equipamento", "acessorios", "autorizacoes", "dashboard", "estoquelocal", "inventario", "cadastro", "cadacess", "cadastros"]);
    assert.deepStrictEqual(erros, [], "sem erro de página ao trocar de grupo");
    assert.ok(await page.isVisible("#btn-sino"), "o Controle de ativo recebe o aviso da AS");
    await entrar("dora", [], "Sem grupo: só consulta");
    assert.deepStrictEqual(await menu(), ["consulta", "equipamento", "acessorios"]);
    console.log("ok - Controle de ativo: inventário sem Projetos; sem grupo: só consulta");

    assert.deepStrictEqual(erros, []);
    console.log("\nprojetos-tela OK");
  } finally {
    await b.close();
    servidor.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
