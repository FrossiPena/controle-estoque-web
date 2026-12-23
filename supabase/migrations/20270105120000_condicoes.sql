-- Condições da proposta (v7.13.0): perguntas do escopo que não mexem no preço, com o padrão da empresa. O conteúdo do catálogo (perguntas e padrões) é carregado à parte,
-- fora do repositório. A resposta é por revisão: copiada na revisão nova e na proposta em paralelo; ao ir para a aprovação, o padrão aceito vira resposta gravada.
select set_config('app.usuario', 'claude', true), set_config('app.origem', 'migration condicoes', true);
create table if not exists estoque.ficha_linhas (
  id text primary key check (id ~ '^[a-z0-9_]{2,40}$'),   -- nunca muda nem é reaproveitado
  ordem int not null,
  bloco text not null,
  rotulo text not null,
  tipo text not null check (tipo in ('quem', 'sim', 'lista', 'texto')),
  opcoes text[] not null default '{}',
  outro boolean not null default false,
  padrao text,
  obrigatoria boolean not null default true,
  se jsonb not null default '{}' check (jsonb_typeof(se) = 'object'),
  nota text,
  na_proposta text,
  na_as text,
  ativo boolean not null default true,
  check (tipo <> 'lista' or cardinality(opcoes) > 0),
  check (tipo <> 'quem' or padrao is null or padrao in ('R', 'C'))
);
comment on table estoque.ficha_linhas is 'Comercial: perguntas das condições da proposta, com o padrão da empresa e onde cada uma aparece';
comment on column estoque.ficha_linhas.tipo is 'quem = Real (R) ou Cliente (C); sim = Sim ou Não; lista = uma das opções; texto = livre';
comment on column estoque.ficha_linhas.outro is 'Na lista, aceita também um texto digitado';
comment on column estoque.ficha_linhas.se is 'Quando a pergunta vale: movel, ancorada (alguma grua da revisão) e servico (falso só no Rental)';
create table if not exists estoque.projeto_ficha (
  revisao_id bigint not null references estoque.projeto_revisoes (id) on delete cascade,
  linha_id text not null references estoque.ficha_linhas (id),
  resposta text not null check (resposta <> ''),
  origem text not null default 'digitada' check (origem in ('digitada', 'anterior', 'padrao')),
  atualizado_por text not null,
  atualizado_em timestamptz not null default now(),
  primary key (revisao_id, linha_id)
);
comment on table estoque.projeto_ficha is 'Comercial: respostas das condições, por revisão da proposta (só o que foi respondido ou aceito na aprovação)';
create index if not exists projeto_ficha_linha_idx on estoque.projeto_ficha (linha_id);
alter table estoque.ficha_linhas enable row level security;
alter table estoque.projeto_ficha enable row level security;
drop trigger if exists auditar on estoque.ficha_linhas;
create trigger auditar after insert or update or delete on estoque.ficha_linhas for each row execute function estoque.auditar('id');
drop trigger if exists auditar on estoque.projeto_ficha;
create trigger auditar after insert or update or delete on estoque.projeto_ficha for each row execute function estoque.auditar('revisao_id', 'linha_id');
