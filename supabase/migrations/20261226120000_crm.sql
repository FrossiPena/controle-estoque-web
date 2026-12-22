-- CRM no Kanban (v7.3.0, função projetos v1.4): contatos, acompanhamento, atividades, espera, aceite, motivo da perda,
-- empreendimento (a mesma obra pedida por mais de um construtor) e tempo em cada etapa.
-- Checklist técnico e cargas críticas ficaram de fora por decisão do usuário (2026-12-21): dimensionamento é da Engenharia.

-- Empreendimento: liga obras de clientes diferentes que são o mesmo empreendimento
create table if not exists estoque.empreendimentos (
  id bigint generated always as identity primary key,
  nome text not null,
  criado_por text not null,
  criado_em timestamptz not null default now()
);
create unique index if not exists empreendimentos_nome_idx on estoque.empreendimentos (lower(nome));
alter table estoque.clientes add column if not exists empreendimento_id bigint references estoque.empreendimentos (id);
create index if not exists clientes_empreendimento_idx on estoque.clientes (empreendimento_id);

-- Contatos do cliente ou da obra (o "A/C" da proposta). Nada se apaga: ativo = false
create table if not exists estoque.cliente_contatos (
  id bigint generated always as identity primary key,
  cliente_id bigint not null references estoque.clientes (id),
  nome text not null,
  cargo text,
  telefone text,
  email text,
  ativo boolean not null default true,
  criado_por text not null,
  atualizado_por text,
  atualizado_em timestamptz not null default now()
);
create index if not exists cliente_contatos_cliente_idx on estoque.cliente_contatos (cliente_id);

alter table estoque.projetos
  add column if not exists contato_id bigint references estoque.cliente_contatos (id),
  add column if not exists responsavel text,              -- nome da pessoa (os logins são por grupo)
  add column if not exists proxima_acao text,
  add column if not exists proxima_acao_em date,
  add column if not exists validade_em date,              -- até quando vale a proposta enviada
  add column if not exists valor_total numeric check (valor_total is null or valor_total >= 0),
  add column if not exists espera_ate date,               -- em espera: volta sozinha neste dia
  add column if not exists espera_motivo text,
  add column if not exists motivo_tipo text,              -- motivo da perda em lista; o texto continua em motivo_perda
  add column if not exists concorrente text,
  add column if not exists aceite_em date,
  add column if not exists aceite_por text,
  add column if not exists so_comercial boolean not null default false,   -- revisão só de preço/texto: a Engenharia devolve com 1 toque
  add column if not exists avisado_acao_em date,          -- data já avisada no sino (não repete)
  add column if not exists avisado_validade_em date;
alter table estoque.projetos drop constraint if exists projetos_motivo_tipo_check;
alter table estoque.projetos add constraint projetos_motivo_tipo_check
  check (motivo_tipo is null or motivo_tipo in ('preco', 'prazo', 'sem_equipamento', 'obra_cancelada', 'outro'));
create index if not exists projetos_contato_idx on estoque.projetos (contato_id);

-- De qual revisão esta foi copiada: confere que a máquina não mudou ao devolver "sem mudança técnica"
alter table estoque.projeto_revisoes add column if not exists copiada_de bigint references estoque.projeto_revisoes (id) on delete set null;
create index if not exists projeto_revisoes_copiada_idx on estoque.projeto_revisoes (copiada_de);

create table if not exists estoque.projeto_atividades (
  id bigint generated always as identity primary key,
  projeto_id bigint not null references estoque.projetos (id) on delete cascade,
  tipo text not null check (tipo in ('ligacao', 'visita', 'email', 'reuniao', 'outro')),
  quando date not null,
  texto text not null,
  usuario text not null,
  criado_em timestamptz not null default now()
);
create index if not exists projeto_atividades_projeto_idx on estoque.projeto_atividades (projeto_id, quando desc);

-- Tempo em cada etapa: o gatilho registra qualquer mudança, venha de onde vier. O histórico começa aqui
-- (das propostas que já existem só se conhece a etapa atual).
create table if not exists estoque.projeto_etapas (
  id bigint generated always as identity primary key,
  projeto_id bigint not null references estoque.projetos (id) on delete cascade,
  etapa text not null,
  entrou_em timestamptz not null default now(),
  saiu_em timestamptz
);
create index if not exists projeto_etapas_projeto_idx on estoque.projeto_etapas (projeto_id, entrou_em);
insert into estoque.projeto_etapas (projeto_id, etapa, entrou_em)
  select id, etapa, etapa_em from estoque.projetos p
  where not exists (select 1 from estoque.projeto_etapas e where e.projeto_id = p.id);

create or replace function estoque.registrar_etapa() returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    if new.etapa is not distinct from old.etapa then return new; end if;
    update estoque.projeto_etapas set saiu_em = now() where projeto_id = new.id and saiu_em is null;
  end if;
  insert into estoque.projeto_etapas (projeto_id, etapa) values (new.id, new.etapa);
  return new;
end $$;
drop trigger if exists projetos_etapa_trg on estoque.projetos;
create trigger projetos_etapa_trg after insert or update of etapa on estoque.projetos
  for each row execute function estoque.registrar_etapa();

-- Ajustes do CRM (só o admin). aviso_validade_dias: antecedência do aviso; sem valor, avisa só no dia em que vence.
create table if not exists estoque.crm_config (
  chave text primary key,
  valor jsonb,
  atualizado_por text,
  atualizado_em timestamptz not null default now()
);

alter table estoque.empreendimentos enable row level security;
alter table estoque.cliente_contatos enable row level security;
alter table estoque.projeto_atividades enable row level security;
alter table estoque.projeto_etapas enable row level security;
alter table estoque.crm_config enable row level security;
revoke all on estoque.empreendimentos, estoque.cliente_contatos, estoque.projeto_atividades, estoque.projeto_etapas, estoque.crm_config
  from public, anon, authenticated;
revoke all on function estoque.registrar_etapa() from public, anon, authenticated;
