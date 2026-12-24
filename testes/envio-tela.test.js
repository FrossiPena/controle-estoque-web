// Teste das telas 6) Envio de grua e 7) Cadastros, no navegador:
//   node testes/envio-tela.test.js
// Supabase simulado (Auth + função "romaneio" em memória; a prévia usa o configurador de verdade com dados
// inventados). Confere a ligação das telas: novo envio → prévia → salvar → romaneio → leitura (ok, mover, fora do
// envio com CONFIRMO, não encontrada → ajuste) → dados da carreta → confirmar; Cadastros lista e salva; consulta não vê.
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

(async () => {
  const { montarLista, distribuirVeiculos } =
    await import(pathToFileURL(path.join(RAIZ, "supabase", "functions", "_shared", "configurador.mjs")).href);
  const { telasDoUsuario, cadastrosDoUsuario } = await import(pathToFileURL(path.join(RAIZ, "supabase", "functions", "_shared", "acesso.mjs")).href);

  // ---------- Dados inventados ----------
  const M = "Grua X 10";
  const relacaoItens = [
    { codigo: "C051.023-611.111", descricao: "LANÇA 1 - PÉ", grupo: "LANÇA", linha: 5, gt: "", qtd: { "50m": 1 } },
    { codigo: "C051.001-621.111", descricao: "LANÇA 2", grupo: "LANÇA", linha: 6, gt: "", qtd: { "50m": 2 } },
  ];
  const regras = [{ modelo: M, componente: "torre", altura_m: 20.7, base: "CHUMBADOR X", telescopagem: false, codigo: "C028047332111", quantidade: 2, ordem: 1 }];
  const pecas = {
    C051023611111: { descricao: "LANÇA 1 - PÉ", peso_kg: 3100, comp_m: 12 },
    C051001621111: { descricao: "LANÇA 2", peso_kg: 2000, comp_m: 10 },
    C028047332111: { descricao: "TORRE 4,14", peso_kg: null, comp_m: 4.14, codigo_exibicao: "C028.047-332.111" },
  };
  const frota = [{ nome: "Carreta 12 m", comp_util_m: 12, carga_max_kg: 27000, padrao: true }, { nome: "Prancha", comp_util_m: 10 }];
  // Peças físicas: código 9 + ID → Código C
  const fisicas = { "111|1": "C051023611111", "222|2": "C051001621111", "222|3": "C051001621111", "333|3": "C099000000001" };

  // ---------- Estado da função simulada ----------
  const S = { papeis: ["admin"], usuario: "real", envios: [], roms: [], leituras: [], fotos: 0, chamadas: [], cad: [] };
  const lidos = (rid, cod) => S.leituras.filter(l => l.romaneio_id === rid && l.codigo === cod).reduce((t, l) => t + (l.qtd || 1), 0);
  const MODOS = {
    me: () => ({ usuario: S.usuario, papeis: S.papeis, telas: telasDoUsuario(S.papeis), cadastros: cadastrosDoUsuario(S.papeis) }),
    opcoes: () => ({ autorizacoes: S.autorizacoes, modelos_todos: [M, "Grua Y"], empresas: [{ id: 7, nome: "Empresa A", cidade: "Cidade", uf: "MG" }], modelos: [{ nome: M, lancas: ["50m", "45m"] }], gts: [{ gt: "GT-10", modelo: M }],
      bases: [{ modelo: M, base: "CHUMBADOR X" }], torres: [{ modelo: M, base: "CHUMBADOR X", telescopagem: false, altura_m: 20.7 }],
      lastros: [], frota, clientes: [{ id: 1, tipo: "empresa", nome: "S11D", endereco_envio: "Canaã dos Carajás - PA" },
                { id: 2, tipo: "obra", pai_id: 1, nome: "Mina Norte", endereco_envio: "Estrada da Mina, km 5" }], transportadoras: [{ id: 3, nome: "Cat Log" }, { id: 4, nome: "Transcarga" }], motoristas: [], placas: [] }),
    previa: (p) => {
      const cfg = { ...p.cfg, lanca_m: Number(p.cfg.lanca_m), altura_m: p.cfg.altura_m == null ? null : Number(p.cfg.altura_m) };
      S.ultimaPrevia = p;
      // Retorno/transferência: as peças que constam na obra de origem
      const daObra = p.tipo && p.tipo !== "remessa" && !p.itens;
      const r = p.itens ? { itens: p.itens.filter(i => i.qtd > 0), avisos: [] }
        : daObra ? { itens: [{ codigo: "C051001621111", codigoExib: "C051.001-621.111", descricao: "LANÇA 2", qtd: 2 }], avisos: [] }
        : montarLista(cfg, { relacaoItens, regras, pecas });
      const d = distribuirVeiculos(r.itens, pecas, frota);
      const medidas = Object.fromEntries(Object.entries(pecas).map(([k, v]) => [k, { comp_m: v.comp_m, peso_kg: v.peso_kg }]));
      return { cfg, tipo: p.tipo, pecasOrigem: daObra ? 2 : undefined, itens: r.itens, avisos: r.avisos, veiculos: d.veiculos, avisosDistribuicao: d.avisos, pecas: medidas, frota };
    },
    salvar_envio: (p) => {
      if (p.projeto_id && p.cfg.gt !== "GT-10" && !p.confirmar_gt) return { ok: false, error: "a AS 7 define a GT-10, e o envio está com a " + p.cfg.gt, pedeGt: true };
      const id = S.envios.length + 1;
      S.ultimoEnvio = p;
      S.envios.push({ id, tipo: p.tipo, origem: p.origem_cliente_id ? "Mina Norte" : null, cliente: p.cliente, obra: p.tipo === "retorno" ? "Real Guindastes" : p.obra, gt: p.cfg.gt, modelo: p.cfg.modelo, lanca_m: p.cfg.lanca_m, status: "aberto", criado_por: "real", criado_em: new Date().toISOString() });
      p.veiculos.forEach((v, k) => S.roms.push({ id: S.roms.length + 1, envio_id: id, numero: k + 1, veiculo: v.tipo, status: "planejado",
        itens: v.itens.map(i => ({ codigo: i.codigo, codigo_exibicao: i.codigoExib, descricao: i.descricao, qtd: i.qtd, forro: i.forro, filha: i.filha, origem: "plano" })) }));
      return { id, romaneios: p.veiculos.length };
    },
    envios: () => ({ envios: S.envios.map(e => ({ ...e, romaneios: S.roms.filter(r => r.envio_id === e.id).length, confirmados: 0,
      por_status: S.roms.filter(r => r.envio_id === e.id).reduce((m, r) => (m[r.status] = (m[r.status] || 0) + 1, m), {}),
      previstas: 0, lidas: S.leituras.length })) }),
    envio: (p) => ({ as: S.asDoEnvio || null, envio: S.envios.find(e => e.id === p.id), romaneios: S.roms.filter(r => r.envio_id === p.id).map(r => ({
      id: r.id, numero: r.numero, veiculo: r.veiculo, status: r.status, previstas: r.itens.reduce((s, i) => s + i.qtd, 0),
      lidas: S.leituras.filter(l => l.romaneio_id === r.id).length, peso_kg: 0, comp_m: 0,
      itens: p.detalhe ? r.itens.filter(i => i.qtd > 0).map(i => ({ ...i, lidos: lidos(r.id, i.codigo) })) : undefined })) }),
    mover_item: (p) => {
      const de = S.roms.find(x => x.id === p.de);
      if (p.para === "limbo" && !S.roms.some(x => x.envio_id === de.envio_id && x.numero === 0))
        S.roms.push({ id: S.roms.length + 1, envio_id: de.envio_id, numero: 0, veiculo: null, status: "planejado", itens: [] });
      const para = p.para === "limbo" ? S.roms.find(x => x.envio_id === de.envio_id && x.numero === 0) : S.roms.find(x => x.id === p.para);
      S.paraLimbo = (S.paraLimbo || 0) + (p.para === "limbo" ? 1 : 0);
      if (![de, para].every(r => r && ["planejado", "iniciado"].includes(r.status))) return { ok: false, error: "romaneio não está em carga" };
      const it = de.itens.find(i => i.codigo === p.codigo), livre = it ? it.qtd - lidos(de.id, p.codigo) : 0;
      if (!(p.qtd > 0 && p.qtd <= livre)) return { ok: false, error: `dá para mover até ${livre}` };
      it.qtd -= p.qtd;
      const ja = para.itens.find(i => i.codigo === p.codigo);
      if (ja) ja.qtd += p.qtd; else para.itens.push({ ...it, qtd: p.qtd, origem: "movido" });
      S.movidos = (S.movidos || 0) + 1;
      return {};
    },
    romaneio: (p) => {
      const r = S.roms.find(x => x.id === p.id), e = S.envios.find(x => x.id === r.envio_id);
      return { romaneio: { ...r, cliente: e.cliente, gt: e.gt, modelo: e.modelo, envio_tipo: e.tipo || "remessa",
                           patio_nome: r.patio_id ? `Real · Pátio ${r.patio_id}` : null },
        patios: [1, 2, 3, 4].map(n => ({ id: n, nome: `Real · Pátio ${n}`, numero: String(n) })),
        itens: r.itens.map(i => ({ ...i, lidos: lidos(r.id, i.codigo) })),
        leituras: S.leituras.filter(l => l.romaneio_id === r.id).map((l, k) => ({ id: k + 1, quando: "12/11 10:00", usuario: "real", ...l })),
        fotos: S.fotoFake ? [{ id: 1, url: "data:," }] : [], outros: S.roms.filter(x => x.envio_id === r.envio_id && x.id !== r.id && x.numero !== 0).map(x => ({ id: x.id, numero: x.numero, veiculo: x.veiculo, status: x.status })),
        limbo: (lb => ({ id: lb ? lb.id : null, itens: lb ? lb.itens.filter(i => i.qtd > 0) : [] }))(S.roms.find(x => x.envio_id === r.envio_id && x.numero === 0 && x.id !== r.id)),
        historico: [] };
    },
    ler_peca: (p) => {
      const r = S.roms.find(x => x.id === p.romaneio_id);
      if (!p.id_individual) {   // sem ID: código 9 + quantidade
        if (p.codigo9 !== "555") return { ok: false, error: "código 9 sem Código C", naoEncontrada: true, semId: true };
        if (!r.itens.some(i => i.codigo === "C555")) r.itens.push({ codigo: "C555", codigo_exibicao: "C555", descricao: "PINO SEM ID", qtd: 0, origem: "manual" });
        r.itens.find(i => i.codigo === "C555").qtd += p.qtd;
        S.leituras.push({ romaneio_id: r.id, codigo9: p.codigo9, id_individual: null, qtd: p.qtd, codigo: "C555", manual: p.manual });
        return { codigo: "C555", descricao: "PINO SEM ID", qtd: p.qtd, aviso: "saldo só da GT-99: será realocada para GT-10" };
      }
      if (S.leituras.some(l => l.codigo9 === p.codigo9 && l.id_individual === p.id_individual)) return { ok: false, error: "já conferida", duplicada: true };
      const cod = fisicas[`${p.codigo9}|${p.id_individual}`];
      if (!cod) return { ok: false, error: "peça não encontrada na MachineCards nem nos ajustes", naoEncontrada: true };
      const aqui = r.itens.find(i => i.codigo === cod && i.qtd > lidos(r.id, cod));
      if (!aqui) {
        const outro = S.roms.find(x => x.id !== r.id && x.envio_id === r.envio_id && x.itens.some(i => i.codigo === cod && i.qtd > lidos(x.id, cod)));
        if (outro && !p.mover) return { ok: false, error: `peça prevista no romaneio ${outro.numero}`, pedeMover: true };
        if (outro) { outro.itens.find(i => i.codigo === cod).qtd--; const it = r.itens.find(i => i.codigo === cod);
          if (it) it.qtd++; else r.itens.push({ codigo: cod, descricao: "movida", qtd: 1, origem: "movido" }); }
        else if (p.confirmo !== "CONFIRMO") return { ok: false, error: "peça fora do envio", foraDoEnvio: true, pedeConfirmo: true };
        else r.itens.push({ codigo: cod, codigo_exibicao: cod, descricao: "PEÇA EXTRA", qtd: 1, origem: "manual" });
      }
      S.leituras.push({ romaneio_id: r.id, codigo9: p.codigo9, id_individual: p.id_individual, codigo: cod, manual: p.manual });
      r.status = "iniciado";
      return { codigo: cod, descricao: pecas[cod]?.descricao || "PEÇA EXTRA" };
    },
    editar_romaneio: (p) => { Object.assign(S.roms.find(x => x.id === p.id), p); return {}; },
    solicitar_nota: (p) => { const r = S.roms.find(x => x.id === p.id); if (r.status !== "conferido") return { ok: false, error: "não conferido" }; r.status = "aguardando_nota"; return {}; },
    concluir: (p) => { const r = S.roms.find(x => x.id === p.id); if (!p.nota_fiscal) return { ok: false, error: "informe o número da nota fiscal" };
      r.status = "concluido"; r.nota_fiscal = p.nota_fiscal; return { envioConcluido: false, avisos: ["1 unidade(s) sem saldo na origem"] }; },
    excluir_envio: (p) => {
      if (p.escopo === "geral" && p.confirmo !== "EXCLUIR") return { ok: false, error: "digite EXCLUIR" };
      const alvo = S.roms.filter(r => r.envio_id === p.envio_id && r.status !== "excluido" && (p.escopo === "geral" || r.status === "planejado"));
      alvo.forEach(r => { r.status = "excluido"; r.status_motivo = p.motivo; });
      S.exclusoes = (S.exclusoes || []).concat([{ escopo: p.escopo, n: alvo.length }]);
      return { excluidos: alvo.length, envio: S.roms.every(r => r.envio_id !== p.envio_id || r.status === "excluido") ? "excluido" : "aberto" };
    },
    confirmar: (p) => {
      const r = S.roms.find(x => x.id === p.id);
      const faltas = r.itens.filter(i => lidos(r.id, i.codigo) < i.qtd).map(i => i.descricao);
      if (faltas.length && !p.justificativa) return { ok: false, error: "há peças não conferidas: justifique ou confira", faltas };
      if (!r.placa_cavalo) return { ok: false, error: "falta preencher: placa do cavalo" };
      if (!r.patio_id) return { ok: false, error: "falta preencher: pátio de saída" };
      r.status = "conferido"; r.justificativa = p.justificativa;
      return { faltas };
    },
    auditoria_listar: () => ({ tabelas: [{ nome: "gruas", texto: "Cadastro: Cada grua da frota (GT): modelo" }], linhas: [
      { em: "2026-12-23T12:00:00Z", usuario: "maria", tabela: "gruas", chave: "GT-10", acao: "mudou", antes: { situacao: null, obs: "" }, depois: { situacao: "ativa", obs: "<b>oi</b>" } },
      { em: "2026-12-22T12:00:00Z", usuario: "real", tabela: "clientes", chave: "3", acao: "incluiu", antes: null, depois: { nome: "X" } }] }),
    cad_listar: (p) => (S.ultimaBusca = p.busca, false) ? null : p.tabela === "gruas" ? ({ podeEditar: S.papeis.includes("ativo") || S.papeis.includes("admin"), total: 1,
      colunas: ["gt", "modelo", "numero_serie", "ano", "situacao", "empresa_id", "sapiens", "obs"], linhas: [{ gt: "GT-10", modelo: M, situacao: "ativa", empresa_id: 7 }] }) : p.tabela === "transportadoras" ? ({ podeEditar: true, total: 0, linhas: [],
        colunas: ["id", "nome", "cnpj", "contato_nome", "contato_telefone", "email_nf", "ativo"] }) : p.tabela === "motoristas" ? ({ podeEditar: true, total: 1,
        linhas: [{ id: 9, cpf: "52998224725", nome: "Elon Silva Musk", ativo: true }],
        colunas: ["id", "cpf", "nome", "celular", "celular2", "transportadora_id", "placa_cavalo", "placa_carreta1", "placa_carreta2", "ativo"] })
      : p.tabela === "transportadoras" ? ({ podeEditar: true, total: 0, colunas: ["id", "nome", "cnpj", "ativo"], linhas: [] })
      : p.tabela === "clientes" ? ({ podeEditar: true, total: 1,
      colunas: ["id", "tipo", "pai_id", "cnpj", "razao_social", "nome_fantasia", "nome", "endereco_envio", "cidade", "uf", "cep", "obs", "ativo"],
      linhas: [{ id: 7, tipo: "empresa", nome: "Construtora X", cnpj: "11222333000181", ativo: true },
               { id: 8, tipo: "obra", pai_id: 7, nome: "Obra Sul", cidade: "Betim", uf: "MG", ativo: true }] }) : ({ colunas: ["codigo", "codigo_exibicao", "descricao", "peso_kg", "cad_pid", "heff_m", "snu", "sno", "pendencias"], podeEditar: true, total: 1,
      linhas: [{ codigo: "C051023611111", codigo_exibicao: "C051.023-611.111", descricao: "LANÇA 1 - PÉ", peso_kg: 3100, pendencias: "peso_kg diferente entre abas",
                 cad_pid: 60190000, heff_m: 4.14, snu: ["21HC290", "256HC"], sno: ["185HC", "21HC290", "256HC"] }] }),
    cad_salvar: (p) => { S.cad.push(p); return {}; },
    // Livro: 222/2 foi na remessa para a Mina Norte (e foi estornada uma vez); 555 sem ID no pátio 3 e na obra
    historico_codigo: (p) => (S.ultimoHist = p, { codigo9: p.codigo9, id_individual: p.id_individual && p.id_individual !== "0" ? p.id_individual : null,
      peca: { codigo: "C051001621111", codigoExib: "C051.001-621.111", descricao: "LANÇA 2" },
      onde: [{ local_id: 5, local_nome: "Mina Norte", local_tipo: "obra", gt: "GT-10", codigo9: p.codigo9, id_individual: "2", qtd: 1, desde: "2026-11-20T13:00:00Z" },
             { local_id: 3, local_nome: "Real · Pátio 3", local_tipo: "patio", gt: null, codigo9: p.codigo9, id_individual: null, qtd: 4, desde: "2026-11-01T10:00:00Z" },
             { local_id: 3, local_nome: "Real · Pátio 3", local_tipo: "patio", gt: "GT-10", codigo9: p.codigo9, id_individual: null, qtd: 2, desde: "2026-11-01T10:00:00Z" }],
      emTransito: [{ envio_id: 2, numero: 1, status: "aguardando nota", destino: "Obra B", qtd: 3, id_individual: null }],
      historico: [
        { id: 3, tipo: "remessa", data: "2026-11-20T13:00:00Z", de: "Real · Pátio 1", para: "Mina Norte", gt_de: "GT-10", gt_para: "GT-10",
          qtd: 1, id_individual: "2", envio_id: 1, nota_fiscal: "4567", usuario: "real", estornada: false },
        { id: 2, tipo: "estorno", data: "2026-11-19T13:00:00Z", de: "Mina Norte", para: "Real · Pátio 1", gt_de: "GT-10", gt_para: "GT-10",
          qtd: 1, id_individual: "2", envio_id: 1, usuario: "admin", obs: "estorno: reaberto", estornada: false },
        { id: 1, tipo: "remessa", data: "2026-11-18T13:00:00Z", de: "Real · Pátio 1", para: "Mina Norte", gt_de: "GT-10", gt_para: "GT-10",
          qtd: 1, id_individual: "2", envio_id: 1, usuario: "real", estornada: true }] }),
    saldo_locais: () => ({ emTransito: 3, semOrigem: 1, gts: ["GT-10", "GT-99"], locais: [
      { local_id: 3, tipo: "patio", nome: "Real · Pátio 3", numero: "3", unidades: 6, codigos: 1, gts: 2, negativos: 0 },
      { local_id: 5, tipo: "obra", nome: "Mina Norte", unidades: 2, codigos: 2, gts: 1, negativos: 1 }] }),
    saldo_local: (p) => ({ local: { id: p.local_id, tipo: "obra", nome: "Mina Norte" }, pecas: [
      { codigo9: "222", id_individual: "2", gt: "GT-10", qtd: 1, codigo: "C051001621111", codigoExib: "C051.001-621.111", descricao: "LANÇA 2", desde: "2026-11-20T13:00:00Z" },
      { codigo9: "111", id_individual: null, gt: "GT-10", qtd: 1, codigo: "C051023611111", codigoExib: "C051.023-611.111", descricao: "LANÇA 1 - PÉ", desde: "2026-11-20T13:00:00Z" },
      { codigo9: "555", id_individual: null, gt: null, qtd: -2, codigo: "C555", codigoExib: "C555", descricao: "PINO SEM ID", desde: "2026-11-20T13:00:00Z" }] }),
    saldo_gt: (p) => ({ gt: p.gt, pecas: [
      { local_nome: "Mina Norte", local_tipo: "obra", codigo9: "222", id_individual: "2", gt: p.gt, qtd: 1, codigoExib: "C051.001-621.111", descricao: "LANÇA 2", desde: "2026-11-20" },
      { local_nome: "Real · Pátio 3", local_tipo: "patio", codigo9: "555", id_individual: null, gt: p.gt, qtd: 2, codigoExib: "C555", descricao: "PINO SEM ID", desde: "2026-11-01" }] }),
    cad_excluir: (p) => { S.cad.push({ excluir: p }); return { acao: "desativado (já usado em envio/cadastro)" }; },
  };

  await new Promise(r => servidor.listen(0, r));
  const url = `http://localhost:${servidor.address().port}/index.html`;
  const b = await chromium.launch();
  try {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
    await ctx.addInitScript(g => { if (!localStorage.getItem("ce_auth")) localStorage.setItem("ce_auth", JSON.stringify(g)); }, GUARDADO("real"));
    await ctx.route("https://unpkg.com/**", r => r.fulfill({ body: "", contentType: "text/javascript" }));
    await ctx.route("https://brasilapi.com.br/**", r => r.fulfill({ headers: { "Access-Control-Allow-Origin": "*" }, contentType: "application/json",
      body: JSON.stringify({ cnpj: "11222333000181", razao_social: "CONSTRUTORA X S/A", nome_fantasia: "", descricao_tipo_de_logradouro: "AVENIDA",
        logradouro: "BRASIL", numero: "100", bairro: "CENTRO", municipio: "BELO HORIZONTE", uf: "MG", cep: "30000000",
        descricao_situacao_cadastral: "ATIVA" }) }));
    await ctx.route("https://*.supabase.co/**", r => {
      const req = r.request(), u = new URL(req.url());
      const cab = { "Access-Control-Allow-Origin": "*" };
      if (req.method() === "OPTIONS") return r.fulfill({ status: 204, headers: { ...cab, "Access-Control-Allow-Headers": "*" } });
      if (u.pathname === "/auth/v1/token") return r.fulfill({ headers: cab, contentType: "application/json", body: JSON.stringify(TOKEN()) });
      if (u.pathname === "/functions/v1/romaneio") {
        const p = JSON.parse(req.postData());
        S.chamadas.push(p.modo);
        const fn = MODOS[p.modo];
        const out = fn ? fn(p) : { ok: false, error: "modo " + p.modo };
        return r.fulfill({ headers: cab, contentType: "application/json", body: JSON.stringify(out.ok === false ? out : { ok: true, ...out }) });
      }
      r.fulfill({ status: 404, body: "" });
    });

    await rotaGoogle(ctx);
    const page = await ctx.newPage();
    const erros = [];
    page.on("pageerror", e => erros.push(e.message));
    page.on("dialog", d => d.accept());
    await page.goto(url);
    const texto = sel => page.locator(sel).innerText();

    // A) Menu e lista
    await page.evaluate(() => showScreen("envio"));
    await page.waitForFunction(() => /Grupos: Administrador/.test(document.getElementById("env-status").textContent));
    assert.ok(await page.isVisible("#env-btn-novo"));
    assert.match(await texto("#env-envios"), /Nenhum envio com romaneio nos status marcados/);
    assert.deepStrictEqual(await page.$$eval("#env-filtro input:checked", l => l.map(i => i.value)),
      ["planejado", "iniciado", "conferido", "aguardando_nota"], "filtro padrão");
    assert.strictEqual(await page.locator("#env-filtro input").count(), 7);
    console.log("ok - Envio de grua: entra no Supabase, mostra papéis e lista vazia");

    // B) Novo envio → prévia → salvar
    await page.click("#env-btn-novo");
    await page.fill("#env-cliente", "S11D");
    await page.dispatchEvent("#env-cliente", "change");
    assert.strictEqual(await page.inputValue("#env-endereco"), "Canaã dos Carajás - PA", "endereço do cadastro do cliente");
    assert.deepStrictEqual(await page.locator("#env-obra option").allInnerTexts(), ["S11D (o próprio cliente)", "Mina Norte"]);
    assert.strictEqual(await page.inputValue("#env-obra"), "1", "começa com o próprio cliente");
    await page.selectOption("#env-obra", "2");
    assert.strictEqual(await page.inputValue("#env-endereco"), "Estrada da Mina, km 5", "endereço da obra");
    // + Adicionar obra: cadastra ligada ao cliente
    await page.click("#env-btn-add-obra");
    await page.fill("#env-nova-obra-nome", "Mina Sul");
    await page.click("#env-btn-salvar-obra");
    await page.waitForFunction(() => /Obra Mina Sul cadastrada/.test(document.getElementById("env-status").textContent));
    const novaObra = S.cad[S.cad.length - 1];
    assert.strictEqual(novaObra.dados.tipo, "obra"); assert.strictEqual(novaObra.dados.pai_id, 1);
    await page.selectOption("#env-obra", "2");
    await page.selectOption("#env-gt", "GT-10");
    assert.strictEqual(await page.inputValue("#env-modelo"), M, "modelo vem do GT");
    await page.selectOption("#env-lanca", "50m");
    await page.selectOption("#env-base", "CHUMBADOR X");
    await page.selectOption("#env-altura", "20.7");
    await page.click("#env-btn-previa");
    await page.waitForSelector("#env-previa:not([hidden])");
    assert.match(await texto("#env-itens"), /LANÇA 2/);
    assert.match(await texto("#env-itens"), /TORRE 4,14/);
    assert.match(await texto("#env-veiculos"), /Carreta 12 m/);
    // Divergência: código + descrição, link para o cadastro da peça e volta sem perder o formulário
    assert.ok(await page.isVisible("#env-diverg"));
    assert.match(await page.locator("#env-avisos").innerText(), /C028047332111 · TORRE 4,14: sem peso|C028.047-332.111 · TORRE 4,14: sem peso/);
    await page.click("#env-avisos .env-diverg-link");
    await page.waitForSelector("#screen-cadastros:not([hidden])");
    assert.strictEqual(await page.inputValue("#cad-busca"), "C028047332111");
    assert.strictEqual(S.ultimaBusca, "C028047332111");
    await page.click("#cad-voltar-envio");
    await page.waitForSelector("#env-novo:not([hidden])");
    assert.strictEqual(await page.inputValue("#env-cliente"), "S11D", "formulário mantido");
    assert.ok(await page.isVisible("#env-previa"));
    const nVeic = (await page.locator("#env-veiculos .eq-item").count());
    // Edita a quantidade da lança 2 para 1 e redistribui
    const idx = await page.evaluate(() => ENV.previa.itens.findIndex(i => i.codigo === "C051001621111"));
    await page.fill(`#env-qtd-${idx}`, "1");
    await page.click("#env-btn-redistribuir");
    await page.waitForFunction(n => document.querySelectorAll("#env-veiculos .eq-item").length === n - 1, nVeic);
    await page.fill(`#env-qtd-${idx}`, "2");
    await page.click("#env-btn-redistribuir");
    await page.waitForFunction(n => document.querySelectorAll("#env-veiculos .eq-item").length === n, nVeic);
    // Arrastar (mouse): 1 TORRE do veículo 1 para o veículo da LANÇA 2 → passa de 12 m e fica vermelho
    const arrastar = async (de, para) => {
      const a = await de.boundingBox(), b = await para.boundingBox();
      await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
      await page.mouse.down();
      await page.mouse.move(a.x + 40, a.y + 40, { steps: 3 });
      await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 8 });
      await page.mouse.up();
    };
    const veic = k => page.locator("#env-veiculos .env-veiculo").nth(k);
    const kLanca2 = await page.evaluate(() => ENV.previa.veiculos.findIndex(v => v.itens.some(i => i.codigo === "C051001621111")));
    const torresAntes = await page.evaluate(() => ENV.previa.veiculos[0].itens.find(i => i.codigo === "C028047332111").qtd);
    assert.strictEqual(torresAntes, 2);
    await arrastar(veic(0).locator(".env-alca").first(), veic(kLanca2));
    await page.waitForFunction(k => ENV.previa.veiculos[k].itens.some(i => i.codigo === "C028047332111"), kLanca2);
    assert.strictEqual(await page.evaluate(() => ENV.previa.veiculos[0].itens.find(i => i.codigo === "C028047332111").qtd), 1, "arrastar move 1 unidade");
    assert.strictEqual(await page.evaluate(k => ENV.previa.veiculos[k].comp_usado, kLanca2), 14.14, "comprimento recalculado");
    assert.match(await veic(kLanca2).getAttribute("class"), /env-excedido/);
    assert.match(await veic(kLanca2).innerText(), /passou do comprimento útil/);
    assert.ok(await page.isVisible("#env-previa-editada"));
    // "Mover para…" (sem arrastar): devolve a torre ao veículo 1
    const linhaTorre = veic(kLanca2).locator(".env-peca-linha", { hasText: "TORRE" });
    await linhaTorre.locator("text=Mover para…").click();
    await linhaTorre.locator(".env-mover select").selectOption("0");
    await linhaTorre.locator(".env-mover button").click();
    await page.waitForFunction(() => ENV.previa.veiculos[0].itens.find(i => i.codigo === "C028047332111").qtd === 2);
    assert.doesNotMatch(await veic(kLanca2).getAttribute("class"), /env-excedido/);
    // Veículo vazio: aparece, mas não é salvo
    await page.selectOption("#env-previa-tipo", "Prancha");
    await page.click("#env-btn-previa-veiculo");
    assert.strictEqual(await page.locator("#env-veiculos .env-veiculo").count(), nVeic + 1);
    console.log("ok - prévia: arrastar 1 unidade (mouse), recálculo e aviso de excesso, Mover para…, veículo vazio");
    await page.click("#env-btn-salvar");
    await page.waitForSelector("#env-detalhe:not([hidden])");
    assert.strictEqual(S.ultimoEnvio.veiculos.length, nVeic, "veículo vazio não vai para o envio");
    assert.match(await texto("#env-det-titulo"), /S11D – GT-10/);
    assert.strictEqual(await page.locator("#env-romaneios .env-card").count(), nVeic);
    assert.strictEqual(S.ultimoEnvio.obra, "Mina Norte"); assert.strictEqual(S.ultimoEnvio.cliente_id, 2);
    // "+ Novo envio" de novo: formulário em branco (não traz o endereço do envio anterior)
    await page.click("#env-detalhe .env-voltar");
    await page.waitForSelector("#env-lista:not([hidden])");
    await page.click("#env-btn-novo");
    assert.strictEqual(await page.inputValue("#env-cliente"), "");
    assert.strictEqual(await page.inputValue("#env-endereco"), "", "endereço não vem do envio anterior");
    assert.ok(await page.isHidden("#env-previa"));
    await page.evaluate(() => abrirEnvioDetalhe(1));
    await page.waitForSelector("#env-detalhe:not([hidden])");
    // Vista detalhada: peças de cada romaneio; arrastar grava com mover_item
    await page.check("#env-detalhada");
    await page.waitForSelector("#env-romaneios .env-veiculo");
    assert.strictEqual(await page.locator("#env-romaneios .env-veiculo:not(.env-limbo)").count(), nVeic);
    assert.match(await page.locator("#env-romaneios .env-limbo").innerText(), /Sem carreta \(limbo\)/, "limbo aparece como alvo");
    const rom = k => page.locator("#env-romaneios .env-veiculo:not(.env-limbo)").nth(k);
    await arrastar(rom(0).locator(".env-alca").first(), rom(1));
    await page.waitForFunction(() => /movida/.test(document.getElementById("env-status").textContent));
    assert.strictEqual(S.movidos, 1);
    assert.strictEqual(S.roms[0].itens.find(i => i.codigo === "C028047332111").qtd, 1);
    assert.strictEqual(S.roms[1].itens.find(i => i.codigo === "C028047332111").qtd, 1);
    await page.waitForFunction(() => /1\/1 × |0\/1 × /.test(document.querySelectorAll("#env-romaneios .env-veiculo:not(.env-limbo)")[1]?.innerText || ""));
    await page.uncheck("#env-detalhada");
    await page.waitForSelector("#env-romaneios .env-card");
    console.log("ok - envio salvo: vista detalhada com arrastar (mover_item) e volta ao resumo");
    console.log(`ok - novo envio: cliente com endereço, GT → modelo, prévia (${nVeic} veículos), redistribuir, salvar`);

    // C) Romaneio com a LANÇA 2 (romaneio 2 ou 3) e leituras
    const rLanca2 = S.roms.find(r => r.itens.some(i => i.codigo === "C051001621111"));
    await page.locator("#env-romaneios .env-card").nth(rLanca2.numero - 1).click();
    await page.waitForSelector("#env-romaneio:not([hidden])");
    // Limbo: tira a LANÇA 2 da carreta sem destino e traz de volta pelo quadro "Itens não apropriados…"
    assert.ok(await page.isHidden("#env-limbo-sec"));
    const cardL2 = page.locator("#env-rom-itens .eq-item", { hasText: "LANÇA 2" });
    await cardL2.locator(".env-mover select").selectOption("limbo");
    await cardL2.locator(".env-mover button").click();
    await page.waitForSelector("#env-limbo-sec:not([hidden])");
    assert.match(await page.locator("#env-limbo-aviso").innerText(), /1 peça\(s\) deste envio sem carreta/);
    assert.match(await page.locator("#env-limbo-sec").innerText(), /Itens não apropriados a carreta alguma[\s\S]*1 × LANÇA 2/);
    assert.strictEqual(S.paraLimbo, 1);
    assert.strictEqual(S.roms.find(r => r.numero === 0).itens.find(i => i.codigo === "C051001621111").qtd, 1);
    await page.click("#env-limbo >> text=Trazer para esta carreta");
    await page.waitForSelector("#env-limbo-sec", { state: "hidden" });
    assert.ok(await page.isHidden("#env-limbo-aviso"));
    assert.strictEqual(S.roms.find(r => r.id === rLanca2.id).itens.find(i => i.codigo === "C051001621111").qtd, 1);
    console.log("ok - limbo: mover para nenhuma carreta, quadro na tela da carreta e trazer de volta");
    const ler = async (c9, id) => { await page.fill("#env-c9", c9); await page.fill("#env-id", id); await page.click("#env-btn-registrar");
      await page.waitForFunction(() => !/Conferindo/.test(document.getElementById("env-leitura-msg").textContent)); };
    await ler("222", "2");
    assert.match(await texto("#env-leitura-msg"), /OK: LANÇA 2/);
    assert.match(await texto("#env-rom-itens"), /1\/1 peças conferidas|1\/\d+ peças conferidas/);
    // Segunda LANÇA 2 está prevista em outro romaneio → pergunta mover
    await ler("222", "3");
    assert.match(await texto("#env-leitura-msg"), /prevista no romaneio/);
    await page.click("#env-leitura-acoes >> text=Mover para este romaneio");
    await page.waitForFunction(() => /OK: LANÇA 2/.test(document.getElementById("env-leitura-msg").textContent));
    // Fora do envio → CONFIRMO
    await ler("333", "3");
    assert.match(await texto("#env-leitura-msg"), /fora do envio/);
    await page.fill(".env-confirmo", "CONFIRMO");
    await page.click("#env-leitura-acoes >> text=Incluir mesmo assim");
    await page.waitForFunction(() => /OK: PEÇA EXTRA/.test(document.getElementById("env-leitura-msg").textContent));
    assert.match(await texto("#env-rom-itens"), /fora do plano/);
    // Peça sem ID: código 9 + quantidade (o campo quantidade só vale sem ID)
    await page.fill("#env-id", "7");
    assert.ok(await page.isDisabled("#env-qtd"), "com ID a quantidade é 1");
    await page.fill("#env-id", "");
    assert.ok(await page.isEnabled("#env-qtd"));
    await page.fill("#env-c9", "555"); await page.fill("#env-qtd", "2"); await page.click("#env-btn-registrar");
    await page.waitForFunction(() => /OK: 2 × PINO SEM ID/.test(document.getElementById("env-leitura-msg").textContent));
    assert.match(await texto("#env-leitura-msg"), /realocada para GT-10/);
    const lsi = S.leituras[S.leituras.length - 1];
    assert.deepStrictEqual([lsi.id_individual, lsi.qtd], [null, 2]);
    assert.match(await texto("#env-leituras"), /555 \(sem ID\) × 2/);
    assert.strictEqual(await page.inputValue("#env-qtd"), "1", "quantidade volta a 1");
    await ler("556", "");
    assert.match(await texto("#env-leitura-msg"), /sem Código C/);
    assert.strictEqual(await page.locator("#env-leitura-acoes >> text=Registrar ajuste").count(), 0, "sem ID não vai para o ajuste");
    // Não encontrada → Registrar ajuste abre a tela de ajuste e volta para o envio
    await ler("999", "9");
    assert.match(await texto("#env-leitura-msg"), /não encontrada/);
    await page.click("#env-leitura-acoes >> text=Registrar ajuste");
    await page.waitForSelector("#screen-ajuste:not([hidden])");
    assert.match(await texto("#aj-peca"), /999 · ID 9/);
    await page.click("#aj-voltar");
    await page.waitForSelector("#screen-envio:not([hidden])");
    console.log("ok - conferência: leitura ok, mover de outro romaneio, fora do envio com CONFIRMO, sem ID por quantidade, não encontrada → ajuste");

    // D) Dados da carreta e confirmar
    await page.evaluate(() => { envView("romaneio"); recarregarRomaneio(); });
    await page.waitForSelector("#env-romaneio:not([hidden])");
    assert.match(await page.locator("#env-confirmar-hint").innerText(), /Para confirmar, falta:[\s\S]*placa do cavalo[\s\S]*motorista[\s\S]*pátio de saída/);
    assert.match(await texto("#env-patio-label"), /Pátio de onde a carreta sai/);
    await page.click("#env-btn-confirmar");
    await page.waitForFunction(() => /não confirmado/.test(document.getElementById("env-status").textContent));
    assert.notStrictEqual(await page.getAttribute("#net-status", "data-estado"), "erro", "recusa não é erro de comunicação");
    await page.fill("#env-placa-cavalo", "abc1d23");
    await page.fill("#env-motorista", "Motorista Teste");
    await page.fill("#env-transp", "Cat Log");
    await page.selectOption("#env-patio", "3");
    S.fotoFake = true;
    await page.click("#env-btn-dados");
    await page.waitForFunction(() => /salvos/.test(document.getElementById("env-status").textContent));
    assert.strictEqual(S.roms.find(r => r.id === rLanca2.id).placa_cavalo, "abc1d23", "placa enviada (a função grava em maiúsculas)");
    assert.strictEqual(S.roms.find(r => r.id === rLanca2.id).patio_id, "3", "pátio enviado");
    assert.match(await texto("#env-rom-info"), /Real · Pátio 3/);
    await page.fill("#env-just", "teste");
    assert.ok(await page.isHidden("#env-confirmar-hint"), "com justificativa e dados, nada falta");
    await page.click("#env-btn-confirmar");
    await page.waitForFunction(() => /Romaneio conferido/.test(document.getElementById("env-status").textContent));
    await page.waitForSelector("#env-btn-pedir-nota");
    assert.ok(await page.isDisabled("#env-btn-registrar"), "romaneio conferido não aceita leitura");
    assert.ok(await page.isHidden("#env-confirmar-sec"));
    await page.click("#env-btn-pedir-nota");
    await page.waitForSelector("#env-btn-concluir");
    assert.match(await page.locator("#env-situacao").innerText(), /Aguardando nota/);
    await page.click("#env-btn-concluir");
    await page.waitForFunction(() => /nota fiscal/.test(document.getElementById("env-status").textContent));
    await page.fill("#env-nf-concluir", "35161");
    await page.click("#env-btn-concluir");
    await page.waitForFunction(() => /Situação: Concluído/.test(document.getElementById("env-situacao").textContent));
    assert.match(await texto("#env-status"), /Estoque: 1 unidade\(s\) sem saldo/);
    assert.strictEqual(S.roms.find(r => r.id === rLanca2.id).nota_fiscal, "35161");
    // Excluir envio: só planejados, depois geral com EXCLUIR
    await page.click(".env-voltar[data-voltar='detalhe']");
    await page.waitForSelector("#env-detalhe:not([hidden])");
    await page.click("#env-btn-excluir-envio");
    await page.fill("#env-excluir-motivo", "cliente adiou");
    await page.click("#env-btn-excluir-planejados");
    await page.waitForFunction(() => /excluído\(s\)/.test(document.getElementById("env-status").textContent));
    const planejados = S.exclusoes[0].n;
    assert.ok(planejados >= 1 && S.roms.find(r => r.id === rLanca2.id).status === "concluido", "só os planejados saem");
    await page.click("#env-btn-excluir-envio");
    await page.fill("#env-excluir-motivo", "cancelado");
    await page.click("#env-btn-excluir-geral");
    await page.waitForFunction(() => /EXCLUIR/.test(document.getElementById("env-status").textContent));
    await page.fill("#env-excluir-confirmo", "excluir");
    await page.click("#env-btn-excluir-geral");
    await page.waitForFunction(() => /Envio excluído/.test(document.getElementById("env-status").textContent));
    assert.ok(S.roms.every(r => r.status === "excluido"));
    // Lista: envio todo excluído some com o filtro padrão e aparece marcando "Excluído"
    await page.click("#env-detalhe .env-voltar");
    await page.waitForFunction(() => /Nenhum envio com romaneio/.test(document.getElementById("env-envios").textContent));
    await page.check("#env-f-excluido");
    await page.waitForFunction(() => /Romaneios: \d+ excluído/.test(document.getElementById("env-envios").textContent));
    await page.uncheck("#env-f-excluido");
    console.log("ok - status: conferido → aguardando nota → concluído (NF); excluir envio só planejados / geral com EXCLUIR");

    // E) Cadastros
    await page.evaluate(() => { document.getElementById("cad-lista").replaceChildren(); showScreen("cadastros"); });
    await page.waitForFunction(() => /grupos/.test(document.getElementById("cad-status").textContent));
    await page.waitForFunction(() => /peso_kg diferente/.test(document.getElementById("cad-lista").textContent));
    await page.click("#cad-lista .env-card");
    assert.strictEqual(await page.inputValue("#cad-f-snu"), "21HC290; 256HC");   // lista do encaixe vira texto com "; "
    assert.strictEqual(await page.inputValue("#cad-f-heff_m"), "4.14");
    await page.fill("#cad-f-peso_kg", "3150");
    await page.fill("#cad-f-sno", "185HC; 256HC");
    await page.click("#cad-btn-salvar");
    await page.waitForFunction(() => /Salvo/.test(document.getElementById("cad-status").textContent));
    const salvoPeca = S.cad.find(x => x.tabela === "pecas"); assert.strictEqual(salvoPeca.dados.peso_kg, "3150");
    assert.strictEqual(salvoPeca.dados.codigo, "C051023611111");
    assert.strictEqual(salvoPeca.dados.sno, "185HC; 256HC"); assert.strictEqual(salvoPeca.dados.snu, "21HC290; 256HC");
    console.log("ok - Cadastros: lista com pendência, edita e salva a peça (com o encaixe do CAD-Planer)");

    // Clientes: novo pelo CNPJ (BrasilAPI), obra com a construtora como pai, excluir
    await page.selectOption("#cad-tabela", "clientes");
    await page.waitForFunction(() => /Construtora X/.test(document.getElementById("cad-lista").textContent));
    await page.click("#cad-btn-novo");
    assert.ok(await page.isHidden("#cad-f-pai_id"), "empresa não mostra o campo da construtora");
    assert.ok(await page.$eval("#cad-f-cnpj", e => e.classList.contains("campo-invalido")), "CNPJ vazio do cliente fica vermelho");
    await page.fill("#cad-f-cnpj", "1122233300");
    assert.ok(await page.$eval("#cad-f-cnpj", e => e.classList.contains("campo-invalido")), "CNPJ incompleto fica vermelho");
    await page.fill("#cad-f-cnpj", "11222333000181");
    assert.ok(!(await page.$eval("#cad-f-cnpj", e => e.classList.contains("campo-invalido"))), "14 dígitos: sai do vermelho");
    await page.click("#cad-btn-cnpj");
    assert.strictEqual(await page.inputValue("#cad-f-cnpj"), "11.222.333/0001-81", "máscara antes de consultar");
    await page.waitForFunction(() => /CNPJ encontrado/.test(document.getElementById("cad-status").textContent));
    assert.strictEqual(await page.inputValue("#cad-f-razao_social"), "CONSTRUTORA X S/A");
    assert.strictEqual(await page.inputValue("#cad-f-nome"), "CONSTRUTORA X S/A");
    assert.match(await page.inputValue("#cad-f-endereco_envio"), /AVENIDA BRASIL, 100, CENTRO/);
    assert.strictEqual(await page.inputValue("#cad-f-cidade"), "BELO HORIZONTE");
    await page.selectOption("#cad-f-tipo", "obra");
    assert.ok(await page.isVisible("#cad-f-pai_id") && await page.isVisible("#cad-f-cnpj"), "obra mostra o cliente e o CNPJ (SPE)");
    await page.selectOption("#cad-f-pai_id", "7");
    await page.fill("#cad-f-nome", "Obra Mina Norte");
    await page.click("#cad-btn-salvar");
    await page.waitForFunction(() => /Salvo/.test(document.getElementById("cad-status").textContent));
    const obra = S.cad[S.cad.length - 1];
    assert.strictEqual(obra.tabela, "clientes"); assert.strictEqual(obra.dados.tipo, "obra"); assert.strictEqual(obra.dados.pai_id, "7");
    await page.waitForFunction(() => document.querySelectorAll("#cad-lista .env-card").length === 2);
    assert.match(await page.locator("#cad-lista").innerText(), /Obra Obra Sul · de Construtora X/);
    // Cliente: lista das obras e "+ Cadastrar obra" já ligada a ele
    await page.click("#cad-lista .env-card >> nth=0");
    assert.match(await page.locator("#cad-obras").innerText(), /Obras de Construtora X \(1\)[\s\S]*Obra Sul/);
    await page.click("#cad-btn-nova-obra");
    assert.strictEqual(await page.inputValue("#cad-f-tipo"), "obra");
    assert.strictEqual(await page.inputValue("#cad-f-pai_id"), "7");
    assert.ok(!(await page.$eval("#cad-f-cnpj", e => e.classList.contains("campo-invalido"))), "obra sem CNPJ não fica vermelha");
    await page.fill("#cad-f-nome", "Obra SPE");
    await page.fill("#cad-f-cnpj", "123");
    await page.click("#cad-btn-salvar");
    await page.waitForFunction(() => /incompleto/.test(document.getElementById("cad-status").textContent));
    await page.fill("#cad-f-cnpj", "");
    await page.click("#cad-btn-salvar");
    await page.waitForFunction(() => /Salvo/.test(document.getElementById("cad-status").textContent));
    assert.strictEqual(S.cad[S.cad.length - 1].dados.pai_id, "7");
    // Obra vira cliente: perde o vínculo
    await page.waitForFunction(() => document.querySelectorAll("#cad-lista .env-card").length === 2);
    await page.click("#cad-lista .env-card >> nth=1");
    await page.selectOption("#cad-f-tipo", "empresa");
    await page.fill("#cad-f-cnpj", "11222333000181");
    await page.click("#cad-btn-salvar");
    await page.waitForFunction(() => /Salvo/.test(document.getElementById("cad-status").textContent));
    assert.strictEqual(S.cad[S.cad.length - 1].dados.tipo, "empresa"); assert.strictEqual(S.cad[S.cad.length - 1].dados.pai_id, "");
    await page.waitForFunction(() => document.querySelectorAll("#cad-lista .env-card").length === 2);
    await page.click("#cad-lista .env-card >> nth=0");
    await page.click("#cad-btn-excluir");
    await page.waitForFunction(() => /desativado/.test(document.getElementById("cad-status").textContent));
    assert.deepStrictEqual(S.cad[S.cad.length - 1].excluir, { modo: "cad_excluir", tabela: "clientes", chave: 7 });
    console.log("ok - Clientes: CNPJ vermelho/máscara/BrasilAPI, obras do cliente, + Cadastrar obra, obra ↔ cliente, excluir");

    // Transportadora: Buscar CNPJ preenche o nome
    await page.selectOption("#cad-tabela", "transportadoras");
    await page.waitForFunction(() => /0 registro/.test(document.getElementById("cad-total").textContent));
    await page.click("#cad-btn-novo");
    assert.ok(await page.$eval("#cad-f-cnpj", e => e.classList.contains("campo-invalido")));
    await page.fill("#cad-f-cnpj", "11222333000181");
    await page.click("#cad-btn-cnpj");
    await page.waitForFunction(() => /CNPJ encontrado/.test(document.getElementById("cad-status").textContent));
    assert.strictEqual(await page.inputValue("#cad-f-cnpj"), "11.222.333/0001-81");
    assert.strictEqual(await page.inputValue("#cad-f-nome"), "CONSTRUTORA X S/A");
    await page.fill("#cad-f-contato_telefone", "3133334444");
    assert.strictEqual(await page.inputValue("#cad-f-contato_telefone"), "(31) 3333-4444");
    await page.fill("#cad-f-email_nf", "nf-sem-arroba");
    await page.click("#cad-btn-salvar");
    await page.waitForFunction(() => /E-mail da nota fiscal inválido/.test(document.getElementById("cad-status").textContent));
    console.log("ok - Transportadora: Buscar CNPJ com máscara e nome da Receita");

    // Motorista: transportadora pelo nome, sugestão a partir de 2 letras
    await page.selectOption("#cad-tabela", "motoristas");
    await page.waitForFunction(() => /1 registro/.test(document.getElementById("cad-total").textContent));
    await page.click("#cad-btn-novo");
    assert.ok(await page.isHidden("#cad-f-transportadora_id"), "id da transportadora não aparece");
    // CPF primeiro: máscara, vermelho, sugestão do CPF parecido e trava de duplicidade
    const ordem = await page.$$eval("#cad-form input:not([type=hidden])", l => l.map(e => e.id));
    assert.strictEqual(ordem[0], "cad-f-cpf", "CPF é o primeiro campo");
    await page.fill("#cad-f-cpf", "529");
    assert.ok(await page.$eval("#cad-f-cpf", e => e.classList.contains("campo-invalido")));
    assert.match(await page.locator("#cad-sug-cpf").innerText(), /529.982.247-25 · Elon Silva Musk/);
    await page.fill("#cad-f-cpf", "52998224725");
    assert.strictEqual(await page.inputValue("#cad-f-cpf"), "529.982.247-25");
    assert.match(await page.locator("#cad-sug-cpf").innerText(), /já cadastrado para Elon Silva Musk/);
    await page.fill("#cad-f-nome", "Elon S. Musk");
    await page.click("#cad-btn-salvar");
    await page.waitForFunction(() => /não dá para cadastrar de novo/.test(document.getElementById("cad-status").textContent));
    await page.fill("#cad-f-cpf", "11144477735");
    assert.ok(!(await page.$eval("#cad-f-cpf", e => e.classList.contains("campo-invalido"))));
    await page.fill("#cad-f-celular", "31987654321");
    assert.strictEqual(await page.inputValue("#cad-f-celular"), "(31) 98765-4321");
    await page.fill("#cad-f-nome", "Motorista Teste");
    await page.fill("#cad-f-transportadora", "c");
    assert.strictEqual(await page.locator("#cad-sug-transportadora .cad-sugestao").count(), 0, "1 letra: sem sugestão");
    await page.fill("#cad-f-transportadora", "CA");
    assert.deepStrictEqual(await page.locator("#cad-sug-transportadora .cad-sugestao").allInnerTexts(), ["Cat Log", "Transcarga"]);
    await page.click("#cad-sug-transportadora >> text=Cat Log");
    assert.strictEqual(await page.inputValue("#cad-f-transportadora"), "Cat Log");
    await page.click("#cad-btn-salvar");
    await page.waitForFunction(() => /Salvo/.test(document.getElementById("cad-status").textContent));
    assert.strictEqual(S.cad[S.cad.length - 1].dados.transportadora_id, "3");
    assert.strictEqual(S.cad[S.cad.length - 1].dados.cpf, "111.444.777-35");
    console.log("ok - Motorista: transportadora pelo nome com sugestões");

    // E2) Movimentação: envio de retorno com a lista da obra; histórico no Consultar ítem; Estoque por local
    await page.evaluate(() => showScreen("envio"));
    await page.waitForSelector("#env-btn-novo");
    await page.click("#env-btn-novo");
    assert.ok(await page.isHidden("#env-origem-bloco"), "remessa: sem origem");
    await page.selectOption("#env-tipo", "retorno");
    assert.ok(await page.isVisible("#env-origem-bloco"));
    assert.ok(await page.isHidden("#env-config-bloco"), "retorno: sem configurador");
    assert.ok(await page.isHidden("#env-destino-bloco"), "retorno: destino é a Real");
    assert.ok(await page.isVisible("#env-destino-real"));
    assert.match((await page.locator("#env-origem option").allInnerTexts()).join("|"), /Mina Norte · S11D/);
    await page.selectOption("#env-gt", "GT-10");
    await page.click("#env-btn-previa");
    await page.waitForFunction(() => /Escolha a obra de origem/.test(document.getElementById("env-status").textContent));
    await page.selectOption("#env-origem", "2");
    await page.click("#env-btn-previa");
    await page.waitForSelector("#env-previa:not([hidden])");
    assert.strictEqual(S.ultimaPrevia.tipo, "retorno"); assert.strictEqual(String(S.ultimaPrevia.origem_cliente_id), "2");
    assert.strictEqual(S.ultimaPrevia.so_gt, true);
    assert.match(await texto("#env-status"), /2 peça\(s\) constam na obra de origem/);
    assert.match(await texto("#env-itens"), /LANÇA 2/);
    await page.click("#env-btn-salvar");
    await page.waitForSelector("#env-detalhe:not([hidden])");
    assert.strictEqual(S.ultimoEnvio.tipo, "retorno"); assert.strictEqual(S.ultimoEnvio.cliente, "S11D", "cliente = o da obra de origem");
    assert.strictEqual(S.ultimoEnvio.cliente_id, null); assert.strictEqual(String(S.ultimoEnvio.origem_cliente_id), "2");
    assert.match(await texto("#env-det-info"), /Retorno: Mina Norte → Real/);
    console.log("ok - Envio de retorno: origem, lista da obra, sem configurador, destino Real");

    // E3) Remessa a partir da AS: preenche tudo, avisa o bloqueio, confirma GT diferente; sem AS, avisa
    S.autorizacoes = [{ projeto_id: 40, numero: "7", revisao: 0, bloqueio: ["contrato não assinado"], obra_id: 2, cliente: "S11D", obra: "Mina Norte", endereco: "Portaria 2",
      gruas: [{ numero: 1, nome: "Grua 01", modelo: M, lanca_m: 45, base: "CHUMBADOR X", telescopada: true, gt: "GT-10", delegada: false, enviada: false }, { numero: 2, nome: "Grua 02", modelo: M, lanca_m: 50, base: "", telescopada: false, gt: null, delegada: true, enviada: true }] }];
    await page.evaluate(() => { showScreen("consulta"); showScreen("envio"); }); await page.waitForFunction(() => ENV.opcoes?.autorizacoes); await page.click("#env-btn-novo");
    assert.match(await texto("#env-as-aviso"), /Envio sem AS/); assert.match((await page.locator("#env-as option").allInnerTexts()).join("|"), /Sem AS.*AS 7 · Mina Norte · Grua 01 .* GT-10\|AS 7 .*Grua 02 .* GT a definir · já tem envio/);
    await page.selectOption("#env-as", "40|1"); assert.match(await texto("#env-as-aviso"), /bloqueada: contrato não assinado.*não é confirmada/);
    assert.deepStrictEqual(await page.evaluate(() => ["env-cliente", "env-obra", "env-endereco", "env-gt", "env-modelo", "env-lanca", "env-base", "env-telesc"].map(i => document.getElementById(i).value)), ["S11D", "2", "Portaria 2", "GT-10", M, "45m", "CHUMBADOR X", "sim"]);
    await page.click("#env-btn-previa"); await page.waitForSelector("#env-previa:not([hidden])"); await page.evaluate(() => { ENV.previa.cfg.gt = "GT-99"; }); S.asDoEnvio = { numero: "7", rev_doc: 1, bloqueio: ["contrato não assinado"] }; await page.click("#env-btn-salvar"); await page.waitForSelector("#env-detalhe:not([hidden])");
    assert.deepStrictEqual([S.ultimoEnvio.projeto_id, S.ultimoEnvio.as_grua, S.ultimoEnvio.confirmar_gt], [40, 1, true]); assert.match(await texto("#env-det-as"), /AS 7, rev\. 01\. Mobilização bloqueada: contrato não assinado/);
    S.asDoEnvio = null; await page.evaluate(() => abrirEnvioDetalhe(1)); await page.waitForFunction(() => document.getElementById("env-det-as").hidden); await page.evaluate(() => { envView("lista"); novoEnvio(); document.getElementById("env-tipo").value = "retorno"; envTipoMudou(); }); assert.ok(await page.isHidden("#env-as-bloco"), "retorno não parte da AS");
    console.log("ok - Remessa a partir da AS: preenche, avisa o bloqueio e confirma GT diferente");

    await page.evaluate(() => { showScreen("consulta"); mostrarResultadoConsulta(); carregarHistoricoPeca("222", "2"); });
    await page.waitForFunction(() => /Esta peça \(ID 2\): Mina Norte/.test(document.getElementById("mov-corpo").textContent));
    const hist = await texto("#mov-corpo");
    assert.match(hist, /GT-10 · desde/);
    assert.match(hist, /Código \(todas as unidades\): Mina Norte: 1 \(GT-10 1\) · Real · Pátio 3: 6 \(pool 4 · GT-10 2\)/);
    assert.match(hist, /Em trânsito: 3 un no envio #2 \(romaneio 1, aguardando nota\) → Obra B/);
    assert.match(hist, /Remessa: Real · Pátio 1 → Mina Norte · 1 un \(ID 2\) · GT-10 · NF 4567 · envio #1 · real/);
    assert.match(hist, /Estorno: Mina Norte → Real · Pátio 1 .* — estorno: reaberto/);
    assert.strictEqual(await page.locator("#mov-corpo .mov-estornada").count(), 1, "linha estornada riscada");
    await page.evaluate(() => carregarHistoricoPeca("222", "0"));
    await page.waitForFunction(() => /^LANÇA 2/.test(document.getElementById("mov-corpo").textContent) &&
      !/Esta peça/.test(document.getElementById("mov-corpo").textContent));
    assert.strictEqual(S.ultimoHist.id_individual, "0", "ID 0 vai como está (a função trata como sem ID)");

    await page.evaluate(() => showScreen("estoquelocal"));
    await page.waitForFunction(() => document.querySelectorAll("#el-locais .env-card").length === 2);
    assert.match(await texto("#el-status"), /3 unidade\(s\) em trânsito/);
    assert.match(await texto("#el-status"), /1 unidade\(s\) saíram sem saldo na origem/);
    assert.match(await texto("#el-locais"), /Real · Pátio 3\s*6 un · 1 código\(s\) · 2 GT\/pool/);
    assert.match(await texto("#el-locais"), /1 saldo\(s\) negativo\(s\): confira/);
    await page.click("#el-locais .env-card >> text=Mina Norte");
    await page.waitForFunction(() => document.querySelectorAll("#el-pecas .el-peca").length === 3);
    const loc = await texto("#el-pecas");
    assert.match(loc, /GT-10[\s\S]*Pool \(sem GT\)/, "agrupado por GT, pool no fim");
    assert.match(loc, /1 × LANÇA 2 · C051.001-621.111\s*222 \/ ID 2/);
    assert.match(loc, /-2 × PINO SEM ID[\s\S]*saldo negativo: confira/);
    await page.fill("#el-busca", "pé");
    assert.strictEqual(await page.locator("#el-pecas .el-peca").count(), 1, "filtro");
    await page.fill("#el-busca", "pool");
    assert.strictEqual(await page.locator("#el-pecas .el-peca").count(), 1, "filtro pelo pool");
    await page.fill("#el-busca", "");
    await page.click("#el-pecas .el-peca >> nth=0");
    await page.waitForFunction(() => /NF 4567/.test(document.querySelector("#el-pecas .el-hist").textContent));
    await page.click("#el-voltar");
    await page.waitForSelector("#el-locais:not([hidden])");
    // Por GT
    await page.click("#el-aba-gt");
    assert.ok(await page.isHidden("#el-por-local"));
    assert.deepStrictEqual(await page.locator("#el-gt option").allInnerTexts(), ["Escolha a GT", "GT-10", "GT-99"]);
    await page.selectOption("#el-gt", "GT-10");
    await page.waitForFunction(() => document.querySelectorAll("#el-gt-pecas .el-peca").length === 2);
    assert.match(await texto("#el-gt-pecas"), /Mina Norte[\s\S]*LANÇA 2[\s\S]*Real · Pátio 3[\s\S]*2 × PINO SEM ID/);
    await page.fill("#el-gt-busca", "pátio");
    assert.strictEqual(await page.locator("#el-gt-pecas .el-peca").count(), 1);
    await page.click("#el-aba-local");
    assert.ok(await page.isVisible("#el-por-local"));
    console.log("ok - Histórico do livro no Consultar ítem; Estoque por local (GT/pool, negativo) e Por GT");

    // F) Usuário sem papel e usuário consulta
    S.papeis = [];
    await page.evaluate(() => showScreen("consulta"));
    await page.evaluate(() => showScreen("envio"));
    await page.waitForFunction(() => /sem grupo/.test(document.getElementById("env-status").textContent));
    // Sem grupo: o menu fica só com as telas de consulta
    await page.evaluate(() => carregarAcesso());
    await page.waitForFunction(() => document.getElementById("user-perfil").textContent === "Sem grupo: só consulta");
    assert.deepStrictEqual(await page.$$eval(".nav button:not([hidden])", l => l.map(b => b.dataset.screen)), ["consulta", "equipamento", "acessorios"]);
    // Logística: envio, estoque por local e cadastros da frota/clientes; sem inventário nem Projetos
    S.papeis = ["logistica"];
    await page.evaluate(() => carregarAcesso());
    await page.waitForFunction(() => document.getElementById("user-perfil").textContent === "Logística");
    assert.deepStrictEqual(await page.$$eval(".nav button:not([hidden])", l => l.map(b => b.dataset.screen)),
      ["consulta", "equipamento", "acessorios", "autorizacoes", "dashboard", "estoquelocal", "envio", "cadastros"]);
    await page.evaluate(() => showScreen("cadastros"));
    await page.waitForFunction(() => /Logística/.test(document.getElementById("cad-status").textContent));
    assert.deepStrictEqual(await page.$$eval("#cad-tabela option:not([disabled])", l => l.map(o => o.value)),
      ["veiculos", "clientes", "transportadoras", "motoristas", "gruas"]);

    // Gruas (frota): controle de ativo edita; modelo, situação e empresa em lista. Auditoria: só o admin
    S.papeis = ["ativo"];
    await page.evaluate(async () => { ENV.opcoes = null; await carregarAcesso(); showScreen("consulta"); showScreen("cadastros"); });
    await page.waitForFunction(() => /Controle de ativo/.test(document.getElementById("cad-status").textContent) && /GT-10/.test(document.getElementById("cad-lista").textContent));
    assert.deepStrictEqual(await page.$$eval("#cad-tabela option:not([disabled])", l => l.map(o => o.value)), ["gruas"]);
    assert.match(await page.textContent("#cad-lista"), /GT-10 · Grua X 10Situação: ativa · Empresa: Empresa A · Cidade/);
    await page.click("#cad-lista .env-card");
    assert.ok(await page.isDisabled("#cad-f-gt")); assert.strictEqual(await page.inputValue("#cad-f-empresa_id"), "7");
    assert.deepStrictEqual(await page.$$eval("#cad-f-situacao option", l => l.map(o => o.textContent)), ["Não informado", "Ativa", "Parada", "Vendida", "Sucata"]);
    await page.selectOption("#cad-f-situacao", "parada"); await page.fill("#cad-f-numero_serie", "123");
    S.cad.length = 0; await page.click('#cad-form button[type="submit"], #cad-form .env-acoes button:first-child');
    await page.waitForFunction(() => /[Ss]alvo/.test(document.getElementById("cad-status").textContent));
    assert.deepStrictEqual([S.cad[0].tabela, S.cad[0].dados.gt, S.cad[0].dados.situacao, S.cad[0].dados.numero_serie], ["gruas", "GT-10", "parada", "123"]);
    S.papeis = ["admin"];
    await page.evaluate(async () => { await carregarAcesso(); showScreen("consulta"); showScreen("cadastros"); });
    await page.waitForFunction(() => /Administrador/.test(document.getElementById("cad-status").textContent));
    await page.selectOption("#cad-tabela", "auditoria");
    await page.waitForFunction(() => /2 mudança/.test(document.getElementById("cad-total").textContent));
    assert.match(await page.textContent("#cad-lista"), /maria mudou · GT-10.*Cada grua da frota.*Situação: vazio → ativa.*Obs.*<b>oi<\/b>/s);
    assert.ok(await page.isHidden("#cad-btn-novo"));
    if (process.env.FOTO_AUD) await page.screenshot({ path: process.env.FOTO_AUD, fullPage: true });
    console.log("ok - Gruas (frota) e auditoria");
    await page.evaluate(() => { AUTH.user = "consulta"; atualizarUsuarioUI(); });
    assert.ok(await page.locator('.nav button[data-screen="envio"]').isHidden());
    assert.ok(await page.locator('.nav button[data-screen="cadastros"]').isHidden());
    assert.ok(await page.locator('.nav button[data-screen="estoquelocal"]').isHidden());
    await page.evaluate(() => { showScreen("consulta"); mostrarResultadoConsulta(); });
    assert.ok(await page.locator("#cons-mov").isHidden(), "consulta não vê o histórico (Supabase)");
    console.log("ok - sem papel: aviso; consulta: menu sem Envio de grua e Cadastros");

    assert.deepStrictEqual(erros, []);
    console.log("\ntelas do envio OK");
  } finally {
    await b.close();
    servidor.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
