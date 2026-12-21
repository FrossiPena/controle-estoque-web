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
export const rotuloEtapa = id => ETAPAS.find(e => e.id === id)?.rotulo || id;

// Coluna do cartão no quadro da Engenharia (null = não aparece lá)
export function colunaEngenharia(p) {
  if (["dados_iniciais", ...ENCERRADAS].includes(p.etapa)) return null;
  return p.status === "pendencia" ? "pendencia" : p.status === "configurado" ? "devolvido" : "recebido";
}

// texto: null = não pede; "opcional" / "obrigatorio" = abre a caixa com a pergunta. avisa = grupo do sino.
const A = [
  { id: "pedir", quadro: "comercial", grupo: "comercial", de: ["dados_iniciais"], para: "aguardando_engenharia", rotulo: "Pedir à Engenharia",
    texto: "opcional", pergunta: "Observação para a Engenharia (altura, prazo, restrições da obra…)", avisa: "engenharia" },
  { id: "aprovacao", quadro: "comercial", grupo: "comercial", de: ["elaboracao"], para: "aguardando_aprovacao", rotulo: "Enviar para aprovação",
    texto: "opcional", pergunta: "Observação para quem aprova", avisa: "admin" },
  { id: "aprovar", quadro: "comercial", grupo: "admin", de: ["aguardando_aprovacao"], para: "envio", rotulo: "Aprovar", texto: null, avisa: "comercial" },
  { id: "devolver", quadro: "comercial", grupo: "admin", de: ["aguardando_aprovacao"], para: "elaboracao", rotulo: "Devolver à elaboração",
    texto: "obrigatorio", pergunta: "O que precisa mudar na proposta?", avisa: "comercial" },
  { id: "enviada", quadro: "comercial", grupo: "comercial", de: ["envio"], para: "followup", rotulo: "Proposta enviada", texto: null },
  { id: "revisar", quadro: "comercial", grupo: "comercial", de: ["elaboracao", "envio", "followup"], para: "revisao", rotulo: "Pedir revisão",
    texto: "obrigatorio", pergunta: "O que mudou ou o que o cliente pediu?" },
  { id: "retornar", quadro: "comercial", grupo: "comercial", de: ["revisao"], para: "aguardando_engenharia", rotulo: "Retornar (nova revisão)",
    texto: "obrigatorio", pergunta: "O que a Engenharia deve rever nesta proposta?", avisa: "engenharia" },
  { id: "fork", quadro: "comercial", grupo: "comercial", de: ["revisao"], para: null, rotulo: "Fork (proposta em paralelo)",
    texto: "obrigatorio", pergunta: "O que muda na proposta nova? A atual continua como está.", avisa: "engenharia" },
  { id: "preparar", quadro: "comercial", grupo: "comercial", de: ["followup"], para: "preparar_as", rotulo: "Preparar AS", texto: null },
  { id: "emitir", quadro: "comercial", grupo: "comercial", de: ["preparar_as"], para: "emitir_as", rotulo: "Emitir AS", texto: null },
  { id: "perder", quadro: "comercial", grupo: "comercial", de: ETAPAS.map(e => e.id).filter(e => !ENCERRADAS.includes(e)), para: "perdido",
    rotulo: "Perdido", texto: "obrigatorio", pergunta: "Motivo da perda" },
  { id: "reabrir", quadro: "comercial", grupo: "admin", de: ["perdido"], para: null, rotulo: "Reabrir", texto: "obrigatorio", pergunta: "Por que reabrir?" },
  { id: "pendencia", quadro: "engenharia", grupo: "engenharia", col: ["recebido"], para: "pendencia", rotulo: "Falta informação do Comercial",
    texto: "obrigatorio", pergunta: "O que falta para dimensionar?", avisa: "comercial" },
  { id: "responder", quadro: "engenharia", grupo: "comercial", col: ["pendencia"], para: "recebido", rotulo: "Responder a pendência",
    texto: "obrigatorio", pergunta: "Resposta à Engenharia", avisa: "engenharia" },
  { id: "retomar", quadro: "engenharia", grupo: "engenharia", col: ["pendencia"], para: "recebido", rotulo: "Retomar sem resposta",
    texto: "obrigatorio", pergunta: "Como a pendência foi resolvida?", avisa: "comercial" },
];
const serve = (a, p) => (a.quadro === "comercial" ? a.de.includes(p.etapa) : a.col.includes(colunaEngenharia(p)));

// Ações que este usuário pode fazer neste cartão (a tela desenha só o que vier daqui)
export const acoesDoCartao = (p, papeis) => A.filter(a => serve(a, p) && pode(papeis, a.grupo))
  .map(({ id, quadro, para, rotulo, texto, pergunta }) => ({ id, quadro, para, rotulo, texto, pergunta: pergunta || "" }));

// Confere a passagem e devolve o que muda: { acao, mudancas } ou { erro }. Fork: mudancas = as do cartão original.
export function aplicarAcao(p, idAcao, texto, papeis) {
  const a = A.find(x => x.id === idAcao);
  if (!a) return { erro: "ação inválida" };
  if (!serve(a, p)) return { erro: `"${a.rotulo}" não vale para um cartão em ${rotuloEtapa(p.etapa)} (atualize a tela)` };
  if (!pode(papeis, a.grupo)) return { erro: `sem permissão (precisa de: ${a.grupo})`, semPermissao: true };
  if (a.texto === "obrigatorio" && !String(texto || "").trim()) return { erro: `informe: ${a.pergunta}` };
  const m = {};
  if (a.quadro === "comercial") m.etapa = a.para;
  if (a.id === "pedir" || a.id === "retornar") m.status = "solicitado";
  if (a.id === "revisar") m.etapa_antes_revisao = p.etapa;
  if (a.id === "fork") m.etapa = p.etapa_antes_revisao || "elaboracao";
  if (a.id === "perder") { m.etapa_antes_perda = p.etapa; m.motivo_perda = String(texto).trim(); }
  if (a.id === "reabrir") { m.etapa = p.etapa_antes_perda || "elaboracao"; m.etapa_antes_perda = null; m.motivo_perda = null; }
  if (a.id === "pendencia") m.status = "pendencia";
  if (a.id === "responder" || a.id === "retomar") m.status = "em_engenharia";
  return { acao: a, mudancas: m };
}
