-- Acessórios montados de várias peças (conjuntos): duas tabelas para todos os tipos, no lugar de duas por acessório.
-- Substitui quadros_classes/quadros_componentes (20261211120000, nunca usadas pela função publicada).
--   acessorio_conjuntos  = um conjunto por tipo + classe (quadro de ancoragem 63LC + 85LC…); código do conjunto não é bipável
--   acessorio_componentes = peças do conjunto (nome livre: Banda A, Suporte interno…), código 9 / Código C e quantidade por
--                           conjunto (null = não informada: o painel não calcula conjuntos completos)
-- Acessório novo = valor novo no check de tipo + linhas; não cria tabela. Viga não entra: o código V. já descreve a peça.
-- Todo código 9 fora da MachineCards salvo aqui também entra em estoque.codigos (origem manual), para o romaneio/livro.

drop table if exists estoque.quadros_componentes;
drop table if exists estoque.quadros_classes;

create table estoque.acessorio_conjuntos (
  id bigint generated always as identity primary key,
  tipo text not null check (tipo in ('quadro_ancoragem')),
  classe text not null,                      -- "63LC + 85LC", "120HC"…
  ordem int not null default 0,
  codigo9 text,
  codigo_c text,
  obs text,
  atualizado_por text,
  atualizado_em timestamptz not null default now(),
  unique (tipo, classe)
);

create table estoque.acessorio_componentes (
  id bigint generated always as identity primary key,
  conjunto_id bigint not null references estoque.acessorio_conjuntos (id) on delete cascade,
  ordem int not null default 0,
  nome text not null,
  codigo9 text,                              -- normalizado (estoque.norm_cod)
  codigo_c text,                             -- como a Liebherr escreve (C062.070-374.111)
  qtd numeric check (qtd is null or qtd > 0),
  obs text,
  atualizado_por text,
  atualizado_em timestamptz not null default now(),
  unique (conjunto_id, nome)
);
create index acessorio_componentes_codigo9_idx on estoque.acessorio_componentes (codigo9);

insert into estoque.acessorio_conjuntos (tipo, classe, ordem) values
  ('quadro_ancoragem', '63LC + 85LC', 1), ('quadro_ancoragem', '120HC', 2), ('quadro_ancoragem', '185HC', 3),
  ('quadro_ancoragem', '256HC', 4), ('quadro_ancoragem', '500HC', 5), ('quadro_ancoragem', '24HC1000', 6);
insert into estoque.acessorio_componentes (conjunto_id, ordem, nome)
  select c.id, k.ordem, k.nome from estoque.acessorio_conjuntos c
  cross join (values (1, 'Banda A'), (2, 'Banda B (fechamento)'), (3, 'Reforço de ancoragem')) k(ordem, nome)
  where c.tipo = 'quadro_ancoragem';

-- 63LC + 85LC, informado pelo usuário em 10/12/2026: conjunto 90801479 / C070.070-374.000 = 1 Banda A + 1 Banda B +
-- 4 Reforços + Suporte interno (quantidade não informada). Banda B confirmada por ele como C062.070-374.211.
update estoque.acessorio_conjuntos set codigo9 = '90801479', codigo_c = 'C070.070-374.000', atualizado_por = 'carga'
  where tipo = 'quadro_ancoragem' and classe = '63LC + 85LC';
update estoque.acessorio_componentes k set codigo9 = v.c9, codigo_c = v.cc, qtd = v.qtd, atualizado_por = 'carga'
  from estoque.acessorio_conjuntos c,
       (values ('Banda A', '901267130', 'C062.070-374.111', 1),
               ('Banda B (fechamento)', '901266030', 'C062.070-374.211', 1),
               ('Reforço de ancoragem', '90801481', 'C070.070-374.400', 4)) v(nome, c9, cc, qtd)
  where k.conjunto_id = c.id and c.tipo = 'quadro_ancoragem' and c.classe = '63LC + 85LC' and k.nome = v.nome;
insert into estoque.acessorio_componentes (conjunto_id, ordem, nome, codigo9, codigo_c, qtd, obs, atualizado_por)
  select id, 4, 'Suporte interno', '901266230', 'C062.070-374.311', null, 'Informe a quantidade por quadro', 'carga'
  from estoque.acessorio_conjuntos where tipo = 'quadro_ancoragem' and classe = '63LC + 85LC';

insert into estoque.codigos (codigo9, codigo_c, descricao, origem, atualizado_por) values
  ('901266030', 'C062070374211', 'QUADRO DE ANCORAGEM 63LC + 85LC - BANDA B (FECHAMENTO)', 'manual', 'carga'),
  ('901266230', 'C062070374311', 'QUADRO DE ANCORAGEM 63LC + 85LC - SUPORTE INTERNO', 'manual', 'carga')
on conflict (codigo9) do update set codigo_c = excluded.codigo_c, descricao = excluded.descricao,
  atualizado_por = excluded.atualizado_por, atualizado_em = now()
  where estoque.codigos.origem = 'manual';

alter table estoque.acessorio_conjuntos enable row level security;
alter table estoque.acessorio_componentes enable row level security;
revoke all on estoque.acessorio_conjuntos, estoque.acessorio_componentes from public, anon, authenticated;
