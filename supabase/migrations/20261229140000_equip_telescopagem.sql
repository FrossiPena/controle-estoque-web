-- Equipamento de telescopagem da 1000 EC-H e asas 63LC/85LC (v7.5.1, função projetos v1.7). Dados do usuário, 2026-12-22.
-- 1) Tipo novo de conjunto: a gaiola (peça guia) puxa as outras peças do equipamento para a lista da máquina.
alter table estoque.acessorio_conjuntos drop constraint if exists acessorio_conjuntos_tipo_check;
alter table estoque.acessorio_conjuntos add constraint acessorio_conjuntos_tipo_check check (tipo in ('quadro_ancoragem', 'equipamento_telescopagem'));

insert into estoque.pecas (codigo, codigo_exibicao, descricao, torre_subclasse, sno, obs, atualizado_por)
values ('C075091321000', 'C075.091-321.000', 'GAIOLA TELESCOPAGEM 24HC1000 (PEÇA GUIA) - CÓD. 90042741', 'gaiola', '{24HC1000}',
        'Equipamento de telescopagem 934451601. Abraça as torres 24HC1000 de 5,70 m e de 2,85 m (usuário).', 'equip-telescopagem')
on conflict (codigo) do nothing;
update estoque.pecas set obs = concat_ws(' ', obs, 'Conjunto C075.092-335.000, cód. 90043427, l = 5,70 m. Vai logo abaixo do suporte da coroa giratória, com o dispositivo de montagem C075.092-328.000 (90041022).')
where codigo = 'C075092335251' and coalesce(obs, '') not like '%90043427%';

with cj as (
  insert into estoque.acessorio_conjuntos (tipo, classe, ordem, codigo9, torres, obs, atualizado_por)
  values ('equipamento_telescopagem', '24HC1000', 1, '934451601', '{24HC1000}', 'Lista de peças do artigo 934451601 (usuário); a lista traz um item de cada, por isso qtd 1', 'equip-telescopagem')
  on conflict (tipo, classe) do nothing returning id)
insert into estoque.acessorio_componentes (conjunto_id, ordem, nome, codigo9, codigo_c, qtd, obs, atualizado_por)
select cj.id, v.o, v.nome, v.c9, v.cc, 1, v.obs, 'equip-telescopagem' from cj, (values
  (1, 'Peça guia (gaiola)', '90042741', 'C075.091-321.000', null),
  (2, 'Sistema hidráulico de telescopagem', '90044864', 'C075.091-340.000', null),
  (3, 'Ficha de codificação', '90044478', 'C075.800-340.900', null),
  (4, 'Instalação elétrica do sistema hidráulico', '90043942', 'C075.800-340.000', null),
  (5, 'Dispositivo de montagem da torre asa', '90041022', 'C075.092-328.000', 'fora do artigo 934451601: vai com a torre asa C075.092-335.000'),
  (6, 'Opcional: sistema hidráulico para -40 °C', '90046552', 'C075.095-340.000', 'no lugar do C075.091-340.000')) v(o, nome, c9, cc, obs);

insert into estoque.codigos (codigo9, codigo_c, descricao, origem, atualizado_por)
select k.codigo9, regexp_replace(upper(k.codigo_c), '[^A-Z0-9]', '', 'g'), 'Telescopagem 24HC1000 - ' || k.nome, 'manual', 'equip-telescopagem'
from estoque.acessorio_componentes k join estoque.acessorio_conjuntos c on c.id = k.conjunto_id where c.tipo = 'equipamento_telescopagem' and c.classe = '24HC1000'
union all select '90043427', 'C075092335000', 'Torre asa 24HC1000 5,70 m (conjunto)', 'manual', 'equip-telescopagem'
on conflict (codigo9) do nothing;

-- 2) Asas 63LC e 85LC: no CAD-Planer são a mesma peça (70140000, útil 3,915 m), que encaixaria nas duas famílias. O usuário confirma o desenho,
-- mas não o encaixe: cada uma fica só com a própria família, como as outras torres 63LC e 85LC do cadastro.
insert into estoque.cadastro_log (usuario, tabela, chave, antes, depois)
select 'equip-telescopagem', 'pecas', codigo, jsonb_build_object('snu', snu, 'sno', sno, 'heff_m', heff_m, 'cad_pid', cad_pid),
  jsonb_build_object('snu', array[torre_tipo], 'sno', array[torre_tipo], 'heff_m', 3.915, 'cad_pid', 70140000)
from estoque.pecas where codigo in ('C062071336111', 'C070071336111') and cad_pid is null;
update estoque.pecas set snu = array[torre_tipo], sno = array[torre_tipo], heff_m = 3.915, cad_pid = 70140000, atualizado_por = 'equip-telescopagem', atualizado_em = now()
where codigo in ('C062071336111', 'C070071336111') and cad_pid is null;
insert into estoque.cadastro_log (usuario, tabela, chave, antes, depois)
select 'equip-telescopagem', 'pecas', codigo, null, to_jsonb(p) - 'atualizado_em' from estoque.pecas p where codigo = 'C075091321000';
