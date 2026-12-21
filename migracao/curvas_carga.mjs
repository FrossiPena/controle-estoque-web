// Curvas de carga das gruas (tabela estoque.curvas_carga, migration 20261221120000_curvas_carga.sql), tiradas do banco
// de curvas do CAD-Planer 3D da Liebherr (lkdb.script, HSQLDB em texto: só INSERTs). Só os modelos da RELAÇÃO.
//   node migracao/curvas_carga.mjs [lkdb.script] [--saida migracao/saida/curvas_carga.sql]
// Padrão do arquivo: C:/ProgramData/CADPlaner3D/workspace/database/lkdb.script (só leitura; nada é gravado lá).
// Gera um SQL que insere ou atualiza (modelo, índice da curva, lança, cabos): rodar no SQL Editor do Supabase.
// Dados internos da Liebherr: a saída fica em migracao/saida/ (fora do Git).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Aba da RELAÇÃO → nome da grua na Liebherr. Igual ao nome da aba, exceto onde o usuário decidiu (2026-12-21).
export const MODELOS = {
  "1000 EC-H 40 LITRONIC": "1000 EC-H 40 Litronic",
  "110 EC-B 6 FR.tronic": "110 EC-B 6 FR.tronic",
  "130 EC-B 8 FR.tronic": "130 EC-B 8 FR.tronic",
  "132 EC-H 8 Litronic": "132 EC-H 8 Litronic",
  "160 EC-B 8 Litronic": "160 EC-B 8 Litronic",
  "200 EC-H 10 Litronic": "200 EC-H 10 Litronic",
  "202 EC-B 10 Litronic": "202 EC-B 10 Litronic",
  "280 EC-H 12 Litronic": "280 EC-H 12 Litronic",
  "280 EC-H 16 Litronic": "280 EC-H 16 Litronic",
  "550 EC-H 40 Litronic": "550 EC-H 40 Litronic",
  "630 EC-H 40 Litronic": "630 EC-H 40 Litronic",
  "71 EC-B 5 Convencional": "71 EC-B 5 FR.tronic",
  "85 EC-B 5 FR.tronic": "85 EC-B 5 FR.tronic",
};

// Valores de um "INSERT INTO T VALUES(...)": números, 'texto' (com '' escapado) e NULL
export function valores(linha) {
  const s = linha.slice(linha.indexOf("(") + 1, linha.lastIndexOf(")"));
  const out = [];
  let i = 0;
  while (i < s.length) {
    if (s[i] === "'") {
      let t = "";
      i++;
      while (i < s.length) {
        if (s[i] === "'" && s[i + 1] === "'") { t += "'"; i += 2; }
        else if (s[i] === "'") { i++; break; }
        else t += s[i++];
      }
      out.push(t.trim());
    } else {
      let j = s.indexOf(",", i);
      if (j < 0) j = s.length;
      const v = s.slice(i, j).trim();
      out.push(v.toUpperCase() === "NULL" ? null : Number(v));
      i = j;
    }
    if (s[i] === ",") i++;
  }
  return out;
}

const norm = v => String(v ?? "").replace(/\s+/g, " ").trim().toUpperCase();

// Lê o texto do lkdb.script e devolve uma linha por (modelo, curva, lança) com os pontos raio × carga
export function lerCurvas(texto, modelos = MODELOS) {
  const porKrantyp = new Map(Object.entries(modelos).map(([aba, k]) => [norm(k), aba]));
  const curvas = new Map();      // LASTKURVE → { modelo, krantyp, curva, lk_index }
  const lancas = [];
  const pontos = new Map();      // KURVENPUNKT → [[x, y]]
  const linhas = texto.split(/\r?\n/);
  for (const l of linhas) {
    if (l.startsWith("INSERT INTO LASTKURVEN ")) {
      const v = valores(l);   // NR_LKN, BAUART, ARTIKELCODE, KRANTYP, KRANTYP_NUM, LITRONIC, LK_INDEX, AUSLEGERTYP,
                              // LASTMOMENT, BAUREIHE, TRAGFAEHIGKEIT, STATUS, LASTKURVE, SORTIERSCHLUESSEL, BEZEICHNUNG
      const aba = porKrantyp.get(norm(v[3]));
      if (aba) curvas.set(v[12], { modelo: aba, krantyp: v[3], curva: v[14] || v[3], lk_index: v[6] });
    }
  }
  for (const l of linhas) {
    if (l.startsWith("INSERT INTO LASTKURVE ")) {
      const v = valores(l);   // LASTKURVE, LM, AUSLLEN, AUSLADUNG, MIN_AUSLADUNG, STRANGANZAHL, MINLAST, MAXLAST,
                              // KNICKPUNKT, KURVENPUNKT, AUSLSTELL
      const c = curvas.get(v[0]);
      if (c) lancas.push({ ...c, lm: v[1], lanca_m: v[2], raio_max_m: v[3], raio_min_m: v[4], cabos: v[5] || null,
                           carga_ponta_kg: v[6], carga_max_kg: v[7], raio_carga_max_m: v[8], kp: v[9] });
    }
  }
  const usados = new Set(lancas.map(x => x.kp));
  for (const l of linhas) {
    if (l.startsWith("INSERT INTO KURVENPUNKT ")) {
      const [, kp, x, y] = valores(l);
      if (!usados.has(kp)) continue;
      if (!pontos.has(kp)) pontos.set(kp, []);
      pontos.get(kp).push([x, y]);
    }
  }
  return lancas.map(({ kp, ...x }) => ({ ...x, pontos: (pontos.get(kp) || []).sort((a, b) => a[0] - b[0]) }));
}

const sqlTxt = v => v == null ? "null" : "'" + String(v).replace(/'/g, "''") + "'";
const sqlNum = v => v == null || !Number.isFinite(v) ? "null" : String(v);

export function gerarSql(linhas) {
  const cols = "modelo, krantyp, curva, lk_index, lm, cabos, lanca_m, raio_max_m, raio_min_m, carga_max_kg, carga_ponta_kg, raio_carga_max_m, pontos";
  const vals = linhas.map(r => `(${sqlTxt(r.modelo)}, ${sqlTxt(r.krantyp)}, ${sqlTxt(r.curva)}, ${sqlNum(r.lk_index)}, ${sqlNum(r.lm)}, ` +
    `${sqlTxt(r.cabos)}, ${sqlNum(r.lanca_m)}, ${sqlNum(r.raio_max_m)}, ${sqlNum(r.raio_min_m)}, ${sqlNum(r.carga_max_kg)}, ` +
    `${sqlNum(r.carga_ponta_kg)}, ${sqlNum(r.raio_carga_max_m)}, '${JSON.stringify(r.pontos)}'::jsonb)`);
  return `-- Gerado por migracao/curvas_carga.mjs em ${new Date().toISOString()} (${linhas.length} lanças)\n` +
    `insert into estoque.curvas_carga (${cols}) values\n${vals.join(",\n")}\n` +
    `on conflict (modelo, lk_index, lanca_m, cabos) do update set krantyp = excluded.krantyp, curva = excluded.curva, lm = excluded.lm,\n` +
    `  raio_max_m = excluded.raio_max_m, raio_min_m = excluded.raio_min_m, carga_max_kg = excluded.carga_max_kg,\n` +
    `  carga_ponta_kg = excluded.carga_ponta_kg, raio_carga_max_m = excluded.raio_carga_max_m, pontos = excluded.pontos,\n` +
    `  carregado_em = now();\n`;
}

// Linha de comando
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const iSaida = args.indexOf("--saida");
  const saida = iSaida >= 0 ? args.splice(iSaida, 2)[1] : path.join("migracao", "saida", "curvas_carga.sql");
  const arq = args[0] || "C:/ProgramData/CADPlaner3D/workspace/database/lkdb.script";
  const linhas = lerCurvas(fs.readFileSync(arq, "latin1"));
  const chaves = new Set();
  const dup = linhas.filter(r => { const k = [r.modelo, r.lk_index, r.lanca_m, r.cabos].join("|"); const d = chaves.has(k); chaves.add(k); return d; });
  if (dup.length) { console.error("Linhas repetidas (modelo, curva, lança, cabos):", dup.slice(0, 5)); process.exit(1); }
  const semPontos = linhas.filter(r => !r.pontos.length);
  fs.mkdirSync(path.dirname(saida), { recursive: true });
  fs.writeFileSync(saida, gerarSql(linhas));
  const porModelo = {};
  linhas.forEach(r => { porModelo[r.modelo] = (porModelo[r.modelo] || 0) + 1; });
  Object.keys(MODELOS).forEach(m => console.log(`${m.padEnd(26)} ${porModelo[m] || 0} lanças${porModelo[m] ? "" : "  ← NÃO ACHEI"}`));
  console.log(`Total: ${linhas.length} lanças, ${linhas.reduce((s, r) => s + r.pontos.length, 0)} pontos` +
    (semPontos.length ? `; ${semPontos.length} sem pontos` : "") + ` → ${saida}`);
}
