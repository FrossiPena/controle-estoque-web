-- Altura do gancho = topo da torre (soma das alturas úteis) + gancho_m do modelo (do topo da torre até o gancho; pode ser negativo).
-- gancho_m deduzido da Base de Dados Grua do usuário (aba Altura = altura do gancho): altura − soma das úteis das torres − útil do
-- chumbador, que tem uma altura só (mediana das linhas sem telescopagem; planilha arredondada a 0,1 m). Prova com o carro sobre trilho:
--   280 EC-H 12: 2,07 (carro 256HC sobre trilho 4,95: 2,08)   550 EC-H: 0,77 (carro 500HC 8,485: 0,815)
--   630 EC-H: 1,07 (carro 500HC 8,485: 1,115)   71 EC-B: -1,12 (cruciforme -1,10)   85 EC-B: -1,15 (cruciforme -1,10 a -1,20)
-- Vazio = informe (110 EC-B só tem carro, sem dizer a versão; os outros modelos não têm alturas na planilha).
alter table estoque.relacao_abas add column if not exists gancho_m numeric;
comment on column estoque.relacao_abas.gancho_m is 'Do topo da torre até o gancho (m), pode ser negativo; vazio = a altura do gancho não é mostrada';
update estoque.relacao_abas a set gancho_m = v.g
from (values ('280 EC-H 12 Litronic', 2.07), ('550 EC-H 40 Litronic', 0.77), ('630 EC-H 40 Litronic', 1.07),
             ('71 EC-B 5 Convencional', -1.12), ('85 EC-B 5 FR.tronic', -1.15)) v(aba, g) where a.aba = v.aba;
insert into estoque.cadastro_log (usuario, tabela, chave, antes, depois)
select 'altura-gancho', 'relacao_abas', aba, null, jsonb_build_object('gancho_m', gancho_m) from estoque.relacao_abas where gancho_m is not null;
