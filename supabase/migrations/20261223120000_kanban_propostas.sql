-- Kanban de propostas (projetos v1.2, app v7.1.0). Cartão = estoque.projetos: uma proposta de uma obra.
-- etapa = coluna do quadro do Comercial; status = situação na Engenharia (ganha "pendencia" e "dados_iniciais").
-- Regras das passagens em supabase/functions/_shared/kanban.mjs. Só acrescenta colunas; projetos existentes ganham a
-- etapa equivalente ao status.
alter table estoque.projetos
  add column if not exists etapa text,
  add column if not exists etapa_em timestamptz not null default now(),
  add column if not exists etapa_antes_revisao text,
  add column if not exists etapa_antes_perda text,
  add column if not exists motivo_perda text,
  add column if not exists nota text,                -- última observação dada numa passagem (o histórico fica no projeto_log)
  add column if not exists proposta_numero int,      -- Proposta 1, 2… da mesma obra
  add column if not exists origem_id bigint references estoque.projetos (id);   -- fork: proposta de onde saiu

update estoque.projetos set etapa = case status when 'configurado' then 'elaboracao' when 'cancelado' then 'perdido' else 'aguardando_engenharia' end
  where etapa is null;
update estoque.projetos p set proposta_numero = n.n
  from (select id, row_number() over (partition by obra_id order by id) n from estoque.projetos) n
  where n.id = p.id and p.proposta_numero is null;

alter table estoque.projetos alter column etapa set not null, alter column proposta_numero set not null;
alter table estoque.projetos drop constraint if exists projetos_status_check;
alter table estoque.projetos add constraint projetos_status_check
  check (status in ('dados_iniciais', 'solicitado', 'em_engenharia', 'pendencia', 'configurado', 'cancelado'));
alter table estoque.projetos drop constraint if exists projetos_etapa_check;
alter table estoque.projetos add constraint projetos_etapa_check
  check (etapa in ('dados_iniciais', 'aguardando_engenharia', 'elaboracao', 'aguardando_aprovacao', 'envio', 'revisao',
                   'followup', 'preparar_as', 'emitir_as', 'perdido'));
create unique index if not exists projetos_obra_proposta_idx on estoque.projetos (obra_id, proposta_numero);
create index if not exists projetos_origem_idx on estoque.projetos (origem_id);
