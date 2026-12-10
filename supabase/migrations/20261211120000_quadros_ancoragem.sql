-- Quadros de ancoragem (acessório): composição do conjunto por classe de torre.
-- O código do conjunto não é bipável (só agrupa); Banda A, Banda B (fechamento) e Reforço têm código 9 / Código C
-- da Liebherr e não estão na MachineCards. A tela Cadastro Acessórios → Quadro de ancoragem lê daqui e manda o
-- código 9 ao Inventário ítem; Cadastros → Quadros de ancoragem edita (papel cadastro).
-- qtd = peças daquele componente em um quadro (null = não informado: o painel não calcula quadros completos).
-- Todo código salvo aqui também entra em estoque.codigos (origem manual), para o romaneio/livro achar o Código C.

create table estoque.quadros_classes (
  classe text primary key,                   -- "63LC + 85LC", "120HC"…
  ordem int not null,
  conjunto_codigo9 text,
  conjunto_codigo_c text,
  obs text,
  atualizado_por text,
  atualizado_em timestamptz not null default now()
);

create table estoque.quadros_componentes (
  classe text not null references estoque.quadros_classes (classe) on update cascade,
  componente text not null check (componente in ('banda_a', 'banda_b', 'reforco')),
  codigo9 text,                              -- normalizado (estoque.norm_cod)
  codigo_c text,                             -- como a Liebherr escreve (C062.070-374.111)
  qtd numeric check (qtd is null or qtd > 0),
  obs text,
  atualizado_por text,
  atualizado_em timestamptz not null default now(),
  primary key (classe, componente)
);
create index quadros_componentes_codigo9_idx on estoque.quadros_componentes (codigo9);

insert into estoque.quadros_classes (classe, ordem) values
  ('63LC + 85LC', 1), ('120HC', 2), ('185HC', 3), ('256HC', 4), ('500HC', 5), ('24HC1000', 6);
insert into estoque.quadros_componentes (classe, componente)
  select c.classe, k.componente from estoque.quadros_classes c
  cross join (values ('banda_a'), ('banda_b'), ('reforco')) k(componente);

-- 63LC + 85LC, informado pelo usuário em 10/12/2026: conjunto 90801479 / C070.070-374.000 =
-- 1 Banda A + 1 Banda B + 4 Reforços (reforço corrigido por ele: 90801481 / C070.070-374.400; o 901266230 /
-- C062.070-374.311 que veio antes é o "Suporte interno", fora do quadro). Fica para ele confirmar o Código C da
-- Banda B, que veio "C62.070–374.211" (os irmãos são C062.070-…): não foi corrigido aqui.
update estoque.quadros_classes set conjunto_codigo9 = '90801479', conjunto_codigo_c = 'C070.070-374.000', atualizado_por = 'carga'
  where classe = '63LC + 85LC';
update estoque.quadros_componentes q set codigo9 = v.c9, codigo_c = v.cc, qtd = v.qtd, obs = v.obs, atualizado_por = 'carga'
  from (values ('banda_a', '901267130', 'C062.070-374.111', 1, null),
               ('banda_b', '901266030', null, 1, 'Confirmar Código C: informado C62.070–374.211'),
               ('reforco', '90801481', 'C070.070-374.400', 4, null)) v(componente, c9, cc, qtd, obs)
  where q.classe = '63LC + 85LC' and q.componente = v.componente;

insert into estoque.codigos (codigo9, codigo_c, descricao, origem, atualizado_por) values
  ('901267130', 'C062070374111', 'QUADRO DE ANCORAGEM 63LC + 85LC - BANDA A', 'manual', 'carga'),
  ('901266030', null, 'QUADRO DE ANCORAGEM 63LC + 85LC - BANDA B (FECHAMENTO)', 'manual', 'carga'),
  ('90801481', 'C070070374400', 'QUADRO DE ANCORAGEM 63LC + 85LC - REFORÇO', 'manual', 'carga')
on conflict (codigo9) do nothing;

alter table estoque.quadros_classes enable row level security;
alter table estoque.quadros_componentes enable row level security;
revoke all on estoque.quadros_classes, estoque.quadros_componentes from public, anon, authenticated;
