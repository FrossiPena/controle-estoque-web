// romaneio v3.2 - Envio a partir da AS (v8.1.0): opcoes devolve as AS emitidas; salvar_envio aceita projeto_id + as_grua (cliente, obra e grua conferidos com a AS); confirmar
//                  recusa a carreta de AS com a mobilização bloqueada (estoque.as_bloqueio). Envio sem AS continua possível.
// romaneio v3.0 - Alicerce (v7.11.0): GT e modelo pelo cadastro (gruas, modelos); cadastro de gruas; trilha única (auditoria_listar; quem mudou vai em app.usuario).
// romaneio v2.9 - consulta_item: Consultar ítem num pedido só, pelas cópias das planilhas (_shared/consulta.mjs), com a data da cópia.
// romaneio v2.8 - Segurança: só vale conta do domínio do app (usuarioDoEmail em _shared/acesso.mjs).
// romaneio v2.7 - Cadastros → Clientes e obras: CNO da obra (v7.8.0, ISS por município).
// romaneio v2.5 - grupos de acesso (v7.0.0): comercial, engenharia, ativo, logistica (+ admin, consulta), matriz em
//                  _shared/acesso.mjs. "me" devolve telas e cadastros do usuário; expedicao/operacional → logistica,
//                  cadastro → por cadastro (clientes = comercial; peças/composição/quadros = engenharia; frota = logistica)
// romaneio v2.4 - Cadastros → Peças: encaixe pelo CAD-Planer (cad_pid, snu, sno = listas de famílias, heff_m = altura útil);
//                  torre_tipo passa a tirar os espaços (a regex antiga /s+/ não tirava nada)
// romaneio v2.3 - conjuntos_listar com leituras:true devolve as leituras do inventário (movimentacoes) das peças dos
//                  conjuntos: onde cada peça foi lida (pátio/rua/andar, inventário, data); tela Acessórios → Quadros e Painéis
// romaneio v2.2 - acessórios em conjunto (quadro de ancoragem): conjuntos_listar (qualquer usuário logado) e conjuntos_salvar
//                  (papel cadastro; grava também em estoque.codigos o código 9 fora da MachineCards), tabelas
//                  acessorio_conjuntos/acessorio_componentes (todas as peças de todos os tipos de conjunto); torres
//                  compatíveis por conjunto (array, filtro conjuntos_listar torre=…)
// romaneio v2.1 - dashboard_tipos (abas Torres e Base da grua: painel pelo grupo da RELAÇÃO, subclasse/tipo da torre no
//                  cadastro da peça, status pelo saldo do livro + trânsito + reservado); pecas.torre_tipo/torre_subclasse em Cadastros
// romaneio v2.0 - Movimentação v2: livro de movimentos por quantidade com vínculo à GT (estoque.livro, view estoque.saldo;
//                  regras em _shared/livro.mjs). Leitura sem ID (código 9 + qtd); saldo conferido na origem (fora dela pede
//                  CONFIRMO e vira divergência); pátio do romaneio obrigatório para confirmar remessa/retorno; concluir e
//                  sinistrar lançam no livro; reabrir/excluir estornam. Modos saldo_locais, saldo_local, saldo_gt e
//                  historico_codigo (qualquer usuário logado) no lugar de estoque_locais/estoque_local/peca_historico.
// romaneio v1.8 - movimentação de peças: envio remessa/retorno/transferência (origem_cliente_id), retorno/transferência
//                  montados com as peças que constam na obra de origem; ler_peca confere a posição da peça (fora da
//                  origem pede CONFIRMO; lida em outro envio aberto é recusada); peca_historico, estoque_locais e
//                  estoque_local (qualquer usuário logado) pela view estoque.pecas_eventos
// romaneio v1.7 - dashboard_maquina devolve, por bloco, os grupos da RELAÇÃO e todas as peças com cada ID inventariado ou não
// romaneio v1.6 - Dashboard "Por máquina" (dashboard_opcoes, dashboard_maquina: qualquer usuário logado, mesmo sem papel)
//                  e Composição da máquina (composicao_listar/composicao_salvar: lança máxima, qtd e subdivisão por linha)
// romaneio v1.5 - carreta 0 = limbo do envio (peças tiradas de uma carreta sem destino ainda): mover_item para "limbo",
//                  romaneio devolve as peças do limbo; o limbo não se lê, fotografa nem confirma; envio não conclui com peças nele
// romaneio v1.4 - prévia devolve peso/comprimento por peça (arrastar entre veículos); envio com detalhe=true traz as peças de cada romaneio
// romaneio v1.3 - motorista pelo CPF (único; duplicidade recusada), celulares; transportadora com contato e e-mail da NF
// romaneio v1.2 - status planejado/iniciado/conferido/aguardando_nota/concluido/sinistrado/excluido; excluir envio
// romaneio v1.1 - clientes com CNPJ e obras (pai_id), motorista guarda as últimas placas, cad_excluir
// romaneio v1.0 - Envio de grua: configurador, romaneios por veículo, conferência por QR, fotos e cadastros.
// Só no Supabase (sem Google). POST JSON { modo, ... } com Authorization: Bearer <token do Supabase Auth>;
// GET ?modo=diag sem login. Permissão pelos papéis de estoque.usuario_papeis (usuário = e-mail antes do @):
//   leitura: qualquer papel · expedicao: monta/edita envios e veículos · operacional: confere (bipa, move, fotos,
//   dados da carreta, confirma) · cadastro: tela Cadastros · admin: tudo + papéis. "consulta" só lê.
import postgres from "postgres";
import { createClient } from "@supabase/supabase-js";
import { montarLista, distribuirVeiculos, chaveCodigo } from "../_shared/configurador.mjs";
import { calcularDashboard, lancaMaxima, chaveInv, categoriasPorCodigo, statusPorCodigo, agruparTipos,
         PAINEIS_TIPOS } from "../_shared/dashboard.mjs";
import { telasDoUsuario, cadastrosDoUsuario, nivelCadastro, CADASTROS_GRUPO, usuarioDoEmail } from "../_shared/acesso.mjs";
import { chaveC, dadosInventario, grupoCompativel, modelosDaPeca, montarConsulta } from "../_shared/consulta.mjs";
import { idOuNulo, normGt, conferirOrigem, lancamentosRomaneio, estornos, resumoLocais, itensDoSaldo,
         linhaDoTempo } from "../_shared/livro.mjs";

const VERSION = "romaneio-v3.3";
// Acessórios em conjunto (estoque.acessorio_conjuntos): tipo novo = entra aqui e no check da tabela
const NOMES_CONJUNTO: Record<string, string> = { quadro_ancoragem: "Quadro de ancoragem" };
const normTorre = (v: unknown) => txt(v).toUpperCase().replace(/\s+/g, "");
const tipoConjunto = (v: unknown) => { const t = txt(v) || "quadro_ancoragem"; if (!NOMES_CONJUNTO[t]) throw new Recusa("tipo de acessório inválido"); return t; };
const TZ = "America/Sao_Paulo";
const BUCKET = "romaneios";
const ORIGENS = [/^https:\/\/frossipena\.github\.io$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/];

const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 1 });
const chavePublica = (() => {
  try { return JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") || "{}").default; } catch { return ""; }
})() || Deno.env.get("SUPABASE_ANON_KEY") || "";
const auth = createClient(Deno.env.get("SUPABASE_URL")!, chavePublica, { auth: { persistSession: false } });
const chaveServico = (() => {
  try { return JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}").default; } catch { return ""; }
})() || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const storage = createClient(Deno.env.get("SUPABASE_URL")!, chaveServico, { auth: { persistSession: false } }).storage;

function cors(req: Request): Record<string, string> {
  const o = req.headers.get("Origin") || "";
  return ORIGENS.some(r => r.test(o)) ? {
    "Access-Control-Allow-Origin": o,
    "Access-Control-Allow-Headers": "authorization, content-type, apikey, x-client-info",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Vary": "Origin",
  } : {};
}
const json = (req: Request, obj: unknown, status = 200) => new Response(JSON.stringify(obj), {
  status, headers: { ...cors(req), "Content-Type": "application/json; charset=utf-8" },
});

const txt = (v: unknown) => String(v ?? "").trim();
const normCod = (v: unknown) => txt(v).replace(/\.0+$/, "").replace(/^0+(?=.)/, "");
const normNome = (v: unknown) => String(v ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .replace(/\s+/g, " ").trim().toLowerCase();
const num = (v: unknown) => { const s = txt(v).replace(",", "."); return s && !isNaN(Number(s)) ? Number(s) : null; };
const int = (v: unknown) => { const n = parseInt(txt(v), 10); if (!n) throw new Error("id inválido"); return n; };

class Recusa extends Error { extra: Record<string, unknown>; constructor(msg: string, extra = {}) { super(msg); this.extra = extra; } }

type Ctx = { usuario: string; papeis: string[] };
type Tx = postgres.TransactionSql;
const pode = (c: Ctx, ...papeis: string[]) => c.papeis.includes("admin") || papeis.some(p => c.papeis.includes(p));
function exigir(c: Ctx, ...papeis: string[]) {
  if (!pode(c, ...papeis)) throw new Recusa(`sem permissão (precisa de: ${papeis.join(" ou ")})`, { semPermissao: true });
}

async function log(tx: Tx, c: Ctx, acao: string, envio: number | null, romaneio: number | null, detalhe: unknown = {}) {
  await tx`insert into estoque.romaneio_log (envio_id, romaneio_id, usuario, acao, detalhe)
           values (${envio}, ${romaneio}, ${c.usuario}, ${acao}, ${tx.json(detalhe as postgres.JSONValue)})`;
}

// Status de estoque por Código C (Disponível/Em obra/Reservado/Sinistro), como no painel Torres; semSaldo = livro vazio
async function statusEstoque(tx: Tx) {
  const locais = await locaisTodos(tx);
  const saldoBruto = (await tx`select local_id, codigo9, sum(qtd)::numeric qtd from estoque.saldo group by local_id, codigo9`);
  const ident = await identificarCodigos(tx, saldoBruto.map(s => String(s.codigo9)));
  const saldo = saldoBruto.map(s => ({ local_id: Number(s.local_id), qtd: Number(s.qtd), codigo: ident.get(String(s.codigo9))?.codigo || "" }));
  const leit = await tx`select l.codigo9, l.codigo, sum(l.qtd)::int qtd from estoque.romaneio_leituras l
    join estoque.romaneios r on r.id = l.romaneio_id join estoque.envios e on e.id = l.envio_id
    where r.status in ('conferido', 'aguardando_nota') and coalesce(e.tipo, 'remessa') = 'remessa' group by l.codigo9, l.codigo`;
  const identL = await identificarCodigos(tx, leit.filter(l => !txt(l.codigo)).map(l => String(l.codigo9)));
  const transito = leit.map(l => ({ codigo: txt(l.codigo) ? chaveCodigo(l.codigo) : identL.get(normCod(l.codigo9))?.codigo || "", qtd: Number(l.qtd) }));
  const reservado = (await tx`select i.codigo, sum(i.qtd)::int qtd from estoque.romaneio_itens i
    join estoque.romaneios r on r.id = i.romaneio_id join estoque.envios e on e.id = r.envio_id
    where e.status = 'aberto' and coalesce(e.tipo, 'remessa') = 'remessa' and r.numero > 0
      and r.status in ('planejado', 'iniciado') group by i.codigo`).map(r => ({ codigo: chaveCodigo(r.codigo), qtd: Number(r.qtd) }));
  const [{ n }] = await tx`select count(*)::int n from estoque.livro`;
  return { status: statusPorCodigo({ saldo, locais, transito, reservado }), semSaldo: !n };
}

// ---------- Dados do configurador ----------
async function abaDoModelo(tx: Tx, modelo: string) {
  const abas = await tx`select aba, lancas from estoque.relacao_abas`;
  return abas.find(a => normNome(a.aba) === normNome(modelo)) || null;
}

async function dadosConfigurador(tx: Tx, modelo: string) {
  const aba = await abaDoModelo(tx, modelo);
  const relacaoItens = aba ? (await tx`select codigo_lbr, descricao, grupo, linha_planilha, gt, qtd
                                       from estoque.relacao_itens where aba = ${aba.aba} order by linha_planilha`)
    .map(r => ({ codigo: r.codigo_lbr, descricao: r.descricao, grupo: r.grupo, linha: r.linha_planilha, gt: r.gt, qtd: r.qtd }))
    : [];
  // Contrapeso: a 85 EC-B tem a tabela por GT (modelo_pai aponta para a aba dela)
  const regras = (await tx`select r.modelo, m.modelo_pai, r.componente, r.lanca_m, r.altura_m, r.base, r.telescopagem, r.lastro_t, r.codigo,
                                  r.quantidade, r.pai, r.ordem from estoque.config_regras r join estoque.modelos m on m.nome = r.modelo`)
    .filter(r => normNome(r.modelo) === normNome(modelo) || (r.componente === "contrapeso" && r.modelo_pai && normNome(r.modelo_pai) === normNome(modelo)))
    .map(r => ({ ...r, modelo, lanca_m: r.lanca_m == null ? null : Number(r.lanca_m), altura_m: r.altura_m == null ? null : Number(r.altura_m),
                 lastro_t: r.lastro_t == null ? null : Number(r.lastro_t), quantidade: Number(r.quantidade) }));
  const avisoContrapeso = (await tx`select contrapeso_aviso from estoque.modelos where lower(nome) = lower(${modelo})`)[0]?.contrapeso_aviso ?? null;
  return { aba, relacaoItens, regras, avisoContrapeso };
}

async function pecasPorCodigo(tx: Tx, codigos: string[]) {
  if (!codigos.length) return {};
  const rows = await tx`select codigo, codigo_exibicao, descricao, peso_kg, comp_m, veiculo_exigido, vai_embaixo
                        from estoque.pecas where codigo = any(${codigos})`;
  return Object.fromEntries(rows.map(r => [r.codigo, { ...r, peso_kg: r.peso_kg == null ? null : Number(r.peso_kg),
                                                       comp_m: r.comp_m == null ? null : Number(r.comp_m) }]));
}

async function frota(tx: Tx) {
  return (await tx`select nome, comp_util_m, carga_max_kg, padrao from estoque.veiculos where ativo order by ordem, nome`)
    .map(v => ({ ...v, comp_util_m: v.comp_util_m == null ? null : Number(v.comp_util_m),
                 carga_max_kg: v.carga_max_kg == null ? null : Number(v.carga_max_kg) }));
}

function lerCfg(p: Record<string, unknown>) {
  const c = (p.cfg || {}) as Record<string, unknown>;
  const cfg = {
    modelo: txt(c.modelo), gt: txt(c.gt), lanca_m: num(c.lanca_m), altura_m: num(c.altura_m), base: txt(c.base) || null,
    telescopagem: c.telescopagem === true || txt(c.telescopagem).toLowerCase() === "sim",
    lastro_t: num(c.lastro_t),
  };
  // Retorno/transferência: a lista vem da obra de origem (sem configurador): basta o GT
  if (tipoEnvio(p) !== "remessa") { if (!cfg.gt) throw new Recusa("informe o GT"); return cfg; }
  if (!cfg.modelo || !cfg.gt || cfg.lanca_m == null) throw new Recusa("informe GT, modelo e lança");
  return cfg;
}
const TIPOS_ENVIO = ["remessa", "retorno", "transferencia"];
function tipoEnvio(p: Record<string, unknown>) {
  const t = txt(p.tipo) || "remessa";
  if (!TIPOS_ENVIO.includes(t)) throw new Recusa("tipo de envio inválido");
  return t;
}

// ---------- Livro de movimentos (estoque.livro / view estoque.saldo; regras em _shared/livro.mjs) ----------
type Local = { id: number; tipo: string; nome: string; numero: string | null; cliente_id: number | null };
async function locaisTodos(tx: Tx): Promise<Local[]> {
  return (await tx`select id, tipo, nome, numero, cliente_id from estoque.locais order by id`)
    .map(l => ({ ...l, id: Number(l.id), cliente_id: l.cliente_id == null ? null : Number(l.cliente_id) })) as Local[];
}
const nomeDe = (locais: Local[]) => (id: unknown) => locais.find(l => l.id === Number(id))?.nome || `local ${id}`;
async function localUnico(tx: Tx, tipo: string) {
  const [l] = await tx`select id from estoque.locais where tipo = ${tipo}`;
  return Number(l.id);
}
async function patios(tx: Tx) {
  return (await tx`select id, nome, numero from estoque.locais where tipo = 'patio' and ativo order by numero`)
    .map(l => ({ id: Number(l.id), nome: l.nome, numero: l.numero }));
}
// Local de uma obra (cliente/obra do cadastro; sem cadastro, pelo nome). criar=false: null se ainda não existe.
async function localDaObra(tx: Tx, clienteId: number | null, nome: string, criar: boolean) {
  const [l] = clienteId ? await tx`select id from estoque.locais where tipo = 'obra' and cliente_id = ${clienteId}`
                        : await tx`select id from estoque.locais where tipo = 'obra' and cliente_id is null and lower(nome) = lower(${nome})`;
  if (l) return Number(l.id);
  if (!criar) return null;
  let n = nome;
  if (clienteId) {
    const [cli] = await tx`select c.nome, p.nome as pai from estoque.clientes c left join estoque.clientes p on p.id = c.pai_id
                           where c.id = ${clienteId}`;
    if (cli) n = cli.pai ? `${cli.pai} · ${cli.nome}` : cli.nome;
  }
  if (!txt(n)) throw new Recusa("envio sem cliente/obra de destino");
  const [x] = await tx`insert into estoque.locais ${tx({ tipo: "obra", nome: txt(n), cliente_id: clienteId })} returning id`;
  return Number(x.id);
}
// Origem aceita na conferência e no lançamento: remessa = pátios (o do romaneio primeiro); retorno/transferência = a obra
async function locaisDeOrigem(tx: Tx, r: Record<string, unknown>) {
  if (r.envio_tipo === "remessa" || !r.envio_tipo) {
    const ps = (await patios(tx)).map(x => x.id);
    const pr = r.patio_id == null ? null : Number(r.patio_id);
    return pr ? [pr, ...ps.filter(x => x !== pr)] : ps;
  }
  const o = await localDaObra(tx, r.origem_cliente_id == null ? null : Number(r.origem_cliente_id), txt(r.origem), false);
  return o ? [o] : [];
}
// Código 9 → Código C: MachineCards (a linha da GT do envio, senão a mais comum) → AJUSTE mais recente → estoque.codigos
async function identificarCodigos(tx: Tx, codigos9: string[], gt = "") {
  const out = new Map<string, { codigo: string; codigoExib: string; descricao: string; gt: string }>();
  const c9s = [...new Set(codigos9.map(normCod).filter(Boolean))];
  if (!c9s.length) return out;
  const mcs = await tx`select codigo9_norm, coalesce(nullif(chave_c, ''), codigo_c) as c, gt, descricao, count(*) over
                         (partition by codigo9_norm, coalesce(nullif(chave_c, ''), codigo_c)) as n
                       from estoque.machinecards where codigo9_norm = any(${c9s}) and coalesce(codigo_c, chave_c, '') <> ''`;
  const melhor = new Map<string, Record<string, unknown>>();
  for (const mc of mcs) {
    const a = melhor.get(mc.codigo9_norm) as Record<string, unknown> | undefined;
    const pontos = (x: Record<string, unknown>) => (gt && normNome(x.gt) === normNome(gt) ? 1e6 : 0) + Number(x.n);
    if (!a || pontos(mc) > pontos(a)) melhor.set(mc.codigo9_norm, mc);
  }
  for (const [c9, mc] of melhor) out.set(c9, { codigo: chaveCodigo(mc.c), gt: txt(mc.gt), descricao: txt(mc.descricao), codigoExib: "" });
  const ajs = await tx`select estoque.norm_cod(c9_novo) as c9, gt, posicao, codigo_c_novo, descricao from estoque.ajustes
                       where estoque.norm_cod(c9_novo) = any(${c9s}) order by id`;
  for (const aj of ajs) out.set(aj.c9, { codigo: chaveCodigo(aj.codigo_c_novo || aj.posicao), gt: txt(aj.gt), descricao: txt(aj.descricao), codigoExib: "" });
  const faltam = c9s.filter(x => !out.has(x));
  if (faltam.length) {
    for (const k of await tx`select codigo9, codigo_c, descricao from estoque.codigos where codigo9 = any(${faltam})`) {
      if (txt(k.codigo_c)) out.set(k.codigo9, { codigo: chaveCodigo(k.codigo_c), gt: "", descricao: txt(k.descricao), codigoExib: "" });
    }
  }
  const pcs = await pecasPorCodigo(tx, [...new Set([...out.values()].map(v => v.codigo).filter(Boolean))]);
  for (const v of out.values()) {
    const pc = pcs[v.codigo];
    v.codigoExib = pc?.codigo_exibicao || v.codigo;
    if (pc?.descricao) v.descricao = pc.descricao;
  }
  return out;
}
const linhaSaldo = (s: Record<string, unknown>) => ({ local_id: Number(s.local_id), gt: s.gt ?? null, codigo9: s.codigo9,
  id_individual: s.id_individual ?? null, qtd: Number(s.qtd), desde: s.desde });
async function saldosDosCodigos(tx: Tx, c9s: string[]) {
  return c9s.length ? (await tx`select * from estoque.saldo where codigo9 = any(${c9s})`).map(linhaSaldo) : [];
}
// Uma escrita no livro por vez (dois romaneios concluídos juntos não consomem a mesma unidade)
async function travarLivro(tx: Tx) { await tx`select pg_advisory_xact_lock(hashtext('estoque.livro'))`; }

// Romaneio → livro. destino "envio" (concluir: obra do envio ou pátio do retorno) ou "sinistro".
async function lancarRomaneio(tx: Tx, c: Ctx, r: Record<string, unknown>, destino: "envio" | "sinistro") {
  await travarLivro(tx);
  const [e] = await tx`select * from estoque.envios where id = ${r.envio_id as number}`;
  const leituras = (await tx`select codigo9, id_individual, qtd, codigo, fora_da_origem from estoque.romaneio_leituras
                             where romaneio_id = ${r.id as number} order by id`).map(l => ({ ...l, qtd: Number(l.qtd) }));
  if (!leituras.length) return { linhas: 0, avisos: [] as string[] };
  const locais = await locaisTodos(tx);
  const tipoEnv = txt(e.tipo) || "remessa";
  let localPara: number;
  if (destino === "sinistro") localPara = await localUnico(tx, "sinistro");
  else if (tipoEnv === "retorno") {
    if (r.patio_id == null) throw new Recusa("informe o pátio onde a carreta descarrega", { pedePatio: true });
    localPara = Number(r.patio_id);
  } else localPara = (await localDaObra(tx, e.cliente_id == null ? null : Number(e.cliente_id), txt(e.obra) || txt(e.cliente), true))!;
  let locaisOrigem = await locaisDeOrigem(tx, { ...r, envio_tipo: tipoEnv, origem_cliente_id: e.origem_cliente_id, origem: e.origem });
  if (!locaisOrigem.length && tipoEnv !== "remessa") {
    locaisOrigem = [(await localDaObra(tx, e.origem_cliente_id == null ? null : Number(e.origem_cliente_id), txt(e.origem), true))!];
  }
  const saldos = await saldosDosCodigos(tx, [...new Set(leituras.map(l => l.codigo9))]);
  const { linhas, avisos } = lancamentosRomaneio({
    leituras, saldos, locaisOrigem, localPara, gtPara: txt(e.gt) || null, localDesconhecido: await localUnico(tx, "desconhecido"),
    base: { tipo: destino === "sinistro" ? "sinistro" : tipoEnv, envio_id: e.id, romaneio_id: r.id,
            nota_fiscal: txt(r.nota_fiscal) || null, usuario: c.usuario, data: new Date() },
    nomeLocal: nomeDe(locais),
  });
  for (const l of linhas) await tx`insert into estoque.livro ${tx(l as Record<string, unknown>)}`;
  // Leitura com CONFIRMO (o saldo dizia outro lugar): divergência para alguém conferir
  for (const l of leituras.filter(x => txt(x.fora_da_origem))) {
    await tx`insert into estoque.divergencias ${tx({ origem: "conferencia", tipo: "fora_da_origem", envio_id: e.id,
      romaneio_id: r.id, local_id: locaisOrigem[0] ?? null, gt: txt(e.gt) || null, codigo9: l.codigo9,
      id_individual: l.id_individual ?? null, esperado: null, contado: l.qtd, usuario: c.usuario,
      detalhe: tx.json({ constava: l.fora_da_origem, destino: nomeDe(locais)(localPara) }) })}`;
  }
  await log(tx, c, destino === "sinistro" ? "livro: sinistro" : "livro: lançado", e.id, r.id as number,
    { linhas: linhas.length, unidades: linhas.reduce((t, l) => t + Number(l.qtd), 0), para: nomeDe(locais)(localPara), avisos });
  return { linhas: linhas.length, avisos };
}
// Estorna o que o romaneio lançou e ainda vale (reabrir, excluir, sinistrar depois de concluído)
async function estornarRomaneio(tx: Tx, c: Ctx, r: Record<string, unknown>, motivo: string) {
  await travarLivro(tx);
  const linhas = await tx`select * from estoque.livro where romaneio_id = ${r.id as number} order by id`;
  const novas = estornos(linhas, { usuario: c.usuario, data: new Date(), obs: `estorno: ${motivo}` });
  for (const l of novas) await tx`insert into estoque.livro ${tx(l as Record<string, unknown>)}`;
  if (novas.length) await log(tx, c, "livro: estornado", r.envio_id as number, r.id as number, { linhas: novas.length, motivo });
  return novas.length;
}

// Peça física → Código C: AJUSTE (peça nova) vale mais que a MachineCards
async function identificarPeca(tx: Tx, c9: string, id: string) {
  const [aj] = await tx`select gt, posicao, codigo_c_novo, descricao from estoque.ajustes
                        where c9_novo = ${c9} and id_novo = ${id} order by id desc limit 1`;
  if (aj) return { codigo: chaveCodigo(aj.codigo_c_novo || aj.posicao), gt: txt(aj.gt), descricao: txt(aj.descricao), viaAjuste: true };
  const [mc] = await tx`select chave_c, codigo_c, gt, descricao from estoque.machinecards
                        where codigo9_norm = ${c9} and id_norm = ${id} limit 1`;
  if (mc) return { codigo: chaveCodigo(mc.chave_c || mc.codigo_c), gt: txt(mc.gt), descricao: txt(mc.descricao), viaAjuste: false };
  return null;
}

// Código lido → Código C previsto (o próprio ou a posição de que ele é compatível, na RELAÇÃO do modelo)
async function posicaoDoCodigo(tx: Tx, modelo: string, codigo: string) {
  const aba = await abaDoModelo(tx, modelo);
  if (!aba) return [codigo];
  const rows = await tx`select codigo_lbr, compat1, compat2, compat3, compat4 from estoque.relacao_itens where aba = ${aba.aba}`;
  const posicoes = rows.filter(r => [r.compat1, r.compat2, r.compat3, r.compat4].some(x => x && chaveCodigo(x) === codigo))
                       .map(r => chaveCodigo(r.codigo_lbr));
  return [codigo, ...posicoes];
}

async function lidosPorCodigo(tx: Tx, romaneioId: number) {
  const rows = await tx`select codigo, sum(qtd)::int n from estoque.romaneio_leituras where romaneio_id = ${romaneioId} group by codigo`;
  return Object.fromEntries(rows.map(r => [r.codigo, r.n]));
}

// Romaneio em carregamento (planejado/iniciado): só nele se lê, move, fotografa, edita e confirma
const EM_CARGA = ["planejado", "iniciado"];
const ROTULO: Record<string, string> = { planejado: "planejado", iniciado: "iniciado", conferido: "conferido",
  aguardando_nota: "aguardando nota", concluido: "concluído", sinistrado: "sinistrado", excluido: "excluído" };
async function romaneioPorId(tx: Tx, id: number) {
  const [r] = await tx`select r.*, e.gt, e.modelo, e.status as envio_status, e.tipo as envio_tipo, e.origem_cliente_id,
                              e.origem from estoque.romaneios r
                       join estoque.envios e on e.id = r.envio_id where r.id = ${id} for update of r`;
  if (!r) throw new Recusa("romaneio não encontrado");
  return r;
}
async function romaneioAberto(tx: Tx, id: number) {
  const r = await romaneioPorId(tx, id);
  if (!EM_CARGA.includes(r.status)) throw new Recusa(`romaneio ${r.numero} está ${ROTULO[r.status] || r.status}`);
  return r;
}
// Carreta 0 = limbo: peças fora de qualquer veículo até alguém decidir onde vão. Criada na primeira vez.
async function limboDoEnvio(tx: Tx, envioId: number) {
  const [l] = await tx`select id, status from estoque.romaneios where envio_id = ${envioId} and numero = 0 for update`;
  if (l) {
    if (l.status !== "planejado") await tx`update estoque.romaneios set status = 'planejado', status_motivo = null where id = ${l.id}`;
    return l.id as number;
  }
  const [n] = await tx`insert into estoque.romaneios ${tx({ envio_id: envioId, numero: 0, veiculo: null })} returning id`;
  return n.id as number;
}
function naoLimbo(r: Record<string, unknown>) {
  if (Number(r.numero) === 0) throw new Recusa("o limbo (carreta 0) não é veículo: mova as peças para uma carreta");
}
const nomeRom = (n: number) => Number(n) === 0 ? "limbo (sem carreta)" : `romaneio ${n}`;

// Envio: concluído quando todos os romaneios (fora os excluídos) estão concluídos/sinistrados; excluído se todos excluídos
async function atualizarEnvio(tx: Tx, envioId: number) {
  const rs = await tx`select r.status, r.numero, (select coalesce(sum(i.qtd), 0)::int from estoque.romaneio_itens i
                       where i.romaneio_id = r.id) as qtd from estoque.romaneios r where r.envio_id = ${envioId}`;
  const validos = rs.filter(r => r.status !== "excluido" && r.numero !== 0);
  const limboCheio = rs.some(r => r.numero === 0 && r.status !== "excluido" && r.qtd > 0);
  const status = !validos.length && rs.some(r => r.numero !== 0) ? "excluido"
    : !limboCheio && validos.length && validos.every(r => ["concluido", "sinistrado"].includes(r.status)) ? "concluido" : "aberto";
  await tx`update estoque.envios set status = ${status} where id = ${envioId}`;
  return status;
}
async function mudarStatus(tx: Tx, c: Ctx, r: Record<string, unknown>, novo: string, motivo: string | null, extra = {}) {
  await tx`update estoque.romaneios set ${tx({ status: novo, status_motivo: motivo, status_por: c.usuario,
           status_em: new Date(), ...extra })} where id = ${r.id as number}`;
  await log(tx, c, "romaneio " + (ROTULO[novo] || novo), r.envio_id as number, r.id as number, { de: r.status, motivo, ...extra });
  return await atualizarEnvio(tx, r.envio_id as number);
}

async function somarItem(tx: Tx, romaneioId: number, codigo: string, delta: number, base: Record<string, unknown>, origem: string) {
  await tx`insert into estoque.romaneio_itens (romaneio_id, codigo, codigo_exibicao, descricao, qtd, forro, filha, origem)
           values (${romaneioId}, ${codigo}, ${txt(base.codigo_exibicao) || codigo}, ${txt(base.descricao)}, ${Math.max(delta, 0)},
                   ${!!base.forro}, ${!!base.filha}, ${origem})
           on conflict (romaneio_id, codigo) do update set qtd = greatest(estoque.romaneio_itens.qtd + ${delta}, 0)`;
}

// ---------- Cadastros (tela Cadastros) ----------
const CADASTROS: Record<string, { chave: string; colunas: string[]; papel: string[]; ordem: string; busca: string[] }> = {
  pecas: { chave: "codigo", colunas: ["codigo_exibicao", "descricao", "peso_kg", "comp_m", "larg_m", "alt_m", "preco_padrao",
           "valor_unitario", "sapiens_produto", "sapiens_derivacao", "veiculo_exigido", "vai_embaixo", "torre_tipo", "torre_subclasse",
           "cad_pid", "heff_m", "snu", "sno", "obs", "pendencias"],
           papel: CADASTROS_GRUPO.pecas.editar, ordem: "codigo", busca: ["codigo", "codigo_exibicao", "descricao"] },
  veiculos: { chave: "nome", colunas: ["comp_util_m", "carga_max_kg", "padrao", "ordem", "ativo", "obs"], papel: CADASTROS_GRUPO.veiculos.editar,
              ordem: "ordem", busca: ["nome"] },
  clientes: { chave: "id", colunas: ["tipo", "pai_id", "cnpj", "razao_social", "nome_fantasia", "nome", "endereco_envio", "cidade",
              "uf", "cep", "cno", "cno_numero", "inscricao_estadual", "inscricao_municipal", "sapiens", "nota_remessa", "obs", "ativo"], papel: CADASTROS_GRUPO.clientes.editar, ordem: "nome", busca: ["nome", "cnpj", "razao_social", "nome_fantasia"] },
  transportadoras: { chave: "id", colunas: ["nome", "cnpj", "contato_nome", "contato_telefone", "email_nf", "ativo"],
                     papel: CADASTROS_GRUPO.transportadoras.editar, ordem: "nome", busca: ["nome", "cnpj", "contato_nome"] },
  motoristas: { chave: "id", colunas: ["cpf", "nome", "celular", "celular2", "transportadora_id", "placa_cavalo", "placa_carreta1",
                "placa_carreta2", "ativo"], papel: CADASTROS_GRUPO.motoristas.editar, ordem: "nome", busca: ["cpf", "nome", "celular"] },
  placas: { chave: "placa", colunas: ["tipo", "transportadora_id", "ativo"], papel: CADASTROS_GRUPO.placas.editar, ordem: "placa", busca: ["placa"] },
  gruas: { chave: "gt", colunas: ["modelo", "numero_serie", "ano", "situacao", "empresa_id", "sapiens", "obs"], papel: CADASTROS_GRUPO.gruas.editar,
           ordem: "gt", busca: ["gt", "modelo", "numero_serie", "situacao", "sapiens"] },
  usuario_papeis: { chave: "usuario", colunas: ["papel"], papel: ["admin"], ordem: "usuario", busca: ["usuario"] },
};
const COLS_NUM = new Set(["cad_pid", "heff_m", "peso_kg", "comp_m", "larg_m", "alt_m", "preco_padrao", "valor_unitario", "comp_util_m", "carga_max_kg", "ordem", "transportadora_id", "pai_id", "ano", "empresa_id"]);
const COLS_BOOL = new Set(["vai_embaixo", "padrao", "ativo"]);
// Listas de famílias do encaixe (CAD-Planer): "256HC; 185HC" ou array → ["256HC", "185HC"] (mantém a caixa: 24HC630r)
const COLS_LISTA = new Set(["snu", "sno"]);
function valorCampo(col: string, v: unknown) {
  if (["cnpj", "cpf", "celular", "celular2", "contato_telefone"].includes(col)) return txt(v).replace(/\D/g, "") || null;
  if (col === "email_nf") return txt(v).toLowerCase() || null;
  if (col.startsWith("placa")) return txt(v).toUpperCase().replace(/[^0-9A-Z]/g, "") || null;
  if (col === "torre_subclasse") {
    const v2 = txt(v).toLowerCase();
    if (v2 && !["base", "telescopagem", "torre", "adaptador", "gaiola"].includes(v2)) throw new Recusa("subclasse da torre: base, telescopagem, torre, adaptador ou gaiola");
    return v2 || null;
  }
  if (col === "cno") {   // decide o código de serviço do ISS (estoque.iss_da_obra)
    const v2 = txt(v).toLowerCase();
    if (v2 && !["sim", "nao", "nao_sei"].includes(v2)) throw new Recusa("CNO: sim, nao ou nao_sei");
    return v2 || null;
  }
  if (col === "torre_tipo") return txt(v).toUpperCase().replace(/\s+/g, "") || null;
  if (COLS_LISTA.has(col)) {
    const l = (Array.isArray(v) ? v : txt(v).split(/[;,]/)).map(x => txt(x).replace(/\s+/g, "")).filter(Boolean);
    return l.length ? [...new Set(l)] : null;
  }
  if (COLS_NUM.has(col)) return txt(v) === "" ? null : num(v);
  if (COLS_BOOL.has(col)) return v === true || ["true", "sim", "1"].includes(txt(v).toLowerCase());
  return txt(v) === "" ? null : txt(v);
}

// AS emitidas que podem virar envio (a última revisão de cada uma), sem preço. enviada = a grua já tem remessa
async function autorizacoes(tx: Tx, projetoId: number | null = null) {
  const ls = await tx`select a.projeto_id, e.numero, e.rev_doc, e.dados, estoque.as_bloqueio(a.projeto_id) bloqueio,
      array(select v.as_grua from estoque.envios v where v.projeto_id = a.projeto_id and v.as_grua is not null and v.tipo = 'remessa' and v.status <> 'excluido') enviadas
    from estoque.autorizacoes a join lateral (select numero, rev_doc, dados from estoque.as_emitidas where as_id = a.id order by rev_doc desc limit 1) e on true
    where a.cancelada_em is null and (${projetoId}::bigint is null or a.projeto_id = ${projetoId}) order by e.numero`;
  return ls.map(l => ({ projeto_id: Number(l.projeto_id), numero: l.numero as string, revisao: Number(l.rev_doc), bloqueio: (l.bloqueio || []) as string[], ...(l.dados as Record<string, any>),
    gruas: ((l.dados as Record<string, any>).gruas as Record<string, any>[]).map(g => ({ ...g, enviada: (l.enviadas as number[]).map(Number).includes(Number(g.numero)) })) } as Record<string, any>));
}

// ---------- Modos ----------
type Modo = (tx: Tx, p: Record<string, unknown>, c: Ctx) => Promise<Record<string, unknown>>;
const MODOS: Record<string, Modo> = {
  async opcoes(tx) {
    // Modelos das regras e das abas da RELAÇÃO (um modelo só na RELAÇÃO também aparece, com as lanças)
    const modelos = await tx`select coalesce(a.aba, m.nome) as nome, a.lancas from estoque.modelos m
                             full join estoque.relacao_abas a on a.aba = m.nome where coalesce(m.na_relacao, true) and coalesce(m.ativo, true) order by 1`;
    const gts = await tx`select gt, modelo from estoque.gruas order by gt`;
    const torres = await tx`select distinct modelo, base, telescopagem, altura_m from estoque.config_regras
                            where componente = 'torre' and altura_m is not null order by altura_m`;
    const lastros = await tx`select distinct modelo, base, lastro_t from estoque.config_regras
                             where componente = 'lastro' and lastro_t is not null order by lastro_t`;
    const bases = await tx`select modelo, base, rotulo from estoque.bases order by base`;
    return {
      modelos, gts, bases, frota: await frota(tx),
      modelos_todos: (await tx`select nome from estoque.modelos where ativo and modelo_pai is null order by nome`).map(m => m.nome),
      empresas: await tx`select id, nome, cidade, uf from estoque.empresas where ativo order by nome, cidade`,
      torres: torres.map(t => ({ ...t, altura_m: Number(t.altura_m) })),
      lastros: lastros.map(l => ({ ...l, lastro_t: Number(l.lastro_t) })),
      clientes: await tx`select id, tipo, pai_id, nome, cnpj, endereco_envio, cidade, uf from estoque.clientes where ativo order by nome`,
      transportadoras: await tx`select id, nome from estoque.transportadoras where ativo order by nome`,
      motoristas: await tx`select id, nome, cpf, celular, transportadora_id, placa_cavalo, placa_carreta1, placa_carreta2
                           from estoque.motoristas where ativo order by nome`,
      placas: await tx`select placa, tipo from estoque.placas where ativo order by placa`,
      patios: await patios(tx),
      autorizacoes: await autorizacoes(tx),
    };
  },

  // Lista de peças + distribuição, sem gravar. Com p.itens (lista editada na tela), só redistribui.
  async previa(tx, p) {
    const cfg = lerCfg(p);
    let itens = p.itens as Array<Record<string, unknown>> | undefined, avisos: string[] = [];
    const tipo = tipoEnvio(p);
    let pecasOrigem: number | undefined;
    if (!Array.isArray(itens) && tipo !== "remessa") {
      // Retorno/transferência: o saldo da obra de origem na GT do envio (ou de todas as GTs com so_gt=false)
      const origem = txt(p.origem_cliente_id) ? int(p.origem_cliente_id) : 0;
      if (!origem) throw new Recusa("escolha a obra de origem");
      const local = await localDaObra(tx, origem, "", false);
      const saldo = local ? (await tx`select * from estoque.saldo where local_id = ${local}`).map(linhaSaldo)
        .filter(x => p.so_gt === false || normGt(x.gt) === normGt(cfg.gt)) : [];
      const ident = await identificarCodigos(tx, saldo.map(x => String(x.codigo9)), cfg.gt);
      const r = itensDoSaldo(saldo, ident);
      itens = r.itens;
      pecasOrigem = saldo.filter(x => x.qtd > 0).reduce((t, x) => t + x.qtd, 0);
      if (r.semCodigo) avisos.push(`${r.semCodigo} unidade(s) da obra sem Código C (MachineCards/AJUSTE/códigos): ficaram fora da lista`);
      if (!pecasOrigem) avisos.push("Nada consta nesta obra (só constam remessas concluídas e a carga inicial). Acrescente na conferência.");
    }
    if (!Array.isArray(itens)) {
      const dados = await dadosConfigurador(tx, cfg.modelo);
      if (!dados.aba) avisos.push(`Modelo ${cfg.modelo} sem aba na RELAÇÃO do Supabase (carga inicial feita?)`);
      const codigos = [...new Set([...dados.relacaoItens.map(i => chaveCodigo(i.codigo)), ...dados.regras.map(r => r.codigo)])];
      const r = montarLista(cfg, { ...dados, pecas: await pecasPorCodigo(tx, codigos) });
      itens = r.itens; avisos = avisos.concat(r.avisos);
    }
    itens = itens.map(i => ({ ...i, qtd: Number(i.qtd) || 0 })).filter(i => i.qtd > 0);
    const pecas = await pecasPorCodigo(tx, itens.map(i => txt(i.codigo)));
    const d = distribuirVeiculos(itens, pecas, await frota(tx));
    // Peso e comprimento por peça: a tela recalcula os veículos quando o usuário arrasta uma peça
    const medidas = Object.fromEntries(Object.entries(pecas).map(([k, v]) => [k, { comp_m: v.comp_m, peso_kg: v.peso_kg }]));
    return { cfg, tipo, pecasOrigem, itens, avisos, veiculos: d.veiculos, avisosDistribuicao: d.avisos, pecas: medidas, frota: await frota(tx) };
  },

  async salvar_envio(tx, p, c) {
    exigir(c, "logistica");
    const cfg = lerCfg(p);
    const tipo = tipoEnvio(p);
    const cliente = txt(p.cliente);
    if (!cliente) throw new Recusa("informe o cliente");
    const veiculos = p.veiculos as Array<Record<string, unknown>>;
    if (!Array.isArray(veiculos) || !veiculos.length) throw new Recusa("gere a prévia antes de salvar");
    // Retorno: destino é a Real (sem obra de destino); transferência: destino é a obra escolhida
    const [cli] = tipo === "retorno" ? [] : p.cliente_id ? await tx`select id from estoque.clientes where id = ${int(p.cliente_id)}`
                               : await tx`select id from estoque.clientes where lower(nome) = lower(${cliente}) limit 1`;
    let origem: { id: number; nome: string } | null = null;
    if (tipo !== "remessa") {
      [origem] = txt(p.origem_cliente_id) ? await tx`select id, nome from estoque.clientes where id = ${int(p.origem_cliente_id)}` : [];
      if (!origem) throw new Recusa("escolha a obra de origem");
      if (tipo === "transferencia" && cli && cli.id === origem.id) throw new Recusa("origem e destino são a mesma obra");
    }
    if (!cfg.modelo) {
      const [v] = await tx`select modelo from estoque.gruas where gt = upper(${txt(cfg.gt)})`;
      cfg.modelo = txt(v?.modelo);
    }
    // Remessa de uma AS: a obra e a grua são as dela. GT diferente da escolhida pela Engenharia só com confirmação, que fica no histórico
    let as: Record<string, any> | null = null, asGrua: Record<string, any> | null = null;
    if (txt(p.projeto_id)) {
      if (tipo !== "remessa") throw new Recusa("só a remessa parte da AS");
      as = (await autorizacoes(tx, int(p.projeto_id)))[0] || null; asGrua = as?.gruas.find((g: Record<string, any>) => Number(g.numero) === Number(p.as_grua)) || null;
      if (!as || !asGrua) throw new Recusa("a AS não vale mais ou não tem esta grua: recarregue a tela");
      if (Number(cli?.id) !== as.obra_id) throw new Recusa(`a AS ${as.numero} é da obra ${as.obra}`);
      if (txt(asGrua.modelo).toLowerCase() !== txt(cfg.modelo).toLowerCase()) throw new Recusa(`a AS ${as.numero} pede ${asGrua.modelo}`);
      if (asGrua.gt && !asGrua.delegada && normGt(asGrua.gt) !== normGt(cfg.gt) && p.confirmar_gt !== true) throw new Recusa(`a AS ${as.numero} define a ${asGrua.gt}, e o envio está com a ${cfg.gt}`, { pedeGt: true });
    }
    const [e] = await tx`insert into estoque.envios ${tx({
      projeto_id: as ? as.projeto_id : null, as_grua: asGrua ? Number(asGrua.numero) : null,
      tipo, origem_cliente_id: origem?.id ?? null, origem: origem?.nome ?? null,
      cliente_id: cli?.id ?? null, cliente, endereco_envio: txt(p.endereco_envio) || null,
      obra: tipo === "retorno" ? "Real Guindastes" : txt(p.obra) || null,
      gt: cfg.gt, modelo: cfg.modelo, lanca_m: cfg.lanca_m, altura_m: cfg.altura_m, base: cfg.base,
      telescopagem: cfg.telescopagem, lastro_t: cfg.lastro_t, obs: txt(p.obs) || null, criado_por: c.usuario,
    })} returning id`;
    const tipos = Object.fromEntries((await frota(tx)).map(v => [v.nome, v]));
    let n = 0;
    for (const v of veiculos) {
      const t = tipos[txt(v.tipo)] || {};
      const [r] = await tx`insert into estoque.romaneios ${tx({
        envio_id: e.id, numero: ++n, veiculo: tipos[txt(v.tipo)] ? txt(v.tipo) : null,
        comp_util_m: t.comp_util_m ?? null, carga_max_kg: t.carga_max_kg ?? null,
      })} returning id`;
      for (const it of (v.itens as Array<Record<string, unknown>>) || []) {
        await somarItem(tx, r.id, chaveCodigo(it.codigo), Number(it.qtd) || 0,
          { codigo_exibicao: it.codigoExib, descricao: it.descricao, forro: it.forro, filha: it.filha }, "plano");
      }
    }
    await log(tx, c, "envio criado", e.id, null, { cfg, tipo, origem: origem?.nome, veiculos: n, ...(as ? { as: as.numero, grua: asGrua!.nome, gt_da_as: asGrua!.gt } : {}) });
    return { id: e.id, romaneios: n };
  },

  async envios(tx, p) {
    const todos = p.todos === true;
    const rows = await tx`
      select e.id, e.cliente, e.obra, e.gt, e.modelo, e.status, e.criado_em, e.criado_por, e.tipo, e.origem,
             (select count(*)::int from estoque.romaneios r where r.envio_id = e.id and r.numero <> 0) as romaneios,
             (select count(*)::int from estoque.romaneios r where r.envio_id = e.id and r.numero <> 0 and r.status <> 'excluido') as validos,
             (select coalesce(sum(i.qtd), 0)::int from estoque.romaneio_itens i join estoque.romaneios r on r.id = i.romaneio_id
               where r.envio_id = e.id and r.numero = 0 and r.status <> 'excluido') as no_limbo,
             (select count(*)::int from estoque.romaneios r where r.envio_id = e.id and r.status in ('conferido','aguardando_nota','concluido')) as confirmados,
             (select coalesce(sum(i.qtd), 0)::int from estoque.romaneio_itens i join estoque.romaneios r on r.id = i.romaneio_id
               where r.envio_id = e.id and r.status <> 'excluido') as previstas,
             (select coalesce(sum(l.qtd), 0)::int from estoque.romaneio_leituras l where l.envio_id = e.id) as lidas,
             (select coalesce(json_object_agg(x.status, x.n), '{}'::json) from
               (select r.status, count(*)::int n from estoque.romaneios r where r.envio_id = e.id and r.numero <> 0 group by r.status) x) as por_status
      from estoque.envios e where ${todos} or e.status = 'aberto' order by e.cliente, e.gt, e.criado_em desc`;
    return { envios: rows };
  },

  async envio(tx, p) {
    const id = int(p.id);
    const [e] = await tx`select * from estoque.envios where id = ${id}`;
    if (!e) throw new Recusa("envio não encontrado");
    const romaneios = await tx`
      select r.id, r.numero, r.veiculo, r.comp_util_m, r.carga_max_kg, r.status, r.placa_cavalo, r.motorista,
             (select coalesce(sum(i.qtd), 0)::int from estoque.romaneio_itens i where i.romaneio_id = r.id) as previstas,
             (select coalesce(sum(l.qtd), 0)::int from estoque.romaneio_leituras l where l.romaneio_id = r.id) as lidas,
             (select coalesce(sum(i.qtd * coalesce(pc.peso_kg, 0)), 0) from estoque.romaneio_itens i
               left join estoque.pecas pc on pc.codigo = i.codigo where i.romaneio_id = r.id) as peso_kg,
             (select coalesce(sum(i.qtd * coalesce(pc.comp_m, 0)), 0) from estoque.romaneio_itens i
               left join estoque.pecas pc on pc.codigo = i.codigo where i.romaneio_id = r.id and not i.forro and not i.filha) as comp_m
      from estoque.romaneios r where r.envio_id = ${id} order by r.numero`;
    // Vista detalhada: as peças de cada romaneio (com o que já foi lido)
    const itensPor: Record<number, unknown[]> = {};
    if (p.detalhe === true) {
      const itens = await tx`select i.romaneio_id, i.codigo, i.codigo_exibicao, i.descricao, i.qtd, i.forro, i.filha,
                                    pc.peso_kg, pc.comp_m,
                                    (select coalesce(sum(l.qtd), 0)::int from estoque.romaneio_leituras l
                                      where l.romaneio_id = i.romaneio_id and l.codigo = i.codigo) as lidos
                             from estoque.romaneio_itens i join estoque.romaneios r on r.id = i.romaneio_id
                             left join estoque.pecas pc on pc.codigo = i.codigo
                             where r.envio_id = ${id} and i.qtd > 0 order by i.forro, i.filha, i.id`;
      itens.forEach(i => (itensPor[i.romaneio_id] = itensPor[i.romaneio_id] || []).push({ ...i, qtd: Number(i.qtd),
        peso_kg: i.peso_kg == null ? null : Number(i.peso_kg), comp_m: i.comp_m == null ? null : Number(i.comp_m) }));
    }
    const as = e.projeto_id == null ? null : (await tx`select a.projeto_id, x.numero, x.rev_doc, estoque.as_bloqueio(a.projeto_id) bloqueio from estoque.autorizacoes a
        join lateral (select numero, rev_doc from estoque.as_emitidas where as_id = a.id order by rev_doc desc limit 1) x on true where a.projeto_id = ${e.projeto_id}`)[0] || null;
    return { as, envio: e, romaneios: romaneios.map(r => ({ ...r, peso_kg: Number(r.peso_kg), comp_m: Number(r.comp_m),
                                                       itens: itensPor[r.id] || undefined })) };
  },

  async romaneio(tx, p) {
    const id = int(p.id);
    const [r] = await tx`select r.*, e.cliente, e.obra, e.gt, e.modelo, e.endereco_envio, e.lanca_m, e.altura_m, e.base,
                                e.lastro_t, e.tipo as envio_tipo, e.origem from estoque.romaneios r join estoque.envios e on e.id = r.envio_id where r.id = ${id}`;
    if (!r) throw new Recusa("romaneio não encontrado");
    const lidos = await lidosPorCodigo(tx, id);
    const itens = (await tx`select i.*, pc.peso_kg, pc.comp_m from estoque.romaneio_itens i
                            left join estoque.pecas pc on pc.codigo = i.codigo where i.romaneio_id = ${id}
                            order by i.forro, i.filha, i.id`)
      .map(i => ({ ...i, qtd: Number(i.qtd), peso_kg: i.peso_kg == null ? null : Number(i.peso_kg),
                   comp_m: i.comp_m == null ? null : Number(i.comp_m), lidos: lidos[i.codigo] || 0 }));
    const leituras = await tx`select id, codigo9, id_individual, qtd::int as qtd, codigo, manual, fora_do_plano, fora_da_origem, usuario,
                                     to_char(criado_em at time zone ${TZ}, 'DD/MM HH24:MI') as quando
                              from estoque.romaneio_leituras where romaneio_id = ${id} order by id desc`;
    const fotosRows = await tx`select id, caminho, usuario from estoque.romaneio_fotos where romaneio_id = ${id} order by id`;
    const fotos = [];
    for (const f of fotosRows) {
      const { data } = await storage.from(BUCKET).createSignedUrl(f.caminho, 3600);
      fotos.push({ id: f.id, usuario: f.usuario, url: data?.signedUrl || "" });
    }
    const outros = await tx`select id, numero, veiculo, status from estoque.romaneios
                            where envio_id = ${r.envio_id} and id <> ${id} and numero <> 0 order by numero`;
    // Limbo do envio: peças tiradas de alguma carreta e ainda sem destino
    const [lb] = await tx`select id, status from estoque.romaneios where envio_id = ${r.envio_id} and numero = 0 and id <> ${id}`;
    const limbo = { id: lb && lb.status !== "excluido" ? lb.id : null, itens: [] as unknown[] };
    if (limbo.id) limbo.itens = (await tx`select codigo, codigo_exibicao, descricao, qtd, forro, filha from estoque.romaneio_itens
                                           where romaneio_id = ${limbo.id} and qtd > 0 order by id`).map(i => ({ ...i, qtd: Number(i.qtd) }));
    const historico = await tx`select acao, usuario, detalhe, to_char(criado_em at time zone ${TZ}, 'DD/MM HH24:MI') as quando
                               from estoque.romaneio_log where romaneio_id = ${id} order by id desc limit 50`;
    const [pt] = r.patio_id == null ? [] : await tx`select nome from estoque.locais where id = ${r.patio_id}`;
    return { romaneio: { ...r, patio_nome: pt?.nome ?? null }, itens, leituras, fotos, outros, limbo, historico,
             patios: await patios(tx) };
  },

  // Conferência: código 9 + ID (QR ou digitado) ou só código 9 + quantidade (peça sem ID)
  async ler_peca(tx, p, c) {
    exigir(c, "logistica");
    const r = await romaneioAberto(tx, int(p.romaneio_id));
    naoLimbo(r);
    const c9 = normCod(p.codigo9), id = idOuNulo(p.id_individual);
    const q = id ? 1 : Math.floor(Number(txt(p.qtd).replace(",", ".")) || 1);
    if (!c9) throw new Recusa("informe o código 9");
    if (q < 1 || q > 999) throw new Recusa("quantidade inválida");
    if (id) {
      const [dup] = await tx`select l.romaneio_id, x.numero from estoque.romaneio_leituras l join estoque.romaneios x on x.id = l.romaneio_id
                             where l.envio_id = ${r.envio_id} and l.codigo9 = ${c9} and l.id_individual = ${id}`;
      if (dup) throw new Recusa(`esta peça já foi conferida no romaneio ${dup.numero}`, { duplicada: true, numero: dup.numero });
    }
    const confirmo = txt(p.confirmo).toUpperCase() === "CONFIRMO";

    // Identificação: peça com ID pela MachineCards/AJUSTE; sem ID (ou ID desconhecido), pelo código 9
    let peca = id ? await identificarPeca(tx, c9, id) : null;
    if (!peca && id) throw new Recusa("peça não encontrada na MachineCards nem nos ajustes", { naoEncontrada: true, codigo9: c9, id_individual: id });
    if (!peca) {
      const ic = (await identificarCodigos(tx, [c9], r.gt)).get(c9);
      if (!ic?.codigo) throw new Recusa("código 9 sem Código C (MachineCards, AJUSTE ou cadastro de códigos)", { naoEncontrada: true, semId: true, codigo9: c9 });
      peca = { codigo: ic.codigo, gt: "", descricao: ic.descricao, viaAjuste: false };
    }
    if (id && peca.gt && normNome(peca.gt) !== normNome(r.gt) && !confirmo) {
      throw new Recusa(`peça cadastrada no ${peca.gt}, não no ${r.gt}`, { outroGt: peca.gt, pedeConfirmo: true, descricao: peca.descricao });
    }
    // Peça com ID não pode estar em outro envio em andamento
    if (id) {
      const [outro] = await tx`select l.envio_id, x.numero, x.status from estoque.romaneio_leituras l
                               join estoque.romaneios x on x.id = l.romaneio_id
                               where l.codigo9 = ${c9} and l.id_individual = ${id} and l.envio_id <> ${r.envio_id}
                                 and x.status in ('planejado', 'iniciado', 'conferido', 'aguardando_nota') limit 1`;
      if (outro) {
        throw new Recusa(`peça já está no envio #${outro.envio_id} (romaneio ${outro.numero}, ${ROTULO[outro.status]})`,
          { outroEnvio: outro.envio_id, descricao: peca.descricao });
      }
    }
    // Saldo na origem (pátios na remessa; obra de origem no retorno/transferência)
    const locais = await locaisTodos(tx);
    const locaisOrigem = await locaisDeOrigem(tx, r);
    const [{ ja }] = id ? [{ ja: 0 }] : await tx`select coalesce(sum(l.qtd), 0)::int as ja from estoque.romaneio_leituras l
      join estoque.romaneios x on x.id = l.romaneio_id where l.envio_id = ${r.envio_id} and l.codigo9 = ${c9}
        and l.id_individual is null and x.status not in ('concluido', 'sinistrado', 'excluido')`;
    // Sem ID: só cobra o saldo se a origem já foi contada para o código (saldo inicial / ajuste de inventário)
    const [{ contada }] = id ? [{ contada: true }] : await tx`select exists(select 1 from estoque.livro where codigo9 = ${c9}
      and tipo in ('saldo_inicial', 'ajuste_inventario') and (local_para = any(${locaisOrigem}) or local_de = any(${locaisOrigem}))) as contada`;
    const cf = conferirOrigem({ saldos: await saldosDosCodigos(tx, [c9]), codigo9: c9, id_individual: id, qtd: q,
                                locaisOrigem, jaLidos: Number(ja), gt: r.gt, origemContada: !!contada });
    let foraDaOrigem: string | null = null, aviso: string | null = null;
    if (!cf.ok) {
      foraDaOrigem = (cf.onde || []).map(nomeDe(locais)).join(", ") || "nenhum local";
      if (!confirmo) {
        const saida = r.envio_tipo === "remessa" ? "Real Guindastes" : (r.origem || "a obra de origem");
        throw new Recusa(id ? `peça consta em ${foraDaOrigem}, não em ${saida}`
                            : `sem saldo em ${saida} (disponível ${cf.disponivel ?? 0}; consta em ${foraDaOrigem})`,
          { foraDaOrigem, pedeConfirmo: true, descricao: peca.descricao });
      }
    } else if (cf.outraGt?.length) aviso = `saldo só da ${cf.outraGt.join(", ")}: será realocada para ${r.gt}`;

    // Posição prevista: o próprio código ou a posição de que é compatível
    const candidatos = await posicaoDoCodigo(tx, r.modelo, peca.codigo);
    const lidosAqui = await lidosPorCodigo(tx, r.id);
    const itensAqui = (await tx`select codigo, qtd from estoque.romaneio_itens where romaneio_id = ${r.id} and codigo = any(${candidatos})`)
      .map(i => ({ codigo: i.codigo as string, livre: Number(i.qtd) - (lidosAqui[i.codigo] || 0) }))
      .sort((a, b) => b.livre - a.livre);
    const melhor = itensAqui[0];
    let codigoPrevisto = melhor && melhor.livre >= q ? melhor.codigo : null, fora = false, movidoDe: number | null = null;

    if (!codigoPrevisto) {
      // Prevista em outro romaneio do envio com saldo?
      const outros = await tx`select i.romaneio_id, x.numero, i.codigo, i.qtd, i.descricao, i.codigo_exibicao, i.forro, i.filha,
                                     (select coalesce(sum(l.qtd), 0)::int from estoque.romaneio_leituras l
                                       where l.romaneio_id = i.romaneio_id and l.codigo = i.codigo) as lidos
                              from estoque.romaneio_itens i join estoque.romaneios x on x.id = i.romaneio_id
                              where x.envio_id = ${r.envio_id} and x.id <> ${r.id} and x.status in ('planejado','iniciado')
                                and i.codigo = any(${candidatos}) order by x.numero`;
      const comSaldo = (!melhor || melhor.livre <= 0) ? outros.find(o => Number(o.qtd) - o.lidos >= q) : null;
      if (comSaldo) {
        if (p.mover !== true) {
          throw new Recusa(comSaldo.numero === 0 ? "peça está no limbo (sem carreta)" : `peça prevista no romaneio ${comSaldo.numero}`,
            { outroRomaneio: comSaldo.numero, limbo: comSaldo.numero === 0, pedeMover: true, descricao: comSaldo.descricao });
        }
        await somarItem(tx, comSaldo.romaneio_id, comSaldo.codigo, -q, comSaldo, "movido");
        await somarItem(tx, r.id, comSaldo.codigo, q, comSaldo, "movido");
        codigoPrevisto = comSaldo.codigo; movidoDe = comSaldo.romaneio_id;
        await log(tx, c, "item movido na leitura", r.envio_id, r.id, { codigo: comSaldo.codigo, qtd: q, de: comSaldo.numero });
      } else {
        if (!confirmo) {
          throw new Recusa(q > 1 ? `além da quantidade prevista (cabem ${Math.max(melhor?.livre ?? 0, 0)})` : "peça fora do envio (ou além da quantidade prevista)",
            { foraDoEnvio: true, pedeConfirmo: true, descricao: peca.descricao });
        }
        const alvo = melhor?.codigo || peca.codigo;
        const [pc] = await tx`select codigo_exibicao, descricao from estoque.pecas where codigo = ${alvo}`;
        await somarItem(tx, r.id, alvo, q - Math.max(melhor?.livre ?? 0, 0),
          { codigo_exibicao: pc?.codigo_exibicao, descricao: pc?.descricao || peca.descricao }, "manual");
        codigoPrevisto = alvo; fora = true;
      }
    }
    await tx`insert into estoque.romaneio_leituras ${tx({
      envio_id: r.envio_id, romaneio_id: r.id, codigo9: c9, id_individual: id, qtd: q, codigo: codigoPrevisto,
      manual: p.manual === true, fora_do_plano: fora, fora_da_origem: foraDaOrigem, usuario: c.usuario,
      obs: peca.viaAjuste ? "via AJUSTE" : null,
    })}`;
    if (r.status === "planejado") await tx`update estoque.romaneios set status = 'iniciado' where id = ${r.id}`;
    if (fora || foraDaOrigem || id && peca.gt && normNome(peca.gt) !== normNome(r.gt)) {
      await log(tx, c, "leitura com CONFIRMO", r.envio_id, r.id, { codigo9: c9, id, qtd: q, codigo: peca.codigo, gt: peca.gt, fora, foraDaOrigem });
    }
    return { codigo: codigoPrevisto, descricao: peca.descricao, fora, movidoDe, qtd: q, aviso };
  },

  async desfazer_leitura(tx, p, c) {
    exigir(c, "logistica");
    const [l] = await tx`select * from estoque.romaneio_leituras where id = ${int(p.leitura_id)}`;
    if (!l) throw new Recusa("leitura não encontrada");
    await romaneioAberto(tx, l.romaneio_id);
    await tx`delete from estoque.romaneio_leituras where id = ${l.id}`;
    await log(tx, c, "leitura desfeita", l.envio_id, l.romaneio_id, { codigo9: l.codigo9, id: l.id_individual, qtd: Number(l.qtd) });
    return {};
  },

  async mover_item(tx, p, c) {
    exigir(c, "logistica");
    const de = await romaneioAberto(tx, int(p.de));
    const para = await romaneioAberto(tx, txt(p.para) === "limbo" ? await limboDoEnvio(tx, de.envio_id) : int(p.para));
    if (de.id === para.id) throw new Recusa("origem e destino são o mesmo");
    if (de.envio_id !== para.envio_id) throw new Recusa("os romaneios são de envios diferentes");
    const codigo = txt(p.codigo), qtd = Number(p.qtd) || 0;
    const [it] = await tx`select * from estoque.romaneio_itens where romaneio_id = ${de.id} and codigo = ${codigo}`;
    if (!it) throw new Recusa("peça não está no romaneio de origem");
    const lidos = (await lidosPorCodigo(tx, de.id))[codigo] || 0;
    if (qtd <= 0 || qtd > Number(it.qtd) - lidos) throw new Recusa(`dá para mover até ${Number(it.qtd) - lidos} (o que já foi lido fica)`);
    await somarItem(tx, de.id, codigo, -qtd, it, "movido");
    await somarItem(tx, para.id, codigo, qtd, it, "movido");
    await log(tx, c, "item movido", de.envio_id, de.id, { codigo, qtd, para: nomeRom(para.numero) });
    await log(tx, c, "item recebido", de.envio_id, para.id, { codigo, qtd, de: nomeRom(de.numero) });
    await atualizarEnvio(tx, de.envio_id);
    return { para: para.id, paraNumero: para.numero };
  },

  async editar_romaneio(tx, p, c) {
    exigir(c, "logistica");
    const r = await romaneioAberto(tx, int(p.id));
    naoLimbo(r);
    const campos = ["transportadora", "motorista", "cpf_motorista", "placa_cavalo", "placa_carreta1", "placa_carreta2",
                    "nota_fiscal", "responsavel", "obs"];
    const d: Record<string, unknown> = {};
    campos.forEach(k => { if (k in p) d[k] = txt(p[k]) ? (k.startsWith("placa") ? txt(p[k]).toUpperCase() : txt(p[k])) : null; });
    if ("veiculo" in p && txt(p.veiculo) !== txt(r.veiculo)) {
      exigir(c, "logistica");
      const [v] = await tx`select nome, comp_util_m, carga_max_kg from estoque.veiculos where nome = ${txt(p.veiculo)}`;
      if (!v) throw new Recusa("veículo não cadastrado");
      Object.assign(d, { veiculo: v.nome, comp_util_m: v.comp_util_m, carga_max_kg: v.carga_max_kg });
    }
    if ("patio_id" in p) {
      const pid = txt(p.patio_id) ? int(p.patio_id) : null;
      if (pid && !(await patios(tx)).some(x => x.id === pid)) throw new Recusa("pátio inválido");
      if (pid !== (r.patio_id == null ? null : Number(r.patio_id))) d.patio_id = pid;
    }
    if (!Object.keys(d).length) return {};
    await tx`update estoque.romaneios set ${tx(d)} where id = ${r.id}`;
    await log(tx, c, "dados do romaneio", r.envio_id, r.id, d);
    // Motorista: cadastro reaproveitado com as últimas placas (a ligação do dia fica no romaneio)
    const nome = txt(d.motorista ?? r.motorista);
    if (nome) {
      const pl = { placa_cavalo: d.placa_cavalo ?? r.placa_cavalo ?? null, placa_carreta1: d.placa_carreta1 ?? r.placa_carreta1 ?? null,
                   placa_carreta2: d.placa_carreta2 ?? r.placa_carreta2 ?? null };
      const cpf = txt(d.cpf_motorista ?? r.cpf_motorista).replace(/\D/g, "") || null;
      // CPF identifica o motorista (o nome pode vir escrito de outro jeito); sem CPF, pelo nome
      const [m] = cpf ? await tx`select id, cpf from estoque.motoristas where cpf = ${cpf} limit 1`
                      : await tx`select id, cpf from estoque.motoristas where lower(nome) = lower(${nome}) and cpf is null limit 1`;
      if (m) await tx`update estoque.motoristas set ${tx({ ...pl, cpf: cpf || m.cpf })} where id = ${m.id}`;
      else await tx`insert into estoque.motoristas ${tx({ nome, cpf, ...pl })}`;
    }
    return {};
  },

  async novo_romaneio(tx, p, c) {
    exigir(c, "logistica");
    const envio = int(p.envio_id);
    const [v] = await tx`select nome, comp_util_m, carga_max_kg from estoque.veiculos where nome = ${txt(p.veiculo)}`;
    const [{ n }] = await tx`select coalesce(max(numero), 0) + 1 as n from estoque.romaneios where envio_id = ${envio}`;
    const [r] = await tx`insert into estoque.romaneios ${tx({ envio_id: envio, numero: n, veiculo: v?.nome ?? null,
      comp_util_m: v?.comp_util_m ?? null, carga_max_kg: v?.carga_max_kg ?? null })} returning id`;
    await log(tx, c, "veículo incluído", envio, r.id, { numero: n, veiculo: v?.nome });
    return { id: r.id, numero: n };
  },

  async foto_upload(tx, p, c) {
    exigir(c, "logistica");
    const r = await romaneioAberto(tx, int(p.romaneio_id));
    naoLimbo(r);
    const caminho = `${r.envio_id}/${r.id}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.jpg`;
    const { data, error } = await storage.from(BUCKET).createSignedUploadUrl(caminho);
    if (error || !data) throw new Error("storage: " + (error?.message || "sem URL"));
    return { caminho, url: data.signedUrl };
  },

  async foto_registrar(tx, p, c) {
    exigir(c, "logistica");
    const r = await romaneioAberto(tx, int(p.romaneio_id));
    const caminho = txt(p.caminho);
    if (!caminho.startsWith(`${r.envio_id}/${r.id}/`)) throw new Recusa("caminho de foto inválido");
    await tx`insert into estoque.romaneio_fotos (romaneio_id, caminho, usuario) values (${r.id}, ${caminho}, ${c.usuario})`;
    await log(tx, c, "foto", r.envio_id, r.id, { caminho });
    return {};
  },

  async confirmar(tx, p, c) {
    exigir(c, "logistica");
    const r = await romaneioAberto(tx, int(p.id));
    naoLimbo(r);
    // AS com a mobilização bloqueada: planeja e confere, mas a carreta não é confirmada
    const [bl] = await tx`select e.projeto_id, estoque.as_bloqueio(e.projeto_id) motivos from estoque.envios e where e.id = ${r.envio_id} and e.projeto_id is not null and e.tipo = 'remessa'`;
    if (bl?.motivos.length) throw new Recusa(`mobilização bloqueada pela AS: ${bl.motivos.join("; ")}. Peça ao Comercial para registrar, ou ao administrador para liberar`, { bloqueado: true });
    const lidos = await lidosPorCodigo(tx, r.id);
    const itens = await tx`select codigo, codigo_exibicao, descricao, qtd from estoque.romaneio_itens where romaneio_id = ${r.id}`;
    const faltas = itens.filter(i => (lidos[i.codigo] || 0) < Number(i.qtd))
                        .map(i => `${i.descricao || i.codigo_exibicao}: ${lidos[i.codigo] || 0}/${Number(i.qtd)}`);
    const justificativa = txt(p.justificativa);
    if (faltas.length && !justificativa) throw new Recusa("há peças não conferidas: justifique ou confira", { faltas });
    const pendentes = [];
    if (!txt(r.placa_cavalo)) pendentes.push("placa do cavalo");
    if (!txt(r.motorista)) pendentes.push("motorista");
    if (!txt(r.transportadora)) pendentes.push("transportadora");
    if (r.envio_tipo !== "transferencia" && r.patio_id == null) pendentes.push(r.envio_tipo === "retorno" ? "pátio de descarga" : "pátio de saída");
    const [{ n }] = await tx`select count(*)::int n from estoque.romaneio_fotos where romaneio_id = ${r.id}`;
    if (!n) pendentes.push("ao menos uma foto");
    if (pendentes.length) throw new Recusa("falta preencher: " + pendentes.join(", "), { pendentes });
    await mudarStatus(tx, c, r, "conferido", justificativa || null,
      { confirmado_por: c.usuario, confirmado_em: new Date(), justificativa: justificativa || null });
    return { faltas };
  },

  // Conferido → aguardando nota (pedido à contabilidade; o e-mail vem depois)
  async solicitar_nota(tx, p, c) {
    exigir(c, "logistica");
    const r = await romaneioPorId(tx, int(p.id));
    if (r.status !== "conferido") throw new Recusa(`só um romaneio conferido pede nota (este está ${ROTULO[r.status]})`);
    await mudarStatus(tx, c, r, "aguardando_nota", null);
    return {};
  },

  // Aguardando nota → concluído, com o número da nota
  async concluir(tx, p, c) {
    exigir(c, "logistica");
    const r = await romaneioPorId(tx, int(p.id));
    if (r.status !== "aguardando_nota") throw new Recusa(`só conclui romaneio aguardando nota (este está ${ROTULO[r.status]})`);
    const nf = txt(p.nota_fiscal) || txt(r.nota_fiscal);
    if (!nf) throw new Recusa("informe o número da nota fiscal");
    if (r.patio_id == null && txt(p.patio_id)) {
      const pid = int(p.patio_id);
      if (!(await patios(tx)).some(x => x.id === pid)) throw new Recusa("pátio inválido");
      await tx`update estoque.romaneios set patio_id = ${pid} where id = ${r.id}`;
      r.patio_id = pid;
    }
    if (r.envio_tipo !== "transferencia" && r.patio_id == null) throw new Recusa("informe o pátio do romaneio", { pedePatio: true });
    const envio = await mudarStatus(tx, c, r, "concluido", null, { nota_fiscal: nf });
    const livro = await lancarRomaneio(tx, c, { ...r, nota_fiscal: nf }, "envio");
    return { envioConcluido: envio === "concluido", avisos: livro.avisos };
  },

  async sinistrar(tx, p, c) {
    exigir(c, "logistica");
    const r = await romaneioPorId(tx, int(p.id));
    naoLimbo(r);
    if (r.status === "excluido") throw new Recusa("romaneio excluído");
    const motivo = txt(p.motivo);
    if (!motivo) throw new Recusa("descreva o sinistro");
    if (["concluido", "sinistrado"].includes(r.status)) await estornarRomaneio(tx, c, r, "sinistro");
    await mudarStatus(tx, c, r, "sinistrado", motivo);
    const livro = await lancarRomaneio(tx, c, r, "sinistro");
    return { avisos: livro.avisos };
  },

  // Volta para iniciado (admin): corrige confirmação, sinistro ou exclusão por engano
  async reabrir(tx, p, c) {
    exigir(c, "admin");
    const r = await romaneioPorId(tx, int(p.id));
    if (EM_CARGA.includes(r.status)) throw new Recusa("romaneio já está aberto");
    const estornadas = await estornarRomaneio(tx, c, r, txt(p.motivo) || "reaberto");
    await mudarStatus(tx, c, r, "iniciado", txt(p.motivo) || "reaberto", { confirmado_por: null, confirmado_em: null });
    return { estornadas };
  },

  // Excluir envio: escopo "planejados" (só os que nem começaram) ou "geral" (todos, qualquer status; pede EXCLUIR).
  // Não apaga: marca excluído com motivo (leituras, fotos e histórico ficam).
  async excluir_envio(tx, p, c) {
    exigir(c, "logistica");
    const envioId = int(p.envio_id), escopo = txt(p.escopo), motivo = txt(p.motivo);
    if (!["planejados", "geral"].includes(escopo)) throw new Recusa("escolha: só planejados ou exclusão geral");
    if (!motivo) throw new Recusa("informe o motivo da exclusão");
    if (escopo === "geral" && txt(p.confirmo).toUpperCase() !== "EXCLUIR") throw new Recusa("digite EXCLUIR para a exclusão geral", { pedeConfirmo: true });
    const alvo = await tx`select r.*, e.gt from estoque.romaneios r join estoque.envios e on e.id = r.envio_id
                          where r.envio_id = ${envioId} and r.status <> 'excluido'
                            and (${escopo} = 'geral' or r.status = 'planejado') for update of r`;
    if (!alvo.length) throw new Recusa(escopo === "planejados" ? "não há romaneio planejado neste envio" : "não há romaneio para excluir");
    let envio = "aberto";
    for (const r of alvo) {
      await estornarRomaneio(tx, c, r, `envio excluído: ${motivo}`);
      envio = await mudarStatus(tx, c, r, "excluido", `${escopo === "geral" ? "exclusão geral" : "planejados"}: ${motivo}`);
    }
    return { excluidos: alvo.length, envio };
  },

  // ---------- Livro / saldo (leitura: qualquer usuário logado, mesmo sem papel) ----------
  // Locais com saldo (pátios, obras, sinistro), o que está em trânsito e as GTs com saldo
  async saldo_locais(tx) {
    const locais = await locaisTodos(tx);
    const saldo = (await tx`select * from estoque.saldo`).map(linhaSaldo);
    const desc = locais.find(l => l.tipo === "desconhecido")?.id;
    const [{ transito }] = await tx`select coalesce(sum(l.qtd), 0)::int as transito from estoque.romaneio_leituras l
      join estoque.romaneios r on r.id = l.romaneio_id where r.status in ('conferido', 'aguardando_nota')`;
    const gts = [...new Set(saldo.filter(s => s.gt && s.qtd > 0).map(s => String(s.gt)))]
      .sort((a, b) => a.localeCompare(b, "pt-BR", { numeric: true }));
    return { locais: resumoLocais(saldo, locais), emTransito: transito, gts,
             semOrigem: -saldo.filter(s => s.local_id === desc).reduce((t, s) => t + s.qtd, 0) };
  },

  // Saldo de um local: por GT (vazio = pool) e código 9, identificado
  async saldo_local(tx, p) {
    const id = int(p.local_id);
    const [l] = await tx`select id, tipo, nome from estoque.locais where id = ${id}`;
    if (!l) throw new Recusa("local não encontrado");
    const saldo = (await tx`select * from estoque.saldo where local_id = ${id}`).map(linhaSaldo);
    const ident = await identificarCodigos(tx, saldo.map(s => String(s.codigo9)));
    const vazio = { codigo: "", codigoExib: "", descricao: "", gt: "" };
    const pecas = saldo.map(s => { const i = ident.get(String(s.codigo9)) || vazio;
        return { ...s, codigo: i.codigo, codigoExib: i.codigoExib, descricao: i.descricao }; })
      .sort((a, b) => String(a.gt ?? "~").localeCompare(String(b.gt ?? "~"), "pt-BR", { numeric: true })
                      || a.descricao.localeCompare(b.descricao, "pt-BR") || String(a.codigo9).localeCompare(String(b.codigo9))
                      || String(a.id_individual ?? "").localeCompare(String(b.id_individual ?? ""), "pt-BR", { numeric: true }));
    return { local: { id: Number(l.id), tipo: l.tipo, nome: l.nome }, pecas };
  },

  // Onde estão as peças de uma GT (vínculo), por local e código
  async saldo_gt(tx, p) {
    const gt = txt(p.gt);
    if (!gt) throw new Recusa("informe a GT");
    const locais = await locaisTodos(tx);
    const saldo = (await tx`select * from estoque.saldo where upper(replace(coalesce(gt, ''), ' ', '')) = ${normGt(gt)}`)
      .map(linhaSaldo).filter(s => locais.find(l => l.id === s.local_id)?.tipo !== "desconhecido");
    const ident = await identificarCodigos(tx, saldo.map(s => String(s.codigo9)), gt);
    const vazio = { codigo: "", codigoExib: "", descricao: "", gt: "" };
    const pecas = saldo.map(s => { const i = ident.get(String(s.codigo9)) || vazio; const l = locais.find(x => x.id === s.local_id);
        return { ...s, local_nome: l?.nome || "", local_tipo: l?.tipo || "", codigo: i.codigo, codigoExib: i.codigoExib, descricao: i.descricao }; })
      .sort((a, b) => a.local_nome.localeCompare(b.local_nome, "pt-BR", { numeric: true }) || a.descricao.localeCompare(b.descricao, "pt-BR"));
    return { gt, pecas };
  },

  // Histórico de um código 9 (ou de uma peça com ID): onde está o saldo, o que está em trânsito e a linha do tempo
  async historico_codigo(tx, p) {
    const c9 = normCod(p.codigo9), id = idOuNulo(p.id_individual);
    if (!c9) throw new Recusa("informe o código 9");
    const locais = await locaisTodos(tx), nome = nomeDe(locais);
    const desc = locais.find(l => l.tipo === "desconhecido")?.id;
    const saldo = (await tx`select * from estoque.saldo where codigo9 = ${c9}`).map(linhaSaldo).filter(s => s.local_id !== desc);
    const onde = saldo.map(s => ({ ...s, local_nome: nome(s.local_id), local_tipo: locais.find(l => l.id === s.local_id)?.tipo }));
    const linhas = await tx`select * from estoque.livro where codigo9 = ${c9} and (${id === null} or id_individual = ${id})
                            order by data desc, id desc limit 200`;
    const transito = await tx`select l.envio_id, x.numero, x.status, e.tipo, coalesce(e.obra, e.cliente) as destino, l.id_individual,
                                     sum(l.qtd)::int as qtd from estoque.romaneio_leituras l
                              join estoque.romaneios x on x.id = l.romaneio_id join estoque.envios e on e.id = l.envio_id
                              where l.codigo9 = ${c9} and (${id === null} or l.id_individual = ${id})
                                and x.status in ('conferido', 'aguardando_nota')
                              group by l.envio_id, x.numero, x.status, e.tipo, e.obra, e.cliente, l.id_individual`;
    const peca = (await identificarCodigos(tx, [c9])).get(c9) || null;
    return { codigo9: c9, id_individual: id, peca, onde, emTransito: transito.map(t => ({ ...t, status: ROTULO[t.status] || t.status })),
             historico: linhaDoTempo(linhas, nome).reverse() };
  },

  // Consultar ítem num pedido só: o que o consolidado.gs e o inventario.gs respondiam em cinco (regras em _shared/consulta.mjs)
  async consulta_item(tx, p, c) {
    let c9 = normCod(p.codigo9);
    const id = normCod(p.id_individual);
    if (!c9) {
      const letras = txt(p.codigo_c).toUpperCase().replace(/[^0-9A-Z]/g, "").replace(/^C/, "");
      if (!letras) throw new Recusa("informe o código 9 ou o Código C");
      const alvo = "C" + letras, ch = chaveC(alvo);   // incompleto: vale o começo do código, como no script
      const [achou] = await tx`select codigo9_norm from estoque.machinecards where codigo9_norm <> ''
        and (${ch !== ""} and chave_c = ${ch} or ${ch === ""} and left(regexp_replace(upper(coalesce(codigo_c, '')), '[^0-9A-Z]', '', 'g'), ${alvo.length}) = ${alvo}) order by id limit 1`;
      if (!achou) return { codigo9: "", encontrado: false };
      c9 = String(achou.codigo9_norm);
    }
    const [linhas, ajustes, validacao, abas, cargas] = await Promise.all([
      tx`select id, codigo9, descricao, id_individual, codigo_c, gt, col_c from estoque.machinecards where codigo9_norm = ${c9} order by id`,
      tx`select gt, modelo, posicao, id_antigo, c9_novo, id_novo, codigo_c_novo from estoque.ajustes order by id`,
      tx`select gt, modelo from estoque.gruas`,
      tx`select aba, ordem from estoque.relacao_abas`,
      tx`select distinct on (planilha) planilha, to_char(data_planilha, 'YYYY-MM-DD') as data from estoque.planilha_cargas order by planilha, id desc`,
    ]);
    const modelos = modelosDaPeca({ c9, linhas, validacao, ajustes });
    const abasModelo = abas.map(a => String(a.aba)).filter(a => modelos.has(normNome(a)));
    const desenhos = [...new Set(linhas.map(l => chaveC(l.codigo_c)).filter(Boolean))];
    const textos = [...new Set(linhas.map(l => txt(l.codigo_c)).filter(t => t && !chaveC(t) && /[0-9]/.test(t)).map(t => t.slice(0, 16).trim()))];
    const relacao = await tx`select aba, linha_planilha, descricao, codigo_lbr, compat1, compat2, compat3, compat4 from estoque.relacao_itens
      where aba = any(${abasModelo}) or chave_c = any(${desenhos}) or exists (select 1 from unnest(${textos}::text[]) t where left(codigo_lbr, length(t)) = t)`;
    const grupo = grupoCompativel({ c9, linhas, relacao, validacao, ajustes });
    const compatMc = grupo.size ? await tx`select codigo9, codigo_c, gt from estoque.machinecards where chave_c = any(${[...grupo]}) order by id` : [];
    const [ult] = id ? await tx`select id, campo1, campo2, loc, rua, andar, gps, num_inv, foto1, foto2, foto3, foto4, obs, usuario,
        to_char(datahora at time zone ${TZ}, 'YYYY-MM-DD HH24:MI:SS') as data_local from estoque.movimentacoes
      where campo1_norm = ${c9} and (campo2_norm = ${id} or ${id === "0"} and campo2_norm = '') and apagado_em is null order by id desc limit 1` : [];
    const verHistorico = id && !(c.papeis.length === 1 && c.papeis[0] === "consulta");
    return { codigo9: c9, encontrado: linhas.length > 0, ...montarConsulta({ c9, id, linhas, relacao, abas, validacao, ajustes, compatMc, grupo }),
      ultimo: ult ? { row: Number(ult.id), data: dadosInventario(ult) } : null,
      copia: Object.fromEntries(cargas.map(x => [x.planilha, x.data])),
      historico: verHistorico ? await MODOS.historico_codigo(tx, { codigo9: c9, id_individual: id }, c) : null };
  },

  // ---------- Dashboard (leitura: qualquer usuário logado, mesmo sem papel) ----------
  async dashboard_opcoes(tx) {
    const modelos = (await tx`select aba, lancas, lanca_max from estoque.relacao_abas order by aba`)
      .map(a => ({ aba: a.aba, lancas: a.lancas, lanca_max: lancaMaxima(a) }));
    const gts = await tx`select gt, modelo from estoque.gruas order by gt`;
    const numinvs = await tx`select num_inv, count(*)::int registros from estoque.movimentacoes
                             where apagado_em is null and coalesce(num_inv, '') <> '' group by num_inv`;
    return { modelos, gts, numinvs };
  },

  async dashboard_maquina(tx, p) {
    const modelo = txt(p.modelo);
    if (!modelo) throw new Recusa("escolha o modelo");
    const [aba] = await tx`select aba, lancas, lanca_max from estoque.relacao_abas where lower(aba) = lower(${modelo})`;
    const itens = aba ? await tx`select linha_planilha, grupo, descricao, codigo_lbr, compat1, compat2, compat3, compat4, gt,
                                        qtd, qtd_maquina, subdivisao from estoque.relacao_itens
                                 where aba = ${aba.aba} order by linha_planilha` : [];
    const doModelo = (await tx`select gt from estoque.gruas where lower(modelo) = lower(${modelo}) order by gt`)
      .map(r => txt(r.gt));
    const gts = txt(p.gt) ? doModelo.filter(g => normNome(g) === normNome(p.gt)) : doModelo;
    if (txt(p.gt) && !gts.length) throw new Recusa(`GT ${txt(p.gt)} não é do modelo ${modelo}`);
    const gtsLower = gts.map(g => g.toLowerCase());
    const machinecards = await tx`select codigo9, id_individual, codigo_c, gt from estoque.machinecards
                                  where lower(gt) = any(${gtsLower})`;
    const ajustes = await tx`select gt, posicao, c9_antigo, id_antigo, c9_novo, id_novo from estoque.ajustes
                             where lower(gt) = any(${gtsLower}) order by id`;
    // Inventariados: só os pares código 9 + individual destas máquinas, nos inventários marcados (todos se não vier)
    const c9s = [...new Set([...machinecards.map(m => normCod(m.codigo9)), ...ajustes.map(a => normCod(a.c9_novo))].filter(Boolean))];
    const sel = Array.isArray(p.numinvs) ? (p.numinvs as unknown[]).map(txt) : null;
    const movs = c9s.length ? await tx`select campo1, campo2 from estoque.movimentacoes
                                       where apagado_em is null and campo1_norm = any(${c9s})
                                         and (${sel === null} or num_inv = any(${sel || []}))` : [];
    const inventariados = new Set(movs.map(m => chaveInv(m.campo1, m.campo2)));
    return { modelo, ...calcularDashboard({ aba: aba || null, itens: itens.map(i => ({ ...i, qtd_maquina: i.qtd_maquina == null ? null : Number(i.qtd_maquina) })),
                                            gts, machinecards, ajustes, inventariados }) };
  },

  // Abas "Torres" e "Base da grua": peças pelo grupo da RELAÇÃO, status pelo saldo (pátio / obra / sinistro), trânsito
  // (remessa conferida ou aguardando nota) e reservado (envio de remessa aberto, romaneio planejado/iniciado)
  async dashboard_tipos(tx, p) {
    const painel = txt(p.painel);
    if (!PAINEIS_TIPOS[painel]) throw new Recusa("painel inválido");
    const cats = categoriasPorCodigo(await tx`select grupo, codigo_lbr from estoque.relacao_itens where coalesce(codigo_lbr, '') <> ''`);
    const codigos = Object.keys(cats);
    const pcs = codigos.length ? await tx`select codigo, codigo_exibicao, descricao, comp_m, torre_tipo, torre_subclasse
                                           from estoque.pecas where codigo = any(${codigos})` : [];
    const porCod = Object.fromEntries(pcs.map(x => [x.codigo, x]));
    const descRel = Object.fromEntries((await tx`select distinct on (codigo_lbr) codigo_lbr, descricao from estoque.relacao_itens
                                                  where coalesce(codigo_lbr, '') <> '' order by codigo_lbr, aba`)
      .map(r => [chaveCodigo(r.codigo_lbr), txt(r.descricao)]));
    const pecas = codigos.map(k => { const x = porCod[k] || {};
      return { codigo: k, codigoExib: txt(x.codigo_exibicao) || k, descricao: txt(x.descricao) || descRel[k] || "", categoria: cats[k],
               comp_m: x.comp_m == null ? null : Number(x.comp_m), torre_tipo: x.torre_tipo, torre_subclasse: x.torre_subclasse }; });
    const { status, semSaldo } = await statusEstoque(tx);
    const r = agruparTipos(painel, pecas, status);
    return { painel, ...r, livroVazio: semSaldo };
  },

  // Composição da máquina (tela Cadastros): lança máxima e, por linha da RELAÇÃO, quantidade na máquina e subdivisão
  async composicao_listar(tx, p, c) {
    const [aba] = await tx`select aba, lancas, lanca_max from estoque.relacao_abas where lower(aba) = lower(${txt(p.modelo)})`;
    if (!aba) throw new Recusa("modelo sem aba da RELAÇÃO no Supabase");
    const itens = (await tx`select linha_planilha, grupo, descricao, codigo_lbr, gt, qtd, qtd_maquina, subdivisao
                            from estoque.relacao_itens where aba = ${aba.aba} order by linha_planilha`)
      .map(i => ({ ...i, qtd_maquina: i.qtd_maquina == null ? null : Number(i.qtd_maquina) }));
    return { aba: aba.aba, lancas: aba.lancas, lanca_max: aba.lanca_max, lanca_ref: lancaMaxima(aba), itens,
             podeEditar: pode(c, "engenharia") };
  },

  async composicao_salvar(tx, p, c) {
    exigir(c, "engenharia");
    const [aba] = await tx`select aba, lancas, lanca_max from estoque.relacao_abas where lower(aba) = lower(${txt(p.modelo)}) for update`;
    if (!aba) throw new Recusa("modelo sem aba da RELAÇÃO no Supabase");
    const mudancas: unknown[] = [];
    if ("lanca_max" in p) {
      const l = txt(p.lanca_max).replace(/\s+/g, "").replace(/\.(?=\d)/, ",");
      if (l && !/^\d+(,\d+)?m$/i.test(l)) throw new Recusa('lança máxima no formato "75m" ou "36,7m"');
      if ((l || null) !== aba.lanca_max) {
        await tx`update estoque.relacao_abas set lanca_max = ${l || null} where aba = ${aba.aba}`;
        mudancas.push({ lanca_max: { de: aba.lanca_max, para: l || null } });
      }
    }
    const SUBS = ["carro_inferior", "cabine_pivo", "contra_lanca", "lanca", "fora"];
    for (const it of (Array.isArray(p.itens) ? p.itens : []) as Array<Record<string, unknown>>) {
      const linha = int(it.linha_planilha);
      const [antes] = await tx`select qtd_maquina, subdivisao from estoque.relacao_itens where aba = ${aba.aba} and linha_planilha = ${linha}`;
      if (!antes) throw new Recusa(`linha ${linha} não existe na composição`);
      const d: Record<string, unknown> = {};
      if ("qtd_maquina" in it) {
        const q = txt(it.qtd_maquina) === "" ? null : num(it.qtd_maquina);
        if (q != null && q < 0) throw new Recusa(`linha ${linha}: quantidade negativa`);
        d.qtd_maquina = q;
      }
      if ("subdivisao" in it) {
        if (!SUBS.includes(txt(it.subdivisao))) throw new Recusa(`linha ${linha}: subdivisão inválida`);
        d.subdivisao = txt(it.subdivisao);
      }
      if (!Object.keys(d).length) continue;
      await tx`update estoque.relacao_itens set ${tx(d)} where aba = ${aba.aba} and linha_planilha = ${linha}`;
      mudancas.push({ linha, de: { qtd_maquina: antes.qtd_maquina == null ? null : Number(antes.qtd_maquina), subdivisao: antes.subdivisao }, para: d });
    }
    if (mudancas.length) {
    }
    return { alteradas: mudancas.length };
  },

  // Acessórios montados de várias peças (quadro de ancoragem…): conjunto por tipo + classe (código não bipável) e as
  // peças dele (nome livre, código 9 / Código C, quantidade por conjunto). Duas tabelas para todos os tipos.
  async conjuntos_listar(tx, p, c) {
    const tipo = tipoConjunto(p.tipo);
    const torre = normTorre(p.torre);   // filtro opcional: só os conjuntos que servem a esse tipo de torre
    const conjuntos = torre
      ? await tx`select * from estoque.acessorio_conjuntos where tipo = ${tipo} and ${torre} = any(torres) order by ordem, classe`
      : await tx`select * from estoque.acessorio_conjuntos where tipo = ${tipo} order by ordem, classe`;
    const conhecidas = (await tx`select distinct torre_tipo from estoque.pecas where torre_tipo is not null order by 1`).map(r => r.torre_tipo);
    const comps = conjuntos.length ? await tx`select * from estoque.acessorio_componentes
                   where conjunto_id = any(${conjuntos.map(k => k.id)}) order by ordem, id` : [];
    // Leituras do inventário (uma linha da Movimentacoes = uma peça lida) das peças desses conjuntos
    let leituras: unknown[] | undefined;
    if (p.leituras) {
      const porCodigo = new Map<string, number>();
      // mesma normalização da coluna gerada campo1_norm (sem espaços nas pontas, sem zeros à esquerda)
      comps.forEach(x => { const k = String(x.codigo9 ?? "").trim().replace(/^0+/, ""); if (k) porCodigo.set(k, Number(x.id)); });
      const rows = porCodigo.size ? await tx`select id, campo1, campo2_norm, loc, rua, andar, num_inv, datahora, usuario, campo1_norm
                   from estoque.movimentacoes where apagado_em is null and campo1_norm = any(${[...porCodigo.keys()]})
                   order by id desc` : [];
      leituras = rows.map(r => ({
        linha: Number(r.id), codigo9: r.campo1, componente_id: porCodigo.get(r.campo1_norm),
        individual: r.campo2_norm && r.campo2_norm !== "0" ? r.campo2_norm : null,
        loc: r.loc, rua: r.rua, andar: r.andar, num_inv: r.num_inv, datahora: r.datahora, usuario: r.usuario }));
    }
    return {
      tipo,
      leituras,
      conjuntos: conjuntos.map(k => ({
        id: Number(k.id), classe: k.classe, torres: k.torres || [], codigo9: k.codigo9, codigo_c: k.codigo_c, obs: k.obs,
        componentes: comps.filter(x => Number(x.conjunto_id) === Number(k.id)).map(x => ({
          id: Number(x.id), nome: x.nome, codigo9: x.codigo9, codigo_c: x.codigo_c,
          qtd: x.qtd == null ? null : Number(x.qtd), obs: x.obs })),
      })),
      torresConhecidas: conhecidas,
      podeEditar: pode(c, "engenharia"),
    };
  },

  // Salva um conjunto inteiro: dados do conjunto + lista de peças (id = existente; sem id = nova; excluir = remove)
  async conjuntos_salvar(tx, p, c) {
    exigir(c, "engenharia");
    const [antes] = await tx`select * from estoque.acessorio_conjuntos where id = ${int(p.id)} for update`;
    if (!antes) throw new Recusa("conjunto não existe");
    const compsAntes = await tx`select * from estoque.acessorio_componentes where conjunto_id = ${antes.id} order by ordem, id`;
    const cod9 = (v: unknown) => { const s = normCod(v).replace(/\s+/g, ""); if (s && !/^\d+$/.test(s)) throw new Recusa(`código 9 só com dígitos: ${s}`); return s || null; };
    const codC = (v: unknown) => txt(v).replace(/[\u2010-\u2015]/g, "-").toUpperCase() || null;
    const torres = [...new Set((Array.isArray(p.torres) ? p.torres : txt(p.torres).split(/[;,]/)).map(normTorre).filter(Boolean))];
    if (!torres.length) throw new Recusa("informe ao menos um tipo de torre compatível");
    await tx`update estoque.acessorio_conjuntos set torres = ${torres}, codigo9 = ${cod9(p.codigo9)}, codigo_c = ${codC(p.codigo_c)},
             obs = ${txt(p.obs) || null}, atualizado_por = ${c.usuario}, atualizado_em = now() where id = ${antes.id}`;
    const avisos: string[] = [];
    const conhecidas = new Set((await tx`select distinct torre_tipo from estoque.pecas where torre_tipo is not null`).map(r => normTorre(r.torre_tipo)));
    const novas = torres.filter(t => !conhecidas.has(t));
    if (novas.length) avisos.push(`torre ${novas.join(", ")} não aparece em nenhuma peça (Cadastros → Peças → tipo de torre): confira o nome`);
    const nomes = new Set<string>(), c9s = new Set<string>();
    let ordem = 0;
    for (const it of (Array.isArray(p.componentes) ? p.componentes : []) as Array<Record<string, unknown>>) {
      const id = txt(it.id) ? int(it.id) : null;
      if (id && !compsAntes.some(x => Number(x.id) === id)) throw new Recusa("peça não é deste conjunto");
      if (it.excluir === true) { if (id) await tx`delete from estoque.acessorio_componentes where id = ${id}`; continue; }
      const nome = txt(it.nome).replace(/\s+/g, " ");
      if (!nome) throw new Recusa("informe o nome de cada peça do conjunto");
      if (nomes.has(nome.toLowerCase())) throw new Recusa(`peça "${nome}" repetida no conjunto`);
      nomes.add(nome.toLowerCase());
      const c9 = cod9(it.codigo9), cc = codC(it.codigo_c);
      const qtd = txt(it.qtd) === "" ? null : num(it.qtd);
      if (qtd != null && !(qtd > 0)) throw new Recusa(`${nome}: quantidade precisa ser maior que zero`);
      if (c9 && c9s.has(c9)) throw new Recusa(`código 9 ${c9} repetido em duas peças do conjunto`);
      if (c9) c9s.add(c9);
      const d = { ordem: ++ordem, nome, codigo9: c9, codigo_c: cc, qtd, obs: txt(it.obs) || null, atualizado_por: c.usuario, atualizado_em: new Date() };
      if (id) await tx`update estoque.acessorio_componentes set ${tx(d)} where id = ${id}`;
      else await tx`insert into estoque.acessorio_componentes ${tx({ ...d, conjunto_id: antes.id })}`;
      if (!c9) continue;
      const outras = await tx`select c.classe from estoque.acessorio_componentes k join estoque.acessorio_conjuntos c on c.id = k.conjunto_id
                              where k.codigo9 = ${c9} and c.id <> ${antes.id}`;
      if (outras.length) avisos.push(`${nome} (${c9}) também está em ${outras.map(o => o.classe).join(", ")}`);
      const [mc] = await tx`select 1 from estoque.machinecards where codigo9_norm = ${c9} limit 1`;
      if (!mc) {   // fora da MachineCards: o romaneio/livro acham o Código C por estoque.codigos
        await tx`insert into estoque.codigos (codigo9, codigo_c, descricao, origem, atualizado_por, atualizado_em)
                 values (${c9}, ${cc ? chaveCodigo(cc) : null}, ${`${NOMES_CONJUNTO[antes.tipo] || antes.tipo} ${antes.classe} - ${nome}`.toUpperCase()},
                         'manual', ${c.usuario}, now())
                 on conflict (codigo9) do update set codigo_c = excluded.codigo_c, descricao = excluded.descricao,
                   atualizado_por = excluded.atualizado_por, atualizado_em = now()
                 where estoque.codigos.origem = 'manual'`;
      }
    }
    const [depois] = await tx`select * from estoque.acessorio_conjuntos where id = ${antes.id}`;
    const compsDepois = await tx`select * from estoque.acessorio_componentes where conjunto_id = ${antes.id} order by ordem, id`;
    return { avisos };
  },

  async cad_listar(tx, p, c) {
    const def = CADASTROS[txt(p.tabela)];
    if (!def) throw new Recusa("cadastro inválido");
    if (txt(p.tabela) === "usuario_papeis") exigir(c, "admin");
    else if (!nivelCadastro(c.papeis, txt(p.tabela))) throw new Recusa("sem permissão para este cadastro", { semPermissao: true });
    const busca = txt(p.busca).toLowerCase();
    const rows = await tx`select * from ${tx("estoque." + txt(p.tabela))} order by ${tx(def.ordem)} limit 2000`;
    const filtradas = busca ? rows.filter(r => def.busca.some(k => String(r[k] ?? "").toLowerCase().includes(busca))) : rows;
    return { linhas: filtradas.slice(0, 300), total: filtradas.length, colunas: [def.chave, ...def.colunas],
             podeEditar: pode(c, ...def.papel) };
  },

  // Exclui de verdade se ninguém usa; se já é usado (envio, romaneio, motorista…), só desativa
  async cad_excluir(tx, p, c) {
    const tabela = txt(p.tabela), def = CADASTROS[tabela];
    if (!def || tabela === "usuario_papeis") throw new Recusa("cadastro inválido");
    exigir(c, ...def.papel);
    const chave = txt(p.chave);
    if (!chave) throw new Recusa("informe o registro");
    const ident = tx("estoque." + tabela);
    const [antes] = await tx`select * from ${ident} where ${tx(def.chave)} = ${chave}`;
    if (!antes) throw new Recusa("registro não encontrado");
    let acao = "excluído";
    try {
      await tx.savepoint(sp => sp`delete from ${ident} where ${tx(def.chave)} = ${chave}`);
    } catch (e) {
      if ((e as { code?: string }).code !== "23503") throw e;
      if (!("ativo" in antes)) throw new Recusa("em uso (envio/regra/romaneio): não dá para excluir");
      await tx`update ${ident} set ativo = false where ${tx(def.chave)} = ${chave}`;
      acao = "desativado (já usado em envio/cadastro)";
    }
    return { acao };
  },

  // Disponível por Código C para a lista de peças do projeto (função "projetos"): qualquer usuário logado
  async estoque_codigos(tx, p) {
    const codigos = [...new Set((Array.isArray(p.codigos) ? p.codigos : []).map(x => chaveCodigo(x)).filter(Boolean))];
    const { status, semSaldo } = await statusEstoque(tx);
    return { semSaldo, status: Object.fromEntries(codigos.map(k => [k, status[k] || { disponivel: 0, em_obra: 0, reservado: 0, sinistro: 0 }])) };
  },

  // Trilha única: quem mudou o quê, com o que era e o que ficou (só admin)
  async auditoria_listar(tx, p, c) {
    exigir(c, "admin");
    const tabela = txt(p.tabela), usuario = txt(p.usuario).toLowerCase(), busca = txt(p.busca).toLowerCase();
    const linhas = await tx`select em, usuario, origem, tabela, chave, acao, antes, depois from estoque.auditoria_geral
      where (${tabela} = '' or tabela = ${tabela}) and (${usuario} = '' or lower(usuario) = ${usuario})
        and (${busca} = '' or lower(chave) like ${"%" + busca.replace(/[%_\\]/g, "\\$&") + "%"} or lower(coalesce(depois, antes)::text) like ${"%" + busca.replace(/[%_\\]/g, "\\$&") + "%"})
      order by em desc limit 200`;
    const tabelas = await tx`select c.relname as nome, coalesce(obj_description(c.oid), '') as texto from pg_class c join pg_trigger g on g.tgrelid = c.oid
                             where g.tgname = 'auditar' and c.relnamespace = 'estoque'::regnamespace order by 1`;
    return { linhas, tabelas };
  },

  async cad_salvar(tx, p, c) {
    const tabela = txt(p.tabela), def = CADASTROS[tabela];
    if (!def) throw new Recusa("cadastro inválido");
    const dados = (p.dados || {}) as Record<string, unknown>;
    // "+ Adicionar obra" do envio: a logística cadastra obra nova (não edita cliente nem obra existente)
    const obraDoEnvio = tabela === "clientes" && !txt(p.chave) && dados.id == null && txt(dados.tipo) === "obra";
    if (!(obraDoEnvio && pode(c, "logistica"))) exigir(c, ...def.papel);
    const d: Record<string, unknown> = {};
    def.colunas.forEach(k => { if (k in dados) d[k] = valorCampo(k, dados[k]); });
    const ident = tx("estoque." + tabela);
    if (tabela === "usuario_papeis") {
      const usuario = txt(dados.usuario).toLowerCase(), papel = txt(dados.papel);
      if (!usuario || !papel) throw new Recusa("informe usuário e papel");
      if (p.excluir === true) await tx`delete from estoque.usuario_papeis where usuario = ${usuario} and papel = ${papel}`;
      else await tx`insert into estoque.usuarios (login, criado_por) values (${usuario}, ${c.usuario}) on conflict (login) do nothing`;
      if (p.excluir !== true) await tx`insert into estoque.usuario_papeis (usuario, papel, criado_por) values (${usuario}, ${papel}, ${c.usuario}) on conflict do nothing`;
      return {};
    }
    if (tabela === "gruas" && "gt" in dados) {
      dados.gt = txt(dados.gt).toUpperCase();
      if (!/^GT-\d{2,3}$/.test(txt(dados.gt))) throw new Recusa("a GT é escrita assim: GT-07");
    }
    if (tabela === "pecas" || tabela === "gruas") Object.assign(d, { atualizado_por: c.usuario, atualizado_em: new Date() });
    if (tabela === "placas" && "placa" in dados) dados.placa = txt(dados.placa).toUpperCase();
    if (tabela === "motoristas") {
      if (!d.cpf || String(d.cpf).length !== 11) throw new Recusa("CPF do motorista precisa ter 11 dígitos");
      const [outro] = await tx`select id, nome from estoque.motoristas where cpf = ${d.cpf as string}
                               and id is distinct from ${txt(dados.id) ? int(dados.id) : null}`;
      if (outro) throw new Recusa(`CPF já cadastrado para ${outro.nome}`, { duplicado: outro.id });
    }
    const chave = dados[def.chave];
    let antes = null, depois;
    if (txt(chave)) {
      [antes] = await tx`select * from ${ident} where ${tx(def.chave)} = ${chave as string}`;
    }
    if (antes) {
      if (tabela === "veiculos" && d.padrao === true) await tx`update estoque.veiculos set padrao = false where nome <> ${chave as string}`;
      [depois] = await tx`update ${ident} set ${tx(d)} where ${tx(def.chave)} = ${chave as string} returning *`;
    } else {
      if (def.chave !== "id") d[def.chave] = txt(chave);
      if (def.chave !== "id" && !txt(chave)) throw new Recusa(`informe ${def.chave}`);
      if (tabela === "pecas") d.codigo = chaveCodigo(chave), d.codigo_exibicao = d.codigo_exibicao || txt(chave);
      [depois] = await tx`insert into ${ident} ${tx(d)} returning *`;
    }
    return { linha: depois };
  },
};

const MODOS_GRAVACAO = ["solicitar_nota", "concluir", "sinistrar", "excluir_envio", "cad_excluir", "salvar_envio", "ler_peca", "desfazer_leitura", "mover_item", "editar_romaneio", "novo_romaneio",
                        "foto_upload", "foto_registrar", "confirmar", "reabrir", "cad_salvar", "composicao_salvar", "conjuntos_salvar"];
// Leitura do dashboard: qualquer usuário logado (o inventário não depende de papel no envio)
const MODOS_SEM_PAPEL = ["estoque_codigos", "dashboard_opcoes", "dashboard_maquina", "dashboard_tipos", "saldo_locais", "saldo_local", "saldo_gt", "historico_codigo", "conjuntos_listar", "consulta_item"];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(req) });
  let p: Record<string, unknown> = {};
  if (req.method === "POST") {
    try { p = await req.json(); } catch { return json(req, { ok: false, version: VERSION, error: "JSON inválido" }, 400); }
  } else p = Object.fromEntries(new URL(req.url).searchParams);
  const modo = txt(p.modo);

  if (modo === "diag") {
    const [r] = await sql`select (select count(*)::int from estoque.envios where status = 'aberto') as envios_abertos,
                                 (select count(*)::int from estoque.pecas) as pecas,
                                 (select count(*)::int from estoque.config_regras) as regras,
                                 (select count(*)::int from estoque.relacao_itens) as relacao_itens,
                                 (select count(*)::int from estoque.livro) as livro`;
    return json(req, { ok: true, version: VERSION, mode: "diag", ...r });
  }

  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  const { data, error } = token ? await auth.auth.getUser(token) : { data: null, error: true };
  const user = data?.user;
  if (error || !user) return json(req, { ok: false, auth: false, version: VERSION, error: "acesso negado" });
  const usuario = usuarioDoEmail(user.email);
  if (!usuario) return json(req, { ok: false, auth: false, version: VERSION, error: "acesso negado" });   // conta de fora do domínio do app
  const papeis = usuario === "consulta" ? ["consulta"]
    : (await sql`select papel from estoque.usuario_papeis where usuario = ${usuario}`).map(r => r.papel);
  const c: Ctx = { usuario, papeis };

  if (modo === "me") return json(req, { ok: true, version: VERSION, usuario, papeis, telas: telasDoUsuario(papeis),
                                        cadastros: cadastrosDoUsuario(papeis) });
  if (!MODOS[modo]) return json(req, { ok: false, version: VERSION, error: "modo inválido ou ausente" });
  if (!papeis.length && !MODOS_SEM_PAPEL.includes(modo)) return json(req, { ok: false, semPermissao: true, version: VERSION, error: `usuário ${usuario} sem grupo (peça a um admin)` });
  if (papeis.length === 1 && papeis[0] === "consulta" && MODOS_GRAVACAO.includes(modo)) {
    return json(req, { ok: false, semPermissao: true, version: VERSION, error: "usuário de consulta não pode gravar" });
  }
  try {
    const r = await sql.begin(async tx => {
      await tx`select set_config('app.usuario', ${usuario}, true), set_config('app.origem', ${"romaneio:" + modo}, true)`;   // quem, para a trilha
      return MODOS[modo](tx, p, c);
    });
    return json(req, { ok: true, version: VERSION, modo, ...r });
  } catch (e) {
    if (e instanceof Recusa) return json(req, { ok: false, version: VERSION, modo, error: e.message, ...e.extra });
    console.error(modo, e);
    return json(req, { ok: false, version: VERSION, modo, error: String((e as Error)?.message || e) });
  }
});
