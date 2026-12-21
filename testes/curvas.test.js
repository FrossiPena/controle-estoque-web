// Teste do leitor das curvas de carga do CAD-Planer (migracao/curvas_carga.mjs):
//   node testes/curvas.test.js
// Monta um lkdb.script mínimo (texto HSQLDB) e confere: só os modelos da RELAÇÃO (com o nome trocado do 71 EC-B 5),
// uma linha por lança com os pontos em ordem de raio, texto com vírgula/aspas e o SQL gerado.
const assert = require("assert");
const fs = require("fs"), os = require("os"), path = require("path");
const { execFileSync } = require("child_process");

(async () => {
  const { lerCurvas, gerarSql, valores } = await import("../migracao/curvas_carga.mjs");

  assert.deepStrictEqual(valores("INSERT INTO T VALUES(1,'a, ''b''   ',NULL,2.5E0)"), [1, "a, 'b'", null, 2.5]);

  const lk = [
    "CREATE MEMORY TABLE PUBLIC.LASTKURVE(LASTKURVE INTEGER,LM INTEGER)",
    "INSERT INTO LASTKURVEN VALUES(1,'Obendreher   ','   ','280 EC-H 12 Litronic     ','   ',1,1,'Katzausleger',280.0E0,'EC-H',12.0E0,15,251,'9','280 EC-H 12 Litronic LM1-Lastkurve')",
    "INSERT INTO LASTKURVEN VALUES(2,'Obendreher   ','   ','71 EC-B 5 FR.tronic   ','   ',0,1,'Katzausleger',71.0E0,'EC-B',5.0E0,15,505,'8','71 EC-B 5 FR.tronic, 4 cabos')",
    "INSERT INTO LASTKURVEN VALUES(3,'Obendreher   ','   ','999 EC-X 1   ','   ',0,1,'Katzausleger',1.0E0,'EC-B',1.0E0,15,900,'8','fora da RELAÇÃO')",
    "INSERT INTO LASTKURVE VALUES(251,1,75.0E0,75.0E0,2.6E0,'2   ',2500.0E0,12000.0E0,21.18E0,2097,0.0E0)",
    "INSERT INTO LASTKURVE VALUES(251,1,70.0E0,70.0E0,2.6E0,'2   ',3000.0E0,12000.0E0,22.43E0,2098,0.0E0)",
    "INSERT INTO LASTKURVE VALUES(505,1,50.0E0,50.0E0,2.5E0,'4   ',1000.0E0,5000.0E0,14.0E0,3001,0.0E0)",
    "INSERT INTO LASTKURVE VALUES(900,1,30.0E0,30.0E0,2.0E0,'2   ',500.0E0,1000.0E0,10.0E0,4001,0.0E0)",
    "INSERT INTO KURVENPUNKT VALUES(10,2097,75.0E0,2500.0E0)",
    "INSERT INTO KURVENPUNKT VALUES(11,2097,70.0E0,2763.0E0)",
    "INSERT INTO KURVENPUNKT VALUES(12,2097,21.18E0,12000.0E0)",
    "INSERT INTO KURVENPUNKT VALUES(13,2098,70.0E0,3000.0E0)",
    "INSERT INTO KURVENPUNKT VALUES(14,3001,50.0E0,1000.0E0)",
    "INSERT INTO KURVENPUNKT VALUES(15,4001,30.0E0,500.0E0)",
  ].join("\n");

  const linhas = lerCurvas(lk);
  assert.strictEqual(linhas.length, 3, "só as lanças dos modelos da RELAÇÃO");
  const l75 = linhas.find(r => r.lanca_m === 75);
  assert.strictEqual(l75.modelo, "280 EC-H 12 Litronic");
  assert.strictEqual(l75.curva, "280 EC-H 12 Litronic LM1-Lastkurve");
  assert.strictEqual(l75.cabos, "2");
  assert.strictEqual(l75.carga_ponta_kg, 2500); assert.strictEqual(l75.carga_max_kg, 12000); assert.strictEqual(l75.raio_carga_max_m, 21.18);
  assert.deepStrictEqual(l75.pontos, [[21.18, 12000], [70, 2763], [75, 2500]], "pontos em ordem de raio");
  const l71 = linhas.find(r => r.krantyp.startsWith("71"));
  assert.strictEqual(l71.modelo, "71 EC-B 5 Convencional", "aba da RELAÇÃO com o nome decidido pelo usuário");
  assert.strictEqual(l71.curva, "71 EC-B 5 FR.tronic, 4 cabos");

  const sql = gerarSql(linhas);
  assert.ok(sql.includes("insert into estoque.curvas_carga"));
  assert.ok(sql.includes("'[[21.18,12000],[70,2763],[75,2500]]'::jsonb"));
  assert.ok(sql.includes("on conflict (modelo, lk_index, lanca_m, cabos) do update"));
  assert.ok(!sql.includes("999 EC-X"));

  // Linha de comando: grava o SQL na saída pedida
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "curvas-"));
  fs.writeFileSync(path.join(tmp, "lkdb.script"), lk, "latin1");
  const saida = path.join(tmp, "curvas.sql");
  const out = execFileSync(process.execPath, [path.join(__dirname, "..", "migracao", "curvas_carga.mjs"),
    path.join(tmp, "lkdb.script"), "--saida", saida], { encoding: "utf8" });
  assert.ok(/Total: 3 lanças, 5 pontos/.test(out), out);
  assert.ok(/110 EC-B 6 FR\.tronic\s+0 lanças\s+← NÃO ACHEI/.test(out), "avisa o modelo sem curva");
  assert.ok(fs.readFileSync(saida, "utf8").includes("(3 lanças)"));
  console.log("ok - curvas de carga: só modelos da RELAÇÃO, pontos ordenados, SQL com upsert");
})().catch(e => { console.error(e); process.exit(1); });
