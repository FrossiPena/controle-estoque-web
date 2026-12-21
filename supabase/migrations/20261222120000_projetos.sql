-- Grupos de acesso e fluxo Comercial → Engenharia (v7.0.0; funções romaneio v2.5 e projetos v1.0)
--
-- Grupos (estoque.usuario_papeis.papel): comercial, engenharia, ativo (controle de ativo / inventário), logistica
-- (romaneios), além de admin (tudo) e consulta (login genérico). Os papéis antigos saem: expedicao/operacional →
-- logistica; cadastro → por cadastro (clientes = comercial; peças/composição/quadros = engenharia; transportadoras,
-- motoristas, placas, veículos = logistica). A matriz de telas fica em supabase/functions/_shared/acesso.mjs.
--
-- Fluxo: o Comercial cadastra a obra (cliente com pai_id) e pede o dimensionamento → projetos (status solicitado) +
-- notificação ao grupo engenharia. A Engenharia monta revisões → cenários → máquinas no configurador, liga o desenho
-- (caminho de rede ou link, só texto) e confirma a revisão → status configurado + notificação ao grupo comercial.
-- Nova revisão = cópia da última; revisão confirmada não se edita. Status servem ao Kanban futuro.

-- ---------- Grupos ----------
alter table estoque.usuario_papeis drop constraint if exists usuario_papeis_papel_check;
insert into estoque.usuario_papeis (usuario, papel, criado_por)
  select distinct usuario, case when papel = 'cadastro' then 'engenharia' else 'logistica' end, 'migracao-grupos'
  from estoque.usuario_papeis where papel in ('expedicao', 'operacional', 'cadastro')
  on conflict (usuario, papel) do nothing;
delete from estoque.usuario_papeis where papel in ('expedicao', 'operacional', 'cadastro');
alter table estoque.usuario_papeis add constraint usuario_papeis_papel_check
  check (papel in ('admin', 'comercial', 'engenharia', 'ativo', 'logistica', 'consulta'));

-- ---------- Projetos ----------
create table if not exists estoque.projetos (
  id bigint generated always as identity primary key,
  obra_id bigint not null references estoque.clientes (id),
  status text not null default 'solicitado' check (status in ('solicitado', 'em_engenharia', 'configurado', 'cancelado')),
  pedido_obs text,
  criado_por text not null,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index if not exists projetos_obra_idx on estoque.projetos (obra_id);

create table if not exists estoque.projeto_revisoes (
  id bigint generated always as identity primary key,
  projeto_id bigint not null references estoque.projetos (id) on delete cascade,
  numero int not null,
  status text not null default 'rascunho' check (status in ('rascunho', 'confirmada')),
  obs text,
  criado_por text not null,
  criado_em timestamptz not null default now(),
  confirmado_por text,
  confirmado_em timestamptz,
  unique (projeto_id, numero)
);

create table if not exists estoque.projeto_cenarios (
  id bigint generated always as identity primary key,
  revisao_id bigint not null references estoque.projeto_revisoes (id) on delete cascade,
  numero int not null,
  nome text,
  obs text,
  unique (revisao_id, numero)
);

create table if not exists estoque.projeto_maquinas (
  id bigint generated always as identity primary key,
  cenario_id bigint not null references estoque.projeto_cenarios (id) on delete cascade,
  numero int not null,                         -- Grua 1, 2, 3…
  nome text,
  config jsonb not null default '{}',          -- escolhas do configurador
  resumo jsonb not null default '{}',          -- modelo, lança, altura, ancorada, base, móvel, telescopagem, válida
  pecas jsonb not null default '[]',           -- lista de peças gravada ao salvar
  projeto_ref text,                            -- caminho de rede ou link do desenho de engenharia
  atualizado_por text,
  atualizado_em timestamptz not null default now(),
  unique (cenario_id, numero)
);

create table if not exists estoque.projeto_log (
  id bigint generated always as identity primary key,
  projeto_id bigint not null references estoque.projetos (id) on delete cascade,
  usuario text not null,
  acao text not null,
  detalhe jsonb not null default '{}',
  em timestamptz not null default now()
);
create index if not exists projeto_log_projeto_idx on estoque.projeto_log (projeto_id, em desc);

-- ---------- Notificações ----------
-- Destino: um grupo (todos os usuários com aquele papel, e o admin) ou um usuário. Lida = por usuário.
create table if not exists estoque.notificacoes (
  id bigint generated always as identity primary key,
  grupo text,
  usuario text,
  tipo text not null,
  titulo text not null,
  texto text,
  projeto_id bigint references estoque.projetos (id) on delete cascade,
  criado_por text,
  criado_em timestamptz not null default now(),
  check (grupo is not null or usuario is not null)
);
create index if not exists notificacoes_grupo_idx on estoque.notificacoes (grupo, criado_em desc);
create index if not exists notificacoes_usuario_idx on estoque.notificacoes (usuario, criado_em desc);

create table if not exists estoque.notificacao_lidas (
  notificacao_id bigint not null references estoque.notificacoes (id) on delete cascade,
  usuario text not null,
  lida_em timestamptz not null default now(),
  primary key (notificacao_id, usuario)
);

-- ---------- Dados do configurador de gruas ----------
-- Famílias de torre que a parte giratória do modelo aceita (CAD-Planer TYP 8, conferido pelo usuário). Vazio = informe.
alter table estoque.relacao_abas add column if not exists torres_aceitas text[];

-- Bases: mesmo modelo + nome da base em config_regras (as peças da base e o lastro continuam vindo de lá).
-- Chave por modelo: "CARRO INFERIOR"/"CHUMBADOR" existem no 1000 EC-H e no 280 EC-H 12 com peças diferentes.
create table if not exists estoque.base_tipos (
  modelo text not null,
  nome text not null,
  tipo text not null check (tipo in ('carro_inferior', 'chumbador', 'cruciforme')),
  apoio text,                                  -- pés fixos, trilho (truck)…
  movel boolean,                               -- true = sobre trilho; false = estacionária; null = informe
  heff_m numeric check (heff_m is null or heff_m >= 0),   -- altura útil (soma na altura da torre)
  sno text[],                                  -- famílias de torre que podem ir em cima
  cad_pid int,
  obs text,
  atualizado_por text,
  atualizado_em timestamptz not null default now(),
  primary key (modelo, nome)
);

-- Adaptador de torre e gaiola de telescopagem também são subclasses (encaixe por snu/sno; gaiola só sno).
alter table estoque.pecas drop constraint if exists pecas_torre_subclasse_chk;
alter table estoque.pecas add constraint pecas_torre_subclasse_chk
  check (torre_subclasse is null or torre_subclasse in ('base', 'telescopagem', 'torre', 'adaptador', 'gaiola'));

alter table estoque.projetos enable row level security;
alter table estoque.projeto_revisoes enable row level security;
alter table estoque.projeto_cenarios enable row level security;
alter table estoque.projeto_maquinas enable row level security;
alter table estoque.projeto_log enable row level security;
alter table estoque.notificacoes enable row level security;
alter table estoque.notificacao_lidas enable row level security;
alter table estoque.base_tipos enable row level security;
revoke all on estoque.projetos, estoque.projeto_revisoes, estoque.projeto_cenarios, estoque.projeto_maquinas,
  estoque.projeto_log, estoque.notificacoes, estoque.notificacao_lidas, estoque.base_tipos, estoque.curvas_carga
  from public, anon, authenticated;
