-- Proposta em PDF (v8.0.0, modelo e regras aprovados pelo usuário em 2026-12-23): rascunho a qualquer momento, sem número; oficial só depois da aprovação, com número por ano
-- (GT + sequência + ano + revisão), guardado e sem mudança. O texto das cláusulas e as linhas de preço são carregados à parte, fora do repositório.
select set_config('app.usuario', 'claude', true), set_config('app.origem', 'migration proposta', true);
create table if not exists estoque.proposta_clausulas (
  id text primary key check (id ~ '^[a-z0-9_]{2,40}$'),
  item int not null check (item between 1 and 20),
  sub text not null default '',
  ordem int not null,
  nivel int not null check (nivel between 1 and 3),
  condicao text not null default '',
  texto text not null check (texto <> ''),
  ativo boolean not null default true
);
comment on table estoque.proposta_clausulas is 'Comercial: cláusulas da proposta e quando cada uma aparece (condição sobre as respostas)';
comment on column estoque.proposta_clausulas.condicao is '& = e, | = ou, !nome = não, nome=valor; vazio = sempre';
create table if not exists estoque.proposta_textos (chave text primary key, texto text not null);
comment on table estoque.proposta_textos is 'Comercial: textos fixos da proposta (capa, títulos, rodapé, aceite) e a revisão do formulário';
create table if not exists estoque.assinantes (
  id bigint generated always as identity primary key, nome text not null check (nome <> ''), telefone text, email text, ativo boolean not null default true,
  atualizado_por text, atualizado_em timestamptz not null default now()
);
create unique index if not exists assinantes_nome_idx on estoque.assinantes (lower(nome));
comment on table estoque.assinantes is 'Comercial: quem assina a proposta pela empresa, com o telefone';
create table if not exists estoque.energia_grua (
  modelo text primary key references estoque.modelos (nome) on update cascade,
  kva numeric check (kva > 0), kva_trilho numeric check (kva_trilho > 0), fonte text not null check (fonte <> ''), atualizado_por text, atualizado_em timestamptz not null default now(),
  check (kva is not null or kva_trilho is not null)
);
comment on table estoque.energia_grua is 'Cadastro: potência contínua por modelo de grua, em kVA, com a fonte do dado. Gerador = o dobro (recomendação das fichas da Liebherr)';
comment on column estoque.energia_grua.kva is 'Grua estacionária ou sobre chumbador';
comment on column estoque.energia_grua.kva_trilho is 'Grua sobre trilho: soma o mecanismo de translação';
alter table estoque.projeto_cenarios add column if not exists na_proposta boolean not null default true;
comment on column estoque.projeto_cenarios.na_proposta is 'Sai na proposta em PDF; mais de um cenário sai como opções';
alter table estoque.projetos add column if not exists gt_seq int;
alter table estoque.projetos add column if not exists gt_ano int;
create unique index if not exists projetos_gt_idx on estoque.projetos (gt_ano, gt_seq) where gt_seq is not null;
comment on column estoque.projetos.gt_seq is 'Número da proposta no ano, dado na primeira emissão oficial';
create table if not exists estoque.propostas_emitidas (
  id bigint generated always as identity primary key,
  projeto_id bigint not null references estoque.projetos (id), revisao_id bigint not null references estoque.projeto_revisoes (id),
  numero text not null unique, rev_doc int not null check (rev_doc >= 0),
  documento jsonb not null, documento_hash text not null, arquivo text not null, caminho text not null unique,
  pdf_sha256 text, pdf_bytes int, emitido_por text not null, emitido_em timestamptz not null default now(),
  unique (projeto_id, rev_doc), unique (revisao_id)
);
comment on table estoque.propostas_emitidas is 'Comercial: propostas oficiais como saíram (documento completo e PDF). Não se altera nem se apaga';
-- Emitida não muda: só o registro do PDF entra, uma vez
create or replace function estoque.proposta_imutavel() returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and old.pdf_sha256 is null and new.pdf_sha256 is not null and (to_jsonb(new) - array['pdf_sha256', 'pdf_bytes']) = (to_jsonb(old) - array['pdf_sha256', 'pdf_bytes']) then return new; end if;
  raise exception 'proposta emitida não muda: crie uma revisão nova' using errcode = 'P0100';
end $$;
drop trigger if exists imutavel on estoque.propostas_emitidas;
create trigger imutavel before update or delete on estoque.propostas_emitidas for each row execute function estoque.proposta_imutavel();
do $$ declare t text; begin
  foreach t in array array['proposta_clausulas', 'proposta_textos', 'assinantes', 'energia_grua', 'propostas_emitidas'] loop
    execute format('alter table estoque.%I enable row level security', t); execute format('revoke all on estoque.%I from public, anon, authenticated', t); execute format('drop trigger if exists auditar on estoque.%I', t); end loop;
end $$;
create trigger auditar after insert or update or delete on estoque.assinantes for each row execute function estoque.auditar('id');
create trigger auditar after insert or update or delete on estoque.energia_grua for each row execute function estoque.auditar('modelo');
create trigger auditar after insert or update or delete on estoque.proposta_clausulas for each row execute function estoque.auditar('id');
drop trigger if exists auditar on estoque.numeracao;
revoke all on function estoque.proposta_imutavel() from public, anon, authenticated;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('propostas', 'propostas', false, 20971520, array['application/pdf']) on conflict (id) do nothing;
