// Contrapeso da contralança, por lança (funções puras, Deno e Node).
// Fonte única: a tabela do usuário, aba "Contra-Peso" da Base de Dados Grua (config_regras, componente "contrapeso").
// A RELAÇÃO não entra (decisão do usuário, 2026-12-24): na 110 ela não tem a quantidade, e a lista saía sem contrapeso e sem aviso.
export const ehContrapeso = grupo => /^\s*contra.?peso/i.test(String(grupo || ""));

// regras: config_regras do modelo · aviso: texto do cadastro do modelo ("conferir no manual…"), quando houver
// → { itens: [{ codigo, qtd }], avisos }
export function contrapesoDaLanca(regras, lanca, aviso) {
  const qtd = new Map(), avisos = [], l = Number(lanca);
  if (lanca == null || lanca === "" || !Number.isFinite(l)) return { itens: [], avisos };
  regras.filter(r => r.componente === "contrapeso" && r.lanca_m != null && Math.abs(Number(r.lanca_m) - l) < 0.01 && Number(r.quantidade) > 0).forEach(r => {
    const q = Number(r.quantidade);
    // A 85 EC-B tem uma tabela por GT: iguais, contam uma vez; diferentes, avisa em vez de somar
    if (qtd.has(r.codigo) && qtd.get(r.codigo) !== q) avisos.push(`Contrapeso ${r.codigo}: quantidades diferentes entre as tabelas do modelo (${qtd.get(r.codigo)} e ${q})`);
    else qtd.set(r.codigo, q);
  });
  if (!qtd.size) avisos.push(`Sem contrapeso cadastrado para a lança de ${String(l).replace(".", ",")} m: conferir no manual da grua`);
  else if (aviso) avisos.push(aviso);
  return { itens: [...qtd].map(([codigo, q]) => ({ codigo, qtd: q })), avisos };
}
