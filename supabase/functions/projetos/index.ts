// projetos v1.0 - Fluxo Comercial → Engenharia (v7.0.0): pedido de dimensionamento ao cadastrar a obra, revisões →
// cenários → máquinas montadas no configurador de gruas (_shared/grua.mjs), caminho/link do projeto de engenharia,
// confirmação da revisão e notificações por grupo. Só no Supabase. POST JSON { modo, ... } com Authorization: Bearer
// <token do Supabase Auth>; GET ?modo=diag sem login. Grupos e matriz em _shared/acesso.mjs: comercial pede e vê,
// engenharia edita, admin tudo. Disponível em estoque: o app pergunta à função "romaneio" (modo estoque_codigos).
import postgres from "postgres";
import { createClient } from "@supabase/supabase-js";
import { chaveCodigo } from "../_shared/configurador.mjs";
import { montarPilha, validarPilha, resumoMaquina, listaPecas } from "../_shared/grua.mjs";
import { telasDoUsuario } from "../_shared/acesso.mjs";

const VERSION = "projetos-v1.0";
const ORIGENS = [/^https:\/\/frossipena\.github\.io$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/];
const STATUS_ABERTOS = ["solicitado", "em_engenharia"];

const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 1 });
const chavePublica = (() => {
  try { return JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") || "{}").default; } catch { return ""; }
})() || Deno.env.get("SUPABASE_ANON_KEY") || "";
const auth = createClient(Deno.env.get("SUPABASE_URL")!, chavePublica, { auth: { persistSession: false } });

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
const normNome = (v: unknown) => String(v ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
const int = (v: unknown) => { const n = parseInt(txt(v), 10); if (!n) throw new Recusa("id inválido"); return n; };
const numOuNulo = (v: unknown) => (v == null || v === "" ? null : Number(v));

class Recusa extends Error { extra: Record<string, unknown>; constructor(msg: string, extra = {}) { super(msg); this.extra = extra; } }

type Ctx = { usuario: string; papeis: string[] };
type Tx = postgres.TransactionSql;
type Modo = (tx: Tx, p: Record<string, unknown>, c: Ctx) => Promise<Record<string, unknown>>;
const pode = (c: Ctx, ...g: string[]) => c.papeis.includes("admin") || g.some(x => c.papeis.includes(x));
function exigir(c: Ctx, ...g: string[]) {
  if (!pode(c, ...g)) throw new Recusa(`sem permissão (precisa de: ${g.join(" ou ")})`, { semPermissao: true });
}
const podeVer = (c: Ctx) => pode(c, "comercial", "engenharia");

async function log(tx: Tx, c: Ctx, projeto: number, acao: string, detalhe: unknown = {}) {
  await tx`insert into estoque.projeto_log (projeto_id, usuario, acao, detalhe)
           values (${projeto}, ${c.usuario}, ${acao}, ${tx.json(detalhe as postgres.JSONValue)})`;
}
async function notificar(tx: Tx, c: Ctx, grupo: string, tipo: string, titulo: string, texto: string, projeto: number) {
  await tx`insert into estoque.notificacoes (grupo, tipo, titulo, texto, projeto_id, criado_por)
           values (${grupo}, ${tipo}, ${titulo}, ${texto}, ${projeto}, ${c.usuario})`;
}

async function obraEcliente(tx: Tx, obraId: number) {
  const [o] = await tx`select o.id, o.nome, o.tipo, o.cidade, o.uf, o.endereco_envio, c.id cliente_id, c.nome cliente
                       from estoque.clientes o left join estoque.clientes c on c.id = o.pai_id where o.id = ${obraId}`;
  return o || null;
}

// ---------- Dados do configurador ----------
async function abaDoModelo(tx: Tx, modelo: string) {
  const abas = await tx`select aba, lancas, lanca_max, torres_aceitas from estoque.relacao_abas`;
  return abas.find(a => normNome(a.aba) === normNome(modelo)) || null;
}
const COLS_PECA = ["codigo", "codigo_exibicao", "descricao", "peso_kg", "comp_m", "snu", "sno", "heff_m", "torre_tipo", "torre_subclasse", "cad_pid"];
const peca = (r: Record<string, unknown>) => ({ ...r, peso_kg: numOuNulo(r.peso_kg), comp_m: numOuNulo(r.comp_m), heff_m: numOuNulo(r.heff_m),
                                                 snu: r.snu || [], sno: r.sno || [] });
async function pecasPorCodigo(tx: Tx, codigos: string[]) {
  const ks = [...new Set(codigos.map(k => chaveCodigo(k)).filter(Boolean))];
  if (!ks.length) return {};
  const rows = await tx`select ${tx(COLS_PECA)} from estoque.pecas where codigo = any(${ks})`;
  return Object.fromEntries(rows.map(r => [r.codigo, peca(r)]));
}

// Calcula a máquina inteira (o servidor é a fonte: a tela só mostra o que volta daqui)
async function calcular(tx: Tx, config: Record<string, unknown>) {
  const modelo = txt(config.modelo);
  const aba = modelo ? await abaDoModelo(tx, modelo) : null;
  const relacaoItens = aba ? (await tx`select codigo_lbr, descricao, grupo, linha_planilha, gt, qtd
                                       from estoque.relacao_itens where aba = ${aba.aba} order by linha_planilha`)
    .map(r => ({ codigo: r.codigo_lbr, descricao: r.descricao, grupo: r.grupo, linha: r.linha_planilha, gt: r.gt, qtd: r.qtd })) : [];
  const regras = (await tx`select modelo, componente, base, lastro_t, codigo, quantidade from estoque.config_regras
                           where componente in ('base', 'lastro')`)
    .filter(r => normNome(r.modelo) === normNome(modelo))
    .map(r => ({ ...r, lastro_t: numOuNulo(r.lastro_t), quantidade: Number(r.quantidade) }));
  const [base] = config.base ? await tx`select * from estoque.base_tipos where lower(modelo) = lower(${modelo}) and lower(nome) = lower(${txt(config.base)})` : [];
  const torres = Array.isArray(config.torres) ? config.torres as { codigo: string; qtd: number }[] : [];
  const opc = (Array.isArray(config.opcionais) ? config.opcionais as Record<string, unknown>[] : []).map(o => ({ ...o, qtd: Number(o.qtd) }));
  // Quadros de ancoragem: cada quadro vira as peças do conjunto (acessorio_componentes) × quantidade de quadros
  const avisosQuadro: string[] = [];
  for (const q of (Array.isArray(config.quadros) ? config.quadros as Record<string, unknown>[] : [])) {
    const n = Number(q.qtd);
    if (!(n > 0) || !q.id) continue;
    const [cj] = await tx`select id, classe from estoque.acessorio_conjuntos where id = ${Number(q.id)}`;
    if (!cj) { avisosQuadro.push(`quadro ${q.id} não existe mais`); continue; }
    const comps = await tx`select nome, codigo9, codigo_c, qtd from estoque.acessorio_componentes where conjunto_id = ${cj.id} order by ordem, id`;
    if (!comps.length) avisosQuadro.push(`informe as peças do quadro de ancoragem ${cj.classe} (Cadastros → Quadros de ancoragem)`);
    for (const k of comps) {
      if (!txt(k.codigo_c)) { avisosQuadro.push(`informe o Código C de "${k.nome}" (quadro ${cj.classe}): ficou fora da lista`); continue; }
      if (k.qtd == null) { avisosQuadro.push(`informe a quantidade de "${k.nome}" por quadro ${cj.classe}: ficou fora da lista`); continue; }
      opc.push({ codigo: txt(k.codigo_c), qtd: Number(k.qtd) * n, descricao: txt(k.nome), grupo: `QUADRO ANCORAGEM ${cj.classe}` });
    }
  }
  const codigos = [txt(config.torre_base), txt(config.asa), txt(config.gaiola), ...torres.map(t => txt(t.codigo)), ...opc.map(o => txt(o.codigo)),
                   ...relacaoItens.map(i => txt(i.codigo)), ...regras.map(r => txt(r.codigo))].filter(Boolean);
  const pecas = await pecasPorCodigo(tx, codigos);
  const baseT = base ? { ...base, heff_m: numOuNulo(base.heff_m), sno: base.sno || [] } : null;
  const { pilha, erros } = montarPilha(config, { pecas, base: baseT });
  const gaiola = config.telescopagem && config.gaiola ? pecas[chaveCodigo(config.gaiola)] || { codigo: txt(config.gaiola), sno: [] } : null;
  const validacao = validarPilha(pilha, { torresAceitas: aba?.torres_aceitas || [], telescopagem: !!config.telescopagem, gaiola,
                                          ancorada: !!config.ancorada });
  validacao.erros.unshift(...erros);
  if (!modelo) validacao.informe.unshift("escolha o modelo da grua");
  else if (!aba) validacao.erros.unshift(`modelo ${modelo} sem aba da RELAÇÃO no Supabase`);
  if (config.lanca_m == null || config.lanca_m === "") validacao.informe.unshift("escolha a lança");
  validacao.valida = !validacao.erros.length && !validacao.informe.length;
  const resumo = resumoMaquina(config, validacao, baseT);
  const lista = listaPecas({ ...config, opcionais: opc }, { relacaoItens, regras, pecas, pilha });
  return { pilha, validacao, resumo, pecas: lista.itens, avisos: [...avisosQuadro, ...lista.avisos] };
}

async function revisaoEditavel(tx: Tx, revisaoId: number) {
  const [r] = await tx`select r.*, p.status projeto_status from estoque.projeto_revisoes r join estoque.projetos p on p.id = r.projeto_id
                       where r.id = ${revisaoId} for update of r`;
  if (!r) throw new Recusa("revisão não existe");
  if (r.status !== "rascunho") throw new Recusa(`revisão R${r.numero} já confirmada: crie uma nova revisão`);
  if (r.projeto_status === "cancelado") throw new Recusa("projeto cancelado");
  return r;
}
async function revisaoDoCenario(tx: Tx, cenarioId: number) {
  const [c] = await tx`select revisao_id from estoque.projeto_cenarios where id = ${cenarioId}`;
  if (!c) throw new Recusa("cenário não existe");
  return revisaoEditavel(tx, Number(c.revisao_id));
}

const MODOS: Record<string, Modo> = {
  // Comercial pede o dimensionamento de uma obra (uma pendência aberta por obra)
  async pedido_criar(tx, p, c) {
    exigir(c, "comercial");
    const obra = await obraEcliente(tx, int(p.obra_id));
    if (!obra) throw new Recusa("obra não existe");
    if (obra.tipo !== "obra") throw new Recusa("escolha uma obra (cadastro de cliente do tipo obra)");
    const [aberto] = await tx`select id from estoque.projetos where obra_id = ${obra.id} and status = any(${STATUS_ABERTOS})`;
    if (aberto) throw new Recusa(`esta obra já tem um pedido em andamento (projeto ${aberto.id})`, { projeto_id: Number(aberto.id) });
    const [pr] = await tx`insert into estoque.projetos (obra_id, pedido_obs, criado_por) values (${obra.id}, ${txt(p.obs) || null}, ${c.usuario}) returning *`;
    await log(tx, c, pr.id, "pedido", { obs: txt(p.obs) });
    await notificar(tx, c, "engenharia", "pedido", `Dimensionar: ${obra.nome}${obra.cliente ? " · " + obra.cliente : ""}`,
                    txt(p.obs) || `Pedido de ${c.usuario}`, pr.id);
    return { projeto: { ...pr, id: Number(pr.id) } };
  },

  async projetos_listar(tx, _p, c) {
    if (!podeVer(c)) throw new Recusa("sem permissão para projetos", { semPermissao: true });
    const rows = await tx`select p.id, p.status, p.pedido_obs, p.criado_por, p.criado_em, p.atualizado_em, p.obra_id,
                                 o.nome obra, c.nome cliente,
                                 (select max(numero) from estoque.projeto_revisoes r where r.projeto_id = p.id) revisoes,
                                 (select count(*)::int from estoque.projeto_maquinas m join estoque.projeto_cenarios s on s.id = m.cenario_id
                                    join estoque.projeto_revisoes r on r.id = s.revisao_id where r.projeto_id = p.id
                                    and r.numero = (select max(numero) from estoque.projeto_revisoes r2 where r2.projeto_id = p.id)) maquinas
                          from estoque.projetos p join estoque.clientes o on o.id = p.obra_id left join estoque.clientes c on c.id = o.pai_id
                          order by case p.status when 'solicitado' then 0 when 'em_engenharia' then 1 when 'configurado' then 2 else 3 end,
                                   p.atualizado_em desc`;
    // Obras sem pedido em andamento (botão "Pedir dimensionamento" do Comercial)
    const obras = await tx`select o.id, o.nome, c.nome cliente from estoque.clientes o left join estoque.clientes c on c.id = o.pai_id
                           where o.tipo = 'obra' and o.ativo and not exists (select 1 from estoque.projetos p where p.obra_id = o.id
                           and p.status = any(${STATUS_ABERTOS})) order by c.nome, o.nome`;
    return { projetos: rows.map(r => ({ ...r, id: Number(r.id), obra_id: Number(r.obra_id), revisoes: r.revisoes == null ? 0 : Number(r.revisoes) })),
             obras: obras.map(o => ({ ...o, id: Number(o.id) })), podeEditar: pode(c, "engenharia"), podePedir: pode(c, "comercial") };
  },

  async projeto_abrir(tx, p, c) {
    if (!podeVer(c)) throw new Recusa("sem permissão para projetos", { semPermissao: true });
    const [pr] = await tx`select * from estoque.projetos where id = ${int(p.id)}`;
    if (!pr) throw new Recusa("projeto não existe");
    const obra = await obraEcliente(tx, Number(pr.obra_id));
    const revs = await tx`select * from estoque.projeto_revisoes where projeto_id = ${pr.id} order by numero`;
    const cens = revs.length ? await tx`select * from estoque.projeto_cenarios where revisao_id = any(${revs.map(r => String(r.id))}::bigint[]) order by numero` : [];
    const maqs = cens.length ? await tx`select * from estoque.projeto_maquinas where cenario_id = any(${cens.map(x => String(x.id))}::bigint[]) order by numero` : [];
    const hist = await tx`select usuario, acao, detalhe, em from estoque.projeto_log where projeto_id = ${pr.id} order by em desc limit 50`;
    return {
      projeto: { ...pr, id: Number(pr.id), obra_id: Number(pr.obra_id) }, obra,
      revisoes: revs.map(r => ({ ...r, id: Number(r.id),
        cenarios: cens.filter(x => Number(x.revisao_id) === Number(r.id)).map(x => ({ ...x, id: Number(x.id),
          maquinas: maqs.filter(m => Number(m.cenario_id) === Number(x.id)).map(m => ({ ...m, id: Number(m.id) })) })) })),
      historico: hist, podeEditar: pode(c, "engenharia"),
    };
  },

  // Nova revisão = cópia da última (cenários e máquinas); a primeira nasce com o Cenário 1 vazio
  async revisao_nova(tx, p, c) {
    exigir(c, "engenharia");
    const [pr] = await tx`select * from estoque.projetos where id = ${int(p.projeto_id)} for update`;
    if (!pr) throw new Recusa("projeto não existe");
    if (pr.status === "cancelado") throw new Recusa("projeto cancelado");
    const [ult] = await tx`select * from estoque.projeto_revisoes where projeto_id = ${pr.id} order by numero desc limit 1`;
    if (ult && ult.status === "rascunho") throw new Recusa(`a revisão R${ult.numero} ainda está em rascunho: edite-a ou confirme antes`);
    const numero = ult ? Number(ult.numero) + 1 : 1;
    const [rev] = await tx`insert into estoque.projeto_revisoes (projeto_id, numero, obs, criado_por)
                           values (${pr.id}, ${numero}, ${txt(p.obs) || null}, ${c.usuario}) returning *`;
    if (ult) {
      const cens = await tx`select * from estoque.projeto_cenarios where revisao_id = ${ult.id} order by numero`;
      for (const x of cens) {
        const [n] = await tx`insert into estoque.projeto_cenarios (revisao_id, numero, nome, obs) values (${rev.id}, ${x.numero}, ${x.nome}, ${x.obs}) returning id`;
        await tx`insert into estoque.projeto_maquinas (cenario_id, numero, nome, config, resumo, pecas, projeto_ref, atualizado_por)
                 select ${n.id}, numero, nome, config, resumo, pecas, projeto_ref, ${c.usuario} from estoque.projeto_maquinas where cenario_id = ${x.id}`;
      }
    } else await tx`insert into estoque.projeto_cenarios (revisao_id, numero, nome) values (${rev.id}, 1, 'Cenário 1')`;
    await tx`update estoque.projetos set status = 'em_engenharia', atualizado_em = now() where id = ${pr.id}`;
    await log(tx, c, pr.id, "revisao_nova", { numero, copiada_de: ult ? Number(ult.numero) : null });
    return { revisao: { ...rev, id: Number(rev.id) } };
  },

  async cenario_salvar(tx, p, c) {
    exigir(c, "engenharia");
    if (p.id) {
      const [x] = await tx`select * from estoque.projeto_cenarios where id = ${int(p.id)}`;
      if (!x) throw new Recusa("cenário não existe");
      const rev = await revisaoEditavel(tx, Number(x.revisao_id));
      if (p.excluir === true) {
        const [{ n }] = await tx`select count(*)::int n from estoque.projeto_cenarios where revisao_id = ${rev.id}`;
        if (n <= 1) throw new Recusa("a revisão precisa de ao menos um cenário");
        await tx`delete from estoque.projeto_cenarios where id = ${x.id}`;
        await log(tx, c, Number(rev.projeto_id), "cenario_excluido", { revisao: rev.numero, cenario: x.numero });
        return { excluido: true };
      }
      const [y] = await tx`update estoque.projeto_cenarios set nome = ${txt(p.nome) || null}, obs = ${txt(p.obs) || null} where id = ${x.id} returning *`;
      return { cenario: { ...y, id: Number(y.id) } };
    }
    const rev = await revisaoEditavel(tx, int(p.revisao_id));
    const [{ n }] = await tx`select coalesce(max(numero), 0)::int + 1 n from estoque.projeto_cenarios where revisao_id = ${rev.id}`;
    const [y] = await tx`insert into estoque.projeto_cenarios (revisao_id, numero, nome, obs)
                         values (${rev.id}, ${n}, ${txt(p.nome) || `Cenário ${n}`}, ${txt(p.obs) || null}) returning *`;
    await log(tx, c, Number(rev.projeto_id), "cenario_novo", { revisao: rev.numero, cenario: n });
    return { cenario: { ...y, id: Number(y.id) } };
  },

  // Opções do configurador: modelos; com modelo, bases, lastros, peças de torre (com encaixe) e quadros de ancoragem
  async configurador_opcoes(tx, p, c) {
    if (!podeVer(c)) throw new Recusa("sem permissão para projetos", { semPermissao: true });
    const modelos = (await tx`select aba, lancas, lanca_max, torres_aceitas from estoque.relacao_abas order by aba`)
      .map(a => ({ ...a, lanca_max: numOuNulo(a.lanca_max), torres_aceitas: a.torres_aceitas || [] }));
    if (!txt(p.modelo)) return { modelos };
    const modelo = txt(p.modelo);
    const nomesBase = (await tx`select modelo, base from estoque.bases`).filter(b => normNome(b.modelo) === normNome(modelo)).map(b => b.base);
    const tipos = (await tx`select * from estoque.base_tipos`).filter(b => normNome(b.modelo) === normNome(modelo));
    const bases = nomesBase.map(n => { const t = tipos.find(x => normNome(x.nome) === normNome(n));
      return { nome: n, tipo: t?.tipo || null, movel: t ? t.movel : null, heff_m: numOuNulo(t?.heff_m), sno: t?.sno || [], apoio: t?.apoio || null }; });
    const lastros = (await tx`select distinct modelo, base, lastro_t from estoque.config_regras where componente = 'lastro' and lastro_t is not null`)
      .filter(r => normNome(r.modelo) === normNome(modelo)).map(r => ({ base: r.base, lastro_t: Number(r.lastro_t) }));
    const pecas = (await tx`select ${tx(COLS_PECA)} from estoque.pecas
                            where torre_subclasse is not null or snu is not null or sno is not null order by codigo_exibicao`).map(peca);
    const quadros = await tx`select id, classe, codigo_c, torres from estoque.acessorio_conjuntos where tipo = 'quadro_ancoragem' order by classe`;
    return { modelos, bases, lastros, pecas, quadros: quadros.map(q => ({ ...q, id: Number(q.id), torres: q.torres || [] })) };
  },

  // Busca de peça para os opcionais (rádio, trilhos, vigas…)
  async peca_buscar(tx, p, c) {
    if (!podeVer(c)) throw new Recusa("sem permissão para projetos", { semPermissao: true });
    const b = txt(p.busca);
    if (b.length < 2) return { pecas: [] };
    const k = chaveCodigo(b);
    const rows = await tx`select codigo, codigo_exibicao, descricao from estoque.pecas
                          where codigo like ${k + "%"} or codigo_exibicao ilike ${"%" + b + "%"} or descricao ilike ${"%" + b + "%"}
                          order by codigo_exibicao limit 30`;
    return { pecas: rows };
  },

  async configurador_calcular(tx, p, c) {
    if (!podeVer(c)) throw new Recusa("sem permissão para projetos", { semPermissao: true });
    return await calcular(tx, (p.config || {}) as Record<string, unknown>);
  },

  async maquina_salvar(tx, p, c) {
    exigir(c, "engenharia");
    let maq = null, cenarioId: number;
    if (p.id) {
      [maq] = await tx`select * from estoque.projeto_maquinas where id = ${int(p.id)}`;
      if (!maq) throw new Recusa("máquina não existe");
      cenarioId = Number(maq.cenario_id);
    } else cenarioId = int(p.cenario_id);
    const rev = await revisaoDoCenario(tx, cenarioId);
    if (p.excluir === true) {
      if (!maq) throw new Recusa("máquina não existe");
      await tx`delete from estoque.projeto_maquinas where id = ${maq.id}`;
      await log(tx, c, Number(rev.projeto_id), "maquina_excluida", { revisao: rev.numero, maquina: maq.numero });
      return { excluido: true };
    }
    const config = (p.config ?? maq?.config ?? {}) as Record<string, unknown>;
    const r = await calcular(tx, config);
    const ref = "projeto_ref" in p ? (txt(p.projeto_ref) || null) : (maq?.projeto_ref ?? null);
    const nome = "nome" in p ? (txt(p.nome) || null) : (maq?.nome ?? null);
    let linha;
    if (maq) {
      [linha] = await tx`update estoque.projeto_maquinas set nome = ${nome}, config = ${tx.json(config as postgres.JSONValue)},
                           resumo = ${tx.json(r.resumo as postgres.JSONValue)}, pecas = ${tx.json(r.pecas as postgres.JSONValue)},
                           projeto_ref = ${ref}, atualizado_por = ${c.usuario}, atualizado_em = now() where id = ${maq.id} returning *`;
    } else {
      const [{ n }] = await tx`select coalesce(max(numero), 0)::int + 1 n from estoque.projeto_maquinas where cenario_id = ${cenarioId}`;
      [linha] = await tx`insert into estoque.projeto_maquinas (cenario_id, numero, nome, config, resumo, pecas, projeto_ref, atualizado_por)
                         values (${cenarioId}, ${n}, ${nome || `Grua ${n}`}, ${tx.json(config as postgres.JSONValue)}, ${tx.json(r.resumo as postgres.JSONValue)},
                                 ${tx.json(r.pecas as postgres.JSONValue)}, ${ref}, ${c.usuario}) returning *`;
    }
    await log(tx, c, Number(rev.projeto_id), maq ? "maquina_editada" : "maquina_nova",
              { revisao: rev.numero, maquina: linha.numero, modelo: r.resumo.modelo, valida: r.resumo.valida, projeto_ref: ref });
    return { maquina: { ...linha, id: Number(linha.id) }, ...r };
  },

  // Confirma a revisão: toda máquina válida; sem projeto de engenharia só com confirmar_sem_projeto
  async revisao_confirmar(tx, p, c) {
    exigir(c, "engenharia");
    const rev = await revisaoEditavel(tx, int(p.revisao_id));
    const maqs = await tx`select m.numero, m.nome, m.resumo, m.projeto_ref, s.numero cenario, s.nome cenario_nome
                          from estoque.projeto_maquinas m join estoque.projeto_cenarios s on s.id = m.cenario_id
                          where s.revisao_id = ${rev.id} order by s.numero, m.numero`;
    if (!maqs.length) throw new Recusa("a revisão não tem máquina");
    const nomeM = (m: Record<string, unknown>) => `${m.cenario_nome || "Cenário " + m.cenario} · ${m.nome || "Grua " + m.numero}`;
    const invalidas = maqs.filter(m => !(m.resumo as Record<string, unknown>)?.valida);
    if (invalidas.length) throw new Recusa(`máquina com pendência: ${invalidas.map(nomeM).join(", ")}`, { invalidas: invalidas.map(nomeM) });
    const semRef = maqs.filter(m => !txt(m.projeto_ref));
    if (semRef.length && p.confirmar_sem_projeto !== true) {
      throw new Recusa(`sem projeto de engenharia: ${semRef.map(nomeM).join(", ")}`, { semProjeto: semRef.map(nomeM) });
    }
    await tx`update estoque.projeto_revisoes set status = 'confirmada', confirmado_por = ${c.usuario}, confirmado_em = now() where id = ${rev.id}`;
    await tx`update estoque.projetos set status = 'configurado', atualizado_em = now() where id = ${rev.projeto_id}`;
    const [pr] = await tx`select obra_id from estoque.projetos where id = ${rev.projeto_id}`;
    const obra = await obraEcliente(tx, Number(pr.obra_id));
    await log(tx, c, Number(rev.projeto_id), "revisao_confirmada", { numero: rev.numero, maquinas: maqs.length, sem_projeto: semRef.length });
    await notificar(tx, c, "comercial", "configurado", `Configuração pronta: ${obra?.nome || "obra"}${obra?.cliente ? " · " + obra.cliente : ""}`,
                    `Revisão R${rev.numero} com ${maqs.length} máquina(s), confirmada por ${c.usuario}`, Number(rev.projeto_id));
    return { confirmada: true };
  },

  // Notificações do usuário: as do(s) grupo(s) dele (admin: todas) e as dirigidas a ele
  async notificacoes_listar(tx, _p, c) {
    const admin = c.papeis.includes("admin");
    const rows = await tx`select n.id, n.grupo, n.tipo, n.titulo, n.texto, n.projeto_id, n.criado_por, n.criado_em,
                                 (l.notificacao_id is not null) lida
                          from estoque.notificacoes n
                          left join estoque.notificacao_lidas l on l.notificacao_id = n.id and l.usuario = ${c.usuario}
                          where n.usuario = ${c.usuario} or ${admin} or n.grupo = any(${c.papeis})
                          order by n.criado_em desc limit 50`;
    return { notificacoes: rows.map(r => ({ ...r, id: Number(r.id), projeto_id: r.projeto_id == null ? null : Number(r.projeto_id) })),
             naoLidas: rows.filter(r => !r.lida).length };
  },

  async notificacoes_ler(tx, p, c) {
    const ids = (Array.isArray(p.ids) ? p.ids : []).map(x => parseInt(String(x), 10)).filter(Boolean);
    if (ids.length) await tx`insert into estoque.notificacao_lidas (notificacao_id, usuario)
                             select unnest(${ids}::bigint[]), ${c.usuario} on conflict do nothing`;
    return { lidas: ids.length };
  },
};

const MODOS_GRAVACAO = ["pedido_criar", "revisao_nova", "cenario_salvar", "maquina_salvar", "revisao_confirmar"];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(req) });
  let p: Record<string, unknown> = {};
  if (req.method === "POST") {
    try { p = await req.json(); } catch { return json(req, { ok: false, version: VERSION, error: "JSON inválido" }, 400); }
  } else p = Object.fromEntries(new URL(req.url).searchParams);
  const modo = txt(p.modo);

  if (modo === "diag") {
    const [r] = await sql`select (select count(*)::int from estoque.projetos) as projetos,
                                 (select count(*)::int from estoque.projetos where status = any(${STATUS_ABERTOS})) as abertos,
                                 (select count(*)::int from estoque.base_tipos) as base_tipos,
                                 (select count(*)::int from estoque.relacao_abas where torres_aceitas is not null) as modelos_com_familias`;
    return json(req, { ok: true, version: VERSION, mode: "diag", ...r });
  }

  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  const { data, error } = token ? await auth.auth.getUser(token) : { data: null, error: true };
  const user = data?.user;
  if (error || !user) return json(req, { ok: false, auth: false, version: VERSION, error: "acesso negado" });
  const usuario = String(user.email || "").split("@")[0].toLowerCase();
  const papeis = usuario === "consulta" ? ["consulta"]
    : (await sql`select papel from estoque.usuario_papeis where usuario = ${usuario}`).map(r => r.papel);
  const c: Ctx = { usuario, papeis };

  if (modo === "me") return json(req, { ok: true, version: VERSION, usuario, papeis, telas: telasDoUsuario(papeis) });
  if (!MODOS[modo]) return json(req, { ok: false, version: VERSION, error: "modo inválido ou ausente" });
  if (papeis.includes("consulta") && papeis.length === 1 && MODOS_GRAVACAO.includes(modo)) {
    return json(req, { ok: false, semPermissao: true, version: VERSION, error: "usuário de consulta não pode gravar" });
  }
  try {
    const r = await sql.begin(tx => MODOS[modo](tx, p, c));
    return json(req, { ok: true, version: VERSION, modo, ...r });
  } catch (e) {
    if (e instanceof Recusa) return json(req, { ok: false, version: VERSION, modo, error: e.message, ...e.extra });
    console.error(modo, e);
    return json(req, { ok: false, version: VERSION, modo, error: String((e as Error)?.message || e) });
  }
});
