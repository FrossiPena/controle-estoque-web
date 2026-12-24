// projetos v4.0 - AS, autorização de serviço (v8.1.0): as_abrir, as_previa, as_salvar, as_emitir, as_admin (Comercial; liberar e cancelar, só o admin), as_listar e as_pdf (também Engenharia,
//                 Logística e Controle de ativo). Regras em _shared/as.mjs; perguntas e textos vêm do banco. Só interna e sem preço. O aceite pede a proposta oficial, a opção e o documento.
// projetos v3.0 - Proposta em PDF (v8.0.0): proposta_previa (rascunho), proposta_emitir (oficial, só depois da aprovação: número por ano, documento guardado e imutável),
//                 proposta_pdf e proposta_pdf_subiu. Regras em _shared/proposta.mjs; textos e linhas de preço vêm do banco. Exige a permissão de preços.
// projetos v2.1 - Condições da proposta (v7.13.0): ficha_abrir e ficha_salvar (só Comercial; regras em _shared/ficha.mjs); pergunta sem resposta segura a
//                 aprovação. Base sobre trilho pede os metros de trilho.
// projetos v1.9 - Informa ao banco quem está mudando (app.usuario), para a trilha única de auditoria (v7.11.0).
// projetos v1.8 - Segurança: só vale conta do domínio do app (usuarioDoEmail em _shared/acesso.mjs).
// projetos v1.7 - Equipamento de telescopagem (acessorio_conjuntos tipo equipamento_telescopagem): a gaiola puxa as outras peças dele. Busca de
//                 "Outras peças" separa pela família da torre (motivoOpcional) (v7.5.1). Proposta com preço em rascunho ou pendente
//                 não vai para a aprovação (v7.6.0, travaDoPreco).
// projetos v1.6 - Desenho da grua montada e gráfico de carga (v7.5.0): modo maquina_desenho (_shared/desenho.mjs e grafico_carga.mjs, peças do
//                 bucket privado desenhos/2D). Modelo sem lança na RELAÇÃO usa os comprimentos das curvas de carga.
//                 Grua em que a gaiola acopla na mesa de giro (relacao_abas.asa_dispensada) telescopa sem torre asa.
//                 Ancoragem: exige quadro e gaiola; reforço do quadro só quando pedido; lembra de vigas e sapatas.
// projetos v1.5 - Limite de torres por modelo E base E torre base (v7.4.0): passou do máximo = ancorada e telescopada; asa da
//                 configuração padrão (relacao_abas.asa_padrao, dá para tirar); base que só existe em base_tipos também aparece no configurador.
//                 Revisão nova em branco ou copiando a última; revisão em rascunho pode ser apagada (revisao_excluir).
// projetos v1.4 - CRM no Kanban (v7.3.0): contatos, acompanhamento (responsável, próxima ação, validade, valor, espera,
//                 empreendimento), atividades, aceite, motivo da perda em lista, "sem mudança técnica" e indicadores. Dados
//                 comerciais só vão para o Comercial e o admin. Avisos de data saem na leitura do sino (não há agendador).
// projetos v1.0 - Fluxo Comercial → Engenharia (v7.0.0): pedido de dimensionamento ao cadastrar a obra, revisões →
// cenários → máquinas montadas no configurador de gruas (_shared/grua.mjs), caminho/link do projeto de engenharia,
// confirmação da revisão e notificações por grupo. Só no Supabase. POST JSON { modo, ... } com Authorization: Bearer
// <token do Supabase Auth>; GET ?modo=diag sem login. Grupos e matriz em _shared/acesso.mjs: comercial pede e vê,
// engenharia edita, admin tudo. Disponível em estoque: o app pergunta à função "romaneio" (modo estoque_codigos).
import postgres from "postgres";
import { createClient } from "@supabase/supabase-js";
import { chaveCodigo } from "../_shared/configurador.mjs";
import { montarDesenho, escolherLanca } from "../_shared/desenho.mjs";
import { graficoCarga, curvasDaLanca, rotuloCurva } from "../_shared/grafico_carga.mjs";
import { montarPilha, validarPilha, resumoMaquina, montarAutomontavel, faltaGt, faltaTrilho, listaPecas, escolherVariante, montarComLimite, avisosLimite, textoAbaixo, ehReforco, faltaQuadro, lembretesAncoragem, motivoOpcional } from "../_shared/grua.mjs";
import { telasDoUsuario, ehAdmin, usuarioDoEmail } from "../_shared/acesso.mjs";
import { EDITAVEL, montarFicha, lerResposta, valeLinha } from "../_shared/ficha.mjs";
import { ADEFINIR, chaveDe, montarCampos, lerValor, fimDoPrazo, datasForaDeOrdem, quemFornece, diferencas, textoMudanca, situacaoAs, revAs, nomeArquivoAs, dataBR } from "../_shared/as.mjs";
import { clausulas as clausulasDe, troca, pessoas, agrupar, comExtenso, numeroGt, dataPorExtenso, nomeArquivo } from "../_shared/proposta.mjs";
import { ETAPAS, COLUNAS_ENG, ENCERRADAS, GANHAS, MOTIVOS_PERDA, TIPOS_ATIVIDADE, colunaEngenharia, acoesDoCartao, aplicarAcao, rotuloEtapa,
         lerCampos, alertasDoCartao, emEspera } from "../_shared/kanban.mjs";

const VERSION = "projetos-v4.1";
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
// Desenho de uma peça (SVG) do bucket privado; fica na memória da função. Peça sem arquivo = null (vira caixa "sem desenho").
const DESENHOS = new Map<number, string>();
async function desenhoDaPeca(pid: unknown): Promise<string | null> {
  const n = Number(pid);
  if (!n) return null;
  if (DESENHOS.has(n)) return DESENHOS.get(n)!;
  const { data } = await storage.from("desenhos").download(`2D/v2/${n}.svg`);
  if (!data) return null;
  const s = await data.text(); DESENHOS.set(n, s); return s;
}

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
// Precificação (função "precos", schema fechado): motivo em texto para a proposta não seguir, sem nenhum valor. Não instalada = sem trava.
async function travaDoPreco(tx: Tx, projetoId: number): Promise<string> {
  const [{ f }] = await tx`select to_regprocedure('preco.trava_proposta(bigint)') is not null f`;
  if (!f) return "";
  const [{ t }] = await tx`select preco.trava_proposta(${projetoId}) t`;
  return txt(t);
}
const hojeBR = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());   // AAAA-MM-DD
const dia = (v: unknown) => (v == null ? null : v instanceof Date ? v.toISOString().slice(0, 10) : String(v).slice(0, 10));   // coluna date
const podeVer = (c: Ctx) => pode(c, "comercial", "engenharia");

async function log(tx: Tx, c: Ctx, projeto: number, acao: string, detalhe: unknown = {}) {
  await tx`insert into estoque.projeto_log (projeto_id, usuario, acao, detalhe)
           values (${projeto}, ${c.usuario}, ${acao}, ${tx.json(detalhe as postgres.JSONValue)})`;
}
async function notificar(tx: Tx, c: Ctx, grupo: string, tipo: string, titulo: string, texto: string, projeto: number) {
  await tx`insert into estoque.notificacoes (grupo, tipo, titulo, texto, projeto_id, criado_por)
           values (${grupo}, ${tipo}, ${titulo}, ${texto}, ${projeto}, ${c.usuario})`;
}

// ---------- CRM ----------
const CAMPOS_CRM = ["contato_id", "responsavel", "proxima_acao", "proxima_acao_em", "validade_em", "valor_total", "espera_ate", "espera_motivo",
                    "motivo_tipo", "concorrente", "aceite_em", "aceite_por", "aceite_doc", "avisado_acao_em", "avisado_validade_em"];
const DATAS = ["proxima_acao_em", "validade_em", "espera_ate", "aceite_em"];
// Datas como texto; sem os dados comerciais para quem não é do Comercial (a espera aparece para todos: tira da frente da Engenharia)
function limparProjeto(r: Record<string, unknown>, comercial: boolean) {
  const o: Record<string, unknown> = { ...r };
  DATAS.forEach(k => { if (k in o) o[k] = dia(o[k]); });
  if (o.valor_total != null) o.valor_total = Number(o.valor_total);
  if (o.contato_id != null) o.contato_id = Number(o.contato_id);
  delete o.avisado_acao_em; delete o.avisado_validade_em;
  if (!comercial) { CAMPOS_CRM.forEach(k => { if (k !== "espera_ate") delete o[k]; }); delete o.motivo_perda; }
  return o;
}
async function avisoValidadeDias(tx: Tx): Promise<number | null> {
  const [x] = await tx`select valor from estoque.crm_config where chave = 'aviso_validade_dias'`;
  return x?.valor == null ? null : Number(x.valor);
}
// Avisos de data: cada data avisa uma vez (avisado_*). Quem abrir o app primeiro no dia dispara, para o grupo todo.
async function avisosDeData(tx: Tx) {
  const hoje = hojeBR(), dias = await avisoValidadeDias(tx);
  const abertos = ENCERRADAS;
  const pares: [string, string, Record<string, unknown>[]][] = [];
  pares.push(["espera_fim", "Voltou da espera", await tx`
    with v as (select id, espera_motivo from estoque.projetos where espera_ate <= ${hoje}::text::date and etapa <> all(${abertos}) for update skip locked)
    update estoque.projetos p set espera_ate = null, espera_motivo = null from v where p.id = v.id
    returning p.id, p.obra_id, p.proposta_numero, v.espera_motivo as texto`]);
  pares.push(["acao_vencida", "Próxima ação", await tx`
    update estoque.projetos set avisado_acao_em = proxima_acao_em where id in (select id from estoque.projetos
      where proxima_acao_em <= ${hoje}::text::date and avisado_acao_em is distinct from proxima_acao_em and etapa <> all(${abertos})
        and espera_ate is null for update skip locked)
    returning id, obra_id, proposta_numero, concat_ws(' · ', proxima_acao, to_char(proxima_acao_em, 'DD/MM/YYYY'), responsavel) as texto`]);
  pares.push(["validade", "Validade da proposta", await tx`
    update estoque.projetos set avisado_validade_em = validade_em where id in (select id from estoque.projetos
      where validade_em <= ${hoje}::text::date + ${dias ?? 0}::int and avisado_validade_em is distinct from validade_em
        and etapa <> all(${[...new Set([...ENCERRADAS, ...GANHAS])]}) and espera_ate is null for update skip locked)
    returning id, obra_id, proposta_numero, concat('Vale até ', to_char(validade_em, 'DD/MM/YYYY')) as texto`]);
  for (const [tipo, titulo, linhas] of pares) {
    for (const l of linhas) {
      const obra = await obraEcliente(tx, Number(l.obra_id));
      await notificar(tx, { usuario: "sistema", papeis: [] }, "comercial", tipo, `${titulo}: ${nomeObra(obra)}`, `Proposta ${l.proposta_numero} · ${txt(l.texto) || "—"}`, Number(l.id));
    }
  }
}
async function projetoAberto(tx: Tx, id: number) {
  const [pr] = await tx`select * from estoque.projetos where id = ${id} for update`;
  if (!pr) throw new Recusa("projeto não existe");
  if (ENCERRADAS.includes(pr.etapa)) throw new Recusa(`proposta em ${rotuloEtapa(pr.etapa)}: não se edita`);
  return pr;
}
const CAMPOS_ACAO = [{ id: "proxima_acao", tipo: "texto", rotulo: "Próxima ação" }, { id: "proxima_acao_em", tipo: "data", rotulo: "Data da próxima ação" }];
// Próxima ação: texto e data juntos; obrigatória em Follow-up
function conferirAcao(etapa: string, acao: unknown, em: unknown) {
  if (!!acao !== !!em) throw new Recusa(acao ? "informe a data da próxima ação" : "informe qual é a próxima ação");
  if (etapa === "followup" && !acao) throw new Recusa("em Follow-up a proposta precisa de próxima ação com data");
}

async function obraEcliente(tx: Tx, obraId: number) {
  const [o] = await tx`select o.id, o.nome, o.tipo, o.cidade, o.uf, o.endereco_envio, c.id cliente_id, c.nome cliente
                       from estoque.clientes o left join estoque.clientes c on c.id = o.pai_id where o.id = ${obraId}`;
  return o || null;
}

// Painel do Comercial no projeto: contatos, atividades, empreendimento e listas para preencher
async function dadosCrm(tx: Tx, pr: Record<string, unknown>, obra: Record<string, unknown> | null) {
  const donos = [obra?.id, obra?.cliente_id].filter(x => x != null).map(Number);
  const contatos = await tx`select id, cliente_id, nome, cargo, telefone, email from estoque.cliente_contatos
                            where ativo and cliente_id = any(${donos}::bigint[]) order by nome`;
  const atividades = await tx`select id, tipo, quando, texto, usuario from estoque.projeto_atividades where projeto_id = ${pr.id as string} order by quando desc, id desc`;
  const [emp] = await tx`select e.id, e.nome from estoque.empreendimentos e join estoque.clientes o on o.empreendimento_id = e.id where o.id = ${pr.obra_id as string}`;
  const irmaos = emp ? await tx`select p.id, p.proposta_numero, p.etapa, o.nome obra, c.nome cliente from estoque.projetos p join estoque.clientes o on o.id = p.obra_id
                                left join estoque.clientes c on c.id = o.pai_id where o.empreendimento_id = ${emp.id} and o.id <> ${pr.obra_id as string} order by p.id` : [];
  return {
    contatos: contatos.map(k => ({ ...k, id: Number(k.id), da_obra: Number(k.cliente_id) === Number(obra?.id) })),
    atividades: atividades.map(a => ({ ...a, id: Number(a.id), quando: dia(a.quando) })),
    empreendimento: emp?.nome || null,
    irmaos: irmaos.map(x => ({ ...x, id: Number(x.id), etapa: rotuloEtapa(x.etapa) })),
    responsaveis: (await tx`select distinct responsavel from estoque.projetos where responsavel is not null order by 1`).map(x => x.responsavel),
    empreendimentos: (await tx`select nome from estoque.empreendimentos order by nome`).map(x => x.nome),
    tipos: TIPOS_ATIVIDADE, podeEditar: !ENCERRADAS.includes(String(pr.etapa)),
    alertas: alertasDoCartao(limparProjeto(pr, true), hojeBR(), await avisoValidadeDias(tx)),
  };
}

// ---------- Dados do configurador ----------
async function abaDoModelo(tx: Tx, modelo: string) {
  const abas = await tx`select aba, lancas, lanca_max, torres_aceitas, gancho_m, torre_preferida, asa_padrao, asa_dispensada from estoque.relacao_abas`;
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

// Conjuntos de acessório (quadros de ancoragem e equipamentos de telescopagem) com as peças de cada um
type Conjunto = { id: number; tipo: string; classe: string; torres: string[]; pecas: { nome: string; codigo_c: string | null; qtd: number | null }[] };
async function conjuntosAcessorio(tx: Tx): Promise<Conjunto[]> {
  const cs = await tx`select id, tipo, classe, torres from estoque.acessorio_conjuntos order by tipo, ordem`;
  const ks = await tx`select conjunto_id, nome, codigo_c, qtd from estoque.acessorio_componentes order by ordem, id`;
  return cs.map(c => ({ id: Number(c.id), tipo: c.tipo, classe: c.classe, torres: c.torres || [],
    pecas: ks.filter(k => Number(k.conjunto_id) === Number(c.id)).map(k => ({ nome: k.nome, codigo_c: k.codigo_c, qtd: numOuNulo(k.qtd) })) }));
}

// GTs que podem ir para a obra: as do modelo no cadastro de gruas, menos vendida e sucata
async function gtsDoModelo(tx: Tx, modelo: string) {
  return (await tx`select gt, situacao, modelo from estoque.gruas where coalesce(situacao, '') not in ('vendida', 'sucata') order by gt`)
    .filter(g => normNome(g.modelo) === normNome(modelo)).map(g => ({ gt: txt(g.gt), situacao: g.situacao }));
}
const comGt = (r: Record<string, unknown>, c: Record<string, unknown>) => ({ ...r, gt_obra: txt(c.gt_obra) || null, gt_motivo: txt(c.gt_motivo) || null });

// Calcula a máquina inteira (o servidor é a fonte: a tela só mostra o que volta daqui)
const automontaveis = (tx: Tx) => tx`select nome, coalesce(lancas, '{}') lancas from estoque.modelos where automontavel and ativo order by length(nome), nome`;
async function calcular(tx: Tx, pedido: Record<string, unknown>) {
  const modelo = txt(pedido.modelo);
  const auto = modelo ? (await automontaveis(tx)).find(m => normNome(m.nome) === normNome(modelo)) : null;
  if (auto) {   // sem pilha de torres: só a lança, a altura do gancho informada e os opcionais
    const opcionais = (Array.isArray(pedido.opcionais) ? pedido.opcionais as Record<string, unknown>[] : []).map(o => ({ ...o, qtd: Number(o.qtd) }));
    const lista = listaPecas({ opcionais }, { pecas: await pecasPorCodigo(tx, opcionais.map(o => txt((o as Record<string, unknown>).codigo))) });
    const ma = montarAutomontavel({ ...pedido, modelo: auto.nome }, { lancas: auto.lancas, extra: faltaGt(pedido, (await gtsDoModelo(tx, auto.nome)).map(g => g.gt)) });
    return { pilha: [], ...ma, resumo: comGt(ma.resumo, pedido), pecas: lista.itens,
             avisos: ["Grua automontável: a lista de peças dela não está cadastrada. Aqui só aparecem os opcionais.", ...lista.avisos] };
  }
  const aba = modelo ? await abaDoModelo(tx, modelo) : null;
  let config: Record<string, unknown> = { ...pedido, com_asa: !!aba?.asa_padrao, sem_asa: !!aba?.asa_dispensada };
  const relacaoItens = aba ? (await tx`select codigo_lbr, descricao, grupo, linha_planilha, gt, qtd
                                       from estoque.relacao_itens where aba = ${aba.aba} order by linha_planilha`)
    .map(r => ({ codigo: r.codigo_lbr, descricao: r.descricao, grupo: r.grupo, linha: r.linha_planilha, gt: r.gt, qtd: r.qtd })) : [];
  // Contrapeso: a 85 EC-B tem a tabela por GT (modelo_pai aponta para a aba dela)
  const regras = (await tx`select r.modelo, m.modelo_pai, r.componente, r.base, r.lastro_t, r.lanca_m, r.codigo, r.quantidade
                           from estoque.config_regras r join estoque.modelos m on m.nome = r.modelo where r.componente in ('base', 'lastro', 'contrapeso')`)
    .filter(r => normNome(r.modelo) === normNome(modelo) || (r.componente === "contrapeso" && r.modelo_pai && normNome(r.modelo_pai) === normNome(modelo)))
    .map(r => ({ ...r, lastro_t: numOuNulo(r.lastro_t), lanca_m: numOuNulo(r.lanca_m), quantidade: Number(r.quantidade) }));
  const avisoContrapeso = modelo ? ((await tx`select contrapeso_aviso from estoque.modelos where lower(nome) = lower(${modelo})`)[0]?.contrapeso_aviso ?? null) : null;
  const linhasBase = config.base ? await tx`select t.*, (select b.rotulo from estoque.bases b where lower(b.base) = lower(t.nome) and (lower(b.modelo) = lower(t.modelo) or b.rotulo is not null)
      order by lower(b.modelo) = lower(t.modelo) desc limit 1) rotulo
    from estoque.base_tipos t where lower(t.modelo) = lower(${modelo}) and lower(t.nome) = lower(${txt(config.base)}) order by t.variante` : [];
  const { base, falta: baseFalta } = escolherVariante(linhasBase, txt(config.base_variante));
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
      if (ehReforco(k.nome) && !q.reforco) continue;   // opcional: só quando pedido
      if (!txt(k.codigo_c)) { avisosQuadro.push(`informe o Código C de "${k.nome}" (quadro ${cj.classe}): ficou fora da lista`); continue; }
      if (k.qtd == null) { avisosQuadro.push(`informe a quantidade de "${k.nome}" por quadro ${cj.classe}: ficou fora da lista`); continue; }
      opc.push({ codigo: txt(k.codigo_c), qtd: Number(k.qtd) * n, descricao: txt(k.nome), grupo: `QUADRO ANCORAGEM ${cj.classe}`, origem: "ancoragem" });
    }
  }
  const conjuntos = await conjuntosAcessorio(tx);
  const familiasDe = (ps: Record<string, Record<string, unknown>>) => [txt(config.torre_base), txt(config.torre_base_2), ...torres.map(t => txt(t.codigo))]
    .map(k => txt(ps[chaveCodigo(k)]?.torre_tipo)).filter(Boolean);
  const doUsuario = opc.filter(o => !(o as Record<string, unknown>).origem).map(o => txt(o.codigo));
  // Equipamento de telescopagem: a gaiola escolhida puxa as outras peças do conjunto dela (hidráulico, elétrica, dispositivo de montagem…)
  const eq = config.gaiola ? conjuntos.find(c => c.tipo === "equipamento_telescopagem" && c.pecas.some(k => chaveCodigo(k.codigo_c) === chaveCodigo(config.gaiola))) : null;
  const doEquipamento = (eq?.pecas || []).filter(k => k.codigo_c && !ehReforco(k.nome) && chaveCodigo(k.codigo_c) !== chaveCodigo(config.gaiola))
    .map(k => ({ codigo: k.codigo_c, qtd: k.qtd, descricao: k.nome, grupo: `TELESCOPAGEM ${eq!.classe}`, origem: "telescopagem" }));
  const codigos = [...doEquipamento.map(k => txt(k.codigo)), txt(config.torre_base), txt(config.torre_base_2), txt(config.asa), txt(config.gaiola), ...torres.map(t => txt(t.codigo)), ...opc.map(o => txt(o.codigo)),
                   ...relacaoItens.map(i => txt(i.codigo)), ...regras.map(r => txt(r.codigo))].filter(Boolean);
  const pecas = await pecasPorCodigo(tx, codigos);
  const baseT = base ? { ...base, heff_m: numOuNulo(base.heff_m), sno: base.sno || [] } : null;
  // Limite de torres: modelo E base E torre base (estoque.limite_torres). Passou do máximo = ancorada e telescopada.
  const linhasLim = config.base ? await tx`select * from estoque.limite_torres where lower(modelo) = lower(${modelo})` : [];
  const mc = montarComLimite(config, { pecas, base: baseT, baseFalta }, linhasLim, linhasBase[0]?.torre_base || null);
  const { pilha, erros, limite } = mc;
  config = mc.config;
  const gaiola = config.telescopagem && config.gaiola ? pecas[chaveCodigo(config.gaiola)] || { codigo: txt(config.gaiola), sno: [] } : null;
  const validacao = validarPilha(pilha, { torresAceitas: aba?.torres_aceitas || [], telescopagem: !!config.telescopagem, gaiola, semTorreBase: !!config.sem_torre_base,
                                          torreBase: linhasBase[0]?.torre_base || null,
                                          ancorada: !!config.ancorada, asaDispensada: !!aba?.asa_dispensada });
  validacao.erros.unshift(...erros);
  validacao.informe.push(...faltaQuadro(config), ...faltaTrilho(config, baseT));
  const avisosLim = [...avisosLimite(mc), ...lembretesAncoragem(config)];
  if (limite?.situacao === "abaixo") validacao.erros.push(textoAbaixo(limite));
  if (!modelo) validacao.informe.unshift("escolha o modelo da grua");
  else if (!aba) validacao.erros.unshift(`modelo ${modelo} sem aba da RELAÇÃO no Supabase`);
  if (config.lanca_m == null || config.lanca_m === "") validacao.informe.unshift("escolha a lança");
  if (modelo) validacao.informe.push(...faltaGt(config, (await gtsDoModelo(tx, modelo)).map(g => g.gt)));
  validacao.valida = !validacao.erros.length && !validacao.informe.length;
  const resumo = comGt(resumoMaquina(config, validacao, baseT, numOuNulo(aba?.gancho_m), limite), config);
  if (config.telescopagem) opc.push(...doEquipamento.filter(k => k.qtd != null) as typeof opc);
  const familias = familiasDe(pecas);
  for (const k of doUsuario) {
    const m = motivoOpcional({ codigo: k }, conjuntos, familias);
    if (/^não serve/.test(m)) avisosQuadro.push(`${pecas[chaveCodigo(k)]?.codigo_exibicao || k}: ${m}`);
  }
  const lista = listaPecas({ ...config, opcionais: opc }, { relacaoItens, regras, pecas, pilha, avisoContrapeso });
  return { pilha, validacao, resumo, pecas: lista.itens, avisos: [...avisosLim, ...(base?.aviso_lista ? [txt(base.aviso_lista)] : []), ...avisosQuadro, ...lista.avisos] };
}

// Comprimentos de lança de modelo sem lança na RELAÇÃO: os da curva de carga (raio máximo com o maior número de cabos)
async function lancasDasCurvas(tx: Tx) {
  const rows = await tx`select modelo, cabos, coalesce(raio_max_m, lanca_m) l from estoque.curvas_carga where lk_index < 1000 and curva not ilike '%sonderausleger%'`;
  const g = new Map<string, { cabos: number; ls: Set<number> }>();
  for (const r of rows) {
    const k = normNome(r.modelo), c = Number(r.cabos || 0), x = g.get(k);
    if (!x || c > x.cabos) g.set(k, { cabos: c, ls: new Set([Number(r.l)]) }); else if (c === x.cabos) x.ls.add(Number(r.l));
  }
  return (modelo: unknown) => [...(g.get(normNome(modelo))?.ls || [])].sort((a, b) => b - a).map(l => `${String(l).replace(".", ",")}m`);
}

async function desenhar(tx: Tx, config: Record<string, unknown>, tudo = false) {
  const { pilha, resumo } = await calcular(tx, config);
  const lanca = numOuNulo(config.lanca_m), modelo = txt(config.modelo);
  const num = (r: Record<string, unknown>) => ({ ...r, lanca_m: Number(r.lanca_m), raio_max_m: numOuNulo(r.raio_max_m) });
  const linhasC = (await tx`select lk_index, lm, cabos, lanca_m, raio_max_m, raio_min_m, raio_carga_max_m, carga_max_kg, carga_ponta_kg, pontos
                            from estoque.curvas_carga where lower(modelo) = lower(${modelo}) and lk_index < 1000`).map(num);
  const cl = lanca == null ? { curvas: [], exata: false, lancas: [] } : curvasDaLanca(linhasC, lanca, numOuNulo(config.curva_lanca));
  const curva = cl.curvas.length === 1 ? cl.curvas[0] : cl.curvas.find((k: { lk_index: number }) => Number(k.lk_index) === Number(config.curva)) || null;
  const faltaG = !modelo || lanca == null ? ["escolha o modelo e a lança"] : !linhasC.length ? ["sem curva de carga deste modelo"]
    : !cl.curvas.length ? ["escolha o comprimento da curva: não há uma com o comprimento exato desta lança"] : !curva ? ["escolha a curva de carga"] : [];

  const pecas = (await tx`select papel, versao, lanca_m, cad_pid, heff_m from estoque.desenhos_grua where lower(modelo) = lower(${modelo})`).map(num);
  const gir = pecas.find((x: Record<string, unknown>) => x.papel === "giratoria") as Record<string, unknown> | undefined;
  const el = escolherLanca(pecas.filter((x: Record<string, unknown>) => x.papel === "lanca"),
    { versao: txt(config.desenho_versao), lanca_m: lanca, lanca_curva: cl.curvas[0]?.lanca_m ?? null, escolhida: numOuNulo(config.desenho_lanca) });
  const faltaD: string[] = [...el.falta];
  if (!modelo || lanca == null) faltaD.unshift("escolha o modelo e a lança");
  if ((resumo as Record<string, unknown>).automontavel) faltaD.splice(0, faltaD.length, "sem desenho desta grua (automontável)");
  else if (!pilha.length || resumo.altura_m == null) faltaD.unshift("complete a torre e a base: falta a altura útil de alguma peça");
  let desenho: { svg: string | null; sem: string[] } = { svg: null, sem: [] };
  if (!faltaD.length) {
    const camadas = [...pilha.map(e => ({ rotulo: e.rotulo, heff_m: e.heff_m, qtd: e.qtd, cad_pid: e.cad_pid })),
      { rotulo: "parte giratória", heff_m: gir ? Number(gir.heff_m) : 0, qtd: 1, cad_pid: gir?.cad_pid },
      { rotulo: "lança", heff_m: null, qtd: 1, cad_pid: el.linha?.cad_pid }];
    const svgs = await Promise.all(camadas.map(k => desenhoDaPeca(k.cad_pid)));
    desenho = montarDesenho(camadas.map((k, i) => ({ ...k, svg: svgs[i] })), { gancho_m: resumo.gancho_m, topo_m: resumo.altura_m, lanca_m: lanca },
      { titulo: `${modelo}, lança de ${String(lanca).replace(".", ",")} m` });
  }
  return {
    desenho: { ...desenho, falta: faltaD, versoes: el.versoes.length > 1 ? el.versoes : [], lancas: el.precisaLanca ? el.lancas : [] },
    grafico: { ...(curva ? { ...graficoCarga(curva, modelo), rotulo: rotuloCurva(curva) } : {}), falta: faltaG,
               curvas: cl.curvas.length > 1 ? cl.curvas.map((k: { lk_index: number }) => ({ id: Number(k.lk_index), rotulo: rotuloCurva(k) })) : [],
               lancas: cl.exata ? [] : cl.lancas },
    ...(tudo ? { pilha, curva } : {}),
  };
}

// ---------- Proposta em PDF ----------
const EMITE = ["envio", "followup", "preparar_as", "emitir_as"];   // oficial só depois da aprovação do admin
const BUCKET_PROPOSTAS = "propostas";
async function exigirPreco(tx: Tx, c: Ctx) {
  exigir(c, "comercial");
  const [{ f }] = await tx`select to_regprocedure('preco.proposta(bigint,bigint[])') is not null f`;
  if (!f) throw new Recusa("a proposta em PDF ainda não foi instalada no banco");
  if (!(await tx`select (preco.permissao(${c.usuario})->>'pode')::boolean p`)[0].p) throw new Recusa("a proposta mostra preços: peça a permissão ao administrador de preços", { semPermissao: true });
}
const br = (n: unknown, casas?: number) => Number(n).toLocaleString("pt-BR", casas == null ? {} : { minimumFractionDigits: casas, maximumFractionDigits: casas });
const dois = (n: unknown) => String(n).padStart(2, "0");
type Falta = { t: string; onde: string };
// Documento pronto para diagramar: respostas do preço, das condições e da Engenharia + textos do banco. Campo sem resposta sai como [falta: …] e impede a emissão
async function montarProposta(tx: Tx, pr: Record<string, unknown>, rev: Record<string, unknown>, cens: number[], numero: string, assinante: Record<string, unknown> | null) {
  const falta: Falta[] = [], f = (t: string, onde: string) => { if (!falta.some(x => x.t === t)) falta.push({ t, onde }); };
  const T = Object.fromEntries((await tx`select chave, texto from estoque.proposta_textos`).map(r => [r.chave, r.texto])) as Record<string, string>;
  const doPreco = (await tx`select preco.proposta(${rev.id as number}, ${cens}::bigint[]) p`)[0].p as Record<string, any>[];
  const ficha = (await fichaDaRevisao(tx, rev))!, cond = Object.fromEntries(ficha.itens.map((i: Record<string, unknown>) => [i.id, i.valor])) as Record<string, any>;
  ficha.faltam.forEach((i: Record<string, unknown>) => f(`Condições: ${i.rotulo}`, "condicoes"));
  const maqs = await tx`select m.*, s.numero cen_n, s.nome cen_nome from estoque.projeto_maquinas m join estoque.projeto_cenarios s on s.id = m.cenario_id where s.revisao_id = ${rev.id as number} and s.id = any(${cens}::bigint[]) order by s.numero, m.numero, m.id`;
  if (!maqs.length) f("nenhuma grua nos cenários escolhidos", "maquina");
  const ordemCen = [...new Set(maqs.map(m => Number(m.cenario_id)))], energia = await tx`select e.modelo, m.modelo_pai, e.kva, e.kva_trilho from estoque.energia_grua e join estoque.modelos m on m.nome = e.modelo`, semCapa = (T.sem_capa || "").split("|").map(normNome);
  const gruas: Record<string, any>[] = [], contextos: { rotulo: string; opcao: string; x: Record<string, unknown> }[] = [];
  const reidi = { "Desconto já dado no preço": "descontado", "Possível, sem desconto no preço": "possivel" }[String(cond.reidi)] || "";
  const locPadrao = ["cobranca_loc_ini", "cobranca_loc_fim"].every(k => ficha.itens.find((i: Record<string, unknown>) => i.id === k)?.situacao === "padrao");
  for (const m of maqs) {
    const p = doPreco.find(x => Number(x.maquina_id) === Number(m.id))!, r = (m.resumo || {}) as Record<string, any>, cfg = (m.config || {}) as Record<string, any>, modelo = txt(r.modelo || cfg.modelo), px = p.x || {};
    const base = `Grua ${dois(m.numero)}`, extra = txt(m.nome).replace(/^grua\s*\d*\s*[-–:,]?\s*/i, "").trim(), rotulo = extra ? `${base}, ${extra}` : base, opcao = ordemCen.length > 1 ? `Opção ${ordemCen.indexOf(Number(m.cenario_id)) + 1}` : "", nome = (opcao ? `${opcao}${m.cen_nome ? ` (${m.cen_nome})` : ""}, ` : "") + rotulo;
    (p.falta as string[]).forEach(k => f(`${rotulo}: ${k}`, "preco"));
    if (!r.valida) f(`${rotulo}: configuração com pendência`, "maquina");
    const d = await desenhar(tx, cfg, true) as Record<string, any>, lm = numOuNulo(d.curva?.lm);
    if (!r.automontavel) { d.desenho.falta.forEach((k: string) => f(`${rotulo}: desenho, ${k}`, "maquina")); d.grafico.falta.forEach((k: string) => f(`${rotulo}: ${k}`, "maquina")); }
    if (r.gancho_m == null) f(`${rotulo}: altura do gancho`, "maquina");
    const filhos = energia.filter(e => normNome(e.modelo_pai) === normNome(modelo)), iguais = filhos.every(e => e.kva === filhos[0].kva && e.kva_trilho === filhos[0].kva_trilho);   // 85 EC-B: cadastrada por variação
    const en = energia.find(e => normNome(e.modelo) === normNome(modelo)) || (iguais ? filhos[0] : undefined), kva = numOuNulo(r.movel ? en?.kva_trilho : en?.kva);
    if (kva == null) f(`kVA da ${modelo}${r.movel ? " sobre trilho" : ""}`, "energia:" + modelo);
    for (const [k, n] of [["meses", "prazo"], ["inicio", "início previsto"], ["horarios", "horários, dias da semana e escala"]]) if (p.tem && !p.falta.some((z: string) => /salvo de novo/.test(z)) && !px[k]) f(`${rotulo}: ${n} (tela Preço)`, "preco");
    const torres = (d.pilha as Record<string, any>[]).filter(e => ["torre_base", "torre", "asa"].includes(e.papel)).map(e => (e.papel === "torre_base" ? "torre base" : e.papel === "asa" ? "torre de telescopagem" : `${e.qtd} ${Number(e.qtd) === 1 ? "torre" : "torres"} de ${br(e.heff_m)} m`));
    const anc = Number(px.ancoragens) || 0, tel = Number(px.telescopagens) || 0, chumb = r.tipo_base === "chumbador", carro = r.tipo_base === "carro_inferior", ant = String(px.antecedencia ?? ""), mud = parseInt(String(cond.mudanca_horario ?? ""));
    contextos.push({ rotulo, opcao, x: { ...cond, ...px, ...pessoas({ ...px, int_op: px.servico === false ? null : cond.int_op, int_eq: cond.int_eq }, [["ref_obra", "ref_obra_op", "ref_obra_eq"], ["ref_ext", "ref_ext_op", "ref_ext_eq"], ["hosp", "hosp_op", "hosp_eq"], ["desl", "desl_op", "desl_eq"], ["int", "int_op", "int_eq"]]),
      movel: !!r.movel, carro, chumbador: chumb, ancorada: !!r.ancorada, varias: maqs.filter(k => k.cenario_id === m.cenario_id).length > 1, trilho_pares: r.trilho_m ? dois(Math.ceil(Number(r.trilho_m) / 6)) : "", chumbador_modelo: chumb ? txt(r.base_rotulo) : "", loc_padrao: locPadrao, reidi,
      antecedencia: /^\d+$/.test(ant) ? comExtenso(Number(ant), "dias") : ant, mudanca_horario: mud > 0 ? comExtenso(mud, "dias") : cond.mudanca_horario, validade: comExtenso(Number(T.validade_dias), "dias") } });
    const ficha3: [string, string][] = [["Tipo de apoio", r.automontavel ? "Base própria da grua" : `${txt(r.base_rotulo)}${carro ? (r.movel ? ", sobre trilhos" : ", estacionário") : ""}`], ["Altura livre do gancho", r.gancho_m == null ? "[falta: altura do gancho]" : `~ ${br(r.gancho_m, 1)} metros`],
      ["Ancoragem / telescopagem", anc ? `Previsão de ${dois(anc)} ${anc === 1 ? "ancoragem" : "ancoragens"}${tel ? ` e ${dois(tel)} ${tel === 1 ? "telescopagem" : "telescopagens"}` : ""}` : tel ? `Previsão de ${dois(tel)} ${tel === 1 ? "telescopagem" : "telescopagens"}` : "Não prevista"], ...(r.movel ? [["Trilhos", r.trilho_m ? `${br(r.trilho_m)} metros (módulos de 6 metros)` : "[falta: metros de trilho]"] as [string, string]] : []),
      ["Comprimento da lança", `${br(r.lanca_m)} metros${lm ? `, LM${lm}¹` : ""}`], ...(torres.length ? [["Torres", torres.join(" e ")] as [string, string]] : []), ["Energia elétrica", kva == null ? "[falta: kVA]" : `440 V, ${br(kva)} kVA (gerador automático de ${br(kva * 2)} kVA)`]];
    const tab = (d.grafico.tabela || []) as { raio_m: number; carga_kg: number }[];
    gruas.push({ id: Number(m.id), nome: nome.toUpperCase(), modelo: `GRUA LIEBHERR ${modelo.toUpperCase()}`, ficha: ficha3, desenho: d.desenho.svg || null, carga: tab.length ? { rotulo: `${lm ? `LM${lm}, ` : ""}${d.curva?.cabos ? `${d.curva.cabos} cabos, ` : ""}lança de ${br(r.lanca_m)} m`, pontos: tab.map(k => [br(k.raio_m), br(k.carga_kg)]) } : null, nota: lm ? T.nota_gancho : "", precos: p.quadro });
  }
  const [obra] = await tx`select o.*, c.nome c_nome, c.razao_social c_razao, c.nome_fantasia c_fantasia, c.cnpj c_cnpj from estoque.clientes o left join estoque.clientes c on c.id = o.pai_id where o.id = ${pr.obra_id as number}`;
  const spe = !!txt(obra?.cnpj), cli = { nome: txt(spe ? obra?.razao_social || obra?.nome : obra?.c_razao || obra?.c_nome), cnpj: txt(spe ? obra?.cnpj : obra?.c_cnpj), curto: txt(obra?.c_fantasia || obra?.c_nome || obra?.nome) };
  if (!cli.cnpj) f("CNPJ do cliente", "cliente"); if (!txt(obra?.endereco_envio)) f("endereço da obra", "cliente"); if (!txt(obra?.cidade) || !txt(obra?.uf)) f("cidade e UF da obra", "cliente");
  const [ct] = pr.contato_id ? await tx`select nome, telefone, email from estoque.cliente_contatos where id = ${pr.contato_id as number}` : []; if (!ct) f("contato da proposta (A/C)", "detalhe");
  if (!assinante) f("quem assina a proposta", "assinante"); else if (!txt(assinante.telefone)) f(`telefone de ${assinante.nome}`, "assinante:" + assinante.id);
  const cnpj = cli.cnpj.replace(/\D/g, "").replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5") || "[falta: CNPJ]";
  // Campo de cláusula sem resposta: [nome que a pessoa entende, onde se preenche]. O que já está na lista das condições não repete
  const NOMES: Record<string, [string, string]> = { mob_extra: ["mobilização extraordinária da equipe, em reais (tela Preço)", "preco"], antecedencia: ["antecedência para mobilizar e montar (tela Preço)", "preco"], trilho_pares: ["metros de trilho", "maquina"], chumbador_modelo: ["modelo do chumbador", "maquina"] };
  const campos = new Set<string>(), lista = await tx`select id, item, sub, ordem, nivel, condicao, texto from estoque.proposta_clausulas where ativo`;
  const secoes = contextos.length ? clausulasDe(lista, contextos, campos, Object.fromEntries(Object.entries(NOMES).map(([k, v]) => [k, v[0]]))) : [];
  const semPreco = doPreco.some(p => !p.x); campos.forEach(k => { if (ficha.faltam.some((i: Record<string, unknown>) => i.id === k)) return; const [nome, onde] = NOMES[k] || [k, "condicoes"]; if (!(onde === "preco" && semPreco)) f(nome, onde); });
  // Período: igual para todas sai uma vez; senão, uma linha por grua
  const X = contextos.map(g => ({ nome: (g.opcao ? g.opcao + ", " : "") + g.rotulo, x: g.x as Record<string, any> })), porGrua = (v: (x: Record<string, any>) => string) => X.map((g, i) => ({ nivel: 2, t: `${g.nome}: ${v(g.x)}${i < X.length - 1 ? ";" : "."}` }));
  const hor = [...new Set(X.map(g => txt(g.x.horarios)))], linhasH = (h: string) => (h || "[falta: horários]").split(/\s*[;\n]\s*/).filter(Boolean);
  const periodo = [{ nivel: 1, t: T.per_horario }, ...(hor.length <= 1 ? linhasH(hor[0]).map(h => ({ nivel: 2, t: h.replace(/[.;]*$/, ";") })) : X.map(g => ({ nivel: 2, t: `${g.nome}: ${linhasH(txt(g.x.horarios)).join("; ")};` }))), { nivel: 1, t: T.per_periodo }, ...porGrua(x => (x.meses ? comExtenso(Number(x.meses), Number(x.meses) === 1 ? "mês" : "meses") : "[falta: prazo]")), { nivel: 1, t: T.per_inicio }, ...porGrua(x => txt(x.inicio) || "[falta: início]")];
  const x0 = { ...(contextos[0]?.x || {}), numero, guindastes: maqs.length === 1 ? "guindaste" : "guindastes", obra: obra?.nome, cliente: obra?.c_nome || obra?.nome, endereco: txt(obra?.endereco_envio), municipio: [txt(obra?.cidade), txt(obra?.uf)].filter(Boolean).join(" - ") }, tr = (k: string) => troca(T[k] || "", x0, null, {});
  const capa = maqs.some(m => !semCapa.includes(normNome(txt((m.config as Record<string, unknown>)?.modelo)))) ? [{ titulo: T.capa_1, textos: [T.capa_1a, T.capa_1b, T.capa_1c] }, { titulo: T.capa_2, textos: [T.capa_2a], figura: true }] : [];
  const doc = { formato: 1, form: T.form, numero, cidade: T.cidade, data: dataPorExtenso(hojeBR()), cliente: { ...cli, cnpj, contato: [["A/C", txt(ct?.nome) || "[falta: contato]"], ["Tel.", txt(ct?.telefone) || "-"], ["E-mail", txt(ct?.email) || "-"]] }, abertura: tr("abertura"), capa, objetivo: tr("objetivo"), periodo,
    titulos: Object.fromEntries(Object.entries(T).filter(([k]) => /^titulo_\d+$/.test(k)).map(([k, v]) => [k.slice(7), v])), notas_periodo: [tr("nota_mobilizacao"), tr("nota_horario"), T.nota_solicitacoes], gruas: agrupar(gruas), notas_preco: [...(X.some(g => g.x.jornada && g.x.jornada !== "ADMINISTRATIVO") ? [T.nota_comercial] : []), T.nota_integral],
    clausulas: secoes.map((k: Record<string, any>) => ({ n: k.n, sub: k.sub ? T[`sub_${k.n}${k.sub}`] : "", itens: k.itens })), aceite: tr("aceite"), assina: { nome: txt(assinante?.nome) || "[falta: quem assina]", linhas: [txt(assinante?.email), `Direto: ${txt(assinante?.telefone) || "[falta]"} – Geral: ${T.telefone_geral}`].filter(Boolean) }, rodape: [T.rodape_1, T.rodape_2, T.rodape_3], imagens: { logo: T.img_logo, figura: T.img_figura } };
  return { doc, falta, arquivo: nomeArquivo(numero, cli.curto, obra?.c_nome ? obra.nome : "", txt(obra?.cidade), txt(obra?.uf)) };
}
const sha256 = async (b: Uint8Array | string) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", typeof b === "string" ? new TextEncoder().encode(b) : b))].map(k => k.toString(16).padStart(2, "0")).join("");
async function propostaDaRevisao(tx: Tx, revisaoId: number) {
  const [rev] = await tx`select r.*, p.etapa, p.obra_id, p.contato_id, p.gt_seq, p.gt_ano from estoque.projeto_revisoes r join estoque.projetos p on p.id = r.projeto_id where r.id = ${revisaoId}`;
  if (!rev) throw new Recusa("revisão não existe"); return rev;
}
const subirPdf = async (caminho: string, balde = BUCKET_PROPOSTAS) => { const { data, error } = await storage.from(balde).createSignedUploadUrl(caminho, { upsert: true }); if (error || !data) throw new Recusa("não foi possível preparar o envio do PDF"); return data.signedUrl; };

const lerPdf = async (balde: string, caminho: string) => {
  const { data } = await storage.from(balde).download(caminho); if (!data) throw new Recusa("o PDF não chegou: tente de novo");
  const b = new Uint8Array(await data.arrayBuffer()); if (b.length < 1000 || String.fromCharCode(...b.slice(0, 5)) !== "%PDF-") throw new Recusa("o arquivo recebido não é um PDF"); return b;
};
// ---------- AS (autorização de serviço) ----------
const BUCKET_AS = "autorizacoes";
const VE_AS = ["comercial", "engenharia", "logistica", "ativo"];
const logoAs = async (tx: Tx) => ({ logo: (await tx`select texto from estoque.proposta_textos where chave = 'img_logo'`)[0]?.texto || "" });
// Opções da última proposta oficial de cada projeto: é entre elas que o cliente aceita
async function opcoesProposta(tx: Tx, ids: number[]) {
  const ls = ids.length ? await tx`select e.projeto_id, e.id proposta_id, s.id, s.numero, s.nome from (select distinct on (projeto_id) id, projeto_id, revisao_id from estoque.propostas_emitidas
      where projeto_id = any(${ids}::bigint[]) order by projeto_id, rev_doc desc) e join estoque.projeto_cenarios s on s.revisao_id = e.revisao_id and s.na_proposta
      where exists (select 1 from estoque.projeto_maquinas m where m.cenario_id = s.id) order by e.projeto_id, s.numero` : [];
  const o: Record<number, { id: string; rotulo: string; proposta: number }[]> = {};
  ls.forEach(l => { const k = (o[Number(l.projeto_id)] ||= []); k.push({ id: String(l.id), rotulo: `Opção ${k.length + 1}${l.nome ? `: ${l.nome}` : ""}`, proposta: Number(l.proposta_id) }); });
  return o;
}
// Aceite: a AS nasce (ou passa a apontar para a proposta nova). Contato da proposta e respostas que se repetem da última AS do cliente já entram
async function abrirAs(tx: Tx, c: Ctx, pr: Record<string, unknown>, propostaId: number, cenarioId: number) {
  const [ja] = await tx`select id from estoque.autorizacoes where projeto_id = ${pr.id as number}`;
  if (ja) { await tx`update estoque.autorizacoes set proposta_id = ${propostaId}, cenario_id = ${cenarioId}, atualizado_por = ${c.usuario}, atualizado_em = now() where id = ${ja.id}`; return; }
  const [a] = await tx`insert into estoque.autorizacoes (projeto_id, proposta_id, cenario_id, criado_por, atualizado_por) values (${pr.id as number}, ${propostaId}, ${cenarioId}, ${c.usuario}, ${c.usuario}) returning id`;
  await tx`insert into estoque.as_respostas (as_id, campo_id, valor, atualizado_por) select ${a.id}, k.id, t.id::text, ${c.usuario} from estoque.as_campos k
           join estoque.cliente_contatos t on t.id = ${Number(pr.contato_id) || 0} and t.ativo where k.id = 'c_contrato' and k.ativo`;
  const [ant] = await tx`select a.id from estoque.autorizacoes a join estoque.projetos p on p.id = a.projeto_id join estoque.clientes o on o.id = p.obra_id
      where a.id <> ${a.id} and coalesce(o.pai_id, o.id) = (select coalesce(pai_id, id) from estoque.clientes where id = ${pr.obra_id as number}) and exists (select 1 from estoque.as_emitidas e where e.as_id = a.id) order by a.id desc limit 1`;
  if (ant) await tx`insert into estoque.as_respostas (as_id, campo_id, valor, atualizado_por) select ${a.id}, r.campo_id, r.valor, ${c.usuario} from estoque.as_respostas r join estoque.as_campos k on k.id = r.campo_id
      where r.as_id = ${ant.id} and r.grua is null and k.repete and k.ativo and (k.tipo <> 'contato' or exists (select 1 from estoque.cliente_contatos t join estoque.clientes o on o.id = ${pr.obra_id as number}
        where t.id::text = r.valor and t.ativo and t.cliente_id in (o.id, o.pai_id))) on conflict do nothing`;
}
async function asDoProjeto(tx: Tx, projetoId: number, travar = false) {
  if (travar) await tx`select id from estoque.projetos where id = ${projetoId} for update`;
  const [a] = await tx`select a.*, p.etapa, p.obra_id, p.aceite_em, p.aceite_por, p.aceite_doc, e.numero prop_numero, e.revisao_id, e.emitido_em prop_em, e.documento->'gruas' prop_gruas
    from estoque.autorizacoes a join estoque.projetos p on p.id = a.projeto_id join estoque.propostas_emitidas e on e.id = a.proposta_id where a.projeto_id = ${projetoId}`;
  if (!a) throw new Recusa("a AS começa quando o cliente aceita a proposta oficial (no quadro: Cliente aceitou)");
  return a;
}
const motivosAs = async (tx: Tx, id: unknown) => ((await tx`select estoque.as_motivos(${id as number}) m`)[0].m || []) as string[];
type Contato = { id: number; nome: string; cargo: string | null; telefone: string | null; email: string | null; da_obra: boolean };
const contatoTexto = (k?: Contato) => (k ? [k.nome, k.cargo, k.telefone, k.email].filter(Boolean).join(", ") : "");
const fmtCnpj = (v: unknown) => txt(v).replace(/\D/g, "").replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5");
const diaBR = (v: unknown) => dataBR(new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date(v as string)));   // instante → dia em Brasília

// Tudo o que a AS mostra: perguntas com a situação, o que falta, avisos, documento pronto para diagramar e os dados que o envio de grua usa
async function montarAs(tx: Tx, a: Record<string, any>, usuario: string) {
  const falta: Falta[] = [], avisos: string[] = [], f = (t: string, onde: string) => { if (!falta.some(x => x.t === t)) falta.push({ t, onde }); };
  const T = Object.fromEntries((await tx`select chave, texto from estoque.as_textos`).map(r => [r.chave, r.texto])) as Record<string, string>;
  const [{ f: temPreco }] = await tx`select to_regprocedure('preco.as_respostas(bigint,timestamptz)') is not null f`;
  if (!temPreco || !T.titulo) throw new Recusa("a AS ainda não foi instalada no banco");
  const emitidas = await tx`select id, numero, rev_doc, mudancas, emitido_por, emitido_em from estoque.as_emitidas where as_id = ${a.id} order by rev_doc`;
  const [rev] = await tx`select * from estoque.projeto_revisoes where id = ${a.revisao_id}`, ficha = (await fichaDaRevisao(tx, rev))!, linhasFicha = ficha.linhas as Record<string, any>[];
  const cond = Object.fromEntries(ficha.itens.map((i: Record<string, unknown>) => [i.id, i.valor])) as Record<string, any>;
  const maqs = await tx`select * from estoque.projeto_maquinas where cenario_id = ${a.cenario_id} order by numero, id`;
  const doPreco = (await tx`select preco.as_respostas(${a.cenario_id}, ${a.prop_em}) p`)[0].p as Record<string, any>;
  const [obra] = await tx`select o.*, c.nome c_nome, c.razao_social c_razao, c.nome_fantasia c_fantasia, c.cnpj c_cnpj, c.inscricao_estadual c_ie, c.inscricao_municipal c_im, c.endereco_envio c_end,
      c.cidade c_cidade, c.uf c_uf, c.cep c_cep, c.nota_remessa c_nota from estoque.clientes o left join estoque.clientes c on c.id = o.pai_id where o.id = ${a.obra_id}`;
  const contatos = (await tx`select id, nome, cargo, telefone, email, cliente_id = ${a.obra_id} da_obra from estoque.cliente_contatos where ativo and cliente_id in (${obra.id}, ${obra.pai_id}) order by nome`)
    .map(k => ({ ...k, id: Number(k.id) })) as unknown as Contato[];
  const empresas = (await tx`select id, nome, cnpj, cidade, uf from estoque.empresas where ativo order by nome, cidade`).map(e => ({ ...e, id: Number(e.id) } as Record<string, any>));
  const resp = Object.fromEntries((await tx`select campo_id, grua, valor from estoque.as_respostas where as_id = ${a.id}`).map(r => [chaveDe(r.campo_id, r.grua), r.valor])) as Record<string, string>;
  // Gruas da opção aceita, com o que a Engenharia, o preço e a proposta disseram de cada uma
  const doEnvio = Object.fromEntries((await tx`select distinct on (as_grua) as_grua, gt from estoque.envios where projeto_id = ${a.projeto_id} and as_grua is not null and tipo = 'remessa' and status <> 'excluido'
      order by as_grua, id desc`).map(e => [Number(e.as_grua), e.gt]));
  const gruas = maqs.map(m => {
    const r = (m.resumo || {}) as Record<string, any>, cfg = (m.config || {}) as Record<string, any>, p = (doPreco[String(m.id)] || {}) as Record<string, any>;
    const q = ((a.prop_gruas || []) as Record<string, any>[]).find(g => (g.ids || []).map(Number).includes(Number(m.id)));
    const base = `Grua ${dois(m.numero)}`, extra = txt(m.nome).replace(/^grua\s*\d*\s*[-–:,]?\s*/i, "").trim(), nome = extra ? `${base}, ${extra}` : base, n = Number(m.numero);
    const delegada = !txt(cfg.gt_obra) || cfg.gt_obra === "AS", dig = txt(resp[chaveDe("gt", n)]), gt = !delegada ? txt(cfg.gt_obra) : dig && dig !== ADEFINIR ? dig : txt(doEnvio[n]);
    if (!q) f(`${nome}: não está na proposta aceita`, "proposta"); if (!p.x) f(`${nome}: preço salvo com a parte do contrato`, "preco");
    return { id: Number(m.id), numero: n, nome, base, modelo: txt(r.modelo || cfg.modelo), r, cfg, q, x: (p.x || {}) as Record<string, any>, delegada, gt, projeto: txt(m.projeto_ref) };
  });
  if (!gruas.length) f("a opção aceita não tem grua", "proposta");
  const X0 = gruas[0]?.x || {}, servico = X0.servico !== false, terceira = txt(cond.terceira), listas: Record<string, string[]> = {};
  (await tx`select lista, valor from estoque.listas where ativo order by lista, ordem, valor`).forEach(l => (listas[l.lista] ||= []).push(l.valor));
  const campos = await tx`select * from estoque.as_campos where ativo order by ordem`;
  const itens = montarCampos(campos as any, resp, gruas, { terceira: !!terceira, emitida: emitidas.length > 0, delegada: Object.fromEntries(gruas.map(g => [g.numero, g.delegada])) }, listas) as Record<string, any>[];
  for (const i of itens) {   // contato apagado do cadastro ou empresa desativada: volta a faltar
    if ((i.tipo === "contato" && i.valor && !contatos.some(k => String(k.id) === i.valor)) || (i.tipo === "empresa" && i.valor && !empresas.some(e => String(e.id) === i.valor))) Object.assign(i, { valor: null, situacao: i.obrigatoria ? "falta" : "opcional" });
    if (i.situacao === "falta") f(i.rotulo, "as:" + i.chave);
  }
  datasForaDeOrdem(resp, gruas).forEach(t => f(t, "as:montagem|" + (gruas.find(g => t.startsWith(g.nome + ":"))?.numero ?? 1)));
  const item = (id: string, g?: number) => itens.find(i => i.chave === chaveDe(id, g)), v = (id: string, g?: number) => txt(item(id, g)?.valor);
  const vazio = (id: string, g?: number) => (item(id, g)?.situacao === "falta" ? "[falta]" : ""), exibe = (id: string, g?: number) => v(id, g) || vazio(id, g), data = (id: string, g?: number) => dataBR(v(id, g)) || vazio(id, g);
  const ct = (id: string) => contatoTexto(contatos.find(k => String(k.id) === v(id))) || vazio(id), empresa = empresas.find(e => String(e.id) === v("empresa"));
  // Contratante: a obra com CNPJ próprio (SPE), senão o cliente
  const daObra = { razao: txt(obra.razao_social || obra.nome), fantasia: txt(obra.nome_fantasia || obra.nome), cnpj: obra.cnpj, ie: obra.inscricao_estadual, im: obra.inscricao_municipal, end: obra.endereco_envio, cidade: obra.cidade, uf: obra.uf, cep: obra.cep };
  const cli = obra.pai_id == null || txt(obra.cnpj) ? daObra
    : { razao: txt(obra.c_razao || obra.c_nome), fantasia: txt(obra.c_fantasia || obra.c_nome), cnpj: obra.c_cnpj, ie: obra.c_ie, im: obra.c_im, end: obra.c_end, cidade: obra.c_cidade, uf: obra.c_uf, cep: obra.c_cep };
  const cidadeUf = (o: Record<string, any>) => [txt(o.cidade), txt(o.uf)].filter(Boolean).join(" - "), lugar = (o: Record<string, any>) => [txt(o.end), cidadeUf(o), txt(o.cep)].filter(Boolean).join(", ");
  if (!txt(cli.cnpj)) f("CNPJ do cliente", "cliente"); if (!txt(obra.endereco_envio)) f("endereço da obra", "cliente"); if (!txt(obra.cidade) || !txt(obra.uf)) f("cidade e UF da obra", "cliente");
  if (!txt(cli.ie)) avisos.push("Inscrição estadual do cliente em branco no cadastro: sai em branco na AS."); if (!txt(cli.end)) avisos.push("Endereço do cliente em branco no cadastro: sai em branco na AS.");
  // Nota de remessa em nome da própria empresa: só nos estados do formulário
  const nota = txt(obra.nota_remessa || obra.c_nota), digitos = nota.replace(/\D/g, ""), ufs = (T.ufs_remessa || "").split("|").filter(Boolean);
  const daEmpresa = !!nota && empresas.some(e => (txt(e.cnpj) && digitos.includes(txt(e.cnpj).slice(0, 8))) || normNome(nota).includes(normNome(T.marca) || "\u0000"));
  if (daEmpresa && !ufs.includes(txt(obra.uf).toUpperCase())) f(`nota de remessa em nome da Real só vale para obra em ${ufs.join(" ou ")}: troque o destinatário no cadastro`, "cliente");
  const [visita] = await tx`select quando, usuario from estoque.projeto_atividades where projeto_id = ${a.projeto_id} and tipo = 'visita' order by quando desc, id desc limit 1`;
  const cno = obra.cno === "sim" ? "Código 07.02 (obra com CNO)" : obra.cno === "nao" ? "Código 11.04 (obra sem CNO)" : "A confirmar: não se sabe se a obra tem CNO";
  // Quem fornece: resposta do preço ou das condições, grua a grua
  const forn = await tx`select id, ordem, rotulo, origem, chave from estoque.as_fornecimentos where ativo order by ordem`;
  const respostaDe = (l: Record<string, any>, g: typeof gruas[number]) => {
    if (l.origem === "regime") return g.x.servico === false ? "C" : "R";
    if (l.origem === "preco") return g.x.quem?.[l.chave] ?? null;
    const k = linhasFicha.find(z => z.id === l.chave); return k && valeLinha(k, { movel: !!g.r.movel, ancorada: !!g.r.ancorada, servico: g.x.servico !== false }) ? cond[l.chave] ?? null : null;
  };
  const quem = quemFornece(forn as any, gruas.map(g => ({ nome: g.base, x: Object.fromEntries(forn.map(l => [l.id, respostaDe(l, g)])) })));
  // Igual em todas as gruas sai uma vez; senão, uma por grua
  const junta = (de: (g: typeof gruas[number]) => string) => { const ls = gruas.map(g => [g.base, de(g)]); return ls.every(l => l[1] === ls[0][1]) ? ls[0]?.[1] || "" : ls.map(l => `${l[0]}: ${l[1] || "–"}`).join(". "); };
  const meses = (g: typeof gruas[number]) => Number(v("meses", g.numero)) || Number(g.x.meses) || null;
  const prazo = gruas.map(g => { const m = meses(g), i = v("inicio", g.numero), fim = m ? fimDoPrazo(i, m) : null; return `${g.base}: ${fim ? `${dataBR(i)} a ${dataBR(fim)}` : "[falta: início]"} (${m ?? "?"} meses${v("meses", g.numero) ? ", por aditivo" : ""})`; }).join(". ");
  const capacidade = (g: typeof gruas[number]) => { const p = (g.q?.carga?.pontos || []) as string[][]; if (!p.length) return ""; const max = p[0][1], ate = p.filter(k => k[1] === max).at(-1)!, fim = p.at(-1)!; return `${max} kg até ${ate[0]} m; ${fim[1]} kg a ${fim[0]} m`; };
  const pct = (x: unknown) => (Number(x) > 0 ? `${br(x)}%` : "não"), contratado = (x: unknown) => (x ? "Específico da obra (contratado)" : "Não contratado");
  const adicionais = [servico ? `Operadores: periculosidade ${pct(X0.periculosidade)}, insalubridade ${pct(X0.insalubridade)}` : "", X0.tem_equipe ? `Equipe de montagem: periculosidade ${pct(X0.periculosidade_mont)}, insalubridade ${pct(X0.insalubridade_mont)}` : ""].filter(Boolean).join(". ");
  const quemT = (k: string) => junta(g => (g.x.quem?.[k] === "R" ? "Real Guindastes" : g.x.quem?.[k] === "C" ? "Contratante" : "Não se aplica"));
  const motivos = await motivosAs(tx, a.id), projetos = [...new Set(gruas.map(g => g.projeto).filter(Boolean))], ant = txt(X0.antecedencia), mud = txt(cond.mudanca_horario);
  const linha = (rotulo: string, val: string) => (val ? [[rotulo, val]] : []), docs = (n: string, k: string) => [n, exibe(k), v(k + "_txt") || vazio(k + "_txt")], com = (id: string) => [exibe(id), v(id + "_obs")].filter(Boolean).join(": ");
  const S = (n: number, blocos: Record<string, any>[], extra = {}) => ({ n, titulo: T["titulo_" + n] || "", blocos, ...extra });
  const secoes = [
    S(1, [{ pares: [["Razão social", cli.razao], ["Nome fantasia", cli.fantasia, "CNPJ", fmtCnpj(cli.cnpj) || "[falta]"], ["Inscrição estadual", txt(cli.ie), "Inscrição municipal", txt(cli.im)], ["Endereço", lugar(cli)],
      ["Proposta comercial", `${a.prop_numero}, aceita em ${dataBR(dia(a.aceite_em))} por ${txt(a.aceite_por)}`], ["Contrato assinado", v("contrato_em") ? `Sim, em ${data("contrato_em")}` : "Não", "Número do contrato", exibe("contrato_num")],
      ["Prazo do contrato", prazo], ["Reajuste", txt(cond.reajuste), "Atestado de capacidade", T.atestado], ["Gestor do contrato", ct("c_contrato")], ...linha("Observação", v("obs_contrato"))] }]),
    S(2, [{ pares: [["Obra", txt(obra.nome)], ["CNPJ", fmtCnpj(obra.cnpj) || fmtCnpj(cli.cnpj), "Inscrição estadual", txt(obra.inscricao_estadual)], ["Endereço", lugar(daObra)],
      ["CNO da obra", txt(obra.cno_numero) || (obra.cno === "nao" ? "Obra sem CNO" : ""), "Destinatário da remessa", nota || "Contratante"], ["Responsável na obra", ct("c_obra")], ...linha("Observação", v("obs_obra"))] },
      { texto: T.nota_remessa }, { sub: T.sub_terceira, pares: terceira ? [["Empresa", terceira], ["Atuação", exibe("terceira_atuacao")]] : [["Atuação", "Não se aplica"]] }]),
    S(3, gruas.map(g => ({ grua: { nome: `3.${g.numero}. ${g.nome}`, desenho: g.q?.desenho || null, carga: g.q?.carga?.pontos || [], ficha: [
      ["Quantidade e TAG", `1 grua, ${g.gt ? `${g.gt}${!g.delegada && txt(g.cfg.gt_motivo) ? ` (escolha da Engenharia: ${txt(g.cfg.gt_motivo)})` : ""}` : "TAG a definir pela operação"}`], ["Marca e modelo", `Liebherr ${g.modelo}`],
      ...linha("Capacidade nominal", capacidade(g)), ...((g.q?.ficha || []) as string[][]).map(l => [l[0], l[1].replace(/[¹²*]+$/, "")]), ["Equipe de operação", g.x.servico === false ? "Sem operador (Rental)" : `${br(g.x.operadores ?? 0)} ${Number(g.x.operadores) === 1 ? "operador" : "operadores"}`]] } })), { nova_pagina: true }),
    S(4, [{ pares: [["Serviços contratados", servico ? T.servico_operado : T.servico_rental], ["Contrato SIG", exibe("contrato_sig"), "CNPJ", fmtCnpj(cli.cnpj)],
      ["Transporte da grua", junta(g => (g.x.quem?.quem_transporte === "R" ? `Real Guindastes${g.x.viagens ? `, ${br(g.x.viagens)} viagens, ida e volta` : ""}` : "Contratante"))], ["Antecedência", /^\d+$/.test(ant) ? `${ant} dias para mobilizar e montar` : ant],
      ...(servico ? [["Reserva de operador", X0.reserva == null ? "" : `${br(X0.reserva)} no contrato todo`, "Sinaleiros", X0.quem?.quem_sinaleiro === "R" ? br(X0.sinaleiros ?? 0) : "Contratante"]] : [])] },
      { larguras: ["*", 66, 66, 48, 66, 74, 40], tabela: [["Grua", "Mobilização", "Montagem", "Dias úteis", "Início", "Na proposta", "Meses"], ...gruas.map(g => [g.nome, data("mobilizacao", g.numero), data("montagem", g.numero), g.x.diarias_montagem == null ? "" : br(g.x.diarias_montagem), data("inicio", g.numero), txt(g.x.inicio), String(meses(g) ?? "")])] },
      ...(gruas.some(g => v("mob_prazo", g.numero) || v("obs_montagem", g.numero)) ? [{ pares: gruas.flatMap(g => [...linha(`${g.base}, prazo da mobilização`, v("mob_prazo", g.numero)), ...linha(`${g.base}, observação`, v("obs_montagem", g.numero))]) }] : [])], { nova_pagina: true }),
    S(5, [{ pares: [["Jornada", junta(g => txt(g.x.jornada))], ["Horários e escala", txt(X0.horarios)], ["Mudança de horário", mud ? `Avisar com ${mud}${/^\d/.test(mud) ? " de antecedência" : ""}` : ""]] }]),
    S(6, [{ pares: [["Configuração", rev.confirmado_em ? `Confirmada pela Engenharia (${rev.confirmado_por}) em ${diaBR(rev.confirmado_em)}, revisão R${rev.numero}` : ""], ["Visita técnica", visita ? `Feita em ${dataBR(dia(visita.quando))} por ${visita.usuario}` : "Sem visita registrada no quadro", "Número do relatório", v("relatorio")],
      ["Projeto", projetos.join("; ")], ["Material de içamento", v("material")], ["Observações", v("obs_tecnica")]] }]),
    S(7, [{ quem }, { pares: [["Observações", v("obs_fornecimentos")]] }], { nova_pagina: true }),
    S(9, [{ sub: T.sub_91, pares: [["Responsável", ct("c_rh")], ["Adicionais na folha", adicionais]] }, { sub: T.sub_92, pares: [["Responsável", ct("c_documentos")]] },
      { larguras: ["*", 92, 250], tabela: [["Documentos", "Enviar", "O que enviar"], docs(T.doc_mensais, "doc_mensais"), docs(T.doc_equipe, "doc_equipe"), docs(T.doc_equipamento, "doc_equipamento")] },
      { pares: [["Compartilha equipe", com("compartilha_mo"), "Compartilha equipamento", com("compartilha_eq")], ["Treinamento do cliente", txt(cond.treinamento) || "Não informado", "Vistoria", com("vistoria")], ["PGR e PCMSO", contratado(X0.pgr), "LTCAT", contratado(X0.ltcat)], ...linha("Observação", v("doc_obs"))] },
      { sub: T.sub_93, pares: [["Mecânico fixo", txt(cond.residente), "Prazo de reparo", txt(cond.sla)], ["Criticidade", exibe("criticidade"), "Perfil da atividade", exibe("perfil")], ["Peças sobressalentes", txt(cond.sobressalentes)]] },
      { sub: T.sub_94, pares: [["Responsável", ct("c_medicao")], ["Transporte da grua", quemT("quem_transporte"), "Guindaste auxiliar", quemT("quem_guindaste_mont")], ["Locação começa em", txt(cond.cobranca_loc_ini), "Locação termina em", txt(cond.cobranca_loc_fim)],
        ...(servico ? [["Operação começa em", txt(cond.cobranca_op_ini), "Operação termina em", txt(cond.cobranca_op_fim)]] : [])] },
      { sub: T.sub_95, pares: [["Responsável", ct("c_faturamento")], ["Impostos no preço", X0.impostos === "CLIENTE" ? "Por conta do cliente" : "Inclusos", "ISS da obra", servico ? `${cno}, ${cidadeUf(obra)}` : "Rental: sem ISS"], ["REIDI", txt(cond.reidi)]] },
      { sub: T.sub_96, pares: [["Aceite do cliente", txt(a.aceite_doc)], ["Documentos de base", txt(cond.base_docs)], ["Dados da nota fiscal", terceira && v("terceira_atuacao") === "Faturamento direto" ? terceira : [cli.razao, fmtCnpj(cli.cnpj), lugar(cli)].filter(Boolean).join(", ")], ["Pedido de compra", v("pedido"), "CNO da obra", txt(obra.cno_numero)]] }], { nova_pagina: true }),
    S(10, [{ larguras: [42, 62, 90, "*"], tabela: [["Revisão", "Data", "Por", "O que mudou"], ...emitidas.map(e => [dois(e.rev_doc), diaBR(e.emitido_em), e.emitido_por, e.rev_doc ? (e.mudancas as Record<string, string>[]).map(textoMudanca).join("; ") : "Emissão"]), [dois(emitidas.length), dataBR(hojeBR()), usuario, emitidas.length ? "" : "Emissão"]] }], { historico: true }),
  ];
  const doc: Record<string, any> = { formato: 1, form: T.form, titulo: T.titulo, uso: T.uso, autor: T.autor, rodape: T.rodape, titulo_bloqueio: T.titulo_bloqueio, numero: v("numero") || "[falta: número]", rev: revAs(emitidas.length),
    obra: [cli.fantasia, obra.pai_id == null ? "" : txt(obra.nome), cidadeUf(obra)].filter(Boolean).join(" · "), cab: [["Gestor", exibe("gestor")], ["Centro de custo", exibe("centro_custo")], ["Unidade", exibe("unidade")], ["Situação", situacaoAs(false, emitidas.length + 1)], ["Emissão", dataBR(hojeBR())]],
    bloqueio: motivos.length ? [motivos.join("; ").replace(/^./, k => k.toUpperCase()) + ".", T.bloqueio] : [], liberacao: a.liberado_em ? `Mobilização liberada por ${a.liberado_por} em ${diaBR(a.liberado_em)}: ${a.liberado_motivo}` : "",
    capa: [["Empresa que fatura", empresa ? `${empresa.nome}, ${cidadeUf(empresa)}, ${fmtCnpj(empresa.cnpj)}` : "[falta]"], ["Pagamento", exibe("pagamento") + (v("recebido_em") ? `, recebido em ${data("recebido_em")}` : ""), "Prazo na proposta", txt(cond.pagamento)]], secoes, imagens: {} };
  const dados = { obra_id: Number(a.obra_id), cliente_id: Number(obra.pai_id ?? obra.id), cliente: txt(obra.c_nome || obra.nome), obra: txt(obra.nome), endereco: txt(obra.endereco_envio), cidade: txt(obra.cidade), uf: txt(obra.uf),
    gruas: gruas.map(g => ({ numero: g.numero, nome: g.nome, modelo: g.modelo, lanca_m: g.r.lanca_m ?? null, base: txt(g.cfg.base), base_rotulo: txt(g.r.base_rotulo), telescopada: !!g.r.telescopagem, gt: g.gt || null, delegada: g.delegada, mobilizacao: v("mobilizacao", g.numero) || null })) };
  const gts: Record<number, any[]> = {}; for (const g of gruas.filter(k => k.delegada)) gts[g.numero] = await gtsDoModelo(tx, g.modelo) as any[];
  return { itens, falta, avisos, doc, dados, emitidas, motivos, contatos, empresas, cliente: cli.fantasia, obra: obra.pai_id == null ? "" : txt(obra.nome), numero: v("numero"), gts };
}
// O que a aba mostra; o documento com as imagens só sai na prévia e na emissão
async function telaAs(tx: Tx, c: Ctx, projetoId: number) {
  const a = await asDoProjeto(tx, projetoId), r = await montarAs(tx, a, c.usuario), [ult] = await tx`select documento from estoque.as_emitidas where as_id = ${a.id} order by rev_doc desc limit 1`;
  const mudancas = ult ? diferencas(ult.documento, r.doc) : [], n = r.emitidas.length, viva = !a.cancelada_em && a.etapa !== "perdido";
  const emitidas = await tx`select id, numero, rev_doc, arquivo, mudancas, pdf_sha256 is not null tem_pdf, emitido_por, emitido_em from estoque.as_emitidas where as_id = ${a.id} order by rev_doc desc`;
  return { etapa: a.etapa, proposta: a.prop_numero, aceite: { em: dia(a.aceite_em), por: a.aceite_por, doc: a.aceite_doc }, itens: r.itens, falta: r.falta, avisos: r.avisos, contatos: r.contatos.map(k => ({ id: k.id, rotulo: [k.nome, k.cargo, k.da_obra ? "obra" : null].filter(Boolean).join(", ") })),
    empresas: r.empresas.map(e => ({ id: e.id, rotulo: `${e.nome}, ${txt(e.cidade)} - ${txt(e.uf)}` })), gts: r.gts, adefinir: ADEFINIR, quem: r.doc.secoes.find((s: Record<string, any>) => s.n === 7).blocos[0].quem, motivos: r.motivos,
    liberacao: a.liberado_em ? { por: a.liberado_por, em: a.liberado_em, motivo: a.liberado_motivo } : null, cancelada: a.cancelada_em ? { por: a.cancelada_por, em: a.cancelada_em, motivo: a.cancelada_motivo } : null, situacao: situacaoAs(a.cancelada_em, n), mudancas,
    emitidas: emitidas.map(e => ({ ...e, id: Number(e.id) })), podeEditar: viva && pode(c, "comercial"), admin: ehAdmin(c.papeis),
    emitir: a.cancelada_em ? "A AS está cancelada." : a.etapa === "perdido" ? "A proposta foi perdida." : !n && a.etapa !== "preparar_as" ? `A proposta está em ${rotuloEtapa(a.etapa)}: a AS sai em Preparar AS.` : r.falta.length ? "Falta responder o que está na lista." : n && !mudancas.length ? "Nada mudou desde a última emissão." : "" };
}
// Mudou o bloqueio de uma AS já emitida: a Logística fica sabendo na hora
async function avisarBloqueio(tx: Tx, c: Ctx, a: Record<string, any>, antes: string[]) {
  const depois = await motivosAs(tx, a.id); if (!antes.length === !depois.length) return;
  const [e] = await tx`select numero, dados from estoque.as_emitidas where as_id = ${a.id} order by rev_doc desc limit 1`; if (!e) return;
  await notificar(tx, c, "logistica", "as_mobilizacao", `Mobilização ${depois.length ? "bloqueada" : "liberada"}: AS ${e.numero}`, `${(e.dados as Record<string, string>).obra} · ${depois.length ? depois.join("; ") : "as carretas podem ser confirmadas"}`, Number(a.projeto_id));
}

async function revisaoEditavel(tx: Tx, revisaoId: number) {
  const [r] = await tx`select r.*, p.status projeto_status, p.etapa from estoque.projeto_revisoes r join estoque.projetos p on p.id = r.projeto_id
                       where r.id = ${revisaoId} for update`;
  if (!r) throw new Recusa("revisão não existe");
  if (r.status !== "rascunho") throw new Recusa(`revisão R${r.numero} já confirmada: crie uma nova revisão`);
  if (ENCERRADAS.includes(String(r.etapa))) throw new Recusa(`proposta em ${rotuloEtapa(r.etapa)}: não se edita`);
  if (r.projeto_status === "solicitado") await tx`update estoque.projetos set status = 'em_engenharia', atualizado_em = now() where id = ${r.projeto_id}`;
  return r;
}
// Copia uma revisão (cenários e máquinas) como rascunho novo; sem origem nasce com o Cenário 1 vazio
async function criarRevisao(tx: Tx, c: Ctx, projetoId: number, numero: number, obs: string, origemRev: number | null, fichaDe: number | null = origemRev) {
  const [rev] = await tx`insert into estoque.projeto_revisoes (projeto_id, numero, obs, criado_por, copiada_de)
                         values (${projetoId}, ${numero}, ${obs || null}, ${c.usuario}, ${origemRev}) returning *`;
  if (fichaDe != null) {   // as condições são da proposta, não da máquina: seguem mesmo na revisão em branco
    await tx`insert into estoque.projeto_ficha (revisao_id, linha_id, resposta, origem, atualizado_por)
             select ${rev.id}, linha_id, resposta, origem, ${c.usuario} from estoque.projeto_ficha where revisao_id = ${fichaDe}`;
  }
  if (origemRev == null) {
    await tx`insert into estoque.projeto_cenarios (revisao_id, numero, nome) values (${rev.id}, 1, 'Cenário 1')`;
    return rev;
  }
  for (const x of await tx`select * from estoque.projeto_cenarios where revisao_id = ${origemRev} order by numero`) {
    const [n] = await tx`insert into estoque.projeto_cenarios (revisao_id, numero, nome, obs, nota_interna, nota_cliente)
                         values (${rev.id}, ${x.numero}, ${x.nome}, ${x.obs}, ${x.nota_interna}, ${x.nota_cliente}) returning id`;
    await tx`insert into estoque.projeto_maquinas (cenario_id, numero, nome, config, resumo, pecas, projeto_ref, nota_interna, nota_cliente, atualizado_por)
             select ${n.id}, numero, nome, config, resumo, pecas, projeto_ref, nota_interna, nota_cliente, ${c.usuario} from estoque.projeto_maquinas where cenario_id = ${x.id}`;
  }
  return rev;
}
const ultimaRevisao = async (tx: Tx, projetoId: number) =>
  (await tx`select * from estoque.projeto_revisoes where projeto_id = ${projetoId} order by numero desc limit 1`)[0] || null;
// Condições: perguntas que valem para as gruas da revisão, com a resposta gravada ou o padrão
async function fichaDaRevisao(tx: Tx, rev: Record<string, unknown> | null) {
  if (!rev) return null;
  const linhas = await tx`select * from estoque.ficha_linhas where ativo order by ordem`;
  const resp = Object.fromEntries((await tx`select linha_id, resposta, origem from estoque.projeto_ficha where revisao_id = ${rev.id as number}`).map(r => [r.linha_id, r]));
  const maqs = await tx`select m.resumo from estoque.projeto_maquinas m join estoque.projeto_cenarios s on s.id = m.cenario_id where s.revisao_id = ${rev.id as number}`;
  const alguma = (k: string) => (maqs.length ? maqs.some(m => !!(m.resumo as Record<string, unknown>)?.[k]) : null);
  // Com ou sem operador se escolhe no preço; sem preço ainda (ou sem o módulo), não se sabe: pergunta
  const [{ f }] = await tx`select to_regprocedure('preco.servico_da_revisao(bigint)') is not null f`;
  const servico = f ? (await tx`select preco.servico_da_revisao(${rev.id as number}) s`)[0].s : null;
  return { linhas, ...montarFicha(linhas, resp, { movel: alguma("movel"), ancorada: alguma("ancorada"), servico }) };
}
const nomeObra = (o: Record<string, unknown> | null) => `${o?.nome || "obra"}${o?.cliente ? " · " + o.cliente : ""}`;
// Confirma a revisão: toda máquina válida; avisa o Comercial e leva a proposta à Elaboração
async function confirmarRevisao(tx: Tx, c: Ctx, revisaoId: number, semProjetoOk: boolean, semMudanca = false) {
  const rev = await revisaoEditavel(tx, revisaoId);
  if (rev.projeto_status === "pendencia") throw new Recusa("há pendência do Comercial em aberto: resolva antes de confirmar");
  const maqs = await tx`select m.id, m.config, m.numero, m.nome, m.resumo, m.projeto_ref, s.numero cenario, s.nome cenario_nome
                        from estoque.projeto_maquinas m join estoque.projeto_cenarios s on s.id = m.cenario_id
                        where s.revisao_id = ${rev.id} order by s.numero, m.numero`;
  if (!maqs.length) throw new Recusa("a revisão não tem máquina");
  const nomeM = (m: Record<string, unknown>) => `${m.cenario_nome || "Cenário " + m.cenario} · ${m.nome || "Grua " + m.numero}`;
  // Pendente ao salvar: recalcula (o cadastro pode ter sido completado depois) e, se continuar, diz o que falta em cada uma
  const invalidas: string[] = [];
  const conferida = (r: Record<string, unknown> | null) => !!r?.valida && !!r.gt_obra && (!r.movel || !!r.trilho_m);
  for (const m of maqs.filter(x => !conferida(x.resumo as Record<string, unknown>))) {
    const r = await calcular(tx, m.config as Record<string, unknown>);
    if (r.resumo.valida) {
      await tx`update estoque.projeto_maquinas set resumo = ${tx.json(r.resumo as postgres.JSONValue)}, pecas = ${tx.json(r.pecas as postgres.JSONValue)} where id = ${m.id}`;
    } else invalidas.push(`${nomeM(m)}: ${r.resumo.pendencias_lista.join("; ")}`);
  }
  if (invalidas.length) throw new Recusa(`máquina com pendência → ${invalidas.join(" | ")}`, { invalidas });
  const semRef = maqs.filter(m => !txt(m.projeto_ref));
  if (semRef.length && !semProjetoOk) {
    throw new Recusa(`sem projeto de engenharia: ${semRef.map(nomeM).join(", ")}`, { semProjeto: semRef.map(nomeM) });
  }
  await tx`update estoque.projeto_revisoes set status = 'confirmada', confirmado_por = ${c.usuario}, confirmado_em = now() where id = ${rev.id}`;
  await tx`update estoque.projetos set status = 'configurado', etapa = 'elaboracao', so_comercial = false, etapa_em = now(), atualizado_em = now() where id = ${rev.projeto_id}`;
  const [pr] = await tx`select obra_id from estoque.projetos where id = ${rev.projeto_id}`;
  const obra = await obraEcliente(tx, Number(pr.obra_id));
  await log(tx, c, Number(rev.projeto_id), "revisao_confirmada", { ...(semMudanca ? { obs: "sem mudança técnica" } : {}), numero: rev.numero, maquinas: maqs.length, sem_projeto: semRef.length });
  await notificar(tx, c, "comercial", "configurado", `${semMudanca ? "Sem mudança técnica" : "Configuração pronta"}: ${obra?.nome || "obra"}${obra?.cliente ? " · " + obra.cliente : ""}`,
                  `Revisão R${rev.numero} com ${maqs.length} máquina(s), confirmada por ${c.usuario}`, Number(rev.projeto_id));
  return { confirmada: true };
}
// "Sem mudança técnica": só confirma se as máquinas do rascunho forem iguais às da revisão de onde foi copiado
async function confirmarSemMudanca(tx: Tx, c: Ctx, projetoId: number) {
  const rev = await ultimaRevisao(tx, projetoId);
  if (!rev || rev.status !== "rascunho" || rev.copiada_de == null) throw new Recusa("não há revisão copiada em rascunho: confirme pelo projeto");
  const maqs = (id: unknown) => tx`select s.numero cenario, m.numero, md5(m.config::text) config from estoque.projeto_maquinas m
    join estoque.projeto_cenarios s on s.id = m.cenario_id where s.revisao_id = ${id as string} order by 1, 2`;
  const assina = (l: Record<string, unknown>[]) => l.map(x => `${x.cenario}/${x.numero}/${x.config}`).join("|");
  if (assina(await maqs(rev.id)) !== assina(await maqs(rev.copiada_de))) {
    throw new Recusa(`alguma máquina da R${rev.numero} foi alterada: confira e confirme a revisão pelo projeto`);
  }
  await confirmarRevisao(tx, c, Number(rev.id), true, true);   // o projeto de engenharia que faltar já foi aceito na revisão de origem
}
async function revisaoDoCenario(tx: Tx, cenarioId: number) {
  const [c] = await tx`select revisao_id from estoque.projeto_cenarios where id = ${cenarioId}`;
  if (!c) throw new Recusa("cenário não existe");
  return revisaoEditavel(tx, Number(c.revisao_id));
}

const MODOS: Record<string, Modo> = {
  // Proposta nova de uma obra (uma em andamento por obra; em paralelo só pelo fork). pedir = false: fica em Dados iniciais.
  async pedido_criar(tx, p, c) {
    exigir(c, "comercial");
    const obra = await obraEcliente(tx, int(p.obra_id));
    if (!obra) throw new Recusa("obra não existe");
    if (obra.tipo !== "obra") throw new Recusa("escolha uma obra (cadastro de cliente do tipo obra)");
    await tx`select id from estoque.clientes where id = ${obra.id} for update`;
    const [aberto] = await tx`select id from estoque.projetos where obra_id = ${obra.id} and etapa <> all(${ENCERRADAS})`;
    if (aberto) throw new Recusa(`esta obra já tem uma proposta em andamento (projeto ${aberto.id})`, { projeto_id: Number(aberto.id) });
    const pedir = p.pedir !== false, obs = txt(p.obs) || null;
    const [pr] = await tx`insert into estoque.projetos (obra_id, pedido_obs, criado_por, etapa, status, proposta_numero)
                          values (${obra.id}, ${obs}, ${c.usuario}, ${pedir ? "aguardando_engenharia" : "dados_iniciais"}, ${pedir ? "solicitado" : "dados_iniciais"},
                                  (select coalesce(max(proposta_numero), 0) + 1 from estoque.projetos where obra_id = ${obra.id})) returning *`;
    await log(tx, c, pr.id, pedir ? "pedido" : "dados_iniciais", { obs });
    if (pedir) await notificar(tx, c, "engenharia", "pedido", `Dimensionar: ${nomeObra(obra)}`, obs || `Pedido de ${c.usuario}`, pr.id);
    return { projeto: { ...pr, id: Number(pr.id) } };
  },

  // Kanban: passagem de um cartão (regras em _shared/kanban.mjs). Retornar e fork já criam a revisão técnica copiada da última.
  async cartao_mover(tx, p, c) {
    if (!podeVer(c)) throw new Recusa("sem permissão para projetos", { semPermissao: true });
    const [pr] = await tx`select * from estoque.projetos where id = ${int(p.id)} for update`;
    if (!pr) throw new Recusa("projeto não existe");
    const texto = txt(p.texto), opcoes = (await opcoesProposta(tx, [Number(pr.id)]))[Number(pr.id)] || [];
    const { acao, mudancas, campos, erro, semPermissao } = aplicarAcao({ ...limparProjeto(pr, true), opcoes_proposta: opcoes }, txt(p.acao), texto, c.papeis, p.campos || {}, hojeBR());
    if (!acao || !mudancas) throw new Recusa(erro || "ação inválida", semPermissao ? { semPermissao } : {});
    if (acao.tela === "as") throw new Recusa("a AS é emitida na aba AS da proposta, com tudo preenchido");
    if (acao.id === "perder" && (await tx`select 1 from estoque.autorizacoes a where a.projeto_id = ${pr.id} and a.cancelada_em is null and exists (select 1 from estoque.as_emitidas e where e.as_id = a.id)`).length) {
      throw new Recusa("esta proposta já tem AS emitida: peça ao administrador para cancelar a AS antes");
    }
    if (pr.etapa === "emitir_as" && pr.origem_id == null) {   // volta a andar: só uma em andamento por obra, fora as em paralelo
      const [outra] = await tx`select proposta_numero from estoque.projetos where obra_id = ${pr.obra_id} and id <> ${pr.id} and origem_id is null and etapa <> all(${ENCERRADAS}) limit 1`;
      if (outra) throw new Recusa(`a obra já tem a proposta ${outra.proposta_numero} em andamento: termine aquela antes`);
    }
    if (acao.id === "preparar") { const o = opcoes.find(x => x.id === String(campos!.opcao))!; await abrirAs(tx, c, pr, o.proposta, Number(o.id)); }
    if (acao.id === "aprovacao" || acao.id === "aprovar") {
      const trava = await travaDoPreco(tx, Number(pr.id));
      if (trava) throw new Recusa(`a proposta não segue por causa do preço. ${trava}`);
      const ult = await ultimaRevisao(tx, Number(pr.id)), ficha = await fichaDaRevisao(tx, ult);
      if (ficha?.faltam.length) throw new Recusa(`faltam ${ficha.faltam.length} respostas em Condições: ${ficha.faltam.slice(0, 5).map(x => x.rotulo).join("; ")}${ficha.faltam.length > 5 ? "…" : ""}`);
      // O padrão aceito vira resposta gravada: mudar o padrão depois não muda a proposta
      for (const i of (ficha?.itens || []).filter(x => x.situacao === "padrao")) {
        await tx`insert into estoque.projeto_ficha (revisao_id, linha_id, resposta, origem, atualizado_por) values (${ult!.id}, ${i.id}, ${i.valor}, 'padrao', ${c.usuario}) on conflict do nothing`;
      }
    }
    if (acao.id === "sem_mudanca") { await confirmarSemMudanca(tx, c, Number(pr.id)); return { id: Number(pr.id), novo: null }; }
    const obra = await obraEcliente(tx, Number(pr.obra_id));
    let alvo = Number(pr.id), novo: number | null = null;
    if (acao.id === "retornar" || acao.id === "fork") {
      const ult = await ultimaRevisao(tx, Number(pr.id));
      if (ult && ult.status === "rascunho") throw new Recusa(`a revisão R${ult.numero} ainda está em rascunho na Engenharia`);
      if (!ult && campos?.so_comercial) throw new Recusa("ainda não há revisão da Engenharia para manter: desmarque \"só preço ou texto\"");
      if (acao.id === "fork") {
        await tx`select id from estoque.clientes where id = ${pr.obra_id} for update`;
        const [f] = await tx`insert into estoque.projetos (obra_id, pedido_obs, criado_por, etapa, status, origem_id, nota, contato_id, responsavel, so_comercial, proposta_numero)
                             values (${pr.obra_id}, ${pr.pedido_obs}, ${c.usuario}, 'aguardando_engenharia', 'solicitado', ${pr.id}, ${texto},
                                     ${pr.contato_id}, ${pr.responsavel}, ${!!campos?.so_comercial},
                                     (select max(proposta_numero) + 1 from estoque.projetos where obra_id = ${pr.obra_id})) returning *`;
        novo = alvo = Number(f.id);
        await criarRevisao(tx, c, novo, 1, texto, ult ? Number(ult.id) : null);
        await log(tx, c, novo, "fork_de", { proposta: pr.proposta_numero, revisao: ult?.numero ?? null, obs: texto });
      } else await criarRevisao(tx, c, Number(pr.id), ult ? Number(ult.numero) + 1 : 1, texto, ult ? Number(ult.id) : null);
    }
    const m = { ...mudancas, atualizado_em: new Date(), ...("etapa" in mudancas ? { etapa_em: new Date() } : {}),
                ...(texto && acao.id !== "fork" ? { nota: texto } : {}) } as Record<string, unknown>;
    await tx`update estoque.projetos set ${tx(m, ...Object.keys(m))} where id = ${pr.id}`;
    await log(tx, c, Number(pr.id), acao.id, { de: pr.etapa, para: mudancas.etapa ?? pr.etapa, obs: texto || null, proposta_nova: novo });
    if (acao.avisa) await notificar(tx, c, acao.avisa, acao.id, `${acao.rotulo}: ${nomeObra(obra)}`,
                                    (campos?.so_comercial ? "Só preço ou texto: a máquina não muda. " : "") + (texto || `Por ${c.usuario}`), alvo);
    return { id: alvo, novo };
  },

  async projetos_listar(tx, _p, c) {
    if (!podeVer(c)) throw new Recusa("sem permissão para projetos", { semPermissao: true });
    const comercial = pode(c, "comercial"), hoje = hojeBR(), avisoDias = await avisoValidadeDias(tx);
    await avisosDeData(tx);
    const rows = await tx`select p.id, p.status, p.etapa, p.etapa_em, p.nota, p.motivo_perda, p.proposta_numero, p.pedido_obs, p.criado_por, p.criado_em,
                                 p.atualizado_em, p.obra_id, p.origem_id, g.proposta_numero origem_numero, o.nome obra, c.nome cliente,
                                 p.responsavel, p.proxima_acao, p.proxima_acao_em, p.validade_em, p.valor_total, p.espera_ate, p.espera_motivo, p.concorrente,
                                 p.aceite_em, p.aceite_por, p.so_comercial, o.empreendimento_id, e.nome empreendimento,
                                 r.numero revisoes, r.status revisao_status,
                                 (select count(*)::int from estoque.projeto_maquinas m join estoque.projeto_cenarios s on s.id = m.cenario_id
                                    where s.revisao_id = r.id) maquinas,
                                 (select string_agg(x.n || ' × ' || x.modelo, ', ' order by x.modelo) from (select coalesce(nullif(m.resumo->>'modelo', ''), 'sem modelo') modelo, count(*)::int n
                                    from estoque.projeto_maquinas m where m.cenario_id = (select s.id from estoque.projeto_cenarios s where s.revisao_id = r.id order by s.numero limit 1) group by 1) x) gruas
                          from estoque.projetos p join estoque.clientes o on o.id = p.obra_id left join estoque.clientes c on c.id = o.pai_id
                          left join estoque.empreendimentos e on e.id = o.empreendimento_id
                          left join estoque.projetos g on g.id = p.origem_id
                          left join lateral (select id, numero, status from estoque.projeto_revisoes where projeto_id = p.id order by numero desc limit 1) r on true
                          order by p.etapa_em`;
    // Obras sem proposta em andamento (botão do Comercial)
    const obras = await tx`select o.id, o.nome, c.nome cliente from estoque.clientes o left join estoque.clientes c on c.id = o.pai_id
                           where o.tipo = 'obra' and o.ativo and not exists (select 1 from estoque.projetos p where p.obra_id = o.id
                           and p.etapa <> all(${ENCERRADAS})) order by c.nome, o.nome`;
    // Outros clientes pedindo o mesmo empreendimento, com proposta em andamento
    const irmaos = (r: Record<string, unknown>) => (r.empreendimento_id == null || !comercial ? [] : rows
      .filter(x => x.empreendimento_id === r.empreendimento_id && x.obra_id !== r.obra_id && !ENCERRADAS.includes(x.etapa))
      .map(x => ({ id: Number(x.id), cliente: x.cliente || x.obra, proposta_numero: x.proposta_numero, etapa: rotuloEtapa(x.etapa) })));
    const cartao = (r: Record<string, unknown>) => {
      const x = limparProjeto(r, comercial);
      delete x.empreendimento_id; if (!comercial) delete x.empreendimento;
      return { ...x, irmaos: irmaos(r), emEspera: emEspera({ ...r, espera_ate: dia(r.espera_ate) }, hoje),
               alertas: comercial ? alertasDoCartao(limparProjeto(r, true), hoje, avisoDias) : [] };
    };
    const opcoes = await opcoesProposta(tx, rows.filter(r => r.etapa === "followup").map(r => Number(r.id)));
    return { etapas: ETAPAS, colunasEng: COLUNAS_ENG, hoje, avisoDias, podeConfigurar: ehAdmin(c.papeis),
             projetos: rows.map(r => ({ ...cartao(r), id: Number(r.id), obra_id: Number(r.obra_id), origem_id: r.origem_id == null ? null : Number(r.origem_id),
                                        revisoes: r.revisoes == null ? 0 : Number(r.revisoes), colunaEng: colunaEngenharia(r), acoes: acoesDoCartao({ ...r, opcoes_proposta: opcoes[Number(r.id)] }, c.papeis) })),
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
    const hist = await tx`select usuario, acao, detalhe, em from estoque.projeto_log where projeto_id = ${pr.id}
                            and (${pode(c, "comercial")} or acao not in ('acompanhamento', 'acao_concluida')) order by em desc limit 50`;
    const comercial = pode(c, "comercial");
    const crm = comercial ? await dadosCrm(tx, pr, obra) : null;
    const ficha = comercial ? await fichaDaRevisao(tx, revs[revs.length - 1] || null) : null, opcoes_proposta = (await opcoesProposta(tx, [Number(pr.id)]))[Number(pr.id)];
    const [as] = comercial ? await tx`select a.cancelada_em, (select count(*)::int from estoque.as_emitidas e where e.as_id = a.id) emitidas from estoque.autorizacoes a where a.projeto_id = ${pr.id}` : [];
    return {
      as: as ? { situacao: situacaoAs(as.cancelada_em, as.emitidas) } : null,
      crm, hoje: hojeBR(), condicoes: ficha && { faltam: ficha.faltam, fora: ficha.fora },
      projeto: { ...limparProjeto(pr, comercial), id: Number(pr.id), obra_id: Number(pr.obra_id) }, obra,
      revisoes: revs.map(r => ({ ...r, id: Number(r.id),
        cenarios: cens.filter(x => Number(x.revisao_id) === Number(r.id)).map(x => ({ ...x, id: Number(x.id),
          maquinas: maqs.filter(m => Number(m.cenario_id) === Number(x.id)).map(m => ({ ...m, id: Number(m.id) })) })) })),
      historico: hist, podeAnotar: podeVer(c) && !ENCERRADAS.includes(pr.etapa), podeEditar: pode(c, "engenharia"), etapas: ETAPAS, acoes: acoesDoCartao({ ...pr, opcoes_proposta }, c.papeis),
      podeRevisar: pode(c, "engenharia") && ["aguardando_engenharia", "elaboracao"].includes(pr.etapa),
    };
  },

  // Condições da proposta: perguntas do escopo que não mexem no preço. Só o Comercial (são termos comerciais).
  async ficha_abrir(tx, p, c) {
    exigir(c, "comercial");
    const [rev] = await tx`select r.*, p.etapa, p.obra_id from estoque.projeto_revisoes r join estoque.projetos p on p.id = r.projeto_id
      where ${p.revisao_id != null ? tx`r.id = ${int(p.revisao_id)}` : tx`p.id = ${int(p.projeto_id)}`} order by r.numero desc limit 1`;
    if (!rev) throw new Recusa("revisão não existe");
    const f = (await fichaDaRevisao(tx, rev))!, ult = await ultimaRevisao(tx, Number(rev.projeto_id));
    // Última proposta do mesmo cliente com respostas: serve de ponto de partida
    const [ant] = await tx`select r.id, r.numero, p.proposta_numero, o.nome obra from estoque.projetos p join estoque.clientes o on o.id = p.obra_id
        join lateral (select * from estoque.projeto_revisoes x where x.projeto_id = p.id order by x.numero desc limit 1) r on true
      where p.id <> ${rev.projeto_id} and coalesce(o.pai_id, o.id) = (select coalesce(pai_id, id) from estoque.clientes where id = ${rev.obra_id})
        and exists (select 1 from estoque.projeto_ficha f where f.revisao_id = r.id) order by p.id desc limit 1`;
    const respAnt = ant ? Object.fromEntries((await tx`select linha_id, resposta from estoque.projeto_ficha where revisao_id = ${ant.id}`).map(r => [r.linha_id, r.resposta])) : null;
    return { itens: f.itens, faltam: f.faltam, fora: f.fora, revisao: Number(rev.numero), podeEditar: EDITAVEL.includes(String(rev.etapa)) && Number(ult!.id) === Number(rev.id),
             anterior: ant ? { titulo: `${ant.obra}, proposta ${ant.proposta_numero}`, respostas: respAnt } : null };
  },
  async ficha_salvar(tx, p, c) {
    exigir(c, "comercial");
    const [rev] = await tx`select r.*, p.etapa from estoque.projeto_revisoes r join estoque.projetos p on p.id = r.projeto_id where r.id = ${int(p.revisao_id)} for update of p`;
    if (!rev) throw new Recusa("revisão não existe");
    if (!EDITAVEL.includes(String(rev.etapa))) throw new Recusa(`a proposta está em ${rotuloEtapa(String(rev.etapa))}: as condições só mudam se ela for devolvida`);
    if (Number((await ultimaRevisao(tx, Number(rev.projeto_id)))!.id) !== Number(rev.id)) throw new Recusa("só a última revisão pode mudar");
    const pedido = (p.respostas && typeof p.respostas === "object" ? p.respostas : {}) as Record<string, unknown>, ids = Object.keys(pedido);
    if (!ids.length) throw new Recusa("nada para salvar");
    const linhas = await tx`select * from estoque.ficha_linhas where ativo and id = any(${ids})`, origem = p.origem === "anterior" ? "anterior" : "digitada";
    for (const id of ids) {
      const l = linhas.find(x => x.id === id);
      if (!l) { if (origem === "anterior") continue; throw new Recusa("pergunta não existe mais: recarregue a tela"); }
      const { valor, erro } = lerResposta(l, pedido[id]);
      if (erro) { if (origem === "anterior") continue; throw new Recusa(erro); }
      if (valor == null) await tx`delete from estoque.projeto_ficha where revisao_id = ${rev.id} and linha_id = ${id}`;
      else await tx`insert into estoque.projeto_ficha (revisao_id, linha_id, resposta, origem, atualizado_por) values (${rev.id}, ${id}, ${valor}, ${origem}, ${c.usuario})
                    on conflict (revisao_id, linha_id) do update set resposta = excluded.resposta, origem = excluded.origem, atualizado_por = excluded.atualizado_por, atualizado_em = now()`;
    }
    const f = (await fichaDaRevisao(tx, rev))!;
    return { itens: f.itens, faltam: f.faltam, fora: f.fora };
  },

  // Proposta em PDF: prévia (rascunho) com o que falta, as opções da tela e as já emitidas
  async proposta_previa(tx, p, c) {
    await exigirPreco(tx, c);
    const rev = await propostaDaRevisao(tx, int(p.revisao_id)), cenarios = await tx`select s.id, s.numero, s.nome, s.na_proposta, (select count(*)::int from estoque.projeto_maquinas m where m.cenario_id = s.id) gruas from estoque.projeto_cenarios s where s.revisao_id = ${rev.id} order by s.numero`;
    const emitidas = await tx`select id, numero, rev_doc, arquivo, revisao_id, pdf_sha256 is not null tem_pdf, emitido_por, emitido_em from estoque.propostas_emitidas where projeto_id = ${rev.projeto_id} order by rev_doc desc`, assinantes = await tx`select id, nome, telefone, email from estoque.assinantes where ativo order by nome`;
    const ult = await ultimaRevisao(tx, Number(rev.projeto_id)), escolhidos = cenarios.filter(s => s.na_proposta && s.gruas > 0).map(s => Number(s.id)), assina = assinantes.find(a => Number(a.id) === Number(p.assinante_id)) || null;
    const numero = rev.gt_seq ? numeroGt(rev.gt_seq, rev.gt_ano, emitidas.length) : "GT (número na emissão)";
    const { doc, falta, arquivo } = await montarProposta(tx, rev, rev, escolhidos, numero, assina), ja = emitidas.find(e => Number(e.revisao_id) === Number(rev.id));
    const [num] = ehAdmin(c.papeis) ? await tx`select ultimo from estoque.numeracao where tipo = 'proposta' and ano = ${Number(hojeBR().slice(0, 4))}` : [];
    return { doc: { ...doc, marca_dagua: "RASCUNHO" }, falta, arquivo: "RASCUNHO " + arquivo, cenarios: cenarios.map(s => ({ ...s, id: Number(s.id) })), assinantes: assinantes.map(a => ({ ...a, id: Number(a.id) })), energia: await tx`select m.nome modelo, e.kva, e.kva_trilho, e.fonte from estoque.modelos m left join estoque.energia_grua e on e.modelo = m.nome where m.ativo order by m.nome`, emitidas: emitidas.map(e => ({ ...e, id: Number(e.id), revisao_id: Number(e.revisao_id) })),
      numeracao: ehAdmin(c.papeis) ? { ano: Number(hojeBR().slice(0, 4)), ultimo: num?.ultimo ?? 0 } : null, emitir: ja ? `Esta revisão já saiu como ${ja.numero}: para mudar, peça uma revisão nova.` : Number(ult?.id) !== Number(rev.id) ? "Há uma revisão mais nova." : !EMITE.includes(String(rev.etapa)) ? "O PDF oficial sai depois da aprovação." : falta.length ? "Complete o que falta para emitir." : "" };
  },
  async proposta_emitir(tx, p, c) {
    await exigirPreco(tx, c);
    const [trava] = await tx`select id from estoque.projetos where id = (select projeto_id from estoque.projeto_revisoes where id = ${int(p.revisao_id)}) for update`; if (!trava) throw new Recusa("revisão não existe");
    const rev = await propostaDaRevisao(tx, int(p.revisao_id)), ult = await ultimaRevisao(tx, Number(rev.projeto_id));
    if (!EMITE.includes(String(rev.etapa))) throw new Recusa(`a proposta está em ${rotuloEtapa(String(rev.etapa))}: o PDF oficial só sai depois da aprovação`);
    if (Number(ult!.id) !== Number(rev.id) || rev.status !== "confirmada") throw new Recusa("só a última revisão, confirmada, vira proposta oficial");
    const [ja] = await tx`select numero from estoque.propostas_emitidas where revisao_id = ${rev.id}`; if (ja) throw new Recusa(`esta revisão já saiu como ${ja.numero}: para mudar, peça uma revisão nova`);
    const cens = (await tx`select s.id from estoque.projeto_cenarios s where s.revisao_id = ${rev.id} and s.na_proposta and exists (select 1 from estoque.projeto_maquinas m where m.cenario_id = s.id) order by s.numero`).map(s => Number(s.id));
    const [assina] = await tx`select id, nome, telefone, email from estoque.assinantes where ativo and id = ${Number(p.assinante_id) || 0}`;
    const previa = await montarProposta(tx, rev, rev, cens, "GT", assina || null); if (previa.falta.length) throw new Recusa(`falta para emitir: ${previa.falta.slice(0, 5).map(k => k.t).join("; ")}${previa.falta.length > 5 ? "…" : ""}`, { falta: previa.falta });
    let seq = Number(rev.gt_seq) || 0, ano = Number(rev.gt_ano) || Number(hojeBR().slice(0, 4));   // o número nasce na primeira emissão e acompanha a proposta; se algo falhar, a transação devolve
    if (!seq) { seq = Number((await tx`select estoque.proximo_numero('proposta', ${ano}) n`)[0].n); await tx`update estoque.projetos set gt_seq = ${seq}, gt_ano = ${ano} where id = ${rev.projeto_id}`; }
    const n = Number((await tx`select count(*)::int n from estoque.propostas_emitidas where projeto_id = ${rev.projeto_id}`)[0].n), numero = numeroGt(seq, ano, n), { doc, arquivo } = await montarProposta(tx, rev, rev, cens, numero, assina), caminho = `${ano}/${numero.replace(/\s+/g, "_")}.pdf`;
    const [e] = await tx`insert into estoque.propostas_emitidas (projeto_id, revisao_id, numero, rev_doc, documento, documento_hash, arquivo, caminho, emitido_por) select ${rev.projeto_id}, ${rev.id}, ${numero}, ${n}, d, encode(sha256(convert_to(d::text, 'UTF8')), 'hex'), ${arquivo}, ${caminho}, ${c.usuario} from (select ${tx.json(doc as unknown as postgres.JSONValue)}::jsonb d) x returning id, documento`;
    await log(tx, c, Number(rev.projeto_id), "proposta_emitida", { numero, revisao: rev.numero });
    return { id: Number(e.id), numero, arquivo, doc: e.documento, url: await subirPdf(caminho) };
  },
  // PDF guardado; se o envio falhou, devolve o mesmo documento para gerar de novo
  async proposta_pdf(tx, p, c) {
    await exigirPreco(tx, c);
    const [e] = await tx`select * from estoque.propostas_emitidas where id = ${int(p.id)}`; if (!e) throw new Recusa("proposta não existe");
    if (!e.pdf_sha256) return { doc: e.documento, arquivo: e.arquivo, id: Number(e.id), url: await subirPdf(e.caminho) };
    const { data } = await storage.from(BUCKET_PROPOSTAS).createSignedUrl(e.caminho, 300, { download: e.arquivo }); if (!data) throw new Recusa("PDF não encontrado");
    return { link: data.signedUrl, arquivo: e.arquivo };
  },
  async proposta_pdf_subiu(tx, p, c) {
    await exigirPreco(tx, c);
    const [e] = await tx`select id, caminho, pdf_sha256 from estoque.propostas_emitidas where id = ${int(p.id)} for update`; if (!e) throw new Recusa("proposta não existe"); if (e.pdf_sha256) return { id: Number(e.id) };
    const b = await lerPdf(BUCKET_PROPOSTAS, e.caminho);
    await tx`update estoque.propostas_emitidas set pdf_sha256 = ${await sha256(b)}, pdf_bytes = ${b.length} where id = ${e.id}`; return { id: Number(e.id) };
  },
  async proposta_cenario(tx, p, c) {
    await exigirPreco(tx, c);
    const [s] = await tx`select s.id, s.revisao_id from estoque.projeto_cenarios s where s.id = ${int(p.id)}`; if (!s) throw new Recusa("cenário não existe");
    if ((await tx`select 1 from estoque.propostas_emitidas where revisao_id = ${s.revisao_id}`).length) throw new Recusa("esta revisão já foi emitida");
    await tx`update estoque.projeto_cenarios set na_proposta = ${p.na_proposta === true} where id = ${s.id}`; return { id: Number(s.id) };
  },
  async proposta_assinante(tx, p, c) {
    await exigirPreco(tx, c); const nome = txt(p.nome), tel = txt(p.telefone), email = txt(p.email); if (!nome || !tel) throw new Recusa("informe o nome e o telefone");
    const [a] = p.id ? await tx`update estoque.assinantes set nome = ${nome}, telefone = ${tel}, email = ${email || null}, atualizado_por = ${c.usuario}, atualizado_em = now() where id = ${int(p.id)} returning id`
      : await tx`insert into estoque.assinantes (nome, telefone, email, atualizado_por) values (${nome}, ${tel}, ${email || null}, ${c.usuario}) returning id`;
    if (!a) throw new Recusa("assinante não existe"); return { id: Number(a.id) };
  },
  async proposta_energia(tx, p, c) {
    if (!pode(c, "comercial", "engenharia")) throw new Recusa("sem permissão", { semPermissao: true });
    const num = (v: unknown) => { const t = txt(v).replace(",", "."); if (!t) return null; const n = Number(t); if (!(n > 0)) throw new Recusa("kVA inválido"); return n; }, kva = num(p.kva), trilho = num(p.kva_trilho), fonte = txt(p.fonte);
    if ((kva == null && trilho == null) || !fonte) throw new Recusa("informe o kVA e de onde veio o número");
    const [m] = (await tx`select nome from estoque.modelos where ativo`).filter(k => normNome(k.nome) === normNome(txt(p.modelo))); if (!m) throw new Recusa("modelo não existe");
    await tx`insert into estoque.energia_grua (modelo, kva, kva_trilho, fonte, atualizado_por) values (${m.nome}, ${kva}, ${trilho}, ${fonte}, ${c.usuario})
             on conflict (modelo) do update set kva = excluded.kva, kva_trilho = excluded.kva_trilho, fonte = excluded.fonte, atualizado_por = excluded.atualizado_por, atualizado_em = now()`; return { modelo: m.nome };
  },
  // Último número já usado no ano (o que saiu fora do app): só o admin, e nunca para trás de um número já emitido
  async proposta_numeracao(tx, p, c) {
    exigir(c); const ano = int(p.ano), ultimo = Number(txt(p.ultimo)); if (!(ano >= 2020 && ano <= 2100) || !Number.isInteger(ultimo) || ultimo < 0 || ultimo > 9999) throw new Recusa("informe o ano e o último número usado (0 a 9999)");
    const [{ m }] = await tx`select coalesce(max(gt_seq), 0)::int m from estoque.projetos where gt_ano = ${ano}`; if (ultimo < m) throw new Recusa(`o app já emitiu o número ${dois(m).padStart(4, "0")} em ${ano}`);
    const [antes] = await tx`select ultimo from estoque.numeracao where tipo = 'proposta' and ano = ${ano} for update`;
    await tx`insert into estoque.numeracao (tipo, ano, ultimo) values ('proposta', ${ano}, ${ultimo}) on conflict (tipo, ano) do update set ultimo = excluded.ultimo`;
    await tx`insert into estoque.auditoria (usuario, origem, tabela, chave, acao, antes, depois) values (${c.usuario}, 'projetos:proposta_numeracao', 'numeracao', ${"proposta|" + ano}, 'mudou', ${tx.json({ ultimo: antes?.ultimo ?? 0 })}, ${tx.json({ ultimo })})`; return { ano, ultimo };
  },

  // AS: o que se digita, o que falta, o bloqueio e as emitidas
  async as_abrir(tx, p, c) { exigir(c, "comercial"); return telaAs(tx, c, int(p.projeto_id)); },
  async as_previa(tx, p, c) {
    exigir(c, "comercial");
    const a = await asDoProjeto(tx, int(p.projeto_id)), r = await montarAs(tx, a, c.usuario), [ult] = await tx`select documento from estoque.as_emitidas where as_id = ${a.id} order by rev_doc desc limit 1`;
    if (ult) diferencas(ult.documento, r.doc, true);
    r.doc.imagens = await logoAs(tx);
    return { doc: { ...r.doc, marca_dagua: "RASCUNHO" }, arquivo: "RASCUNHO " + nomeArquivoAs(r.numero || "sem numero", r.emitidas.length, r.cliente, r.obra) };
  },
  // Só muda o que vier no pedido; vazio apaga a resposta. Assinatura e recebimento valem na hora para o bloqueio
  async as_salvar(tx, p, c) {
    exigir(c, "comercial");
    const a = await asDoProjeto(tx, int(p.projeto_id), true), pedido = (p.respostas && typeof p.respostas === "object" ? p.respostas : {}) as Record<string, unknown>;
    if (a.cancelada_em) throw new Recusa("a AS está cancelada");
    if (a.etapa === "perdido") throw new Recusa("a proposta foi perdida: a AS não muda");
    if (!Object.keys(pedido).length) throw new Recusa("nada para salvar");
    const r = await montarAs(tx, a, c.usuario), antes = await motivosAs(tx, a.id);
    for (const [chave, bruto] of Object.entries(pedido)) {
      const item = r.itens.find(i => i.chave === chave);
      if (!item) throw new Recusa("pergunta não vale mais: recarregue a tela");
      const { valor, erro } = lerValor(item, bruto, { hoje: hojeBR(), contatos: r.contatos.map(k => k.id), empresas: r.empresas.map(e => e.id), gts: (r.gts[item.grua] || []).map(g => txt(g.gt)) } as any) as { valor?: string | null; erro?: string };
      if (erro) throw new Recusa(erro);
      if (item.id === "numero" && valor) {
        const [outra] = await tx`select 1 from estoque.as_respostas where campo_id = 'numero' and as_id <> ${a.id} and upper(regexp_replace(valor, '\\s+', '', 'g')) = upper(regexp_replace(${valor}, '\\s+', '', 'g'))`;
        if (outra) throw new Recusa(`o número ${valor} já está em outra AS`);
      }
      if (valor == null) await tx`delete from estoque.as_respostas where as_id = ${a.id} and campo_id = ${item.id} and grua is not distinct from ${item.grua}`;
      else await tx`insert into estoque.as_respostas (as_id, campo_id, grua, valor, atualizado_por) values (${a.id}, ${item.id}, ${item.grua}, ${valor}, ${c.usuario})
                    on conflict (as_id, campo_id, grua) do update set valor = excluded.valor, atualizado_por = excluded.atualizado_por, atualizado_em = now()`;
    }
    await avisarBloqueio(tx, c, a, antes);
    return telaAs(tx, c, Number(a.projeto_id));
  },
  // Emite: a primeira leva o cartão a Emitir AS; as seguintes são revisões, com o antes e o depois
  async as_emitir(tx, p, c) {
    exigir(c, "comercial");
    const a = await asDoProjeto(tx, int(p.projeto_id), true), r = await montarAs(tx, a, c.usuario), n = r.emitidas.length;
    if (a.cancelada_em) throw new Recusa("a AS está cancelada");
    if (a.etapa === "perdido") throw new Recusa("a proposta foi perdida");
    if (!n && a.etapa !== "preparar_as") throw new Recusa(`a proposta está em ${rotuloEtapa(a.etapa)}: a AS sai em Preparar AS`);
    if (r.falta.length) throw new Recusa(`falta para emitir: ${r.falta.slice(0, 5).map(k => k.t).join("; ")}${r.falta.length > 5 ? "…" : ""}`, { falta: r.falta });
    const [ult] = await tx`select documento from estoque.as_emitidas where as_id = ${a.id} order by rev_doc desc limit 1`, difs = (ult ? diferencas(ult.documento, r.doc, true) : []) as Record<string, string>[];
    if (ult && !difs.length) throw new Recusa("nada mudou desde a última emissão");
    if (n) r.doc.secoes.find((s: Record<string, any>) => s.historico).blocos[0].tabela.at(-1)[3] = difs.map(textoMudanca).join("; ");
    r.doc.imagens = await logoAs(tx);
    const arquivo = nomeArquivoAs(r.numero, n, r.cliente, r.obra), caminho = `${a.id}/${dois(n)}.pdf`;
    const [e] = await tx`insert into estoque.as_emitidas (as_id, proposta_id, numero, rev_doc, documento, documento_hash, dados, mudancas, arquivo, caminho, emitido_por)
      select ${a.id}, ${a.proposta_id}, ${r.numero}, ${n}, d, encode(sha256(convert_to(d::text, 'UTF8')), 'hex'), ${tx.json(r.dados as unknown as postgres.JSONValue)}, ${tx.json(difs as unknown as postgres.JSONValue)}, ${arquivo}, ${caminho}, ${c.usuario}
      from (select ${tx.json(r.doc as unknown as postgres.JSONValue)}::jsonb d) x returning id, documento`;
    if (a.etapa === "preparar_as") await tx`update estoque.projetos set etapa = 'emitir_as', etapa_em = now(), atualizado_em = now() where id = ${a.projeto_id}`;
    await log(tx, c, Number(a.projeto_id), "as_emitida", { numero: r.numero, revisao: n, mudou: difs.length });
    const titulo = `AS ${r.numero}${n ? ` ${revAs(n)}` : ""}: ${[r.obra, r.cliente].filter(Boolean).join(" · ")}`;
    const resumo = (n ? `Mudou: ${difs.slice(0, 3).map(textoMudanca).join("; ")}${difs.length > 3 ? ` e mais ${difs.length - 3}` : ""}` : r.dados.gruas.map(g => `${g.nome}: ${g.modelo}, ${g.gt || "GT a definir"}`).join("; ")).slice(0, 400);
    for (const g of ["logistica", "engenharia", "ativo"]) await notificar(tx, c, g, "as_emitida", titulo, `${resumo}. ${r.motivos.length ? "Mobilização bloqueada: " + r.motivos.join("; ") : "Mobilização liberada"}.`, Number(a.projeto_id));
    return { id: Number(e.id), numero: r.numero, revisao: n, arquivo, doc: e.documento, url: await subirPdf(caminho, BUCKET_AS) };
  },
  // Só o admin: liberar a mobilização com motivo, voltar a bloquear, cancelar a AS com motivo e desfazer o cancelamento
  async as_admin(tx, p, c) {
    exigir(c);
    const a = await asDoProjeto(tx, int(p.projeto_id), true), acao = txt(p.acao), motivo = txt(p.motivo), antes = await motivosAs(tx, a.id);
    if (["liberar", "cancelar"].includes(acao) && !motivo) throw new Recusa("escreva o motivo");
    if (acao === "liberar") {
      if (a.cancelada_em) throw new Recusa("a AS está cancelada");
      await tx`update estoque.autorizacoes set liberado_em = now(), liberado_por = ${c.usuario}, liberado_motivo = ${motivo}, atualizado_por = ${c.usuario}, atualizado_em = now() where id = ${a.id}`;
    } else if (acao === "bloquear") await tx`update estoque.autorizacoes set liberado_em = null, liberado_por = null, liberado_motivo = null, atualizado_por = ${c.usuario}, atualizado_em = now() where id = ${a.id}`;
    else if (acao === "cancelar") {
      if (!(await tx`select 1 from estoque.as_emitidas where as_id = ${a.id} limit 1`).length) throw new Recusa("a AS ainda não foi emitida: não há o que cancelar");
      await tx`update estoque.autorizacoes set cancelada_em = now(), cancelada_por = ${c.usuario}, cancelada_motivo = ${motivo}, atualizado_por = ${c.usuario}, atualizado_em = now() where id = ${a.id}`;
    } else if (acao === "reativar") await tx`update estoque.autorizacoes set cancelada_em = null, cancelada_por = null, cancelada_motivo = null, atualizado_por = ${c.usuario}, atualizado_em = now() where id = ${a.id}`;
    else throw new Recusa("ação inválida");
    await log(tx, c, Number(a.projeto_id), "as_" + acao, { obs: motivo || null });
    await avisarBloqueio(tx, c, a, antes);
    return telaAs(tx, c, Number(a.projeto_id));
  },
  // AS emitidas, a última revisão de cada uma, para quem executa: sem preço e sem o que o Comercial está digitando
  async as_listar(tx, _p, c) {
    exigir(c, ...VE_AS);
    const ls = await tx`select a.projeto_id, e.id, e.numero, e.rev_doc, e.arquivo, e.dados, e.mudancas, e.emitido_por, e.emitido_em, a.cancelada_em, estoque.as_motivos(a.id) motivos, a.liberado_por, a.liberado_motivo,
        (select coalesce(json_agg(json_build_object('id', v.id, 'grua', v.as_grua, 'gt', v.gt, 'status', v.status) order by v.id), '[]') from estoque.envios v where v.projeto_id = a.projeto_id and v.as_grua is not null and v.status <> 'excluido') envios
      from estoque.autorizacoes a join lateral (select * from estoque.as_emitidas where as_id = a.id order by rev_doc desc limit 1) e on true order by e.emitido_em desc`;
    return { autorizacoes: ls.map(({ cancelada_em, ...l }) => ({ ...l, id: Number(l.id), projeto_id: Number(l.projeto_id), situacao: situacaoAs(cancelada_em, Number(l.rev_doc) + 1) })) };
  },
  async as_pdf(tx, p, c) {
    exigir(c, ...VE_AS);
    const [e] = await tx`select * from estoque.as_emitidas where id = ${int(p.id)}`;
    if (!e) throw new Recusa("AS não existe");
    if (!e.pdf_sha256) return { doc: e.documento, arquivo: e.arquivo, id: Number(e.id), url: pode(c, "comercial") ? await subirPdf(e.caminho, BUCKET_AS) : null };   // o PDF não chegou: o mesmo documento, para gerar de novo
    const { data } = await storage.from(BUCKET_AS).createSignedUrl(e.caminho, 300, { download: e.arquivo });
    if (!data) throw new Recusa("PDF não encontrado");
    return { link: data.signedUrl, arquivo: e.arquivo };
  },
  async as_pdf_subiu(tx, p, c) {
    exigir(c, "comercial");
    const [e] = await tx`select id, caminho, pdf_sha256 from estoque.as_emitidas where id = ${int(p.id)} for update`;
    if (!e) throw new Recusa("AS não existe");
    if (e.pdf_sha256) return { id: Number(e.id) };
    const b = await lerPdf(BUCKET_AS, e.caminho);
    await tx`update estoque.as_emitidas set pdf_sha256 = ${await sha256(b)}, pdf_bytes = ${b.length} where id = ${e.id}`;
    return { id: Number(e.id) };
  },

  // Acompanhamento da proposta (Comercial). Só muda o que vier no pedido.
  async crm_salvar(tx, p, c) {
    exigir(c, "comercial");
    const pr = await projetoAberto(tx, int(p.id)), hoje = hojeBR();
    const defs = [
      { id: "responsavel", tipo: "texto", rotulo: "Responsável" }, ...CAMPOS_ACAO,
      { id: "validade_em", tipo: "data", rotulo: "Proposta válida até" },
      { id: "espera_ate", tipo: "data", rotulo: "Em espera até" }, { id: "espera_motivo", tipo: "texto", rotulo: "Motivo da espera" },
    ].filter(d => d.id in p);
    const { valores, erro } = lerCampos(defs, p, hoje);
    if (!valores) throw new Recusa(erro || "dados inválidos");
    const m: Record<string, unknown> = { ...valores };
    if ("valor_total" in p) {
      const v = p.valor_total == null || p.valor_total === "" ? null : Number(p.valor_total);
      if (v != null && !(v >= 0)) throw new Recusa("valor da proposta inválido");
      m.valor_total = v;
    }
    if ("contato_id" in p) {
      m.contato_id = p.contato_id == null || p.contato_id === "" ? null : int(p.contato_id);
      if (m.contato_id != null) {
        const [k] = await tx`select k.id from estoque.cliente_contatos k join estoque.clientes o on o.id = ${pr.obra_id}
                             where k.id = ${m.contato_id as number} and k.ativo and k.cliente_id in (o.id, o.pai_id)`;
        if (!k) throw new Recusa("contato não é deste cliente");
      }
    }
    const tem = (k: string) => (k in m ? m[k] : pr[k]);
    conferirAcao(pr.etapa, tem("proxima_acao"), tem("proxima_acao_em"));
    if (m.espera_ate && String(m.espera_ate) <= hoje) throw new Recusa("a espera precisa ir até uma data depois de hoje");
    if (tem("espera_motivo") && !tem("espera_ate")) throw new Recusa("informe até quando a proposta fica em espera");
    if ("empreendimento" in p) {
      const nome = txt(p.empreendimento).replace(/\s+/g, " ");
      const [e] = nome ? await tx`insert into estoque.empreendimentos (nome, criado_por) values (${nome}, ${c.usuario})
                                  on conflict (lower(nome)) do update set nome = estoque.empreendimentos.nome returning id` : [null];
      await tx`update estoque.clientes set empreendimento_id = ${e ? e.id : null} where id = ${pr.obra_id}`;
    }
    if (Object.keys(m).length) await tx`update estoque.projetos set ${tx({ ...m, atualizado_em: new Date() })} where id = ${pr.id}`;
    const antes = limparProjeto(pr, true);
    const mudou = Object.fromEntries(Object.entries(m).filter(([k, v]) => String(antes[k] ?? "") !== String(v ?? "")));
    if ("empreendimento" in p) mudou.empreendimento = txt(p.empreendimento) || null;
    if (Object.keys(mudou).length) await log(tx, c, Number(pr.id), "acompanhamento", { mudou });
    return { id: Number(pr.id) };
  },

  // Atividade feita (ligação, visita…). concluir_acao = a próxima ação foi cumprida: pede a seguinte se estiver em Follow-up
  async atividade_salvar(tx, p, c) {
    exigir(c, "comercial");
    const pr = await projetoAberto(tx, int(p.id)), hoje = hojeBR();
    const { valores: v, erro } = lerCampos([
      { id: "tipo", tipo: "lista", rotulo: "Tipo", obrigatorio: true, opcoes: TIPOS_ATIVIDADE },
      { id: "quando", tipo: "data", rotulo: "Data", obrigatorio: true, quando: "passada" },
      { id: "texto", tipo: "texto", rotulo: "O que aconteceu", obrigatorio: true },
      ...(p.concluir_acao === true ? CAMPOS_ACAO.map(x => ({ ...x, quando: "futura" })) : []),
    ], p, hoje);
    if (!v) throw new Recusa(erro || "dados inválidos");
    if (p.concluir_acao === true) {
      conferirAcao(pr.etapa, v.proxima_acao, v.proxima_acao_em);
      await tx`update estoque.projetos set proxima_acao = ${v.proxima_acao}, proxima_acao_em = ${v.proxima_acao_em}, atualizado_em = now() where id = ${pr.id}`;
      await log(tx, c, Number(pr.id), "acao_concluida", { obs: txt(pr.proxima_acao) || null, proxima: v.proxima_acao, em: v.proxima_acao_em });
    }
    await tx`insert into estoque.projeto_atividades (projeto_id, tipo, quando, texto, usuario) values (${pr.id}, ${v.tipo}, ${v.quando}, ${v.texto}, ${c.usuario})`;
    return { id: Number(pr.id) };
  },

  // Contato do cliente ou da obra desta proposta (ativo = false tira da lista, sem apagar)
  async contatos_cliente(tx, p, c) {
    exigir(c, "comercial");
    const id = int(p.cliente_id);
    const ks = await tx`select k.id, k.nome, k.cargo, k.telefone, k.email, o.nome dono, o.id <> ${id} da_obra from estoque.cliente_contatos k join estoque.clientes o on o.id = k.cliente_id
                        where k.ativo and (o.id = ${id} or o.pai_id = ${id}) order by o.id <> ${id}, k.nome`;
    return { contatos: ks.map(k => ({ ...k, id: Number(k.id) })) };
  },

  async contato_salvar(tx, p, c) {
    exigir(c, "comercial");
    // Pela proposta (cliente ou obra) ou, na tela Clientes e obras, direto pelo cliente (vale também para os contatos das obras dele)
    const [pr] = p.projeto_id ? await tx`select p.id, o.id obra_id, o.pai_id from estoque.projetos p join estoque.clientes o on o.id = p.obra_id where p.id = ${int(p.projeto_id)}`
      : await tx`select null id, id obra_id, null pai_id from estoque.clientes where id = ${int(p.cliente_id)}`;
    if (!pr) throw new Recusa(p.projeto_id ? "projeto não existe" : "cliente não existe");
    const donos = [pr.obra_id, pr.pai_id].filter(x => x != null).map(Number);
    if (!p.projeto_id) donos.push(...(await tx`select id from estoque.clientes where pai_id = ${int(p.cliente_id)}`).map(o => Number(o.id)));
    const d = { nome: txt(p.nome), cargo: txt(p.cargo) || null, telefone: txt(p.telefone) || null, email: txt(p.email) || null };
    if (!d.nome) throw new Recusa("informe o nome do contato");
    if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) throw new Recusa("e-mail inválido");
    if (p.id) {
      const [k] = await tx`update estoque.cliente_contatos set ${tx({ ...d, ativo: p.ativo !== false, atualizado_por: c.usuario, atualizado_em: new Date() })}
                           where id = ${int(p.id)} and cliente_id = any(${donos}::bigint[]) returning id`;
      if (!k) throw new Recusa("contato não é deste cliente");
      if (p.ativo === false) await tx`update estoque.projetos set contato_id = null where contato_id = ${k.id} and etapa <> all(${ENCERRADAS})`;
      return { id: Number(k.id) };
    }
    const dono = p.dono === "obra" || pr.pai_id == null ? Number(pr.obra_id) : Number(pr.pai_id);
    const [k] = await tx`insert into estoque.cliente_contatos (cliente_id, nome, cargo, telefone, email, criado_por)
                         values (${dono}, ${d.nome}, ${d.cargo}, ${d.telefone}, ${d.email}, ${c.usuario}) returning id`;
    return { id: Number(k.id) };
  },

  // Indicadores: valor e tempo por etapa, ganhas (com aceite) × perdidas por motivo. Sem probabilidade estimada.
  async crm_indicadores(tx, _p, c) {
    exigir(c, "comercial");
    const agora = await tx`select etapa, count(*)::int n, sum(valor_total) valor, count(*) filter (where valor_total is null)::int sem_valor
                           from estoque.projetos group by etapa`;
    const tempos = await tx`select etapa, count(*)::int n, avg(extract(epoch from saiu_em - entrou_em)) / 86400 dias
                            from estoque.projeto_etapas where saiu_em is not null group by etapa`;
    const perdas = await tx`select coalesce(motivo_tipo, 'sem_lista') motivo, count(*)::int n, sum(valor_total) valor from estoque.projetos where etapa = 'perdido' group by 1`;
    const [g] = await tx`select count(*)::int n, sum(valor_total) valor from estoque.projetos where etapa = any(${GANHAS})`;
    const num = (v: unknown) => (v == null ? null : Number(v));
    return {
      etapas: ETAPAS.map(e => {
        const a = agora.find(x => x.etapa === e.id), t = tempos.find(x => x.etapa === e.id);
        return { ...e, n: a?.n || 0, valor: num(a?.valor), sem_valor: a?.sem_valor || 0, dias: num(t?.dias), passagens: t?.n || 0 };
      }),
      ganhas: { n: g.n, valor: num(g.valor) },
      perdidas: perdas.map(x => ({ motivo: MOTIVOS_PERDA.find(m => m.id === x.motivo)?.rotulo || "Sem motivo em lista", n: x.n, valor: num(x.valor) })),
      avisoDias: await avisoValidadeDias(tx), podeConfigurar: ehAdmin(c.papeis),
    };
  },
  async crm_config_salvar(tx, p, c) {
    if (!ehAdmin(c.papeis)) throw new Recusa("só o admin muda este ajuste", { semPermissao: true });
    const v = p.aviso_validade_dias == null || p.aviso_validade_dias === "" ? null : Number(p.aviso_validade_dias);
    if (v != null && !(Number.isInteger(v) && v >= 0 && v <= 365)) throw new Recusa("informe os dias em número inteiro (0 a 365)");
    await tx`insert into estoque.crm_config (chave, valor, atualizado_por) values ('aviso_validade_dias', ${v == null ? null : tx.json(v)}, ${c.usuario})
             on conflict (chave) do update set valor = excluded.valor, atualizado_por = excluded.atualizado_por, atualizado_em = now()`;
    return { avisoDias: v };
  },

  // Nova revisão = cópia da última (cenários e máquinas); a primeira nasce com o Cenário 1 vazio
  async revisao_nova(tx, p, c) {
    exigir(c, "engenharia");
    const [pr] = await tx`select * from estoque.projetos where id = ${int(p.projeto_id)} for update`;
    if (!pr) throw new Recusa("projeto não existe");
    // Depois da Elaboração quem reabre é o Comercial (etapa Revisão): a proposta pode já estar com o cliente
    if (!["aguardando_engenharia", "elaboracao"].includes(pr.etapa)) {
      throw new Recusa(`a proposta está em ${rotuloEtapa(pr.etapa)}: a nova revisão nasce quando o Comercial a pede`);
    }
    if (pr.status === "pendencia") throw new Recusa("há pendência do Comercial em aberto: resolva antes de abrir a revisão");
    const ult = await ultimaRevisao(tx, Number(pr.id));
    if (ult && ult.status === "rascunho") throw new Recusa(`a revisão R${ult.numero} ainda está em rascunho: edite-a ou confirme antes`);
    const numero = ult ? Number(ult.numero) + 1 : 1;
    // copiar: false = em branco (Cenário 1 vazio); sem o campo copia a última, como o app antigo esperava
    const origem = ult && p.copiar !== false ? ult : null;
    const rev = await criarRevisao(tx, c, Number(pr.id), numero, txt(p.obs), origem ? Number(origem.id) : null, ult ? Number(ult.id) : null);
    await tx`update estoque.projetos set status = 'em_engenharia', etapa = 'aguardando_engenharia', atualizado_em = now(),
               etapa_em = case when etapa = 'aguardando_engenharia' then etapa_em else now() end where id = ${pr.id}`;
    if (pr.etapa === "elaboracao") {
      await notificar(tx, c, "comercial", "revisao_engenharia", `A Engenharia reabriu: ${nomeObra(await obraEcliente(tx, Number(pr.obra_id)))}`,
                      `Revisão R${numero} aberta por ${c.usuario}: aguarde antes de seguir com a proposta`, Number(pr.id));
    }
    await log(tx, c, pr.id, "revisao_nova", { numero, copiada_de: origem ? Number(origem.numero) : null, etapa_antes: pr.etapa });
    return { revisao: { ...rev, id: Number(rev.id) } };
  },

  // Só rascunho: confirmada já foi para o Comercial e não se apaga (revisaoEditavel recusa).
  async revisao_excluir(tx, p, c) {
    exigir(c, "engenharia");
    const rev = await revisaoEditavel(tx, int(p.id) as number);
    const projetoId = Number(rev.projeto_id);
    if (rev.projeto_status === "pendencia") throw new Recusa("há pendência do Comercial em aberto: resolva antes de apagar a revisão");
    // Quem abriu? A Engenharia grava "revisao_nova" na mesma transação da revisão (mesmo horário); a pedida pelo Comercial não tem esse registro
    const [aberta] = await tx`select l.detalhe from estoque.projeto_log l join estoque.projeto_revisoes r on r.projeto_id = l.projeto_id and r.criado_em = l.em
                              where r.id = ${rev.id} and l.acao = 'revisao_nova' limit 1`;
    const [{ n }] = await tx`select count(*)::int n from estoque.projeto_maquinas m join estoque.projeto_cenarios s on s.id = m.cenario_id where s.revisao_id = ${rev.id}`;
    await tx`delete from estoque.projeto_revisoes where id = ${rev.id}`;
    const ult = await ultimaRevisao(tx, projetoId);
    // Reaberta pela Engenharia por cima de uma revisão já entregue: a proposta volta à Elaboração. Senão o pedido do Comercial continua valendo.
    const antes = (aberta?.detalhe as Record<string, unknown> | undefined)?.etapa_antes ?? "elaboracao";
    const volta = !!aberta && antes === "elaboracao" && ult?.status === "confirmada";
    if (volta) await tx`update estoque.projetos set status = 'configurado', etapa = 'elaboracao', etapa_em = now(), atualizado_em = now() where id = ${projetoId}`;
    else await tx`update estoque.projetos set status = 'solicitado', atualizado_em = now() where id = ${projetoId}`;
    await log(tx, c, projetoId, "revisao_excluida", { numero: Number(rev.numero), maquinas: n });
    if (volta) {
      const [pr] = await tx`select obra_id from estoque.projetos where id = ${projetoId}`;
      await notificar(tx, c, "comercial", "revisao_excluida", `Pode seguir com a proposta: ${nomeObra(await obraEcliente(tx, Number(pr.obra_id)))}`,
                      `A Engenharia apagou a R${rev.numero}, que estava em rascunho: vale a R${ult.numero}`, projetoId);
    }
    return { excluida: Number(rev.numero), volta };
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

  // Anotações do cenário ou da máquina: interna (nunca ao cliente) e ao cliente. Comercial e Engenharia, também em revisão
  // confirmada (não mudam a configuração técnica); proposta encerrada não.
  async anotacao_salvar(tx, p, c) {
    exigir(c, "comercial", "engenharia");
    const maquina = txt(p.alvo) === "maquina";
    if (!maquina && txt(p.alvo) !== "cenario") throw new Recusa("alvo inválido");
    const id = int(p.id), interna = txt(p.nota_interna) || null, cliente = txt(p.nota_cliente) || null;
    const [x] = maquina
      ? await tx`select m.numero, r.numero revisao, p.id projeto_id, p.etapa from estoque.projeto_maquinas m join estoque.projeto_cenarios s on s.id = m.cenario_id
                 join estoque.projeto_revisoes r on r.id = s.revisao_id join estoque.projetos p on p.id = r.projeto_id where m.id = ${id} for update of m`
      : await tx`select s.numero, r.numero revisao, p.id projeto_id, p.etapa from estoque.projeto_cenarios s
                 join estoque.projeto_revisoes r on r.id = s.revisao_id join estoque.projetos p on p.id = r.projeto_id where s.id = ${id} for update of s`;
    if (!x) throw new Recusa(maquina ? "máquina não existe" : "cenário não existe");
    if (ENCERRADAS.includes(String(x.etapa))) throw new Recusa(`proposta em ${rotuloEtapa(x.etapa)}: não se edita`);
    await tx`update ${tx(maquina ? "estoque.projeto_maquinas" : "estoque.projeto_cenarios")} set nota_interna = ${interna}, nota_cliente = ${cliente} where id = ${id}`;
    await log(tx, c, Number(x.projeto_id), "anotacao", { alvo: maquina ? "maquina" : "cenario", numero: x.numero, revisao: x.revisao, nota_interna: interna, nota_cliente: cliente });
    return { nota_interna: interna, nota_cliente: cliente };
  },

  // Opções do configurador: modelos; com modelo, bases, lastros, peças de torre (com encaixe) e quadros de ancoragem
  async configurador_opcoes(tx, p, c) {
    if (!podeVer(c)) throw new Recusa("sem permissão para projetos", { semPermissao: true });
    const modelos = (await tx`select aba, lancas, lanca_max, torres_aceitas, torre_preferida, asa_padrao, asa_dispensada from estoque.relacao_abas order by aba`)
      .map(a => ({ ...a, lanca_max: numOuNulo(a.lanca_max), torres_aceitas: a.torres_aceitas || [] }));
    const daCurva = await lancasDasCurvas(tx);
    for (const m of modelos as Record<string, unknown>[]) if (!(m.lancas as string[] | null)?.length) { m.lancas = daCurva(m.aba); m.lancas_da_curva = true; }
    const autos = await automontaveis(tx);
    modelos.unshift(...autos.map(m => ({ aba: m.nome, lancas: m.lancas, torres_aceitas: [], automontavel: true })) as unknown as typeof modelos);
    if (!txt(p.modelo)) return { modelos };
    const modelo = txt(p.modelo);
    if (autos.some(m => normNome(m.nome) === normNome(modelo))) return { modelos, gts: await gtsDoModelo(tx, modelo), bases: [], lastros: [], pecas: [], quadros: [], ancoragem: [] };
    const todasB = await tx`select modelo, base, rotulo from estoque.bases order by base`;
    const linhasB = todasB.filter(b => normNome(b.modelo) === normNome(modelo));
    const tipos = (await tx`select * from estoque.base_tipos order by nome`).filter(b => normNome(b.modelo) === normNome(modelo));
    // Base só em base_tipos (fora da Base de Dados Grua para este modelo): chumbador 120HC, bases da 85 EC-B
    for (const t of tipos) if (!linhasB.some(b => normNome(b.base) === normNome(t.nome)))
      linhasB.push({ modelo, base: t.nome, rotulo: todasB.find(b => b.rotulo && normNome(b.base) === normNome(t.nome))?.rotulo || null });
    // Uma entrada por base; versões (estacionária / sobre trilho) em "variantes". Versão única: os dados vão direto na base.
    const bases = linhasB.map(({ base: n, rotulo }) => {
      const vs = tipos.filter(x => normNome(x.nome) === normNome(n)).sort((a, b) => String(a.variante).localeCompare(String(b.variante)))
        .map(t => ({ variante: t.variante || "", tipo: t.tipo, movel: t.movel, heff_m: numOuNulo(t.heff_m), sno: t.sno || [], apoio: t.apoio || null }));
      const u = vs.length === 1 ? vs[0] : null;
      return { nome: n, rotulo: rotulo || n, torre_base: tipos.find(x => normNome(x.nome) === normNome(n))?.torre_base || null, tipo: vs[0]?.tipo || null, movel: u ? u.movel : null, heff_m: u ? u.heff_m : null,
               sno: u ? u.sno : [...new Set(vs.flatMap(v => v.sno))], apoio: u ? u.apoio : null, variantes: vs };
    });
    const lastros = (await tx`select distinct modelo, base, lastro_t from estoque.config_regras where componente = 'lastro' and lastro_t is not null`)
      .filter(r => normNome(r.modelo) === normNome(modelo)).map(r => ({ base: r.base, lastro_t: Number(r.lastro_t) }));
    const pecas = (await tx`select ${tx(COLS_PECA)} from estoque.pecas
                            where torre_subclasse is not null or snu is not null or sno is not null order by codigo_exibicao`).map(peca);
    const quadros = await tx`select id, classe, codigo_c, torres from estoque.acessorio_conjuntos where tipo = 'quadro_ancoragem' order by classe`;
    const comps = await tx`select k.conjunto_id, k.nome, k.codigo_c, k.qtd from estoque.acessorio_componentes k order by k.ordem, k.id`;
    const ancoragem = await tx`select codigo, codigo_exibicao, descricao, (descricao ilike '%sapata%') sapata from estoque.pecas
                               where descricao ~* '(sapata|tirante|barra) de a(rc|nc)oragem' order by descricao`;
    return { modelos, gts: await gtsDoModelo(tx, modelo), bases, lastros, pecas, ancoragem, quadros: quadros.map(q => ({ ...q, id: Number(q.id), torres: q.torres || [],
      pecas: comps.filter(k => Number(k.conjunto_id) === Number(q.id)).map(k => ({ nome: k.nome, codigo_c: k.codigo_c, qtd: numOuNulo(k.qtd), opcional: ehReforco(k.nome) })) })) };
  },

  // Busca de peça para os opcionais (rádio, trilhos, vigas…)
  async peca_buscar(tx, p, c) {
    if (!podeVer(c)) throw new Recusa("sem permissão para projetos", { semPermissao: true });
    const b = txt(p.busca);
    if (b.length < 2) return { pecas: [] };
    const k = chaveCodigo(b);
    const rows = await tx`select codigo, codigo_exibicao, descricao, torre_subclasse from estoque.pecas
                          where codigo like ${k + "%"} or codigo_exibicao ilike ${"%" + b + "%"} or descricao ilike ${"%" + b + "%"}
                          order by codigo_exibicao limit 60`;
    const conjuntos = await conjuntosAcessorio(tx), fams = Array.isArray(p.familias) ? p.familias : [];
    const com = rows.map(r => ({ codigo: r.codigo, codigo_exibicao: r.codigo_exibicao, descricao: r.descricao, motivo: motivoOpcional(r, conjuntos, fams) }));
    return { pecas: [...com.filter(r => !r.motivo), ...com.filter(r => r.motivo)].slice(0, 30) };
  },

  async configurador_calcular(tx, p, c) {
    if (!podeVer(c)) throw new Recusa("sem permissão para projetos", { semPermissao: true });
    return await calcular(tx, (p.config || {}) as Record<string, unknown>);
  },

  // Desenho e gráfico da máquina: pela configuração aberta ou, no cartão, pela máquina salva
  async maquina_desenho(tx, p, c) {
    if (!podeVer(c)) throw new Recusa("sem permissão para projetos", { semPermissao: true });
    let config = (p.config || {}) as Record<string, unknown>;
    if (p.id) {
      const [m] = await tx`select config from estoque.projeto_maquinas where id = ${int(p.id)}`;
      if (!m) throw new Recusa("máquina não existe");
      config = m.config as Record<string, unknown>;
    }
    return await desenhar(tx, config);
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
    return confirmarRevisao(tx, c, int(p.revisao_id), p.confirmar_sem_projeto === true);
  },

  // Notificações do usuário: as do(s) grupo(s) dele (admin: todas) e as dirigidas a ele
  async notificacoes_listar(tx, _p, c) {
    await avisosDeData(tx);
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

const MODOS_GRAVACAO = ["pedido_criar", "cartao_mover", "revisao_nova", "revisao_excluir", "cenario_salvar", "anotacao_salvar", "maquina_salvar", "revisao_confirmar",
                        "crm_salvar", "atividade_salvar", "contato_salvar", "crm_config_salvar"];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(req) });
  let p: Record<string, unknown> = {};
  if (req.method === "POST") {
    try { p = await req.json(); } catch { return json(req, { ok: false, version: VERSION, error: "JSON inválido" }, 400); }
  } else p = Object.fromEntries(new URL(req.url).searchParams);
  const modo = txt(p.modo);

  if (modo === "diag") {
    const [r] = await sql`select (select count(*)::int from estoque.projetos) as projetos,
                                 (select count(*)::int from estoque.projetos where etapa <> all(${ENCERRADAS})) as abertos,
                                 (select count(*)::int from estoque.base_tipos) as base_tipos,
                                 (select count(*)::int from estoque.relacao_abas where torres_aceitas is not null) as modelos_com_familias`;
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

  if (modo === "me") return json(req, { ok: true, version: VERSION, usuario, papeis, telas: telasDoUsuario(papeis) });
  if (!MODOS[modo]) return json(req, { ok: false, version: VERSION, error: "modo inválido ou ausente" });
  if (papeis.includes("consulta") && papeis.length === 1 && MODOS_GRAVACAO.includes(modo)) {
    return json(req, { ok: false, semPermissao: true, version: VERSION, error: "usuário de consulta não pode gravar" });
  }
  try {
    const r = await sql.begin(async tx => {
      await tx`select set_config('app.usuario', ${usuario}, true), set_config('app.origem', ${"projetos:" + modo}, true)`;
      return MODOS[modo](tx, p, c);
    });
    return json(req, { ok: true, version: VERSION, modo, ...r });
  } catch (e) {
    if (e instanceof Recusa) return json(req, { ok: false, version: VERSION, modo, error: e.message, ...e.extra });
    console.error(modo, e);
    return json(req, { ok: false, version: VERSION, modo, error: String((e as Error)?.message || e) });
  }
});
