-- Carros inferiores: nome com a bitola, torre base por carro e versões que faltavam (decisões do usuário em 2026-12-21).
-- Função romaneio v2.6 e projetos v1.3. Valores do CAD-Planer (PARTS, ANSICHT=0; HEFF em m).

-- 1) Nome mostrado. A chave (modelo, base) não muda: vem da Base de Dados Grua e é usada pelas regras, envios e cargas.
alter table estoque.bases add column if not exists rotulo text;
comment on column estoque.bases.rotulo is 'Nome mostrado nas telas (com a bitola); vazio = o próprio nome da base';
update estoque.bases b set rotulo = r.rotulo
from (values
  ('CARRO INFERIOR 120HC',    'Carro inferior 120HC 4,6 × 4,6 m'),
  ('CARRO INFERIOR - 185ECH', 'Carro inferior 185HC 6 × 6 m'),
  ('CARRO INFERIOR 256HC',    'Carro inferior 256HC 6 × 6 m'),
  ('CARRO INFERIOR 550',      'Carro inferior 500HC 10 × 10 m'),
  ('CARRO INFERIOR 630',      'Carro inferior 630 EC-H 10 × 10 m')) r(base, rotulo)
where b.base = r.base;
update estoque.bases set rotulo = 'Carro inferior 24HC1250 10 × 10 m' where base = 'CARRO INFERIOR' and modelo = '1000 EC-H 40 LITRONIC';

-- 2) Torre base: 500HC usa-se sem; 630 EC-H exige. Vazio = quem configura escolhe.
alter table estoque.base_tipos add column if not exists torre_base text
  check (torre_base is null or torre_base in ('obrigatoria', 'dispensada'));

-- 3) 630: o nosso carro (código 9 958451501, C048.006-310) é o UCr-1000 reforçado, o único em que a torre base 630
--    (C048.002-336) encaixa; tinha sido carregado o UC-1000 comum (30210000).
-- 4) Versões sobre trilho do 185, 500 e 630, e o carro da 1000 EC-H (24 HC 1250 UC-1000), que faltava.
create temp table ci (modelo text, nome text, variante text, apoio text, movel boolean, heff_m numeric, sno text[], pid int, obs text, torre_base text) on commit drop;
insert into ci
select m, 'CARRO INFERIOR - 185ECH', 'sobre trilho', 'trilho', true, 4.850, '{185HC}'::text[], 40050000, '185/200 HC 6,0 m fahrbar', null
  from unnest(array['200 EC-H 10 Litronic', '202 EC-B 10 Litronic']) m
union all
select m, v.* from unnest(array['550 EC-H 40 Litronic', '630 EC-H 40 Litronic']) m, (values
  ('CARRO INFERIOR 550', 'estacionária', null, false, 7.300, '{24HC630,355HC,500HC}'::text[], 30090000, '500/550 HC 10,0 m stationär', 'dispensada'),
  ('CARRO INFERIOR 550', 'sobre trilho', 'trilho', true, 8.485, '{24HC420,24HC630,355HC,500HC}'::text[], 40090000, '500/550 HC 10,0 m fahrbar', 'dispensada'),
  ('CARRO INFERIOR 630', 'estacionária', null, false, 7.300, '{24HC630r,630ECH}'::text[], 30100000, '24 HC 630 UCr-1000 verstaerkt stationär', 'obrigatoria'),
  ('CARRO INFERIOR 630', 'sobre trilho', 'trilho', true, 8.500, '{24HC630r,630ECH}'::text[], 40100000, '24 HC 630 UCr-1000 verstaerkt fahrbar', 'obrigatoria')) v
union all values
  ('1000 EC-H 40 LITRONIC', 'CARRO INFERIOR', 'estacionária', null, false, 9.605, '{24HC1250}'::text[], 30260000, '24 HC 1250 UC-1000 stationär', null),
  ('1000 EC-H 40 LITRONIC', 'CARRO INFERIOR', 'sobre trilho', 'trilho', true, 10.863, '{24HC1000,24HC1250}'::text[], 40200000, '24 HC 1250 UC-1000', null);

create temp table ci_antes on commit drop as
  select t.* from estoque.base_tipos t join ci on ci.modelo = t.modelo and ci.nome = t.nome and ci.variante = t.variante;
insert into estoque.base_tipos (modelo, nome, variante, tipo, apoio, movel, heff_m, sno, cad_pid, obs, torre_base, atualizado_por)
select modelo, nome, variante, 'carro_inferior', apoio, movel, heff_m, sno, pid, 'CAD-Planer: ' || obs, torre_base, 'carros-inferiores' from ci
on conflict (modelo, nome, variante) do update set apoio = excluded.apoio, movel = excluded.movel, heff_m = excluded.heff_m, sno = excluded.sno,
  cad_pid = excluded.cad_pid, obs = excluded.obs, torre_base = excluded.torre_base, atualizado_por = excluded.atualizado_por, atualizado_em = now();
insert into estoque.cadastro_log (usuario, tabela, chave, antes, depois)
select 'carros-inferiores', 'base_tipos', concat_ws(' | ', t.modelo, t.nome, t.variante), to_jsonb(a), to_jsonb(t)
from estoque.base_tipos t join ci on ci.modelo = t.modelo and ci.nome = t.nome and ci.variante = t.variante
left join ci_antes a on a.modelo = t.modelo and a.nome = t.nome and a.variante = t.variante;
