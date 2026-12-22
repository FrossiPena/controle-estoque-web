-- Composição dos quadros de ancoragem que estavam só com o nome das peças (v7.5.0). Só preenche onde o código estava vazio.
-- 185HC/256HC e 120HC: MachineCards (GT-26: 5 quadros C051.001-374.000 = 10 metades .111 + 5 vigas .121 + 20 reforços C028.006-378.100;
--   GT-07: 2 quadros C026.001-374.000 = 2 × .111 + 2 × .121 + 8 reforços C041.001-378.100).
-- 500HC e 24HC1000: planilha "Estoque GRUA elementos", aba Geral C.J., coluna de quantidade por conjunto (só a composição; saldo não).
--   O C053.501-374.111 é UMA metade do quadro 500HC, não o conjunto; o reforço é individual, 4 por quadro.
-- Reforço é opcional: o configurador só o põe na lista quando pedido (nome começa com "Reforço").
create temp table qa (classe text, nome text, c9 text, cc text, qtd numeric, obs text) on commit drop;
insert into qa values
  ('185HC', 'Banda A', '939171901', 'C051.001-374.111', 2, 'metade do quadro; MachineCards GT-26'),
  ('185HC', 'Banda B (fechamento)', '939173501', 'C051.001-374.121', 1, 'MachineCards GT-26'),
  ('185HC', 'Reforço de ancoragem', '955439401', 'C028.006-378.100', 4, 'MachineCards GT-26'),
  ('256HC', 'Banda A', '939171901', 'C051.001-374.111', 2, 'metade do quadro; MachineCards GT-26'),
  ('256HC', 'Banda B (fechamento)', '939173501', 'C051.001-374.121', 1, 'MachineCards GT-26'),
  ('256HC', 'Reforço de ancoragem', '955439401', 'C028.006-378.100', 4, 'MachineCards GT-26'),
  ('120HC', 'Banda A', '952619101', 'C026.001-374.111', 1, 'MachineCards GT-07'),
  ('120HC', 'Banda B (fechamento)', '952619301', 'C026.001-374.121', 1, 'MachineCards GT-07'),
  ('120HC', 'Reforço de ancoragem', '957885601', 'C041.001-378.100', 4, 'MachineCards GT-07'),
  ('500HC', 'Banda A', '90809175', 'C053.501-374.111', 2, 'metade do quadro; planilha Estoque GRUA elementos'),
  ('500HC', 'Banda B (fechamento)', '90809186', 'C053.501-374.121', 1, 'planilha Estoque GRUA elementos'),
  ('500HC', 'Reforço de ancoragem', '953519401', 'C032.001-378.112', 4, 'planilha Estoque GRUA elementos'),
  ('24HC1000', 'Banda A', '90043502', 'C075.092-374.111', 2, 'metade do quadro; planilha Estoque GRUA elementos'),
  ('24HC1000', 'Reforço de ancoragem', '90045142', 'C075.092-378.111', 4, 'planilha Estoque GRUA elementos');
insert into estoque.cadastro_log (usuario, tabela, chave, antes, depois)
select 'ancoragem', 'acessorio_componentes', c.classe || ' | ' || k.nome, to_jsonb(k) - 'atualizado_em', to_jsonb(q)
from qa q join estoque.acessorio_conjuntos c on c.tipo = 'quadro_ancoragem' and c.classe = q.classe
join estoque.acessorio_componentes k on k.conjunto_id = c.id and k.nome = q.nome where k.codigo9 is null and k.codigo_c is null;
update estoque.acessorio_componentes k set codigo9 = q.c9, codigo_c = q.cc, qtd = q.qtd, obs = q.obs, atualizado_por = 'ancoragem', atualizado_em = now()
from qa q join estoque.acessorio_conjuntos c on c.tipo = 'quadro_ancoragem' and c.classe = q.classe
where k.conjunto_id = c.id and k.nome = q.nome and k.codigo9 is null and k.codigo_c is null;
update estoque.acessorio_conjuntos set codigo9 = '939171801', codigo_c = 'C051.001-374.000' where tipo = 'quadro_ancoragem' and classe in ('185HC', '256HC') and codigo_c is null;
update estoque.acessorio_conjuntos set codigo9 = '952619001', codigo_c = 'C026.001-374.000' where tipo = 'quadro_ancoragem' and classe = '120HC' and codigo_c is null;
-- Código 9 fora da MachineCards: o romaneio e o livro acham o Código C por aqui
insert into estoque.codigos (codigo9, codigo_c, descricao, origem, atualizado_por)
select distinct q.c9, regexp_replace(upper(q.cc), '[^A-Z0-9]', '', 'g'), 'Quadro de ancoragem ' || q.classe || ' - ' || q.nome, 'planilha', 'ancoragem'
from qa q where q.classe in ('500HC', '24HC1000') on conflict (codigo9) do nothing;
