"""Compara a tabela filtrada de ISS com o que está no banco e gera o SQL da carga. NÃO grava nada: quem confere é que roda o SQL.

  1) Exportar o que está no banco (vazio na primeira vez):
     npx --yes supabase db query --remote=<projeto> --yes -o json "select ibge, uf, nome, oficial from estoque.iss_municipios where ibge is not null" > atual.json
  2) python -I migracao/iss_carga.py migracao/saida/iss/iss_filtrado_AAAA-MM-DD.csv [--atual atual.json] [--em AAAA-MM-DD] [--por usuario]
     Mostra cidades novas, que mudaram e que sumiram, e salva iss_carga_AAAA-MM-DD.sql e iss_mudancas_AAAA-MM-DD.csv ao lado.
  3) Conferir e rodar: npx --yes supabase db query --remote=<projeto> --yes -f iss_carga_AAAA-MM-DD.sql
A carga (estoque.iss_carregar) não apaga cidade nem edição feita pelo Comercial.
"""
import argparse, csv, json, re, sys, unicodedata
from datetime import date
from pathlib import Path

CODIGOS = ("07.02.01", "07.02.02", "11.04.02", "14.14.02")   # os que a regra usa (CLAUDE.md, "ISS por município")


def norm(nome):
    """Mesma regra de estoque.norm_cidade: minúsculas, sem acento (Tapiraí = tapirai) e só letras e números."""
    return re.sub(r"[^a-z0-9]", "", "".join(c for c in unicodedata.normalize("NFD", nome.lower()) if not unicodedata.combining(c)))


def vigentes(arq, em):
    """{ibge: (uf, nome, {codigo: aliquota})} na data; alíquota em branco = não informada."""
    out, avisos = {}, []
    with open(arq, encoding="utf-8-sig", newline="") as f:
        for l in csv.DictReader(f, delimiter=";"):
            m = out.setdefault(int(l["codigo_ibge"]), (l["uf"], l["nome_municipio"], {}))
            cod, ini, fim = l["codigo_servico"][:8], l["dt_ini"][:10], l["dt_fim"][:10]
            if cod not in CODIGOS or ini > em or (fim and fim < em) or not l["aliquota"]:
                continue
            v = float(l["aliquota"].replace(",", "."))
            if not 0 <= v <= 5:
                avisos.append(f"{m[1]}/{m[0]} {cod}: {v}% fora de 0 a 5%, ignorada"); continue
            if cod in m[2] and m[2][cod] != v:
                raise SystemExit(f"{m[1]}/{m[0]}: duas alíquotas vigentes para {cod} ({m[2][cod]} e {v}); decida antes de carregar")
            m[2][cod] = int(v) if v == int(v) else v
    return out, avisos


def ler_atual(arq):
    if not arq:
        return {}
    t = Path(arq).read_text(encoding="utf-8-sig"); d = json.loads(t[min(i for i in (t.find("{"), t.find("[")) if i >= 0):])
    linhas = d.get("rows", d.get("result", [])) if isinstance(d, dict) else d
    return {int(r["ibge"]): (r["uf"], r["nome"], json.loads(r["oficial"]) if isinstance(r["oficial"], str) else r["oficial"]) for r in linhas}


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument("csv"); a.add_argument("--atual"); a.add_argument("--em", default=date.today().isoformat()); a.add_argument("--por", default="carga"); a = a.parse_args()
    arq = Path(a.csv); tab = re.search(r"\d{4}-\d{2}-\d{2}", arq.name)
    if not tab:
        raise SystemExit("o nome do arquivo precisa ter a data da tabela (iss_filtrado_AAAA-MM-DD.csv)")
    tab = tab[0]; novo, avisos = vigentes(arq, a.em); atual = ler_atual(a.atual)
    chaves = {}
    for i, (uf, nome, _) in novo.items():
        k = (uf, norm(nome)); chaves.setdefault(k, []).append(i)
    rep = [v for v in chaves.values() if len(v) > 1]
    if rep:
        raise SystemExit(f"cidades com o mesmo nome na mesma UF: {[(novo[i][1], novo[i][0]) for v in rep for i in v]}")
    novas = [i for i in novo if i not in atual]; sumiram = [i for i in atual if i not in novo]
    mud = [(i, c, atual[i][2].get(c), novo[i][2].get(c)) for i in novo if i in atual for c in CODIGOS if atual[i][2].get(c) != novo[i][2].get(c)]
    print(f"Tabela de {tab}, vigência em {a.em}: {len(novo)} municípios, {sum(not m[2] for m in novo.values())} sem alíquota nos nossos códigos")
    print(f"No banco hoje: {len(atual)}. Novas: {len(novas)} · cidades que mudaram: {len({m[0] for m in mud})} · no banco e fora desta tabela: {len(sumiram)} (ficam como estão)")
    for i, c, v0, v1 in mud[:20]:
        print(f"  {novo[i][1]}/{novo[i][0]} {c}: {v0} -> {v1}")
    if len(mud) > 20:
        print(f"  … e mais {len(mud) - 20}, no arquivo de mudanças")
    for x in avisos[:10]:
        print("  aviso:", x)
    if atual and len(mud) > len(atual):
        print("ATENÇÃO: mudou coisa demais. Confira se o arquivo é o certo antes de carregar.")
    with open(arq.with_name(f"iss_mudancas_{tab}.csv"), "w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f, delimiter=";"); w.writerow(["ibge", "uf", "cidade", "codigo", "antes", "depois"])
        w.writerows([i, novo[i][0], novo[i][1], c, v0, v1] for i, c, v0, v1 in mud)
    dados = json.dumps([{"i": i, "u": uf, "n": nome, "o": al} for i, (uf, nome, al) in sorted(novo.items())], ensure_ascii=False, separators=(",", ":"))
    assert "$iss$" not in dados
    sql = arq.with_name(f"iss_carga_{tab}.sql"); sql.write_text(f"select estoque.iss_carregar('{tab}', '{arq.name.replace(chr(39), '')}', '{re.sub(r'[^a-z0-9._-]', '', a.por.lower())}', $iss${dados}$iss$::jsonb) as carga;\n", encoding="utf-8")
    print(f"{sql.name}: {sql.stat().st_size // 1024} kB, nada gravado no banco")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8"); main()
