// Atualiza a cópia do Consolidado (MachineCards, AJUSTE) e da RELAÇÃO no Supabase, que o Consultar ítem lê (v7.10.0).
//   node migracao/planilhas.mjs Consolidado.xlsx RELACAO.xlsx --data AAAA-MM-DD   (dia em que baixou as planilhas do Google)
// 1) mostra o que mudou em relação ao banco; 2) grava migracao/saida/planilhas/carga.sql. NÃO grava no banco: conferir com o usuário e só
// então rodar  npx --yes supabase db query --remote=xmrkwychewovxqsvqxxk --yes -f migracao/saida/planilhas/carga.sql
// Fica o que foi editado ou corrigido no banco: lança máxima, grupo da peça e quantidade na máquina completa (os dois seguem a peça pelo
// código e descrição, mesmo se a linha mudou de lugar). O grupo da planilha só vale para peça nova.
// Linha que sumiu da AJUSTE não é apagada (ela só recebe linhas novas): só avisa. --banco <pasta> lê o banco de JSONs (testes).
import fs from "node:fs";
import path from "node:path";
import { execFileSync, execSync } from "node:child_process";

const args = process.argv.slice(2);
const opcao = n => { const i = args.indexOf(n); return i >= 0 ? args.splice(i, 2)[1] : ""; };
const DATA = opcao("--data"), BANCO = opcao("--banco"), SAIDA = opcao("--saida") || path.join("migracao", "saida", "planilhas");
if (args.length !== 2 || !/^\d{4}-\d{2}-\d{2}$/.test(DATA)) {
  console.error("Uso: node migracao/planilhas.mjs <Consolidado.xlsx> <RELACAO.xlsx> --data AAAA-MM-DD"); process.exit(1);
}
fs.rmSync(SAIDA, { recursive: true, force: true });   // nada de uma carga anterior pode entrar nesta
execFileSync(process.execPath, [path.join("migracao", "converter.mjs"), ...args, "--saida", SAIDA], { stdio: ["ignore", "ignore", "inherit"] });

function lerCsv(arq) {
  const t = fs.readFileSync(arq, "utf8"), linhas = []; let campo = "", linha = [], aspas = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (aspas) { if (c === '"') { if (t[i + 1] === '"') { campo += '"'; i++; } else aspas = false; } else campo += c; }
    else if (c === '"') aspas = true;
    else if (c === ",") { linha.push(campo); campo = ""; }
    else if (c === "\n") { linha.push(campo); linhas.push(linha); linha = []; campo = ""; }
    else campo += c;
  }
  const [cab, ...resto] = linhas;
  return resto.map(l => Object.fromEntries(cab.map((c, i) => [c, l[i] ?? ""])));
}
const REF = "xmrkwychewovxqsvqxxk";
function doBanco(tabela, colunas, ordem) {
  if (BANCO) return JSON.parse(fs.readFileSync(path.join(BANCO, `${tabela}.json`), "utf8"));
  const arq = path.join(SAIDA, "_consulta.sql");
  fs.writeFileSync(arq, `select ${colunas.map(c => c === "datahora" ? "to_char(datahora at time zone 'America/Sao_Paulo','YYYY-MM-DD HH24:MI:SS')||'-03:00' as datahora" : c).join(", ")} from estoque.${tabela} order by ${ordem};`);
  const t = execSync(`npx --yes supabase db query --remote=${REF} --yes -f "${arq}" -o json`, { maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "ignore"] }).toString("utf8");
  fs.unlinkSync(arq);
  return JSON.parse(t.slice(t.indexOf("{"))).rows;
}

const canon = v => v && typeof v === "object" ? (Array.isArray(v) ? v.map(canon) : Object.fromEntries(Object.keys(v).sort().map(k => [k, canon(v[k])]))) : v;
const comoTexto = (col, v) => {
  if (v == null || v === "") return "";
  if (["qtd", "extra", "linha1", "cabecalho"].includes(col)) return JSON.stringify(canon(typeof v === "string" ? JSON.parse(v) : v));
  if (["colunas_compat", "lancas"].includes(col)) return (Array.isArray(v) ? v : [...String(v).slice(1, -1).matchAll(/"((?:[^"\\]|\\.)*)"|([^,]+)/g)].map(m => m[1] ?? m[2])).join("|");
  if (col === "peso") return String(Number(v));
  return String(v);
};
const lit = (col, v) => {
  if (v == null || v === "") return ["qtd", "extra"].includes(col) ? "'{}'" : ["linha1", "cabecalho"].includes(col) ? "'[]'" : "null";
  return "'" + (typeof v === "object" ? JSON.stringify(v) : String(v)).replace(/'/g, "''") + "'";
};

const TABELAS = [
  { t: "machinecards", nome: "MachineCards", chave: ["id"], cols: ["id", "col_a", "col_b", "col_c", "col_d", "col_e", "col_f", "col_g", "codigo9", "descricao", "col_j", "id_individual", "codigo_c", "gt"],
    mostra: r => `linha ${r.id}: ${r.gt || "sem GT"} · ${r.codigo9} nº ${r.id_individual} · ${r.descricao}`, apaga: true },
  { t: "ajustes", nome: "AJUSTE", chave: ["id"], cols: ["id", "datahora", "usuario", "gt", "modelo", "posicao", "descricao", "c9_antigo", "id_antigo", "c9_novo", "id_novo", "alerta", "obs", "codigo_c_novo"],
    mostra: r => `linha ${r.id}: ${r.gt} · ${r.posicao} · ${r.c9_novo} nº ${r.id_novo}`, apaga: false },
  { t: "gruas_lista", nome: "Gruas lista", chave: ["linha_planilha"], cols: ["linha_planilha", "modelo"], mostra: r => `linha ${r.linha_planilha}: ${r.modelo}`, apaga: true },
  { t: "validacao", nome: "Validação", chave: ["linha_planilha"], cols: ["linha_planilha", "gt", "modelo"], mostra: r => `linha ${r.linha_planilha}: ${r.gt} = ${r.modelo}`, apaga: true },
  { t: "relacao_abas", nome: "RELAÇÃO (abas)", chave: ["aba"], cols: ["aba", "linha1", "cabecalho", "colunas_compat", "lancas"], mostra: r => r.aba, apaga: false },
  { t: "relacao_itens", nome: "RELAÇÃO (peças)", chave: ["aba", "linha_planilha"], extras: ["qtd_maquina"], doBanco: ["grupo"],
    cols: ["aba", "linha_planilha", "grupo", "descricao", "codigo_lbr", "compat1", "compat2", "compat3", "compat4", "peso", "comprimento", "gt", "qtd", "extra"],
    mostra: r => `${r.aba}, linha ${r.linha_planilha}: ${r.codigo_lbr || "sem código"} · ${r.descricao}`, apaga: true },
];

const sql = ["begin;", "select set_config('app.carga', 'sim', true), set_config('app.usuario', 'planilhas.mjs', true);"], resumo = {};
let total = 0;
for (const T of TABELAS) {
  const csv = path.join(SAIDA, `${T.t}.csv`);
  if (!fs.existsSync(csv) && T.t !== "ajustes") { console.error(`\nPAREI: não achei a aba de "${T.nome}" nos arquivos. Nada foi preparado.`); process.exit(1); }
  const novo = fs.existsSync(csv) ? lerCsv(csv) : [], velho = doBanco(T.t, [...T.cols, ...(T.extras || [])], T.chave.join(", "));
  const k = r => T.chave.map(c => String(r[c])).join("|"), V = new Map(velho.map(r => [k(r), r])), N = new Map(novo.map(r => [k(r), r]));
  const dif = (a, b) => T.cols.filter(c => !(T.doBanco || []).includes(c) && comoTexto(c, a[c]) !== comoTexto(c, b[c]));
  const novas = novo.filter(r => !V.has(k(r))), sumiram = velho.filter(r => !N.has(k(r)));
  const mudaram = novo.filter(r => V.has(k(r))).map(r => ({ r, v: V.get(k(r)), c: dif(r, V.get(k(r))) })).filter(x => x.c.length);
  console.log(`\n${T.nome}: ${novo.length} linhas na planilha, ${velho.length} no banco → ${novas.length} novas, ${mudaram.length} mudaram, ${sumiram.length} sumiram`);
  novas.slice(0, 25).forEach(r => console.log("  + " + T.mostra(r)));
  mudaram.slice(0, 25).forEach(x => console.log("  ~ " + T.mostra(x.r) + "\n      " + x.c.map(c => ["qtd", "extra", "linha1", "cabecalho"].includes(c) ? c : `${c}: "${comoTexto(c, x.v[c])}" → "${comoTexto(c, x.r[c])}"`).join("; ")));
  sumiram.slice(0, 25).forEach(r => console.log("  - " + T.mostra(r) + (T.apaga ? "" : "  (não será apagada)")));
  [novas, mudaram, sumiram].forEach(l => { if (l.length > 25) console.log(`  … e mais ${l.length - 25}`); });
  resumo[T.t] = { novas: novas.length, mudaram: mudaram.length, sumiram: sumiram.length }; total += novas.length + mudaram.length + sumiram.length;

  const onde = r => T.chave.map(c => `${c} = ${lit(c, r[c])}`).join(" and ");
  if (T.t === "relacao_itens") {
    // Linha inserida ou tirada no meio desloca as de baixo: o que é do banco acompanha a peça (aba + código + descrição)
    const pk = r => [r.aba, String(r.codigo_lbr || "").trim(), String(r.descricao || "").trim()].join("|"), porPeca = new Map();
    velho.forEach(r => (porPeca.get(pk(r)) || porPeca.set(pk(r), []).get(pk(r))).push(r));
    const abas = new Set([...novas, ...sumiram, ...mudaram.map(x => x.r)].map(r => r.aba)), usadas = new Set(); let grupos = 0, perdidas = 0;
    const antiga = r => {
      const fila = (porPeca.get(pk(r)) || []).filter(x => !usadas.has(x)), v = fila.find(x => String(x.linha_planilha) === String(r.linha_planilha)) || fila[0] || null;
      if (v) usadas.add(v);
      return v;
    };
    for (const r of novo) {   // primeiro quem ficou na mesma linha, para peças repetidas não trocarem de quantidade entre si
      const v = V.get(k(r));
      if (v && pk(v) === pk(r)) { usadas.add(v); r.antiga = v; }
    }
    novo.filter(r => !r.antiga).forEach(r => { r.antiga = antiga(r); });
    novo.forEach(r => { if (r.antiga && comoTexto("grupo", r.antiga.grupo) !== comoTexto("grupo", r.grupo)) { grupos++; r.grupo = r.antiga.grupo; } });
    for (const aba of abas) {
      sql.push(`delete from estoque.relacao_itens where aba = ${lit("aba", aba)};`);
      novo.filter(x => x.aba === aba).forEach(r => sql.push(`insert into estoque.relacao_itens (${T.cols.join(", ")}, qtd_maquina) values (` +
        `${T.cols.map(c => lit(c, r[c])).join(", ")}, ${r.antiga?.qtd_maquina ?? "null"});`));
    }
    if (grupos) console.log(`  = ${grupos} peça(s) com o grupo corrigido no banco, diferente da planilha: fica o do banco`);
    velho.filter(r => r.qtd_maquina != null && !usadas.has(r)).forEach(r => { perdidas++; console.log(`  ! quantidade na máquina (${r.qtd_maquina}) sem peça correspondente: ${T.mostra(r)}`); });
    if (perdidas) resumo.quantidades_sem_peca = perdidas;
    continue;
  }
  [...novas, ...mudaram.map(x => x.r)].forEach(r => sql.push(`insert into estoque.${T.t} (${T.cols.join(", ")}) values (${T.cols.map(c => lit(c, r[c])).join(", ")})` +
    ` on conflict (${T.chave.join(", ")}) do update set ${T.cols.filter(c => !T.chave.includes(c)).map(c => `${c} = excluded.${c}`).join(", ")};`));
  if (T.t === "relacao_abas") novas.forEach(r => sql.splice(-novas.length - mudaram.length, 0, `insert into estoque.modelos (nome) values (${lit("aba", r.aba)}) on conflict (nome) do nothing;`));
  if (T.t === "validacao") [...novas, ...mudaram.map(x => x.r)].forEach(r => {   // GT e modelo valem no cadastro de gruas; GT que sumiu da planilha não é apagada de lá
    if (r.modelo) sql.push(`insert into estoque.modelos (nome, na_relacao) values (${lit("modelo", r.modelo)}, false) on conflict (nome) do nothing;`);
    sql.push(`insert into estoque.gruas (gt, modelo) values (${lit("gt", r.gt)}, ${lit("modelo", r.modelo)}) on conflict (gt) do update set modelo = excluded.modelo;`);
  });
  if (T.apaga) sumiram.forEach(r => sql.push(`delete from estoque.${T.t} where ${onde(r)};`));
  if (T.t === "relacao_abas") novo.forEach((r, i) => sql.push(`update estoque.relacao_abas set ordem = ${i + 1} where aba = ${lit("aba", r.aba)} and ordem is distinct from ${i + 1};`));
}
for (const p of ["machinecards", "relacao"]) sql.push(`insert into estoque.planilha_cargas (planilha, data_planilha, usuario, resumo) values ('${p}', '${DATA}', 'planilhas.mjs', ${lit("resumo", resumo)});`);
if (total) sql.push(`insert into estoque.auditoria (usuario, origem, tabela, chave, acao, depois) values ('planilhas.mjs', 'planilhas de ${DATA}', 'planilhas', '${DATA}', 'carga', ${lit("resumo", resumo)});`);
sql.push("select estoque.ajustar_sequencias();", "commit;");
fs.writeFileSync(path.join(SAIDA, "carga.sql"), sql.join("\n") + "\n", "utf8");
console.log(`\n${total ? `${total} diferença(s)` : "Nenhuma diferença"}. Nada foi gravado no banco; SQL em ${path.join(SAIDA, "carga.sql")} (${sql.length} comandos).`);
