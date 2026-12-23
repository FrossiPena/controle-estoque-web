-- Gruas automontáveis (71 k, 81 k e 120 k) no configurador (decisão do usuário, 2026-12-23): existem na frota e na tabela de preços, mas não têm aba na RELAÇÃO.
-- Não se montam por elementos de torre: a Engenharia escolhe a lança e informa a altura do gancho do catálogo; a base é a própria da grua, estacionária.
-- Lanças: planilha de referência do usuário (R26, aba Lança). As tabelas de carga dela não foram carregadas: a da 71 k tem valores fora de ordem (conferir com o catálogo).
select set_config('app.usuario', 'claude', true), set_config('app.origem', 'migration automontaveis', true);
alter table estoque.modelos add column if not exists automontavel boolean not null default false;
alter table estoque.modelos add column if not exists lancas text[];
comment on column estoque.modelos.automontavel is 'Grua que se monta sozinha: sem torre por elementos; altura do gancho informada pela Engenharia';
comment on column estoque.modelos.lancas is 'Comprimentos de lança de modelo sem aba na RELAÇÃO; nos outros valem os da relacao_abas';
update estoque.modelos set automontavel = true, lancas = '{45m,42m,37m,31m}' where nome in ('71 k Automontável', '81 k Automontável');
update estoque.modelos set automontavel = true, lancas = '{50m,45m,40m,35m}' where nome = '120 k Automontável';
