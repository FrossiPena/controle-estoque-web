-- Movimentação v2: livro de movimentos por quantidade, com vínculo à GT (substitui a view pecas_eventos da v6.8.0).
-- Saldo = entradas − saídas do livro, por local (pátio, obra, sinistro…), GT (null = pool, sem GT), código 9 e ID
-- individual (null = peça sem ID). O livro só recebe linhas; correção = linha de estorno (estorno_de).
-- Regras em supabase/functions/_shared/livro.mjs (função "romaneio" v2.0).

-- Locais: pátios da Real (numero = coluna "loc" do inventário), obras (uma por cliente/obra, criadas na hora),
-- sinistro, baixa e "desconhecido" (contrapartida de movimento sem saldo na origem, até a carga inicial/inventário).
create table estoque.locais (
  id bigint generated always as identity primary key,
  tipo text not null check (tipo in ('patio', 'obra', 'sinistro', 'baixa', 'desconhecido')),
  nome text not null,
  numero text,                               -- pátio: "1".."4"
  cliente_id bigint references estoque.clientes (id),
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);
create unique index locais_patio_uq on estoque.locais (numero) where tipo = 'patio';
create unique index locais_obra_uq on estoque.locais (cliente_id) where tipo = 'obra' and cliente_id is not null;
create unique index locais_obra_nome_uq on estoque.locais (lower(nome)) where tipo = 'obra' and cliente_id is null;
create unique index locais_unico_uq on estoque.locais (tipo) where tipo in ('sinistro', 'baixa', 'desconhecido');

insert into estoque.locais (tipo, nome, numero) values
  ('patio', 'Real · Pátio 1', '1'), ('patio', 'Real · Pátio 2', '2'),
  ('patio', 'Real · Pátio 3', '3'), ('patio', 'Real · Pátio 4', '4');
insert into estoque.locais (tipo, nome) values
  ('sinistro', 'Sinistro'), ('baixa', 'Baixa (venda/sucata/perda)'), ('desconhecido', 'Origem desconhecida');

-- Código 9 → Código C para o que não está na MachineCards/AJUSTE (carga da planilha na fase 2, ou manual)
create table estoque.codigos (
  codigo9 text primary key,                  -- normalizado (estoque.norm_cod)
  codigo_c text,                             -- chave do Código C (mesma de romaneio_itens.codigo)
  descricao text,
  origem text not null default 'manual' check (origem in ('machinecards', 'planilha', 'manual')),
  atualizado_por text,
  atualizado_em timestamptz not null default now()
);

create table estoque.livro (
  id bigint generated always as identity primary key,
  data timestamptz not null default now(),   -- quando o movimento aconteceu (conclusão do romaneio…)
  tipo text not null check (tipo in ('saldo_inicial', 'remessa', 'retorno', 'transferencia', 'troca_patio',
                                     'realocacao', 'ajuste_inventario', 'baixa', 'sinistro', 'estorno')),
  codigo9 text not null,
  codigo_c text,
  id_individual text,                        -- null = peça sem ID (conta por quantidade)
  qtd numeric not null check (qtd > 0),
  local_de bigint references estoque.locais (id),
  gt_de text,                                -- null = pool
  local_para bigint references estoque.locais (id),
  gt_para text,
  envio_id bigint references estoque.envios (id),
  romaneio_id bigint references estoque.romaneios (id),
  nota_fiscal text,
  mov_inventario_id bigint,                  -- linha da movimentacoes (ajuste de inventário)
  divergencia_id bigint,
  usuario text not null,
  obs text,
  estorno_de bigint unique references estoque.livro (id),
  criado_em timestamptz not null default now(),
  check (local_de is not null or local_para is not null),
  check (id_individual is null or qtd = 1)
);
create index livro_codigo_idx on estoque.livro (codigo9, id_individual);
create index livro_romaneio_idx on estoque.livro (romaneio_id);
create index livro_de_idx on estoque.livro (local_de);
create index livro_para_idx on estoque.livro (local_para);
create index livro_gt_idx on estoque.livro (gt_para);

-- Saldo: entra no local_para, sai do local_de (estorno é a linha espelhada, então entra na conta sozinho)
create view estoque.saldo with (security_invoker = true) as
  select local_id, gt, codigo9, id_individual, sum(qtd) as qtd, max(data) as desde
  from (
    select local_para as local_id, gt_para as gt, codigo9, id_individual, qtd, data from estoque.livro where local_para is not null
    union all
    select local_de, gt_de, codigo9, id_individual, -qtd, data from estoque.livro where local_de is not null
  ) m
  group by local_id, gt, codigo9, id_individual
  having sum(qtd) <> 0;

-- Divergências (inventário × saldo, leitura com CONFIRMO na conferência): lista para alguém aprovar ou descartar
create table estoque.divergencias (
  id bigint generated always as identity primary key,
  criado_em timestamptz not null default now(),
  origem text not null check (origem in ('inventario', 'conferencia')),
  tipo text not null,                        -- local (peça com ID em outro lugar), sobra, falta, fora_da_origem
  num_inv text,
  mov_id bigint,
  envio_id bigint references estoque.envios (id),
  romaneio_id bigint references estoque.romaneios (id),
  local_id bigint references estoque.locais (id),
  gt text,
  codigo9 text not null,
  id_individual text,
  esperado numeric,
  contado numeric,
  detalhe jsonb not null default '{}',
  status text not null default 'aberta' check (status in ('aberta', 'aprovada', 'descartada')),
  resolvido_por text,
  resolvido_em timestamptz,
  livro_id bigint references estoque.livro (id),
  usuario text
);
create index divergencias_status_idx on estoque.divergencias (status, criado_em desc);
alter table estoque.livro add constraint livro_divergencia_fk foreign key (divergencia_id) references estoque.divergencias (id);

-- Romaneio: pátio de onde a carreta sai (remessa) ou onde descarrega (retorno). Obrigatório para confirmar.
alter table estoque.romaneios add column patio_id bigint references estoque.locais (id);

-- Leitura sem ID: código 9 + quantidade. A trava de duplicidade vale só para peça com ID.
alter table estoque.romaneio_leituras drop constraint romaneio_leituras_envio_id_codigo9_id_individual_key;
alter table estoque.romaneio_leituras alter column id_individual drop not null;
update estoque.romaneio_leituras set id_individual = null where estoque.norm_cod(id_individual) = '0' or btrim(id_individual) = '';
alter table estoque.romaneio_leituras add column qtd numeric not null default 1 check (qtd > 0),
  add column fora_da_origem text;   -- lida com CONFIRMO: onde o saldo dizia que a peça estava
alter table estoque.romaneio_leituras add constraint romaneio_leituras_id_qtd check (id_individual is null or qtd = 1);
create unique index romaneio_leituras_peca_uq on estoque.romaneio_leituras (envio_id, codigo9, id_individual)
  where id_individual is not null;

-- A view da v6.8.0 sai (posição por evento só servia para peça com ID)
drop view if exists estoque.pecas_eventos;

alter table estoque.locais enable row level security;
alter table estoque.codigos enable row level security;
alter table estoque.livro enable row level security;
alter table estoque.divergencias enable row level security;
revoke all on estoque.locais, estoque.codigos, estoque.livro, estoque.divergencias, estoque.saldo
  from public, anon, authenticated;
