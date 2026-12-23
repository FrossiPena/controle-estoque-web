// Gera migracao/DICIONARIO.md a partir do próprio banco: tabelas por módulo, para que servem, colunas e ligações (só estrutura, nenhum dado).
//   node migracao/dicionario.mjs            (rodar depois de cada migration; o schema de preços fica de fora)
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execSync } from "node:child_process";

const arq = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "dic-")), "q.sql");
fs.writeFileSync(arq, `select c.relname as tabela, coalesce(obj_description(c.oid), 'Sem módulo: sem descrição') as texto,
  (select json_agg(json_build_object('n', a.attname, 't', format_type(a.atttypid, a.atttypmod), 'o', a.attnotnull, 'k', exists (select 1 from pg_constraint p where p.conrelid = c.oid and p.contype = 'p' and a.attnum = any (p.conkey)),
     'l', (select r.relname || '.' || b.attname from pg_constraint f join pg_class r on r.oid = f.confrelid join pg_attribute b on b.attrelid = r.oid and b.attnum = f.confkey[1]
           where f.conrelid = c.oid and f.contype = 'f' and f.conkey[1] = a.attnum limit 1)) order by a.attnum)
   from pg_attribute a where a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped) as colunas
  from pg_class c where c.relnamespace = 'estoque'::regnamespace and c.relkind = 'r' order by 1;`);
const t = execSync(`npx --yes supabase db query --remote=xmrkwychewovxqsvqxxk --yes -f "${arq}" -o json`, { maxBuffer: 1 << 27, stdio: ["ignore", "pipe", "ignore"] }).toString("utf8");
fs.unlinkSync(arq);
const linhas = JSON.parse(t.slice(t.indexOf("{"))).rows, mod = new Map(), ORDEM = ["Cadastro", "Comercial", "Engenharia", "Logística", "Estoque", "Geral", "Carga", "Legado"];
linhas.forEach(l => { const [, m, x] = l.texto.match(/^([^:]+): ([\s\S]*)$/) || [0, "Sem módulo", l.texto]; (mod.get(m) || mod.set(m, []).get(m)).push({ ...l, x }); });
const curto = s => s.replace("timestamp with time zone", "data e hora").replace("integer", "inteiro").replace("bigint", "inteiro").replace("text", "texto").replace("numeric", "número").replace("boolean", "sim/não").replace("double precision", "número");
const blocos = [...mod.keys()].sort((a, b) => (ORDEM.indexOf(a) + 99) % 99 - (ORDEM.indexOf(b) + 99) % 99).map(m => `## ${m}\n\n` + mod.get(m).map(l => `### ${l.tabela}\n${l.x}\n\n` +
  l.colunas.map(c => `- \`${c.n}\` ${curto(c.t)}${c.k ? ", **chave**" : c.o ? ", obrigatório" : ""}${c.l ? ` → \`${c.l}\`` : ""}`).join("\n")).join("\n\n"));
fs.writeFileSync(path.join("migracao", "DICIONARIO.md"), `# Dicionário do banco (schema \`estoque\`)\n\nGerado por \`node migracao/dicionario.mjs\`: não editar à mão. A descrição de cada tabela vem do \`comment on table\` da migration.\n\n${blocos.join("\n\n")}\n`, "utf8");
console.log(`${linhas.length} tabelas em ${mod.size} módulos`);
