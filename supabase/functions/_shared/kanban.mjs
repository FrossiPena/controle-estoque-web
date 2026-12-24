// Kanban de propostas (funções puras; Deno e Node). Cartão = linha de estoque.projetos (uma proposta de uma obra).
// Dois quadros sobre o mesmo cartão: etapa (Comercial) e status (Engenharia). Passagens definidas pelo usuário em 2026-12-21:
//   Dados iniciais → Aguardando engenharia → Elaboração → Aguardando aprovação (só o admin aprova) → Envio → Follow-up →
//   Preparar AS → Emitir AS. Revisão: volta à Engenharia (mesmo cartão) ou fork (proposta nova em paralelo); toda revisão
//   passa pela Engenharia. Perdido não vai para Emitir AS (só o admin reabre, na etapa em que estava).
import { pode } from "./acesso.mjs";

export const ETAPAS = [
  ["dados_iniciais", "Dados iniciais"], ["aguardando_engenharia", "Aguardando engenharia"], ["elaboracao", "Elaboração da proposta"],
  ["aguardando_aprovacao", "Aguardando aprovação"], ["envio", "Envio da proposta"], ["revisao", "Revisão"], ["followup", "Follow-up"],
  ["preparar_as", "Preparar AS"], ["emitir_as", "Emitir AS"], ["perdido", "Perdido"],
].map(([id, rotulo]) => ({ id, rotulo }));
export const COLUNAS_ENG = [
  ["recebido", "Recebido do comercial"], ["pendencia", "Aguardando pendência comercial"], ["devolvido", "Devolvido ao comercial"],
].map(([id, rotulo]) => ({ id, rotulo }));
export const ENCERRADAS = ["perdido", "emitir_as"];   // a obra pode receber outra proposta
export const GANHAS = ["preparar_as", "emitir_as"];    // depois do aceite do cliente
export const MOTIVOS_PERDA = [
  ["preco", "Preço"], ["prazo", "Prazo"], ["sem_equipamento", "Sem equipamento disponível"], ["obra_cancelada", "Obra cancelada"], ["outro", "Outro"],
].map(([id, rotulo]) => ({ id, rotulo }));
export const TIPOS_ATIVIDADE = [
  ["ligacao", "Ligação"], ["visita", "Visita"], ["email", "E-mail"], ["reuniao", "Reunião"], ["outro", "Outro"],
].map(([id, rotulo]) => ({ id, rotulo }));
export const rotuloEtapa = id => ETAPAS.find(e => e.id === id)?.rotulo || id;

// Coluna do cartão no quadro da Engenharia (null = não aparece lá)
export function colunaEngenharia(p) {
  if (["dados_iniciais", ...ENCERRADAS].includes(p.etapa)) return null;
  return p.status === "pendencia" ? "pendencia" : p.status === "configurado" ? "devolvido" : "recebido";
}

// texto: null = não pede; "opcional" / "obrigatorio" = abre a caixa com a pergunta. avisa = grupo do sino.
// campos: o que mais a passagem pede. tipo texto | data | lista | sim. quando "futura" (hoje ou depois) / "passada" (hoje ou antes).
// Validade sugerida: 15 dias, do item 11 do FORM.246 Rev.06.
const SO_COMERCIAL = { id: "so_comercial", tipo: "sim", rotulo: "Só preço ou texto: a máquina não muda" };
const A = [
  { id: "pedir", quadro: "comercial", grupo: "comercial", de: ["dados_iniciais"], para: "aguardando_engenharia", rotulo: "Pedir à Engenharia",
    texto: "opcional", pergunta: "Observação para a Engenharia (altura, prazo, restrições da obra…)", avisa: "engenharia" },
  { id: "aprovacao", quadro: "comercial", grupo: "comercial", de: ["elaboracao"], para: "aguardando_aprovacao", rotulo: "Enviar para aprovação",
    texto: "opcional", pergunta: "Observação para quem aprova", avisa: "admin" },
  { id: "aprovar", quadro: "comercial", grupo: "admin", de: ["aguardando_aprovacao"], para: "envio", rotulo: "Aprovar", texto: null, avisa: "comercial" },
  { id: "devolver", quadro: "comercial", grupo: "admin", de: ["aguardando_aprovacao"], para: "elaboracao", rotulo: "Devolver à elaboração",
    texto: "obrigatorio", pergunta: "O que precisa mudar na proposta?", avisa: "comercial" },
  { id: "enviada", quadro: "comercial", grupo: "comercial", de: ["envio"], para: "followup", rotulo: "Proposta enviada", texto: null,
    campos: [{ id: "validade_em", tipo: "data", rotulo: "Proposta válida até", quando: "futura", sugestaoDias: 15 },
             { id: "proxima_acao", tipo: "texto", rotulo: "Próxima ação", obrigatorio: true, exemplo: "Ligar para saber se recebeu" },
             { id: "proxima_acao_em", tipo: "data", rotulo: "Data da próxima ação", obrigatorio: true, quando: "futura" }] },
  { id: "revisar", quadro: "comercial", grupo: "comercial", de: ["elaboracao", "envio", "followup", "preparar_as", "emitir_as"], para: "revisao", rotulo: "Pedir revisão",
    texto: "obrigatorio", pergunta: "O que mudou ou o que o cliente pediu?" },
  { id: "retornar", quadro: "comercial", grupo: "comercial", de: ["revisao"], para: "aguardando_engenharia", rotulo: "Retornar (nova revisão)",
    texto: "obrigatorio", pergunta: "O que mudou nesta proposta?", campos: [SO_COMERCIAL], avisa: "engenharia" },
  { id: "fork", quadro: "comercial", grupo: "comercial", de: ["revisao"], para: null, rotulo: "Fork (proposta em paralelo)",
    texto: "obrigatorio", pergunta: "O que muda na proposta nova? A atual continua como está.", campos: [SO_COMERCIAL], avisa: "engenharia" },
  { id: "preparar", quadro: "comercial", grupo: "comercial", de: ["followup"], para: "preparar_as", rotulo: "Cliente aceitou: preparar AS", texto: null,
    campos: [{ id: "aceite_em", tipo: "data", rotulo: "Data do aceite", obrigatorio: true, quando: "passada", sugestaoDias: 0 },
             { id: "aceite_por", tipo: "texto", rotulo: "Quem aceitou pelo cliente", obrigatorio: true },
             { id: "aceite_doc", tipo: "texto", rotulo: "Endereço de rede do documento de aceite", obrigatorio: true, exemplo: "\\\\servidor\\comercial\\obra\\aceite.pdf" }] },
  // tela: feita na aba da proposta, não por aqui (a AS só sai com tudo preenchido)
  { id: "emitir", quadro: "comercial", grupo: "comercial", de: ["preparar_as"], para: "emitir_as", rotulo: "Emitir AS", texto: null, tela: "as" },
  { id: "perder", quadro: "comercial", grupo: "comercial", de: ETAPAS.map(e => e.id).filter(e => !ENCERRADAS.includes(e)), para: "perdido",
    rotulo: "Perdido", texto: "opcional", pergunta: "Detalhes da perda",
    campos: [{ id: "motivo_tipo", tipo: "lista", rotulo: "Motivo da perda", obrigatorio: true, opcoes: MOTIVOS_PERDA },
             { id: "concorrente", tipo: "texto", rotulo: "Concorrente que ganhou, se souber" }] },
  { id: "reabrir", quadro: "comercial", grupo: "admin", de: ["perdido"], para: null, rotulo: "Reabrir", texto: "obrigatorio", pergunta: "Por que reabrir?" },
  // Revisão pedida como "só preço ou texto": a função confere que nenhuma máquina mudou e confirma a revisão
  { id: "sem_mudanca", quadro: "engenharia", grupo: "engenharia", col: ["recebido"], se: p => !!p.so_comercial, para: "devolvido",
    rotulo: "Sem mudança técnica: devolver", texto: null },
  { id: "pendencia", quadro: "engenharia", grupo: "engenharia", col: ["recebido"], para: "pendencia", rotulo: "Falta informação do Comercial",
    texto: "obrigatorio", pergunta: "O que falta para dimensionar?", avisa: "comercial" },
  { id: "responder", quadro: "engenharia", grupo: "comercial", col: ["pendencia"], para: "recebido", rotulo: "Responder a pendência",
    texto: "obrigatorio", pergunta: "Resposta à Engenharia", avisa: "engenharia" },
  { id: "retomar", quadro: "engenharia", grupo: "engenharia", col: ["pendencia"], para: "recebido", rotulo: "Retomar sem resposta",
    texto: "obrigatorio", pergunta: "Como a pendência foi resolvida?", avisa: "comercial" },
];
const serve = (a, p) => (a.quadro === "comercial" ? a.de.includes(p.etapa) : a.col.includes(colunaEngenharia(p))) && (!a.se || a.se(p));

// Campos de uma passagem neste cartão. Aceite de proposta com mais de uma opção: qual delas (p.opcoes_proposta = opções da última proposta emitida)
const camposDe = (a, p) => (a.id === "preparar" && p.opcoes_proposta?.length > 1 ? [{ id: "opcao", tipo: "lista", rotulo: "Opção que o cliente aceitou", obrigatorio: true, opcoes: p.opcoes_proposta }, ...a.campos] : a.campos || []);

// Ações que este usuário pode fazer neste cartão (a tela desenha só o que vier daqui)
export const acoesDoCartao = (p, papeis) => A.filter(a => serve(a, p) && pode(papeis, a.grupo))
  .map(a => ({ id: a.id, quadro: a.quadro, para: a.para, rotulo: a.rotulo, texto: a.texto, pergunta: a.pergunta || "", campos: camposDe(a, p), ...(a.tela ? { tela: a.tela } : {}) }));

// Data "AAAA-MM-DD" que existe no calendário
export function dataValida(v) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(v ?? ""))) return false;
  const d = new Date(v + "T00:00:00Z");
  return !isNaN(d) && d.toISOString().slice(0, 10) === v;
}
const ptData = v => String(v).split("-").reverse().join("/");

// Confere os campos pedidos por uma passagem (ou por um formulário): { valores } ou { erro }. hoje = "AAAA-MM-DD" (Brasília)
export function lerCampos(defs, dados, hoje) {
  const valores = {};
  for (const d of defs || []) {
    if (d.tipo === "sim") { valores[d.id] = (dados || {})[d.id] === true; continue; }
    const v = String((dados || {})[d.id] ?? "").trim();
    if (!v) { if (d.obrigatorio) return { erro: `informe: ${d.rotulo}` }; valores[d.id] = null; continue; }
    if (d.tipo === "lista" && !d.opcoes.some(o => o.id === v)) return { erro: `${d.rotulo}: opção inválida` };
    if (d.tipo === "data") {
      if (!dataValida(v)) return { erro: `${d.rotulo}: data inválida` };
      if (hoje && d.quando === "futura" && v < hoje) return { erro: `${d.rotulo}: ${ptData(v)} já passou` };
      if (hoje && d.quando === "passada" && v > hoje) return { erro: `${d.rotulo}: ${ptData(v)} ainda não chegou` };
    }
    valores[d.id] = v;
  }
  return { valores };
}

// Alertas do cartão no quadro do Comercial. avisoDias = antecedência da validade (null = só avisa no dia em que vence)
export function alertasDoCartao(p, hoje, avisoDias = null) {
  if (ENCERRADAS.includes(p.etapa) || emEspera(p, hoje)) return [];
  const out = [], dias = d => Math.round((Date.parse(d) - Date.parse(hoje)) / 864e5);
  if (p.proxima_acao_em) {
    const n = dias(p.proxima_acao_em);
    if (n < 0) out.push({ tipo: "vencida", texto: `Ação atrasada ${-n} dia(s): ${p.proxima_acao || ""}`.trim() });
    else if (n === 0) out.push({ tipo: "hoje", texto: `Hoje: ${p.proxima_acao || "próxima ação"}` });
  } else if (p.etapa === "followup") out.push({ tipo: "vencida", texto: "Sem próxima ação" });
  if (p.validade_em && !GANHAS.includes(p.etapa)) {
    const n = dias(p.validade_em);
    if (n < 0) out.push({ tipo: "vencida", texto: `Validade da proposta venceu em ${ptData(p.validade_em)}` });
    else if (n === 0) out.push({ tipo: "hoje", texto: "A validade da proposta vence hoje" });
    else if (avisoDias != null && n <= avisoDias) out.push({ tipo: "hoje", texto: `A validade da proposta vence em ${n} dia(s)` });
  }
  return out;
}
export const emEspera = (p, hoje) => !!p.espera_ate && p.espera_ate > hoje && !ENCERRADAS.includes(p.etapa);

// Confere a passagem e devolve o que muda: { acao, mudancas } ou { erro }. Fork: mudancas = as do cartão original.
// dados = campos da passagem (já conferidos voltam em "campos"); hoje = "AAAA-MM-DD"
export function aplicarAcao(p, idAcao, texto, papeis, dados = {}, hoje = null) {
  const a = A.find(x => x.id === idAcao);
  if (!a) return { erro: "ação inválida" };
  if (!serve(a, p)) return { erro: `"${a.rotulo}" não vale para um cartão em ${rotuloEtapa(p.etapa)} (atualize a tela)` };
  if (!pode(papeis, a.grupo)) return { erro: `sem permissão (precisa de: ${a.grupo})`, semPermissao: true };
  if (a.texto === "obrigatorio" && !String(texto || "").trim()) return { erro: `informe: ${a.pergunta}` };
  if (a.id === "preparar" && !p.opcoes_proposta?.length) return { erro: "a AS parte da proposta oficial: emita o PDF na aba Proposta antes de registrar o aceite" };
  const { valores: v, erro } = lerCampos(camposDe(a, p), dados, hoje);
  if (erro) return { erro };
  if (a.id === "perder" && v.motivo_tipo === "outro" && !String(texto || "").trim()) return { erro: "escreva o motivo da perda" };
  const m = {};
  if (a.quadro === "comercial") m.etapa = a.para;
  if (a.id === "pedir" || a.id === "retornar") { m.status = "solicitado"; m.so_comercial = !!v.so_comercial; }
  if (a.id === "enviada") Object.assign(m, v);
  if (a.id === "preparar") {
    const { opcao, ...aceite } = v; Object.assign(m, aceite, { proxima_acao: null, proxima_acao_em: null });   // o follow-up acabou
    v.opcao = opcao || p.opcoes_proposta[0].id;
  }
  if (a.id === "revisar") m.etapa_antes_revisao = p.etapa;
  if (a.id === "fork") m.etapa = p.etapa_antes_revisao || "elaboracao";
  if (a.id === "perder") {
    const t = String(texto || "").trim(), r = MOTIVOS_PERDA.find(x => x.id === v.motivo_tipo).rotulo;
    Object.assign(m, v, { etapa_antes_perda: p.etapa, motivo_perda: v.motivo_tipo === "outro" ? t : t ? `${r}: ${t}` : r, espera_ate: null, espera_motivo: null });
  }
  if (a.id === "reabrir") Object.assign(m, { etapa: p.etapa_antes_perda || "elaboracao", etapa_antes_perda: null, motivo_perda: null, motivo_tipo: null, concorrente: null });
  if (a.id === "pendencia") m.status = "pendencia";
  if (a.id === "responder" || a.id === "retomar") m.status = "em_engenharia";
  return { acao: a, mudancas: m, campos: v };
}
