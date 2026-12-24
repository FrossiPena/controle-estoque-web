// Configurador de gruas da Engenharia (v7.0.0, função "projetos"). Funções puras: Deno e Node (testes).
//
// A grua é uma pilha de baixo para cima: base (carro inferior / chumbador / cruciforme, estoque.base_tipos) → torre base →
// tramos e adaptadores (na ordem) → asa de telescopagem (se houver) → parte giratória do modelo.
// Encaixe (regra do CAD-Planer): a lista "embaixo pode ficar" (snu) da peça de cima precisa ter uma família da lista
// "em cima pode ir" (sno) da peça de baixo. No topo, a família tem de estar em relacao_abas.torres_aceitas do modelo.
// Altura até o topo da torre = soma das alturas úteis (heff_m) × quantidade. Sem dado não há chute: o resultado fica
// bloqueado com "informe …". Encaixar não quer dizer configuração aprovada (o catálogo não tem dado estrutural).
import { chaveCodigo, numLanca } from "./configurador.mjs";
import { ehContrapeso, contrapesoDaLanca } from "./contrapeso.mjs";
import { categoriaDoGrupo } from "./dashboard.mjs";

const fam = v => String(v ?? "").toUpperCase().replace(/\s+/g, "");
const lista = v => (Array.isArray(v) ? v : String(v ?? "").split(/[;,]/)).map(fam).filter(Boolean);
const semAcento = v => String(v ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();

// true = encaixa · false = não encaixa · null = falta dado (lista vazia)
export function encaixa(snoDeBaixo, snuDeCima) {
  const b = lista(snoDeBaixo), c = lista(snuDeCima);
  if (!b.length || !c.length) return null;
  return c.some(f => b.includes(f));
}

// Peça do cadastro → elemento da pilha
const elemento = (p, papel, qtd = 1) => ({
  papel, codigo: p ? p.codigo : null, rotulo: p ? `${p.codigo_exibicao || p.codigo} · ${p.descricao || ""}`.trim() : "",
  snu: lista(p?.snu), sno: lista(p?.sno), heff_m: p?.heff_m == null ? null : Number(p.heff_m), qtd: Number(qtd) || 0,
  torre_tipo: fam(p?.torre_tipo), subclasse: p?.torre_subclasse || null, cad_pid: p?.cad_pid ?? null,
});

// Base com mais de uma versão (estacionária / sobre trilho): linhas de base_tipos do mesmo modelo + nome.
// Uma linha só = ela; várias = a da versão escolhida; sem escolha → falta (o configurador pergunta).
export function escolherVariante(linhas, variante) {
  const ls = linhas || [];
  if (ls.length <= 1) return { base: ls[0] || null, falta: null };
  const b = ls.find(l => String(l.variante || "") === String(variante || ""));
  return b ? { base: b, falta: null }
    : { base: null, falta: `escolha a versão da base "${ls[0].nome}" (${ls.map(l => l.variante).join(" ou ")})` };
}

// config: { modelo, base, base_variante, torre_base, torre_base_2, torres: [{codigo, qtd}] (de baixo para cima), telescopagem, asa, gaiola }
// dados: { pecas: {codigo → peça}, base: linha de base_tipos (ou null), baseFalta: texto, torresAceitas: text[] }
export function montarPilha(config, dados) {
  const pc = c => (c ? dados.pecas[chaveCodigo(c)] || null : null);
  const pilha = [];
  const erros = [];
  if (config.base) {
    const b = dados.base;
    if (!b) erros.push(dados.baseFalta || `informe os dados da base "${config.base}" (altura útil e encaixe)`);
    pilha.push({ papel: "base", codigo: null, rotulo: (b?.rotulo || config.base) + (b?.variante ? ` (${b.variante})` : ""), snu: [], sno: lista(b?.sno),
                 heff_m: b?.heff_m == null ? null : Number(b.heff_m), qtd: 1, torre_tipo: "", subclasse: null, cad_pid: b?.cad_pid ?? null });
  }
  const add = (codigo, papel, qtd = 1) => {
    if (!codigo) return;
    const p = pc(codigo);
    if (!p) erros.push(`${codigo}: peça sem cadastro`);
    pilha.push(p ? elemento(p, papel, qtd) : { papel, codigo: chaveCodigo(codigo), rotulo: String(codigo), snu: [], sno: [],
                                                heff_m: null, qtd: Number(qtd) || 0, torre_tipo: "", subclasse: null });
  };
  add(config.torre_base, "torre_base");
  if (config.torre_base) add(config.torre_base_2, "torre_base");   // segunda torre base, em cima da primeira (ex.: 140HC-S + 140HC)
  (config.torres || []).forEach(t => { if (Number(t.qtd) > 0) add(t.codigo, "torre", t.qtd); });
  if (config.telescopagem || config.com_asa) add(config.asa, "asa");   // com_asa = a configuração padrão da grua leva a asa mesmo sem telescopar (relacao_abas.asa_padrao)
  return { pilha, erros };
}

// ---------- Limite de torres (estoque.limite_torres) ----------
// modelo E base E torre base dão o máximo de torres intermediárias, contado em EQUIVALENTES ao múltiplo da tabela:
// 10 torres 120HC de 2,5 m = 5 de 5,0 m. A asa NÃO conta: o máximo é só de torres normais (decisão do usuário).
// linhas = as do modelo; torres_base (e torres_base_2, a de cima) = Códigos C equivalentes, vazio = sem; variante vazia = vale para todas.
export function acharLimite(linhas, { base, variante, torre_base, torre_base_2 } = {}) {
  const n = v => semAcento(v).replace(/\s+/g, " ").trim(), casa = (lista, cod) => (cod ? (lista || []).includes(chaveCodigo(cod)) : !(lista || []).length);
  const ls = (linhas || []).filter(l => n(l.base) === n(base) && (!l.variante || n(l.variante) === n(variante)) &&
    casa(l.torres_base, torre_base) && casa(l.torres_base_2, torre_base ? torre_base_2 : null));
  return ls.find(l => l.variante) || ls[0] || null;
}
// situacao: ok · excede (ancorada e telescopada) · abaixo · sem_maximo (a linha existe, falta o máximo) · sem_tabela ·
//           transicao (a tabela não vale: não classifica) · incompleta (falta a altura útil de uma torre)
export function conferirLimite(pilha, limite) {
  const inter = pilha.filter(e => e.papel === "torre");
  const familia = limite ? fam(limite.torre_tipo) : null;
  const r = { situacao: "sem_tabela", n: null, max: null, min: null, multiplo_m: null, torre_tipo: limite?.torre_tipo || null, quadros: null };
  if (inter.some(e => e.subclasse === "adaptador" || (familia && e.torre_tipo && e.torre_tipo !== familia))) return { ...r, situacao: "transicao" };
  if (!limite) return r;
  const num = v => (v == null ? null : Number(v));
  Object.assign(r, { max: num(limite.max_torres), min: num(limite.min_torres), multiplo_m: Number(limite.multiplo_m) });
  if (inter.some(e => e.heff_m == null)) return { ...r, situacao: "incompleta" };
  r.n = Math.round(inter.reduce((t, e) => t + e.heff_m * e.qtd, 0) / r.multiplo_m * 100) / 100;
  if (r.min != null && r.n < r.min) return { ...r, situacao: "abaixo" };
  if (r.max == null) return { ...r, situacao: "sem_maximo" };
  if (r.n <= r.max) return { ...r, situacao: "ok" };
  const acima = num(limite.torres_acima_quadro);
  return { ...r, situacao: "excede", quadros: acima ? Math.ceil(Math.round((r.n - r.max) / acima * 1000) / 1000) : null };
}

// Monta a pilha e aplica o limite. Sem base ou sem decidir a torre base, limite = null (ainda não dá para cruzar os três).
// Passou do máximo: a configuração volta ancorada e telescopada (e a pilha com a asa), sem depender da tela marcar.
export function montarComLimite(config, dados, linhas, regraTorreBase = null) {
  const decidido = !!config.base && (!!config.torre_base || !!config.sem_torre_base || regraTorreBase === "dispensada");
  const linha = decidido ? acharLimite(linhas, { base: config.base, variante: config.base_variante, torre_base: config.torre_base, torre_base_2: config.torre_base_2 }) : null;
  if (config.ancorada && !config.telescopagem) config = { ...config, telescopagem: true };   // ancorou, precisa da gaiola
  let r = montarPilha(config, dados), limite = decidido ? conferirLimite(r.pilha, linha) : null;
  if (limite?.situacao === "excede" && !(config.telescopagem && config.ancorada)) {
    config = { ...config, ancorada: true, telescopagem: true };
    r = montarPilha(config, dados); limite = conferirLimite(r.pilha, linha);
  }
  return { config, ...r, limite, linha };
}
// Peça do quadro que só entra quando pedida (decisão do usuário: certo na ancoragem = o quadro e a gaiola)
export const ehReforco = nome => /^(REFORCO|OPCIONAL)/.test(semAcento(nome));
// Busca de "Outras peças": por que a peça não entra por ali ("" = pode). Peça de quadro ou de equipamento de telescopagem é reconhecida
// pela raiz do desenho (CXXX.YYY-ZZZ) e vale para as famílias do conjunto dela.
const raiz = cod => { const k = chaveCodigo(cod); return /^C\d{9}/.test(k) ? k.slice(0, 10) : k; };
export function motivoOpcional(peca, conjuntos, familias) {
  if (peca.torre_subclasse === "gaiola" || peca.torre_subclasse === "telescopagem") return "escolha em Telescopagem";
  const fs = lista(familias), r = raiz(peca.codigo);
  const meus = (conjuntos || []).filter(c => (c.pecas || []).some(k => k.codigo_c && raiz(k.codigo_c) === r));
  if (!meus.length || !fs.length) return "";
  const certo = meus.find(c => lista(c.torres).some(t => fs.includes(t)));
  if (!certo) return `não serve às torres desta máquina (é da ${meus.map(c => c.classe).join(", ")})`;
  if (certo.tipo === "equipamento_telescopagem") return "já vem com a gaiola";
  return ehReforco(certo.pecas.find(k => k.codigo_c && raiz(k.codigo_c) === r).nome) ? 'marque "Com reforços" no quadro de ancoragem' : "já vem no quadro completo (Ancorada)";
}
const totalQuadros = config => (config.quadros || []).reduce((t, q) => t + (Number(q.qtd) || 0), 0);
export const faltaQuadro = config => (config.ancorada && !totalQuadros(config) ? ["escolha o quadro de ancoragem"] : []);
// Opcionais da ancoragem que o usuário quer lembrar
export function lembretesAncoragem(config) {
  if (!config.ancorada) return [];
  const o = (config.opcionais || []).map(x => semAcento(x.descricao)), a = [];
  if (!(config.quadros || []).some(q => q.reforco) && !o.some(t => /REFORCO/.test(t))) a.push("reforços do quadro");
  if (!o.some(t => /TIRANTE|BARRA DE AN|VIGA/.test(t))) a.push("vigas ou tirantes");
  if (!o.some(t => /SAPATA/.test(t))) a.push("sapatas");
  return a.length ? [`Ancoragem, confira se vai precisar de: ${a.join(", ")}.`] : [];
}
const br = v => String(v).replace(".", ",");
export const textoAbaixo = l => `torres abaixo do mínimo da tabela: ${br(l.n)} de ${br(l.min)} (em torres de ${br(l.multiplo_m)} m)`;
// Falta de dado aqui só avisa: a Engenharia marca à mão se é ancorada, como antes da tabela.
export function avisosLimite({ config, pilha, limite, linha }) {
  if (!limite || !pilha.some(e => e.papel === "torre")) return [];
  const s = limite.situacao, a = [], semAsa = !pilha.some(e => e.papel === "asa");
  if (s === "transicao") return [...(config.telescopagem && semAsa && !config.sem_asa ? ["Telescopada sem elemento asa: a Engenharia confirma."] : []), "Com transição, o limite de torres da tabela não vale: a Engenharia define se é ancorada."];
  if (config.com_asa && semAsa && !config.telescopagem) a.push("Sem elemento asa: a configuração padrão desta grua leva a asa.");
  if (s === "sem_tabela") return [...a, "Sem limite de torres cadastrado para esta grua, base e torre base: marque à mão se é ancorada."];
  if (s === "sem_maximo") a.push("Informe o máximo de torres desta combinação; até lá, marque à mão se é ancorada.");
  if (linha?.obs) a.push(`Limite de torres: ${linha.obs}.`);
  if (s === "excede") {
    const tem = totalQuadros(config);
    if (limite.quadros == null) a.push("Informe quantas torres podem ficar acima do quadro de ancoragem: a quantidade de quadros não foi calculada.");
    else if (tem < limite.quadros) a.push(`Quadros de ancoragem: a tabela pede ${limite.quadros}, a configuração tem ${tem}.`);
  }
  return a;
}

const nome = e => e.rotulo || e.papel;

// Confere a pilha (de baixo para cima) e o topo contra o modelo; soma a altura útil.
export function validarPilha(pilha, { torresAceitas = [], telescopagem = false, gaiola = null, ancorada = false, semTorreBase = false, torreBase = null, asaDispensada = false } = {}) {
  const erros = [], informe = [];
  if (!pilha.length) erros.push("monte a pilha: base e torres");
  if (!pilha.some(e => e.papel === "base")) informe.push("escolha a base (carro inferior, chumbador ou cruciforme)");
  // torreBase = regra do carro (base_tipos.torre_base): "dispensada" (500HC: torre direto no carro), "obrigatoria" (630 EC-H)
  // ou vazio (só fica sem torre base por escolha explícita). O encaixe torre × base é conferido abaixo em todos os casos.
  if (!pilha.some(e => e.papel === "torre_base")) {
    if (torreBase === "obrigatoria") informe.push(`escolha a torre base: ${nome(pilha.find(e => e.papel === "base") || { papel: "esta base" })} exige`);
    else if (!semTorreBase && torreBase !== "dispensada") informe.push("escolha a torre base (ou marque \"Sem torre base\", se a torre vai direto na base)");
    else if (!pilha.some(e => e.papel === "torre")) informe.push("escolha a torre que vai direto na base");
  }
  for (const e of pilha) if (!(e.qtd > 0)) erros.push(`${nome(e)}: quantidade`);
  // Encaixe entre peças vizinhas (a mesma peça repetida também precisa encaixar nela mesma)
  const seq = [];
  pilha.forEach(e => { for (let i = 0; i < Math.max(1, e.qtd); i++) seq.push(e); });
  for (let i = 1; i < seq.length; i++) {
    const de = seq[i - 1], em = seq[i];
    if (de === em && i > 1 && seq[i - 2] === em) continue;   // já conferido
    const r = encaixa(de.sno, em.snu);
    if (r === false) erros.push(`${nome(em)} não encaixa sobre ${nome(de)} (em cima de ${nome(de)}: ${de.sno.join("; ")}; ${nome(em)} aceita embaixo: ${em.snu.join("; ")})`);
    else if (r === null) informe.push(`informe o encaixe entre ${nome(de)} e ${nome(em)} (${!de.sno.length ? `"em cima pode ir" de ${nome(de)}` : `"embaixo pode ficar" de ${nome(em)}`})`);
  }
  const topo = seq[seq.length - 1];
  if (topo) {
    const r = encaixa(topo.sno, torresAceitas);
    if (r === false) erros.push(`a grua não encaixa sobre ${nome(topo)} (grua aceita: ${lista(torresAceitas).join("; ")}; em cima de ${nome(topo)}: ${topo.sno.join("; ")})`);
    else if (r === null) informe.push(!lista(torresAceitas).length ? "informe as famílias de torre que a grua aceita (Composição da máquina)"
      : `informe o "em cima pode ir" de ${nome(topo)}`);
  }
  // Telescopagem: asa e gaiola que abrace a família de alguma torre da pilha
  if (telescopagem) {
    // Com transição a asa pode sair (configuração especial): só avisa, em avisosLimite
    // asaDispensada = a gaiola acopla na mesa de giro (relacao_abas.asa_dispensada)
    if (!asaDispensada && !pilha.some(e => e.papel === "asa" || e.subclasse === "adaptador")) informe.push("escolha o elemento asa da telescopagem");
    if (!gaiola) informe.push("escolha a gaiola de telescopagem");
    else {
      const familias = [...new Set(pilha.filter(e => e.papel === "torre" || e.papel === "torre_base").map(e => e.torre_tipo).filter(Boolean))];
      const abraca = lista(gaiola.sno);
      if (!abraca.length) informe.push(`informe em que torres a gaiola ${gaiola.rotulo || gaiola.codigo} abraça`);
      else if (!familias.length) informe.push("informe o tipo das torres (Cadastros → Peças) para conferir a gaiola");
      else if (!familias.some(f => abraca.includes(f))) erros.push(`a gaiola ${gaiola.rotulo || gaiola.codigo} não serve às torres ${familias.join("; ")} (abraça: ${abraca.join("; ")})`);
    }
  }
  // Altura
  const faltam = pilha.filter(e => e.heff_m == null).map(nome);
  const altura_m = faltam.length || !pilha.length ? null
    : Math.round(pilha.reduce((t, e) => t + e.heff_m * e.qtd, 0) * 1000) / 1000;
  if (faltam.length) informe.push(`informe a altura útil de: ${faltam.join(", ")}`);
  return { valida: !erros.length && !informe.length, erros, informe, altura_m, ancorada: !!ancorada };
}

// Opções de peça que podem ir acima (pelo sno de baixo) ou abaixo (pelo snu de cima). Sem dado = fora, com contagem.
export function opcoesAcima(pecas, snoDeBaixo, filtro = () => true) {
  return pecas.filter(filtro).filter(p => encaixa(snoDeBaixo, p.snu) === true);
}
export function opcoesAbaixo(pecas, snuDeCima, filtro = () => true) {
  return pecas.filter(filtro).filter(p => encaixa(p.sno, snuDeCima) === true);
}

// Resumo da máquina (cartão e lista resumida)
// gancho_m = do topo da torre até o gancho, por modelo (relacao_abas.gancho_m); sem ele a altura do gancho fica null
// limite = conferirLimite(): só entra no resumo quando informado
export function resumoMaquina(config, validacao, base, gancho_m = null, limite = null) {
  const telesc = !!config.telescopagem;
  return {
    modelo: config.modelo || "", lanca_m: config.lanca_m ?? null, altura_m: validacao.altura_m,
    gancho_m: validacao.altura_m == null || gancho_m == null ? null : Math.round((validacao.altura_m + Number(gancho_m)) * 1000) / 1000,
    ancorada: !!config.ancorada, base: config.base || "", base_rotulo: base?.rotulo || config.base || "", base_variante: base?.variante || "", tipo_base: base?.tipo || null,
    movel: base ? (base.movel == null ? null : !!base.movel) : null, telescopagem: telesc,
    ...(base?.movel && Number(config.trilho_m) > 0 ? { trilho_m: Number(config.trilho_m) } : {}),
    valida: validacao.valida, pendencias: validacao.erros.length + validacao.informe.length,
    pendencias_lista: [...validacao.erros, ...validacao.informe],
    ...(limite ? { torres: limite } : {}),
  };
}

// GT que vai para a obra: a Engenharia escolhe e diz o motivo, ou deixa para a operação definir na AS (gt_obra = "AS")
export function faltaGt(config, gts = null) {
  const gt = String(config.gt_obra || "").trim();
  if (!gt) return ["escolha a GT da obra, ou deixe para a operação definir na AS"];
  if (gt === "AS") return [];
  if (gts && !gts.includes(gt)) return [`a ${gt} não é deste modelo ou não está disponível: escolha outra`];
  return String(config.gt_motivo || "").trim() ? [] : [`diga por que a ${gt} foi escolhida`];
}

// Base sobre trilho: os metros são da Engenharia; o preço, a proposta e a AS leem daqui
export const faltaTrilho = (config, base) => (base?.movel && !(Number(config.trilho_m) > 0) ? ["informe os metros de trilho (base sobre trilho)"] : []);

// Grua automontável (71 k, 81 k, 120 k): sem torre por elementos e com base própria. A lança sai da lista do modelo e a altura do gancho é a do catálogo, informada pela
// Engenharia (não há de onde calcular). Mesmo formato de validação e resumo das outras, para o projeto, o preço e a aprovação não precisarem saber a diferença.
export function montarAutomontavel(config, { lancas = [], extra = [] } = {}) {
  const n = v => { const x = v == null || v === "" ? NaN : Number(String(v).replace(",", ".").replace(/m$/i, "")); return Number.isFinite(x) ? x : null; };
  const lanca = n(config.lanca_m), gancho = n(config.gancho_digitado), erros = [], informe = [];
  if (lanca == null) informe.push("escolha a lança");
  else if (!lancas.some(l => n(l) === lanca)) erros.push(`lança de ${br(lanca)} m não existe neste modelo`);
  if (gancho == null) informe.push("informe a altura do gancho (catálogo da grua)");
  else if (gancho <= 0) erros.push("a altura do gancho precisa ser maior que zero");
  informe.push(...extra);
  const validacao = { valida: !erros.length && !informe.length, erros, informe, altura_m: null };
  const resumo = resumoMaquina({ modelo: config.modelo, lanca_m: lanca }, validacao, null);
  return { validacao, resumo: { ...resumo, automontavel: true, gancho_m: gancho > 0 ? gancho : null, base_rotulo: "Própria da grua", tipo_base: "propria", movel: false } };
}

// Grupos da RELAÇÃO que o configurador escolhe à parte (não entram como parte fixa da grua)
export function grupoEscolhido(grupo) {
  if (categoriaDoGrupo(grupo)) return true;   // torre, adaptador, chumbador, carro inferior/truck/pés fixos/cruciforme
  return /GAIOLA|ANCORAGEM|TELESCOP/.test(semAcento(grupo));
}

// Lista de peças: parte fixa da RELAÇÃO na lança + contrapeso (tabela do usuário, _shared/contrapeso.mjs) + pilha + base (config_regras base/lastro) + gaiola + opcionais.
// relacaoItens: [{codigo, descricao, grupo, linha, gt, qtd: {"75m": 1}}] · regras: config_regras do modelo
export function listaPecas(config, { relacaoItens = [], regras = [], pecas = {}, pilha = [], avisoContrapeso = null }) {
  const avisos = [];
  const itens = new Map();
  const somar = (codigo, qtd, origem, extra = {}) => {
    const k = chaveCodigo(codigo);
    if (!k || !(qtd > 0)) return;
    const p = pecas[k] || {};
    const ja = itens.get(k);
    if (ja) { ja.qtd += qtd; if (!ja.origens.includes(origem)) ja.origens.push(origem); return; }
    itens.set(k, { codigo: k, codigoExib: p.codigo_exibicao || extra.codigoExib || String(codigo), descricao: p.descricao || extra.descricao || "",
                   grupo: extra.grupo || "", origens: [origem], qtd, peso_kg: p.peso_kg == null ? null : Number(p.peso_kg) });
  };
  const lanca = numLanca(config.lanca_m);
  let fixas = 0;
  relacaoItens.forEach(it => {
    if (it.gt) return;   // peça de uma unidade (GT) só: o projeto não escolhe GT
    if (grupoEscolhido(it.grupo) || ehContrapeso(it.grupo)) return;
    const col = Object.keys(it.qtd || {}).find(k => lanca != null && Math.abs(numLanca(k) - lanca) < 0.01);
    const q = col ? Number(it.qtd[col]) : 0;
    if (q > 0) { somar(it.codigo, q, "grua", { descricao: it.descricao, grupo: it.grupo }); fixas++; }
  });
  if (config.modelo && lanca != null && !fixas) avisos.push(`Nenhuma peça da RELAÇÃO para ${config.modelo} com lança de ${lanca} m`);
  if (config.modelo && lanca != null) {
    const cp = contrapesoDaLanca(regras, lanca, avisoContrapeso);
    avisos.push(...cp.avisos);
    cp.itens.forEach(c => somar(c.codigo, c.qtd, "grua", { grupo: "CONTRA-PESO" }));
  }
  pilha.filter(e => e.papel !== "base" && e.codigo).forEach(e =>
    somar(e.codigo, e.qtd, e.papel === "asa" ? "telescopagem" : "torre", { grupo: e.papel === "torre_base" ? "TORRE BASE" : "TORRE" }));
  const norm = v => semAcento(v).replace(/\s+/g, " ").trim();
  if (config.base) {
    const daBase = regras.filter(r => r.componente === "base" && norm(r.base) === norm(config.base));
    if (!daBase.length) avisos.push(`Sem peças cadastradas para a base "${config.base}" (Base de Dados Grua)`);
    daBase.forEach(r => somar(r.codigo, Number(r.quantidade), "base", { grupo: "BASE" }));
    if (config.lastro_t != null && config.lastro_t !== "") {
      const lastro = regras.filter(r => r.componente === "lastro" && Math.abs(Number(r.lastro_t) - Number(config.lastro_t)) < 0.01 &&
                                        (!r.base || norm(r.base) === norm(config.base)));
      if (!lastro.length) avisos.push(`Sem regra de lastro para ${config.lastro_t} t`);
      lastro.forEach(r => somar(r.codigo, Number(r.quantidade), "lastro", { grupo: "LASTRO" }));
    }
  }
  if (config.telescopagem && config.gaiola) somar(config.gaiola, 1, "telescopagem", { grupo: "GAIOLA" });
  (config.opcionais || []).forEach(o => somar(o.codigo, Number(o.qtd), o.origem || "opcional", { descricao: o.descricao, grupo: o.grupo || "OPCIONAL" }));
  for (const it of itens.values()) if (!pecas[it.codigo]) avisos.push(`${it.codigoExib}: sem cadastro de produto`);
  return { itens: [...itens.values()], avisos };
}

// Coluna "disponível" (statusPorCodigo de _shared/dashboard.mjs). semSaldo = livro vazio: não dá para conferir.
export function conferirEstoque(itens, status, semSaldo) {
  return itens.map(it => {
    const s = status[it.codigo];
    const disponivel = semSaldo ? null : (s ? s.disponivel : 0);
    return { ...it, disponivel, falta: disponivel == null ? null : Math.max(0, it.qtd - disponivel) };
  });
}
