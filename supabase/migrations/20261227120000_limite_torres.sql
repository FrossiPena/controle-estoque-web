-- Máximo de torres por grua E base E torre base (lógica do usuário, 2026-12-22). Função projetos v1.5.
-- O encaixe continua pelo snu/sno e a altura pela soma das alturas úteis + gancho_m: aqui só entra o que faltava, o limite.
-- O limite é contado em EQUIVALENTES ao múltiplo: 10 torres 120HC de 2,5 m = 5 de 5,0 m (soma dos comprimentos ÷ multiplo_m).

create table if not exists estoque.limite_torres (
  id                  bigint generated always as identity primary key,
  modelo              text not null,                 -- aba da RELAÇÃO
  base                text not null,                 -- base_tipos.nome
  variante            text,                          -- estacionária / sobre trilho; null = vale para todas
  torres_base         text[] not null default '{}',  -- Códigos C equivalentes (qualquer um deles); vazio = sem torre base
  torres_base_2       text[] not null default '{}',  -- segunda torre base, em cima da primeira (ex.: 140HC-S + 140HC); vazio = só uma
  torre_tipo          text not null,                 -- família das torres intermediárias; outra família = transição (não classifica)
  multiplo_m          numeric not null check (multiplo_m > 0),
  min_torres          numeric check (min_torres >= 0),             -- null = não informado
  max_torres          numeric check (max_torres >= 0),             -- autoestável; null = informe
  torres_acima_quadro numeric check (torres_acima_quadro > 0),     -- torres acima do último quadro de ancoragem; null = informe
  fonte               text not null,
  obs                 text,
  atualizado_por      text,
  atualizado_em       timestamptz not null default now(),
  check (min_torres is null or max_torres is null or min_torres <= max_torres)
);
create unique index if not exists limite_torres_chave on estoque.limite_torres (modelo, base, coalesce(variante, ''), torres_base, torres_base_2);
alter table estoque.limite_torres enable row level security;
comment on table estoque.limite_torres is 'Máximo de torres autoestável (sem contar a asa) por modelo E base E torre base, em equivalentes ao multiplo_m; passou = ancorada e telescopada';

-- Por grua: torre preferida (a que se usa de fato, mesmo que outra encaixe) e asa na configuração padrão
alter table estoque.relacao_abas add column if not exists torre_preferida text;
alter table estoque.relacao_abas add column if not exists asa_padrao boolean not null default false;
comment on column estoque.relacao_abas.asa_padrao is 'A configuração padrão leva a asa mesmo sem telescopar; dá para tirar (ex.: com elemento de transição)';

update estoque.relacao_abas a set torre_preferida = v.torre, asa_padrao = v.asa
from (values
  ('71 EC-B 5 Convencional', '63LC', false), ('85 EC-B 5 FR.tronic', '85LC', false), ('110 EC-B 6 FR.tronic', '120HC', false),
  ('130 EC-B 8 FR.tronic', '120HC', true), ('132 EC-H 8 Litronic', '120HC', true), ('160 EC-B 8 Litronic', '120HC', true),   -- botão STD da planilha
  ('200 EC-H 10 Litronic', '185HC', true),
  ('202 EC-B 10 Litronic', '185HC', false), ('280 EC-H 12 Litronic', '256HC', false), ('280 EC-H 16 Litronic', '256HC', false),
  ('550 EC-H 40 Litronic', '500HC', false), ('630 EC-H 40 Litronic', '500HC', false)) v(aba, torre, asa)
where a.aba = v.aba;

-- Altura do gancho que faltava: altura com zero torres − útil da base − útil da torre base (sem a asa).
--   110: tabela do catálogo enviada pelo usuário (as 6 alturas de zero torres batem com −0,88 a 0,1 m)
--   130, 132, 200, 202: aba Altura da CALCULO_COMERCIAL_R26 (nas 200 e 202, pelos chumbadores, que têm uma altura só)
--   280 EC-H 16: a planilha repete as alturas da 280 EC-H 12
--   160: catálogo 14,3 m com zero torres e a asa (usuário, 2026-12-22) − asa 2,5 − torre base 10 − carro estacionário 4,0 = −2,20;
--        a outra linha da planilha (14,81 − 2,5 = 12,31) dá −2,19 com o carro sobre trilho (4,5)
-- Continua vazio: 1000 EC-H (não está na planilha).
update estoque.relacao_abas a set gancho_m = v.g
from (values ('110 EC-B 6 FR.tronic', -0.88), ('130 EC-B 8 FR.tronic', -1.10), ('132 EC-H 8 Litronic', 1.70),
             ('200 EC-H 10 Litronic', 2.26), ('202 EC-B 10 Litronic', -1.93), ('280 EC-H 16 Litronic', 2.07), ('160 EC-B 8 Litronic', -2.20)) v(aba, g)
where a.aba = v.aba and a.gancho_m is null;

-- Chumbador da 120HC: falta na Base de Dados Grua, está na tabela do catálogo da 110 (0,22 m) e no CAD-Planer (10050000, 0,220 m).
-- Só em base_tipos: o envio não muda. Peças: 4 × C026.001-372.111, como na MachineCard da GT-01.
insert into estoque.base_tipos (modelo, nome, variante, tipo, movel, heff_m, sno, cad_pid, obs, atualizado_por)
select m, 'CHUMBADOR 120HC', '', 'chumbador', false, 0.220, '{120HC,140HC,16HC175}'::text[], 10050000, 'CAD-Planer: Fundamentanker 120/132 HC', 'limite-torres'
from unnest(array['110 EC-B 6 FR.tronic', '130 EC-B 8 FR.tronic', '132 EC-H 8 Litronic', '160 EC-B 8 Litronic']) m
on conflict do nothing;

insert into estoque.config_regras (modelo, componente, base, codigo, quantidade, ordem, origem, atualizado_por)
select m, 'base', 'CHUMBADOR 120HC', 'C026001372111', 4, 1, 'MachineCards GT-01', 'limite-torres'
from unnest(array['110 EC-B 6 FR.tronic', '130 EC-B 8 FR.tronic', '132 EC-H 8 Litronic', '160 EC-B 8 Litronic']) m;

-- Chumbador 630 (CAD-Planer 10110000 "630 EC-H", 0,200 m): parafusado, como o carro 630; só recebe a torre base 630, de pé parafusado e
-- cabeça pinada como as torres 500HC (usuário, 2026-12-22). Prova com a Base de Dados Grua, zero torres: 630 = 13,67 × 13,7; 550 = 13,37 × 13,5.
insert into estoque.base_tipos (modelo, nome, variante, tipo, movel, heff_m, sno, cad_pid, obs, torre_base, atualizado_por)
select m, 'CHUMBADOR 630', '', 'chumbador', false, 0.200, '{24HC630r,630ECH}'::text[], 10110000, 'CAD-Planer: Fundamentanker 630 EC-H', 'obrigatoria', 'limite-torres'
from unnest(array['550 EC-H 40 Litronic', '630 EC-H 40 Litronic']) m
on conflict do nothing;

-- Carro inferior 140HC (C050.020-310.000, código 9 932833201, nas GT-07 e GT-24): variação do 120HC. No CAD-Planer é o 16 HC 175 UCm-0460r
-- (30250000 estacionário 4,000 m, 40230000 sobre trilho 4,994 m); os 4,0 m batem com a planilha (160: 21,8 com duas torres base de 10 m = 11,8 + 10).
-- Torres base aceitas (usuário, 2026-12-22): no carro 120HC, 120HC e 140HC; no carro 140HC, 120HC, 140HC e 140HC-S.
alter table estoque.base_tipos add column if not exists aviso_lista text;
comment on column estoque.base_tipos.aviso_lista is 'O que falta na lista de peças desta base (aparece nos avisos do configurador)';
insert into estoque.base_tipos (modelo, nome, variante, tipo, apoio, movel, heff_m, sno, cad_pid, obs, aviso_lista, atualizado_por)
select m, 'Carro inferior 140HC 4,6 × 4,6 m', v.variante, 'carro_inferior', v.apoio, v.movel, v.h, '{120HC,140HC,140HC-S}'::text[], v.pid, 'CAD-Planer: ' || v.obs || '; encaixe do usuário',
  'carro 140HC: a lista traz só a estrutura (MachineCards da GT-07 e GT-24); informe ' || v.falta, 'limite-torres'
from unnest(array['110 EC-B 6 FR.tronic', '130 EC-B 8 FR.tronic', '132 EC-H 8 Litronic', '160 EC-B 8 Litronic']) m, (values
  ('estacionária', 'placas de ancoragem', false, 4.000, 30250000, '16 HC 175 UCm-0460r stationär', 'os pés fixos'),
  ('sobre trilho', 'trilho', true, 4.994, 40230000, '16 HC 175 UCm-0460r fahrbar', 'os trucks')) v(variante, apoio, movel, h, pid, obs, falta)
on conflict do nothing;
insert into estoque.config_regras (modelo, componente, base, codigo, quantidade, ordem, origem, atualizado_por)
select m, 'base', 'Carro inferior 140HC 4,6 × 4,6 m', v.cod, v.qtd, v.ord, 'MachineCards GT-07 e GT-24', 'limite-torres'
from unnest(array['110 EC-B 6 FR.tronic', '130 EC-B 8 FR.tronic', '132 EC-H 8 Litronic', '160 EC-B 8 Litronic']) m, (values
  ('C050020311111', 1, 1), ('C050020311211', 1, 2), ('C050020311311', 1, 3), ('C050020312111', 1, 4), ('C050020313111', 4, 5),
  ('C025001311411', 2, 6), ('C025001311511', 2, 7)) v(cod, qtd, ord);
update estoque.base_tipos set sno = array_append(sno, '140HC') where nome = 'CARRO INFERIOR 120HC' and not '140HC' = any(sno);
-- A 140HC-S só vai no carro 140HC: o "embaixo pode ficar" dela passa a ser a própria família
insert into estoque.cadastro_log (usuario, tabela, chave, antes, depois)
select 'limite-torres', 'pecas', codigo, jsonb_build_object('snu', snu), '{"snu": ["140HC-S"]}'::jsonb from estoque.pecas where codigo = 'C041003338111';
update estoque.pecas set snu = '{140HC-S}' where codigo = 'C041003338111';

-- Limites. Catálogo da 110; as demais, aba Altura da planilha do usuário.
-- As notas de rodapé 1) a 4) da tabela da 110 eram de uma norma antiga (usuário): ignoradas.
insert into estoque.limite_torres (modelo, base, torres_base, torres_base_2, torre_tipo, multiplo_m, min_torres, max_torres, torres_acima_quadro, fonte, obs, atualizado_por)
select v.modelo, v.base, v.tb::text[], '{}', v.fam, v.mult, v.mn, v.mx, v.acima, f.fonte, v.obs, 'limite-torres'
from (values
  ('71 EC-B 5 Convencional', 'Cruciforme 3,8 m (Sapata G.)', '{C062072334111}', '63LC', 3.9, null::numeric, 8::numeric, 7::numeric, 'P', null),
  ('71 EC-B 5 Convencional', 'Cruciforme 3,8 m (Sapata P.)', '{C062072334111}', '63LC', 3.9, null, 8, 7, 'P', null),
  ('71 EC-B 5 Convencional', 'CHUMBADOR 63LC REF',           '{C062072334111}', '63LC', 3.9, null, 8, 7, 'P', null),
  ('85 EC-B 5 FR.tronic', 'CHUMBADOR 85 LC STD (PIN)',               '{C070070334111}', '85LC', 3.9, null, 9, 7, 'P', null),
  ('85 EC-B 5 FR.tronic', 'Cruciforme 3,8 m (Sapata G.) - 85 EC-B', '{C070070334111}', '85LC', 3.9, null, 9, 7, 'P', null),   -- 9 confirmado pelo usuário (a Base de Dados Grua vai a 8)
  ('85 EC-B 5 FR.tronic', 'Cruciforme 3,8 m (Sapata P.) - 85 EC-B', '{C070070334111}', '85LC', 3.9, null, 9, 7, 'P', null),
  ('110 EC-B 6 FR.tronic', 'CARRO INFERIOR 120HC', '{C041002336111}', '120HC', 2.5, 0, 15, 16, 'C', null),
  ('110 EC-B 6 FR.tronic', 'CARRO INFERIOR 120HC', '{C041003336111}', '120HC', 2.5, 0, 15, 16, 'C', null),
  ('110 EC-B 6 FR.tronic', 'CHUMBADOR 120HC',      '{C041002336111}', '120HC', 2.5, 0, 16, 16, 'C', null),
  ('110 EC-B 6 FR.tronic', 'CHUMBADOR 120HC',      '{C041003336111}', '120HC', 2.5, 0, 15, 16, 'C', null),
  ('130 EC-B 8 FR.tronic', 'CARRO INFERIOR 120HC', '{C041003336111}',               '120HC', 2.5, null, 12, 16, 'P', null),
  ('130 EC-B 8 FR.tronic', 'CARRO INFERIOR 120HC', '{C041002338111,C041070338111}', '120HC', 2.5, null, 13, 16, 'P', null),
  ('130 EC-B 8 FR.tronic', 'CHUMBADOR 120HC',      '{C041002338111,C041070338111}', '120HC', 2.5, null, 13, 16, 'P', null),
  ('132 EC-H 8 Litronic', 'CARRO INFERIOR 120HC', '{C041002336111}', '120HC', 2.5, null, 13, 16, 'P', null),
  ('132 EC-H 8 Litronic', 'CARRO INFERIOR 120HC', '{C041003336111}', '120HC', 2.5, null, 13, 16, 'P', null),
  ('132 EC-H 8 Litronic', 'CHUMBADOR 120HC',      '{C041003336111}', '120HC', 2.5, null, 14, 16, 'P', null),
  ('160 EC-B 8 Litronic', 'CARRO INFERIOR 120HC', '{C041003336111}',               '120HC', 2.5, null, 11, 16, 'P', null),
  ('160 EC-B 8 Litronic', 'CARRO INFERIOR 120HC', '{C041002338111,C041070338111}', '120HC', 2.5, null, 12, 16, 'P', null),
  ('200 EC-H 10 Litronic', 'CARRO INFERIOR - 185ECH',  '{C027025336111}', '185HC', 4.14, null, 9, 8, 'P', null),
  ('200 EC-H 10 Litronic', 'CHUMBADOR 185 HC (200 HC)', '{C027025336111}', '185HC', 4.14, null, 10, 8, 'P', null),
  ('202 EC-B 10 Litronic', 'CARRO INFERIOR - 185ECH',  '{C027025336111}', '185HC', 4.14, null, 9, 8, 'P', null),
  ('202 EC-B 10 Litronic', 'CHUMBADOR 185 HC (200 HC)', '{C027025336111}', '185HC', 4.14, null, 9, 8, 'P', null),
  ('280 EC-H 12 Litronic', 'CARRO INFERIOR 256HC', '{C028047337111,C028101337111}', '256HC', 4.14, null, 9, 8, 'P', null),
  ('280 EC-H 12 Litronic', 'CHUMBADOR 256HC',      '{C028047337111,C028101337111}', '256HC', 4.14, null, 9, 8, 'P', null),
  ('280 EC-H 16 Litronic', 'CARRO INFERIOR 256HC', '{C028047337111,C028101337111}', '256HC', 4.14, null, 9, 8, 'P', null),
  ('280 EC-H 16 Litronic', 'CHUMBADOR 256HC',      '{C028047337111,C028101337111}', '256HC', 4.14, null, 9, 8, 'P', null),
  ('550 EC-H 40 Litronic', 'CARRO INFERIOR 550', '{}', '500HC', 5.8, 1, 12, 8, 'P', null),
  ('550 EC-H 40 Litronic', 'CHUMBADOR 550',      '{}', '500HC', 5.8, 1, 13, null, 'P', 'torres acima do quadro: a planilha traz 76,6, que é uma altura'),
  ('550 EC-H 40 Litronic', 'CARRO INFERIOR 630', '{C048002336000}', '500HC', 5.8, null, 11, null, 'P', 'torres acima do quadro: a planilha traz 84,2, que é uma altura'),   -- 11 confirmado pelo usuário
  ('630 EC-H 40 Litronic', 'CARRO INFERIOR 550', '{}', '500HC', 5.8, 1, 10, 8, 'P', null),
  ('630 EC-H 40 Litronic', 'CHUMBADOR 550',      '{}', '500HC', 5.8, 1, 10, null, 'P', 'torres acima do quadro: a planilha traz 53,69, que é uma altura'),
  ('630 EC-H 40 Litronic', 'CARRO INFERIOR 630', '{C048002336000}', '500HC', 5.8, null, 10, null, 'P', 'torres acima do quadro: a planilha traz 78,7, que é uma altura')
) v(modelo, base, tb, fam, mult, mn, mx, acima, f, obs)
join (values ('C', 'catálogo da 110 EC-B (imagem do usuário, 2026-12-22)'), ('P', 'CALCULO_COMERCIAL_R26_ROSSI.xlsm, aba Altura')) f(k, fonte) on f.k = v.f
on conflict do nothing;
insert into estoque.limite_torres (modelo, base, torres_base, torres_base_2, torre_tipo, multiplo_m, max_torres, torres_acima_quadro, fonte, atualizado_por)
values
  ('130 EC-B 8 FR.tronic', 'Carro inferior 140HC 4,6 × 4,6 m', '{C041003338111}', '{C041002338111,C041070338111}', '120HC', 2.5, 12, 16, 'CALCULO_COMERCIAL_R26_ROSSI.xlsm, aba Altura', 'limite-torres'),
  ('160 EC-B 8 Litronic',  'Carro inferior 140HC 4,6 × 4,6 m', '{C041003338111}', '{C041002338111,C041070338111}', '120HC', 2.5, 11, 16, 'CALCULO_COMERCIAL_R26_ROSSI.xlsm, aba Altura', 'limite-torres'),
  ('550 EC-H 40 Litronic', 'CHUMBADOR 630', '{C048002336000}', '{}', '500HC', 5.8, 12, null, 'usuário, 2026-12-22', 'limite-torres'),
  ('630 EC-H 40 Litronic', 'CHUMBADOR 630', '{C048002336000}', '{}', '500HC', 5.8, 10, null, 'usuário, 2026-12-22', 'limite-torres'),
  ('160 EC-B 8 Litronic',  'Carro inferior 140HC 4,6 × 4,6 m', '{C041002338111,C041070338111}', '{}', '120HC', 2.5, 12, 16, 'usuário, 2026-12-22 (12 torres = 44,3 m)', 'limite-torres')
on conflict do nothing;

insert into estoque.cadastro_log (usuario, tabela, chave, antes, depois)
select 'limite-torres', 'limite_torres', modelo || ' | ' || base || ' | ' || array_to_string(torres_base || torres_base_2, ','), null, to_jsonb(l) - 'id' - 'atualizado_em'
from estoque.limite_torres l;
insert into estoque.cadastro_log (usuario, tabela, chave, antes, depois)
select 'limite-torres', 'relacao_abas', aba, null, jsonb_build_object('gancho_m', gancho_m, 'torre_preferida', torre_preferida, 'asa_padrao', asa_padrao)
from estoque.relacao_abas where torre_preferida is not null;
