-- Movimentação de peças: posição e histórico de cada peça física (código 9 + ID), sem saldo gravado.
-- A posição é o evento mais recente da peça (regra em supabase/functions/_shared/movimentacao.mjs):
--   inventário (movimentacoes) → pátio da Real; romaneio concluído → destino do envio; sinistrado → "sinistro";
--   conferido/aguardando nota → "em trânsito" (conta = false). Romaneio reaberto/excluído sai da view sozinho.
-- Envio ganha direção: remessa (Real → obra), retorno (obra → Real) e transferência (obra → obra).

alter table estoque.envios
  add column tipo text not null default 'remessa' check (tipo in ('remessa', 'retorno', 'transferencia')),
  add column origem_cliente_id bigint references estoque.clientes (id),  -- obra de origem (null = Real)
  add column origem text;                                                -- nome na hora, como "obra"
create index envios_origem_idx on estoque.envios (origem_cliente_id);

-- Mesmo normCod da função/app: sem ".0" no fim e sem zeros à esquerda (deixa um caractere)
create or replace function estoque.norm_cod(v text) returns text
language sql immutable parallel safe set search_path = '' as $$
  select regexp_replace(regexp_replace(btrim(coalesce(v, '')), '\.0+$', ''), '^0+(?=.)', '')
$$;

create index if not exists movimentacoes_peca_idx
  on estoque.movimentacoes (estoque.norm_cod(campo1), estoque.norm_cod(campo2)) where apagado_em is null;
create index if not exists romaneio_leituras_peca_idx on estoque.romaneio_leituras (codigo9, id_individual);

create or replace view estoque.pecas_eventos with (security_invoker = true) as
  -- Inventário: a peça foi lida num pátio da Real
  select 'inventario'::text as fonte, m.id as seq,
         estoque.norm_cod(m.campo1) as codigo9, estoque.norm_cod(m.campo2) as id_individual,
         m.datahora as data, 'inventario'::text as tipo, true as conta,
         'patio'::text as local_tipo, 'patio:' || coalesce(nullif(btrim(m.loc), ''), '?') as local_id,
         'Real Guindastes · Pátio ' || coalesce(nullif(btrim(m.loc), ''), '?') as local_nome,
         null::text as codigo,
         jsonb_strip_nulls(jsonb_build_object('mov_id', m.id, 'num_inv', m.num_inv, 'patio', m.loc, 'rua', m.rua,
           'andar', m.andar, 'gps', m.gps, 'obs', m.obs)) as detalhe,
         m.usuario
  from estoque.movimentacoes m
  where m.apagado_em is null and m.datahora is not null
    and estoque.norm_cod(m.campo2) not in ('', '0') and estoque.norm_cod(m.campo1) <> ''
    and m.campo1 !~* '^\s*V\.'
  union all
  -- Romaneio: concluído (destino do envio), sinistrado (sinistro) ou conferido/aguardando nota (em trânsito)
  select 'romaneio', l.id, l.codigo9, l.id_individual,
         case when r.status in ('concluido', 'sinistrado') then coalesce(r.status_em, r.confirmado_em, l.criado_em)
              else coalesce(r.confirmado_em, r.status_em, l.criado_em) end,
         case r.status when 'concluido' then e.tipo when 'sinistrado' then 'sinistro' else 'em_transito' end,
         r.status in ('concluido', 'sinistrado'),
         case when r.status = 'sinistrado' then 'sinistro' when e.tipo = 'retorno' then 'real' else 'obra' end,
         case when r.status = 'sinistrado' then 'sinistro' when e.tipo = 'retorno' then 'real'
              else 'obra:' || coalesce(e.cliente_id::text, lower(coalesce(e.obra, e.cliente))) end,
         case when r.status = 'sinistrado' then 'Sinistro'
              when e.tipo = 'retorno' then 'Real Guindastes (pátio a definir)'
              else coalesce(e.obra, e.cliente) end,
         l.codigo,
         jsonb_strip_nulls(jsonb_build_object('envio_id', e.id, 'romaneio_id', r.id, 'numero', r.numero, 'status', r.status,
           'nota_fiscal', r.nota_fiscal, 'gt', e.gt, 'tipo_envio', e.tipo,
           'origem', case when e.tipo = 'remessa' then 'Real Guindastes' else coalesce(e.origem, 'obra') end,
           'destino', case when e.tipo = 'retorno' then 'Real Guindastes' else coalesce(e.obra, e.cliente) end,
           'cliente', e.cliente, 'motivo', case when r.status = 'sinistrado' then r.status_motivo end)),
         coalesce(r.status_por, l.usuario)
  from estoque.romaneio_leituras l
  join estoque.romaneios r on r.id = l.romaneio_id
  join estoque.envios e on e.id = l.envio_id
  where r.status in ('conferido', 'aguardando_nota', 'concluido', 'sinistrado')
    and l.id_individual <> '0';

revoke all on estoque.pecas_eventos from public, anon, authenticated;
revoke all on function estoque.norm_cod(text) from public, anon, authenticated;
