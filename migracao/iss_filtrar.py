"""Filtra a tabela oficial "Alíquotas de ISSQN" (gov.br/nfse -> Biblioteca) só com os serviços que usamos: 07.02, 11.04 e 14.14.

    python -I migracao/iss_filtrar.py <aliquotas-municipios-AAAAMMDD-....zip>

Lê direto do zip (não extrai nada): usa o .txt único e confere com os CSVs por estado. Salva ao lado do zip:
  iss_filtrado_AAAA-MM-DD.csv   uma linha por município e código (separado por ";", abre no Excel)
Não toca no banco. Colunas de entrada: codigo_ibge;uf;nome_municipio;codigo_servico;incidencia;aliquota;dt_ini;dt_fim
"""
import csv, io, re, sys, zipfile
from pathlib import Path

GRUPOS = ("07.02", "11.04", "14.14")
COLUNAS = ["codigo_ibge", "uf", "nome_municipio", "codigo_servico", "incidencia", "aliquota", "dt_ini", "dt_fim"]


def ler(z, nome):
    """Linhas dos nossos grupos, todos os municípios vistos e o total de linhas."""
    linhas, municipios, total = set(), {}, 0
    with z.open(nome) as f:
        r = csv.reader(io.TextIOWrapper(f, encoding="utf-8-sig", newline=""), delimiter=";")
        cab = next(r)
        if [c.strip() for c in cab] != COLUNAS:
            raise SystemExit(f"{nome}: colunas diferentes do esperado: {cab}")
        for l in r:
            if not l:
                continue
            if len(l) != 8:
                raise SystemExit(f"{nome}: linha {r.line_num} com {len(l)} campos: {l}")
            total += 1
            municipios[int(l[0])] = (l[1], l[2])
            if l[3][:5] in GRUPOS:
                linhas.add(tuple(c.strip() for c in l))
    return linhas, municipios, total


def main(arq):
    m = re.search(r"(20\d{2})(\d{2})(\d{2})", arq.name)
    if not m:
        raise SystemExit("não achei a data da tabela no nome do arquivo")
    data = "-".join(m.groups())
    with zipfile.ZipFile(arq) as z:
        nomes = z.namelist()
        txt = [n for n in nomes if n.lower().endswith(".txt")]
        if len(txt) != 1:
            raise SystemExit(f"esperava um .txt com todos os municípios, achei {len(txt)}")
        linhas, municipios, total = ler(z, txt[0])
        dos_csv, mun_csv = set(), {}
        for n in (n for n in nomes if n.lower().endswith(".csv")):
            a, b, _ = ler(z, n)
            dos_csv |= a
            mun_csv.update(b)
    print(f"Tabela de {data}: {total:,} linhas, {len(municipios):,} municípios, {len({u for u, _ in municipios.values()})} UFs".replace(",", "."))
    print(f"Conferência com os CSVs: só no txt {len(linhas - dos_csv)} linhas, só nos CSVs {len(dos_csv - linhas)}; municípios só no txt: {[municipios[i] for i in sorted(set(municipios) - set(mun_csv))][:5]}")
    saida = arq.with_name(f"iss_filtrado_{data}.csv")
    with open(saida, "w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f, delimiter=";")
        w.writerow(COLUNAS)
        w.writerows(sorted(linhas, key=lambda l: (l[1], l[2], l[3], l[6])))
    print(f"{saida.name}: {len(linhas):,} linhas, {saida.stat().st_size // 1024:,} kB".replace(",", "."))


if __name__ == "__main__":
    if len(sys.argv) != 2 or not Path(sys.argv[1]).is_file():
        raise SystemExit(__doc__)
    sys.stdout.reconfigure(encoding="utf-8")
    main(Path(sys.argv[1]))
