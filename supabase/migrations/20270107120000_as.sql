-- AS, autorização de serviço (v8.1.0, modelo e regras aprovados pelo usuário em 2026-12-23 e 24): passagem do Comercial para a operação, montada do que já foi respondido.
-- Uma por proposta aceita, só interna e sem preço. Emitida não muda: mudança vira revisão, com o antes e o depois. O catálogo (perguntas, fornecimentos e textos do formulário)
-- é carregado à parte, fora do repositório.
select set_config('app.usuario', 'claude', true), set_config('app.origem', 'migration as', true);

-- ---------- 1. Catálogo ----------
create table if not exists estoque.as_campos (
  id text primary key check (id ~ '^[a-z0-9_]{2,40}$'),   -- nunca muda nem é reaproveitado
  ordem int not null,
  grupo text not null,
  rotulo text not null,
  tipo text not null check (tipo in ('texto', 'data', 'lista', 'contato', 'empresa', 'gt', 'numero')),
  opcoes text[] not null default '{}',
  fonte text,                                             -- lista de estoque.listas (gestor, unidade…)
  por_grua boolean not null default false,
  obrigatoria boolean not null default true,
  quando text check (quando in ('passada', 'futura')),
  se jsonb not null default '{}' check (jsonb_typeof(se) = 'object'),
  obriga_se jsonb check (jsonb_typeof(obriga_se) = 'object'),
  nota text,
  repete boolean not null default false,
  ativo boolean not null default true,
  check (tipo <> 'lista' or cardinality(opcoes) > 0 or fonte is not null)
);
comment on table estoque.as_campos is 'Comercial: o que se digita na AS (autorização de serviço); o resto dela é espelho do cadastro, da Engenharia, do Preço, das Condições e da proposta';
comment on column estoque.as_campos.se is 'Quando a pergunta vale: { outra_pergunta: [respostas] } (* = qualquer uma) ou { "@contexto": true } (terceira, delegada, emitida)';
comment on column estoque.as_campos.obriga_se is 'Só obriga quando esta condição vale (mesmo formato de "se"); vazio = vale o que diz "obrigatoria"';
comment on column estoque.as_campos.repete is 'A resposta da última AS do mesmo cliente entra como ponto de partida';
create table if not exists estoque.as_fornecimentos (
  id text primary key check (id ~ '^[a-z0-9_]{2,40}$'), ordem int not null, rotulo text not null,
  origem text not null check (origem in ('preco', 'condicoes', 'regime')), chave text not null, ativo boolean not null default true
);
comment on table estoque.as_fornecimentos is 'Comercial: linhas da AS que dizem quem fornece cada item (Real, contratante ou não se aplica), e de qual resposta do Preço ou das Condições cada uma vem';
create table if not exists estoque.as_textos (chave text primary key, texto text not null);
comment on table estoque.as_textos is 'Comercial: textos fixos da AS (títulos, avisos, rodapé) e a revisão do formulário';

-- ---------- 2. Documento ----------
create table if not exists estoque.autorizacoes (
  id bigint generated always as identity primary key,
  projeto_id bigint not null unique references estoque.projetos (id),
  proposta_id bigint not null references estoque.propostas_emitidas (id),
  cenario_id bigint not null references estoque.projeto_cenarios (id),
  liberado_em timestamptz, liberado_por text, liberado_motivo text,
  cancelada_em timestamptz, cancelada_por text, cancelada_motivo text,
  criado_por text not null, criado_em timestamptz not null default now(), atualizado_por text, atualizado_em timestamptz not null default now(),
  check ((liberado_em is null) = (liberado_por is null) and (liberado_em is null) = (liberado_motivo is null)),
  check ((cancelada_em is null) = (cancelada_por is null) and (cancelada_em is null) = (cancelada_motivo is null))
);
comment on table estoque.autorizacoes is 'Comercial: AS (autorização de serviço) de cada proposta aceita: qual proposta e qual opção o cliente aceitou, liberação da mobilização e cancelamento';
create index if not exists autorizacoes_proposta_idx on estoque.autorizacoes (proposta_id);
create index if not exists autorizacoes_cenario_idx on estoque.autorizacoes (cenario_id);
create table if not exists estoque.as_respostas (
  id bigint generated always as identity primary key,
  as_id bigint not null references estoque.autorizacoes (id),
  campo_id text not null references estoque.as_campos (id),
  grua int check (grua > 0),                              -- número da grua na opção aceita; vazio = vale para o contrato
  valor text not null check (valor <> ''),
  atualizado_por text not null, atualizado_em timestamptz not null default now(),
  unique nulls not distinct (as_id, campo_id, grua)
);
comment on table estoque.as_respostas is 'Comercial: respostas digitadas na AS, do contrato e de cada grua. Vale a atual; o que já saiu fica guardado na AS emitida';
create index if not exists as_respostas_campo_idx on estoque.as_respostas (campo_id);
-- O número é digitado e não se repete, com ou sem espaço
create unique index if not exists as_respostas_numero_idx on estoque.as_respostas (upper(regexp_replace(valor, '\s+', '', 'g'))) where campo_id = 'numero';
create table if not exists estoque.as_emitidas (
  id bigint generated always as identity primary key,
  as_id bigint not null references estoque.autorizacoes (id), proposta_id bigint not null references estoque.propostas_emitidas (id),
  numero text not null, rev_doc int not null check (rev_doc >= 0),
  documento jsonb not null, documento_hash text not null, dados jsonb not null, mudancas jsonb not null default '[]',
  arquivo text not null, caminho text not null unique, pdf_sha256 text, pdf_bytes int,
  emitido_por text not null, emitido_em timestamptz not null default now(), unique (as_id, rev_doc)
);
comment on table estoque.as_emitidas is 'Comercial: AS como saíram (documento completo, PDF e o que mudou desde a anterior). Não se altera nem se apaga';
comment on column estoque.as_emitidas.dados is 'O que o envio de grua usa: cliente, obra e cada grua (modelo, lança, base, telescopagem e GT)';
create index if not exists as_emitidas_proposta_idx on estoque.as_emitidas (proposta_id);
create or replace function estoque.as_imutavel() returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and old.pdf_sha256 is null and new.pdf_sha256 is not null and (to_jsonb(new) - array['pdf_sha256', 'pdf_bytes']) = (to_jsonb(old) - array['pdf_sha256', 'pdf_bytes']) then return new; end if;
  raise exception 'AS emitida não muda: emita uma revisão' using errcode = 'P0100';
end $$;
drop trigger if exists imutavel on estoque.as_emitidas;
create trigger imutavel before update or delete on estoque.as_emitidas for each row execute function estoque.as_imutavel();

-- ---------- 3. Aceite e envio ----------
alter table estoque.projetos add column if not exists aceite_doc text;
comment on column estoque.projetos.aceite_doc is 'Endereço de rede do documento em que o cliente aceitou a proposta';
alter table estoque.envios add column if not exists as_grua int check (as_grua > 0);
comment on column estoque.envios.as_grua is 'Grua da AS que este envio leva (projeto_id = a proposta da AS); vazio = envio sem AS';
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'envios_as_grua_tem_projeto') then alter table estoque.envios add constraint envios_as_grua_tem_projeto check (as_grua is null or projeto_id is not null); end if;
end $$;

-- ---------- 4. Bloqueio da mobilização ----------
-- Contrato não assinado ou pagamento antecipado não recebido: nenhuma carreta é confirmada. Sai quando o Comercial registra a data ou o admin libera com motivo.
create or replace function estoque.as_motivos(p_as bigint) returns text[] language sql stable set search_path = '' as $$
  select case when a.cancelada_em is not null then array['AS cancelada: ' || a.cancelada_motivo] when a.liberado_em is not null then '{}'::text[] else array_remove(array[
    case when not exists (select 1 from estoque.as_respostas r where r.as_id = a.id and r.campo_id = 'contrato_em') then 'contrato não assinado' end,
    case when exists (select 1 from estoque.as_respostas r where r.as_id = a.id and r.campo_id = 'pagamento' and r.valor = 'Antecipado')
          and not exists (select 1 from estoque.as_respostas r where r.as_id = a.id and r.campo_id = 'recebido_em') then 'pagamento antecipado ainda não recebido' end], null) end
  from estoque.autorizacoes a where a.id = p_as $$;
create or replace function estoque.as_bloqueio(p_projeto bigint) returns text[] language sql stable set search_path = '' as $$
  select coalesce((select case when exists (select 1 from estoque.as_emitidas e where e.as_id = a.id) then estoque.as_motivos(a.id) else array['AS ainda não emitida'] end
                   from estoque.autorizacoes a where a.projeto_id = p_projeto), array['proposta sem AS']) $$;
comment on function estoque.as_bloqueio(bigint) is 'Por que a mobilização da proposta está bloqueada; vazio = carreta pode ser confirmada';

-- ---------- 5. Segurança e trilha ----------
do $$ declare t text; begin
  foreach t in array array['as_campos', 'as_fornecimentos', 'as_textos', 'autorizacoes', 'as_respostas', 'as_emitidas'] loop
    execute format('alter table estoque.%I enable row level security', t); execute format('revoke all on estoque.%I from public, anon, authenticated', t); execute format('drop trigger if exists auditar on estoque.%I', t); end loop;
end $$;
create trigger auditar after insert or update or delete on estoque.as_campos for each row execute function estoque.auditar('id');
create trigger auditar after insert or update or delete on estoque.as_fornecimentos for each row execute function estoque.auditar('id');
create trigger auditar after insert or update or delete on estoque.autorizacoes for each row execute function estoque.auditar('id');
create trigger auditar after insert or update or delete on estoque.as_respostas for each row execute function estoque.auditar('as_id', 'campo_id', 'grua');
revoke all on function estoque.as_imutavel(), estoque.as_motivos(bigint), estoque.as_bloqueio(bigint) from public, anon, authenticated;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('autorizacoes', 'autorizacoes', false, 20971520, array['application/pdf']) on conflict (id) do nothing;
