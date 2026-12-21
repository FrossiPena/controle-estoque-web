-- Fase 2: encaixe de gruas, bases, adaptadores e gaiolas (decisões do usuário em 2026-12-21, página "Fase 2", coleção decisoes).
-- Valores do CAD-Planer (cópia do cadl5, tabela PARTS, ANSICHT=0): HEFF em mm → m; SNU/SNO = listas de famílias.
-- Fica de fora (sem decisão ou "sem" na página): CHUMBADOR REINF 256HC (a discutir com o usuário), CHUMBADOR 630,
-- CARRO INFERIOR e CHUMBADOR genéricos da 280 EC-H 12, CARRO INFERIOR da 1000 EC-H, cad_pid do adaptador C062.072-335.111.

-- 1) Base com mais de uma versão (ex.: carro inferior estacionário e sobre trilho): a versão entra na chave
alter table estoque.base_tipos add column if not exists variante text not null default '';
alter table estoque.base_tipos drop constraint if exists base_tipos_pkey;
alter table estoque.base_tipos add primary key (modelo, nome, variante);
comment on column estoque.base_tipos.variante is
  'Versão da mesma base (estacionária / sobre trilho); vazio = versão única. O configurador pergunta quando há mais de uma.';

-- 2) Famílias de torre aceitas pela parte giratória de cada modelo (SNU da peça TYP 8 escolhida)
create temp table f2_gruas (aba text, pid int, aceitas text[]) on commit drop;
insert into f2_gruas values
  ('1000 EC-H 40 LITRONIC',   80620000, '{24HC1000,24HC1250}'),
  ('110 EC-B 6 FR.tronic',    80410000, '{120HC,120HCK,140HC,16HC175}'),
  ('130 EC-B 8 FR.tronic',    80420000, '{120HC,140HC,16HC175}'),
  ('132 EC-H 8 Litronic',     80200000, '{120HC,140HC,16HC175}'),
  ('160 EC-B 8 Litronic',     80420000, '{120HC,140HC,16HC175}'),
  ('200 EC-H 10 Litronic',    80110000, '{185HC,21HC290,256HC}'),
  ('202 EC-B 10 Litronic',    80510000, '{185HC,21HC290,256HC}'),
  ('280 EC-H 12 Litronic',    80220000, '{21HC290,256HC}'),
  ('280 EC-H 16 Litronic',    80220000, '{21HC290,256HC}'),
  ('550 EC-H 40 Litronic',    80230000, '{24HC630,500HC,630ECH}'),
  ('630 EC-H 40 Litronic',    80170000, '{24HC630,500HC,630ECH}'),
  ('71 EC-B 5 Convencional',  80390000, '{63LC}'),
  ('85 EC-B 5 FR.tronic',     80520000, '{85LC}');

with antes as (select a.* from estoque.relacao_abas a join f2_gruas g on g.aba = a.aba),
upd as (
  update estoque.relacao_abas a set torres_aceitas = g.aceitas from f2_gruas g where g.aba = a.aba returning a.*
)
insert into estoque.cadastro_log (usuario, tabela, chave, antes, depois)
select 'cadplaner-fase2', 'relacao_abas', u.aba,
       jsonb_build_object('torres_aceitas', a.torres_aceitas),
       jsonb_build_object('torres_aceitas', u.torres_aceitas, 'cad_pid_giratoria', g.pid)
from upd u join antes a on a.aba = u.aba join f2_gruas g on g.aba = u.aba;

-- 3) Bases (nome = o da Base de Dados Grua; uma linha por modelo em que a base aparece)
create temp table f2_bases (nome text, variante text, tipo text, apoio text, movel boolean, heff_m numeric, sno text[], pid int, obs text) on commit drop;
insert into f2_bases values
  ('CARRO INFERIOR 120HC', 'estacionária', 'carro_inferior', null, false, 4.000, '{120HC,16HC175,80HC}', 30020000, '120/132 HC 4,6 m stationär'),
  ('CARRO INFERIOR 120HC', 'sobre trilho', 'carro_inferior', 'trilho', true, 4.500, '{120HC,16HC175,80HC}', 40020000, '120/132 HC 4,6 m fahrbar'),
  ('CARRO INFERIOR 256HC', 'estacionária', 'carro_inferior', 'placas de ancoragem', false, 4.300, '{185HC,21HC290,256HC}', 30060000, '256/290 HC 6,0 m stationär auf Verankerungsplatten'),
  ('CARRO INFERIOR 256HC', 'sobre trilho', 'carro_inferior', 'trilho', true, 4.950, '{185HC,21HC290,256HC}', 40060000, '256/290 HC 6,0 m fahrbar'),
  ('CARRO INFERIOR - 185ECH', 'estacionária', 'carro_inferior', 'placas de ancoragem', false, 4.526, '{185HC}', 30050000, '185/200 HC 6,0 m stationär auf Verankerungsplatten'),
  ('CARRO INFERIOR 550', 'estacionária', 'carro_inferior', null, false, 7.300, '{24HC630,355HC,500HC}', 30090000, '500/550 HC 10,0 m stationär'),
  ('CARRO INFERIOR 630', 'estacionária', 'carro_inferior', null, false, 7.300, '{24HC630,500HC}', 30210000, '24 HC 630 UC-1000 stationär'),
  ('CHUMBADOR 256HC', '', 'chumbador', null, false, 0.260, '{185HC,21HC290,256HC}', 10080000, 'Fundamentanker 256/290 HC'),
  ('CHUMBADOR 185 HC (200 HC)', '', 'chumbador', null, false, 0.260, '{185HC}', 10070000, 'Fundamentanker 185/200 HC'),
  ('CHUMBADOR 550', '', 'chumbador', null, false, 0.430, '{24HC630,355HC,500HC}', 10100000, 'Fundamentanker 500/550 HC'),
  ('CHUMBADOR 63LC REF', '', 'chumbador', null, false, 0.170, '{63LC}', 10160000, 'Fundamentanker 63 LC (Schrauben)'),
  ('CHUMBADOR 85 LC STD (PIN)', '', 'chumbador', null, false, 0.250, '{85LC}', 10230000, 'Fundamentanker 85 LC (Bolzen)'),
  ('Cruciforme 3,8 m (Sapata G.)', '', 'cruciforme', 'pirâmides de apoio', false, 1.600, '{63LC}', 20340000, '63 LC 3,8 m auf Abstützpyramiden (Schrauben)'),
  ('Cruciforme 3,8 m (Sapata P.)', '', 'cruciforme', 'placas de fundação', false, 1.700, '{63LC}', 20320000, '63 LC 3,8 m auf Fundamentplatten (Schrauben)'),
  ('Cruciforme 3,8 m (Sapata G.) - 85 EC-B', '', 'cruciforme', 'pirâmides de apoio', false, 1.600, '{85LC}', 20730000, '85 LC 3,8 m auf Abstützpyramiden (Schrauben)'),
  ('Cruciforme 3,8 m (Sapata P.) - 85 EC-B', '', 'cruciforme', 'placas de fundação', false, 1.700, '{85LC}', 20710000, '85 LC 3,8 m auf Fundamentplatten (Schrauben)');

-- Modelo da Base de Dados Grua → aba da RELAÇÃO (a 85 EC-B tem uma linha por GT lá e uma aba só na RELAÇÃO)
create temp table f2_linhas on commit drop as
select distinct a.aba as modelo, f.*
from f2_bases f
join estoque.bases b on lower(b.base) = lower(f.nome)
join estoque.relacao_abas a on lower(a.aba) = lower(b.modelo) or lower(b.modelo) like lower(a.aba) || ' - %';
-- O "CHUMBADOR" genérico só tem decisão na 1000 EC-H (a 280 EC-H 12 fica sem dado)
insert into f2_linhas values ('1000 EC-H 40 LITRONIC', 'CHUMBADOR', '', 'chumbador', null, false, 0.650, '{24HC1000}', 10210000, 'Fundamentanker 24 HC 1000');

insert into estoque.base_tipos (modelo, nome, variante, tipo, apoio, movel, heff_m, sno, cad_pid, obs, atualizado_por)
select modelo, nome, variante, tipo, apoio, movel, heff_m, sno, pid, 'CAD-Planer: ' || obs, 'cadplaner-fase2' from f2_linhas
on conflict (modelo, nome, variante) do update set tipo = excluded.tipo, apoio = excluded.apoio, movel = excluded.movel,
  heff_m = excluded.heff_m, sno = excluded.sno, cad_pid = excluded.cad_pid, obs = excluded.obs,
  atualizado_por = excluded.atualizado_por, atualizado_em = now();

insert into estoque.cadastro_log (usuario, tabela, chave, antes, depois)
select 'cadplaner-fase2', 'base_tipos', t.modelo || ' | ' || t.nome || coalesce(' | ' || nullif(t.variante, ''), ''), null, to_jsonb(t)
from estoque.base_tipos t join f2_linhas l on l.modelo = t.modelo and l.nome = t.nome and l.variante = t.variante;

-- 4) Adaptadores de torre e gaiolas de telescopagem no cadastro de peças
create temp table f2_pecas (cod text, sub text, pid int, snu text[], sno text[], heff_m numeric) on commit drop;
insert into f2_pecas values
  ('C010.037-335.111', 'adaptador', 70070000, '{185HC,21HC290,256HC}', '{120HC,140HC,80HC}', 0.440),
  ('C041.001-335.111', 'adaptador', 70080000, '{185HC,21HC290,256HC}', '{120HC,140HC,80HC}', 0.880),
  ('C028.118-335.111', 'adaptador', 70130000, '{24HC630,355HC,500HC}', '{185HC,21HC290,256HC}', 1.142),
  ('C051.055-335.111', 'adaptador', 70130000, '{24HC630,355HC,500HC}', '{185HC,21HC290,256HC}', 1.142),
  ('C053.060-335.000', 'adaptador', 70510000, '{24HC1000}', '{24HC630}', 5.800),
  ('C070.071-335.111', 'adaptador', 70370000, '{120HC}', '{85LC}', 0.675),
  ('C062.072-335.111', 'adaptador', null, null, null, null),             -- sem peça no catálogo: só a subclasse (informe)
  ('C028.092-321.111', 'gaiola', 120050000, null, '{185HC,256HC}', null),
  ('C053.007-321.100', 'gaiola', 120070000, null, '{355HC,500HC}', null),
  ('C062.070-321.000', 'gaiola', 120110000, null, '{63LC,85LC}', null),
  ('C070.070-321.111', 'gaiola', 120110000, null, '{63LC,85LC}', null),
  ('C041.003-321.100', 'gaiola', null, null, '{120HC,140HC,80HC}', null); -- serve às duas do catálogo (2,5 m e 5,0 m): cad_pid vazio

with antes as (select p.* from estoque.pecas p join f2_pecas f on f.cod = p.codigo_exibicao),
upd as (
  update estoque.pecas p set torre_subclasse = f.sub, cad_pid = f.pid, snu = f.snu, sno = f.sno, heff_m = f.heff_m
  from f2_pecas f where f.cod = p.codigo_exibicao returning p.*
)
insert into estoque.cadastro_log (usuario, tabela, chave, antes, depois)
select 'cadplaner-fase2', 'pecas', u.codigo, to_jsonb(a), to_jsonb(u) from upd u join antes a on a.codigo = u.codigo;
