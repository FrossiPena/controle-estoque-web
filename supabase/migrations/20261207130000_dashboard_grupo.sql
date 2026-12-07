-- Dashboard: subdivisão da peça decidida só pelo grupo da RELAÇÃO DE PRODUTOS (título de grupo da planilha),
-- sem olhar a descrição. Os 4 blocos juntam grupos da planilha:
--   carro inferior = CARRO INFERIOR COMPLETO…, TRUCK…, PÉS FIXOS…
--   cabine e pivô  = MESA DE GIRO…, PLATAFORMA MESA DE GIRO, PONTA DA TORRE…
--   contra lança   = CONTRALANÇA COMPLETA…, MECANISMO…
--   lança          = LANÇA, TIRANTE(S) DA LANÇA, TROLLEY / MOITÃO, PLATAFORMA DO CARRO (TROLLEY), PLATAFORMA CT LANÇA
--   fora           = torre, adaptador, chumbador, lastro, contrapeso, ancoragem, gaiola…
-- Exceção por peça continua possível em Cadastros → Composição da máquina.

drop function if exists estoque.subdivisao_sugerida(text, text);

create or replace function estoque.subdivisao_do_grupo(grupo text) returns text
language sql immutable set search_path = '' as $$
  with t as (select translate(upper(coalesce(grupo, '')), 'ÁÀÂÃÉÊÍÓÔÕÚÇ', 'AAAAEEIOOOUC') as g)
  select case
    when g ~ 'CARRO INFERIOR|TRUCK|PES FIX' then 'carro_inferior'
    when g ~ 'MESA DE GIRO|CABINE|PONTA DA TORRE' then 'cabine_pivo'
    when g ~ 'CONTRA ?-?LANCA|MECANISMO' then 'contra_lanca'
    when g ~ '^LANCA|TIRANTES? DA LANCA|TROLLEY|MOITAO|PLATAFORMA (DO )?CARRO|PLATAFORMA CT LANCA' then 'lanca'
    else 'fora' end
  from t
$$;

-- Linhas que herdaram o grupo de cima na planilha (faltava o título de grupo acima delas); corrigido a pedido do usuário
update estoque.relacao_itens set grupo = 'MESA DE GIRO COMPLETA'
  where aba = '160 EC-B 8 Litronic' and linha_planilha in (13, 14) and grupo = 'LANÇA';
update estoque.relacao_itens set grupo = 'TROLLEY / MOITÃO'
  where aba = '202 EC-B 10 Litronic' and linha_planilha = 33 and grupo like 'PÉS FIXOS%';
update estoque.relacao_itens set grupo = 'TROLLEY / MOITÃO'
  where aba = '280 EC-H 16 Litronic' and linha_planilha in (48, 49, 50) and grupo = 'TRUCK';
update estoque.relacao_itens set grupo = 'MECANISMO'
  where aba = '1000 EC-H 40 LITRONIC' and linha_planilha = 38 and grupo = 'TIRANTES DA LANÇA';

-- Reclassifica tudo (ninguém editou a Composição até aqui: cadastro_log sem "composicao")
update estoque.relacao_itens set subdivisao = estoque.subdivisao_do_grupo(grupo);

-- Ponto de partida da quantidade para carro inferior / cabine sem quantidade em lança nenhuma (como na migration anterior)
update estoque.relacao_itens i set qtd_maquina = 1
from estoque.relacao_abas a
where a.aba = i.aba and i.qtd_maquina is null and i.subdivisao in ('carro_inferior', 'cabine_pivo')
  and coalesce(i.codigo_lbr, '') ~ '[0-9A-Za-z]' and i.qtd = '{}'::jsonb;

-- Linha nova da RELAÇÃO (carga) ou grupo trocado: subdivisão pelo grupo, se não vier informada
create or replace function estoque.relacao_itens_subdivisao() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.subdivisao is null or (tg_op = 'UPDATE' and new.grupo is distinct from old.grupo and new.subdivisao = old.subdivisao) then
    new.subdivisao := estoque.subdivisao_do_grupo(new.grupo);
  end if;
  return new;
end $$;

drop trigger if exists relacao_itens_subdivisao on estoque.relacao_itens;
create trigger relacao_itens_subdivisao before insert or update of grupo, subdivisao on estoque.relacao_itens
  for each row execute function estoque.relacao_itens_subdivisao();
