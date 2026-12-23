-- Consultar ítem pelo Supabase (v7.10.0, regra aprovada em 2026-12-23): data da cópia das planilhas à vista e ordem das abas da RELAÇÃO
-- (a descrição usa a aba do modelo onde a peça está; sem modelo conhecido, a primeira da planilha).
create table if not exists estoque.planilha_cargas (
  id bigint generated always as identity primary key,
  planilha text not null check (planilha in ('machinecards', 'relacao')),
  data_planilha date not null,             -- dia em que o arquivo foi baixado do Google
  carregado_em timestamptz not null default now(),
  usuario text, resumo jsonb not null default '{}'
);
create index if not exists planilha_cargas_idx on estoque.planilha_cargas (planilha, id desc);
alter table estoque.planilha_cargas enable row level security;
revoke all on estoque.planilha_cargas from anon, authenticated;

alter table estoque.relacao_abas add column if not exists ordem int;   -- posição da aba na planilha (1 = primeira)
