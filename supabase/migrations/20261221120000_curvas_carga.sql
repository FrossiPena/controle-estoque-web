-- Curvas de carga das gruas da RELAÇÃO (v6.13.0), para as propostas comerciais.
-- Fonte: banco de curvas do CAD-Planer 3D da Liebherr (lkdb.script); carga com migracao/curvas_carga.mjs (gera o SQL).
-- Uma linha por modelo + curva + comprimento de lança; os pontos raio × carga ficam numa lista (lidos sempre juntos).
--   modelo   = aba da RELAÇÃO (relacao_abas.aba); krantyp = nome da grua na Liebherr (71 EC-B 5 Convencional usa a
--              "71 EC-B 5 FR.tronic", decisão do usuário em 2026-12-21)
--   curva    = nome da curva na Liebherr (LM1-Lastkurve, LM2-Lastkurve, Kletterlastkurve KE 256HC = telescopagem,
--              2-/4-Strangbetrieb = cabos); lk_index = índice dela no modelo (1 = principal, 1001… = telescopagem)
--   raio_carga_max_m = até esse raio vale a carga máxima (Knickpunkt); carga_ponta_kg = carga na ponta da lança
-- Sem dado estrutural da obra: a curva é a do fabricante para a configuração padrão.

create table if not exists estoque.curvas_carga (
  id bigint generated always as identity primary key,
  modelo text not null,
  krantyp text not null,
  curva text not null,
  lk_index int not null,
  lm int,
  cabos text,
  lanca_m numeric not null,
  raio_max_m numeric,
  raio_min_m numeric,
  carga_max_kg numeric,
  carga_ponta_kg numeric,
  raio_carga_max_m numeric,
  pontos jsonb not null,                      -- [[raio_m, carga_kg], …] em ordem de raio
  fonte text not null default 'CAD-Planer 5.1 (lkdb)',
  carregado_em timestamptz not null default now(),
  unique nulls not distinct (modelo, lk_index, lanca_m, cabos)
);
create index if not exists curvas_carga_modelo_idx on estoque.curvas_carga (modelo);
alter table estoque.curvas_carga enable row level security;
