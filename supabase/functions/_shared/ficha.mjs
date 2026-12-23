// Condições da proposta (funções puras; Deno e Node): quais perguntas valem, o que falta e o que fugiu do padrão.
// linha = estoque.ficha_linhas; respostas = { linha_id: { resposta, origem } }; contexto = { movel, ancorada, servico } das gruas da revisão (null = ainda não se sabe → pergunta)
export const EDITAVEL = ["dados_iniciais", "aguardando_engenharia", "elaboracao", "revisao"];   // depois disso, só devolvendo a proposta
export const valeLinha = (l, contexto = {}) => l.ativo !== false && Object.entries(l.se || {}).every(([k, v]) => contexto[k] == null || contexto[k] === v);

export function montarFicha(linhas, respostas = {}, contexto = {}) {
  const itens = linhas.filter(l => valeLinha(l, contexto)).sort((a, b) => a.ordem - b.ordem).map(l => {
    const r = respostas[l.id], valor = r?.resposta ?? l.padrao ?? null;
    return { id: l.id, bloco: l.bloco, rotulo: l.rotulo, tipo: l.tipo, opcoes: l.opcoes || [], outro: !!l.outro, padrao: l.padrao ?? null, obrigatoria: l.obrigatoria !== false, nota: l.nota || "",
      na_proposta: l.na_proposta || "", na_as: l.na_as || "", valor, situacao: valor == null ? (l.obrigatoria === false ? "opcional" : "falta") : l.padrao == null ? "respondido" : valor === l.padrao ? "padrao" : "fora" };
  });
  return { itens, faltam: itens.filter(i => i.situacao === "falta").map(i => ({ id: i.id, bloco: i.bloco, rotulo: i.rotulo })),
           fora: itens.filter(i => i.situacao === "fora").map(i => ({ id: i.id, rotulo: i.rotulo, valor: textoResposta(i, i.valor), padrao: textoResposta(i, i.padrao) })) };
}
export const textoResposta = (l, v) => (v == null ? "" : l.tipo === "quem" ? { R: "Real", C: "Cliente" }[v] || v : v);

// Confere o que chegou da tela; vazio apaga a resposta (volta ao padrão). Devolve { valor } ou { erro }
export function lerResposta(l, v) {
  const t = String(v ?? "").trim(); if (!t) return { valor: null };
  const bom = l.tipo === "quem" ? ["R", "C"].includes(t) : l.tipo === "sim" ? ["Sim", "Não"].includes(t) : l.tipo === "lista" ? l.opcoes.includes(t) || l.outro : true;
  if (!bom) return { erro: `${l.rotulo}: resposta inválida` };
  return t.length > 500 ? { erro: `${l.rotulo}: texto longo demais (até 500 letras)` } : { valor: t };
}
