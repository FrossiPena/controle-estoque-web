-- Desenho da grua montada e gráfico de carga (v7.5.0, função projetos v1.6).
-- Parte giratória e lança de cada modelo no CAD-Planer (cópia do cadl5: PARTS, TYP 8 e 9, ANSICHT=0). O arquivo é o número da peça no
-- bucket privado desenhos/2D. A giratória é a escolhida pelo usuário na Fase 2; o y = 0 de cada desenho é o encaixe de baixo.
create table if not exists estoque.desenhos_grua (
  modelo   text not null,                    -- aba da RELAÇÃO
  papel    text not null check (papel in ('giratoria', 'lanca')),
  versao   text not null default '',         -- com/sem cabine, posição do mecanismo do carrinho; vazio = versão única
  lanca_m  numeric not null default 0,       -- comprimento no CAD-Planer (0 na giratória)
  cad_pid  integer not null,
  heff_m   numeric,                          -- altura útil da giratória (a lança começa em cima dela)
  primary key (modelo, papel, versao, lanca_m)
);
alter table estoque.desenhos_grua enable row level security;
comment on table estoque.desenhos_grua is 'Peças do CAD-Planer que desenham a parte giratória e a lança de cada modelo (bucket desenhos/2D)';

insert into estoque.desenhos_grua (modelo, papel, cad_pid, heff_m) values
  ('1000 EC-H 40 LITRONIC', 'giratoria', 80620000, 0.608), ('110 EC-B 6 FR.tronic', 'giratoria', 80410000, 0.392),
  ('130 EC-B 8 FR.tronic', 'giratoria', 80420000, 0.435), ('132 EC-H 8 Litronic', 'giratoria', 80200000, 0.590),
  ('160 EC-B 8 Litronic', 'giratoria', 80420000, 0.435), ('200 EC-H 10 Litronic', 'giratoria', 80110000, 0.775),
  ('202 EC-B 10 Litronic', 'giratoria', 80510000, 0.545), ('280 EC-H 12 Litronic', 'giratoria', 80220000, 0.775),
  ('280 EC-H 16 Litronic', 'giratoria', 80220000, 0.775), ('550 EC-H 40 Litronic', 'giratoria', 80230000, 0.910),
  ('630 EC-H 40 Litronic', 'giratoria', 80170000, 1.090), ('71 EC-B 5 Convencional', 'giratoria', 80390000, 0.333),
  ('85 EC-B 5 FR.tronic', 'giratoria', 80520000, 0.340)
on conflict do nothing;

-- Lanças: no CAD-Planer os desenhos de uma grua são numerados na ordem da lista (base + 10, 20, 30…)
insert into estoque.desenhos_grua (modelo, papel, versao, lanca_m, cad_pid)
select v.modelo, 'lanca', v.versao, l.m, v.base + 10 * l.n
from (values
  ('71 EC-B 5 Convencional', 'com cabine', 91450000, '{50,47.5,45,42.5,40,37.5,35,32.5,30,27.5,25,22.5,20}'::numeric[]),
  ('71 EC-B 5 Convencional', 'sem cabine', 91460000, '{50,47.5,45,42.5,40,37.5,35,32.5,30,27.5,25,22.5,20}'),
  ('85 EC-B 5 FR.tronic', 'com cabine', 91580000, '{50,47.5,45,42.5,40,37.5,35,32.5,30,27.5,25,22.5,20}'),
  ('85 EC-B 5 FR.tronic', 'sem cabine', 91590000, '{50,47.5,45,42.5,40,37.5,35,32.5,30,27.5,25,22.5,20}'),
  ('110 EC-B 6 FR.tronic', 'com cabine', 91490000, '{55,52.5,50,47.5,45,42.5,40,37.5,35,32.5,30,27.5,25,22.5,20}'),
  ('110 EC-B 6 FR.tronic', 'sem cabine', 91500000, '{55,52.5,50,47.5,45,42.5,40,37.5,35,32.5,30,27.5,25,22.5,20}'),
  ('130 EC-B 8 FR.tronic', 'com cabine', 91510000, '{60,57.5,55,52.5,50,47.5,45,42.5,40,37.5,35,32.5,30,27.5,25,22.5,20}'),
  ('130 EC-B 8 FR.tronic', 'sem cabine', 91520000, '{60,57.5,55,52.5,50,47.5,45,42.5,40,37.5,35,32.5,30,27.5,25,22.5,20}'),
  ('160 EC-B 8 Litronic', '', 91530000, '{60,55,50,45,40,35,30,25}'),
  ('202 EC-B 10 Litronic', '', 91570000, '{65,60,55,50,45,40,35,30,25}'),
  ('132 EC-H 8 Litronic', '', 90110000, '{55,50,45,40,35,30,25}'),
  ('200 EC-H 10 Litronic', '', 90130000, '{60,55,50,45,40,35,30,25}'),
  ('280 EC-H 12 Litronic', '', 90150000, '{75,70,65,60,55,50,45,40,35,30,25}'),
  ('280 EC-H 16 Litronic', '', 90150000, '{75,70,65,60,55,50,45,40,35,30,25}'),
  ('550 EC-H 40 Litronic', '', 90190000, '{81.5,71.5,61.5,51.5,41.5}'),
  ('630 EC-H 40 Litronic', 'mecanismo do carrinho na lança', 90180000, '{80,70,60,48,36}'),
  ('630 EC-H 40 Litronic', 'mecanismo do carrinho na contralança', 90200000, '{80,70,60,48,36}'),
  ('1000 EC-H 40 LITRONIC', '', 91800000, '{80,75,70,65,60,55,50,45,40,35}')
) v(modelo, versao, base, metros), unnest(v.metros) with ordinality l(m, n)
on conflict do nothing;
delete from estoque.desenhos_grua where modelo = '280 EC-H 16 Litronic' and papel = 'lanca' and lanca_m = 75;   -- a curva da 16 vai a 70 m

-- Gruas sem torre asa (usuário, 2026-12-22): a gaiola acopla na saia da mesa de giro. 630, 550, 280, 200 e 132 EC-H; a 1000 EC-H tem asa.
-- Corrige a 132 e a 200, que tinham vindo com asa na configuração padrão (botão STD da planilha).
alter table estoque.relacao_abas add column if not exists asa_dispensada boolean not null default false;
comment on column estoque.relacao_abas.asa_dispensada is 'A gaiola acopla na mesa de giro: telescopa sem torre asa';
insert into estoque.cadastro_log (usuario, tabela, chave, antes, depois)
select 'asa-mesa-de-giro', 'relacao_abas', aba, jsonb_build_object('asa_padrao', asa_padrao), '{"asa_padrao": false, "asa_dispensada": true}'::jsonb
from estoque.relacao_abas where aba ~ '^(630|550|280|200|132) EC-H ' and not asa_dispensada;
update estoque.relacao_abas set asa_dispensada = true, asa_padrao = false where aba ~ '^(630|550|280|200|132) EC-H ';
