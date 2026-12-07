-- Dashboard "Por máquina": composição da máquina completa (lança máxima) e subdivisões.
-- Não mexe em relacao_itens.qtd nem em relacao_abas.lancas (o configurador do envio usa as duas).

-- Lança de referência da máquina completa, por aba de modelo (null = maior lança da aba)
alter table estoque.relacao_abas add column if not exists lanca_max text;

-- Subdivisão da peça no dashboard e quantidade na máquina completa (null = qtd da lança máxima)
alter table estoque.relacao_itens add column if not exists subdivisao text
  check (subdivisao in ('carro_inferior', 'cabine_pivo', 'contra_lanca', 'lanca', 'fora'));
alter table estoque.relacao_itens add column if not exists qtd_maquina numeric check (qtd_maquina >= 0);

-- Valores informados pelo usuário (modelos sem colunas de lança na RELAÇÃO) e, nos demais, a maior lança
update estoque.relacao_abas a set lanca_max = v.lanca from (values
  ('130 EC-B 8 FR.tronic', '60m'), ('132 EC-H 8 Litronic', '55m'), ('160 EC-B 8 Litronic', '60m'),
  ('200 EC-H 10 Litronic', '60m'), ('202 EC-B 10 Litronic', '65m'), ('1000 EC-H 40 LITRONIC', '80m')
) v(aba, lanca) where lower(a.aba) = lower(v.aba) and a.lanca_max is null;

update estoque.relacao_abas a set lanca_max = (
  select l from unnest(a.lancas) l order by replace(regexp_replace(l, '[^0-9,.]', '', 'g'), ',', '.')::numeric desc limit 1)
where a.lanca_max is null and cardinality(a.lancas) > 0;

-- Subdivisão pelo título de grupo e pela descrição (sem acento, maiúsculas); o usuário corrige na Composição
create or replace function estoque.subdivisao_sugerida(grupo text, descricao text) returns text
language sql immutable as $$
  with t as (select translate(upper(coalesce(grupo, '')), 'ÁÀÂÃÉÊÍÓÔÕÚÇ', 'AAAAEEIOOOUC') as g,
                    translate(upper(coalesce(descricao, '')), 'ÁÀÂÃÉÊÍÓÔÕÚÇ', 'AAAAEEIOOOUC') as d)
  select case
    when d ~ 'MECANISMO DE ELEVACAO|CABO DE ACO|TIRANTES? (DA )?CONTRA ?-?LANCA' then 'contra_lanca'
    when d ~ 'MOITAO|TROLLEY' then 'lanca'
    when d ~ 'CABINE' then 'cabine_pivo'
    when g ~ 'CARRO INFERIOR|TRUCK|PES FIX' then 'carro_inferior'
    when g ~ 'MESA DE GIRO|CABINE|PONTA DA TORRE' then 'cabine_pivo'
    when g ~ 'CONTRA ?LANCA|MECANISMO' then 'contra_lanca'
    when g ~ 'TIRANTES? DA LANCA|^LANCA|TROLLEY|MOITAO|PLATAFORMA (DO )?CARRO|PLATAFORMA CT LANCA|POLIA' then 'lanca'
    else 'fora' end
  from t
$$;

update estoque.relacao_itens set subdivisao = estoque.subdivisao_sugerida(grupo, descricao) where subdivisao is null;

-- Ponto de partida da quantidade na máquina completa (o usuário corrige na Composição):
--  · modelos sem colunas de lança: 1 por linha com código (fora da subdivisão "fora");
--  · demais: carro inferior e cabine/pivô sem quantidade em lança nenhuma recebem 1.
update estoque.relacao_itens i set qtd_maquina = 1
from estoque.relacao_abas a
where a.aba = i.aba and i.qtd_maquina is null and i.subdivisao <> 'fora'
  and coalesce(i.codigo_lbr, '') ~ '[0-9A-Za-z]' and i.qtd = '{}'::jsonb
  and (cardinality(a.lancas) = 0 or i.subdivisao in ('carro_inferior', 'cabine_pivo'));

-- Inventariado: busca por código 9 + individual normalizados
create index if not exists movimentacoes_campos_norm_idx on estoque.movimentacoes (campo1_norm, campo2_norm);
