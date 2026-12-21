-- Encaixe das peças de torre pelo CAD-Planer 3D da Liebherr (v6.13.0, função romaneio v2.4)
--   cad_pid = número da peça no CAD-Planer (PID; também nomeia o desenho 2D e o 3D, que não têm coluna)
--   snu     = o que pode ir embaixo da peça (famílias: 256HC, 185HC…; vazio = apoia no chão/fundação)
--   sno     = o que pode ir em cima
--   heff_m  = altura útil: o quanto a peça soma na altura da torre (≠ comp_m, que é o comprimento para o transporte)
-- Regra do encaixe: o snu da peça de cima tem de conter um valor do sno da de baixo. Sem dado estrutural: encaixar não
-- quer dizer configuração aprovada. torre_tipo continua (diz o que a peça é; snu/sno dizem com o que encaixa).
-- Dados: decisões do usuário na página "Fase 1: torres no CAD-Planer" (2026-12-21). 19 peças ligadas pelo código 9
-- (Código C → MachineCards → AC2PART → PARTS) e 13 pelo nome e medida. Ficaram sem ligação: bases 256HC reforçadas
-- (C028.073-337/-338) e asas de telescopagem 63LC/85LC (C062.071-336, C070.071-336). Largura do desenho: não decidida.
-- Comprimento corrigido para o desenho em 3 peças; C028.101-337 aguarda (o desenho é o da C028.047-337).

alter table estoque.pecas add column if not exists cad_pid int;
alter table estoque.pecas add column if not exists snu text[];
alter table estoque.pecas add column if not exists sno text[];
alter table estoque.pecas add column if not exists heff_m numeric;
alter table estoque.pecas drop constraint if exists pecas_heff_m_chk;
alter table estoque.pecas add constraint pecas_heff_m_chk check (heff_m is null or heff_m > 0);

with dados (cx, pid, snu, sno, heff) as (values
  ('C041.002-336.111', 50030000, '{120HC,80HC}'::text[], '{120HC,16HC175,80HC}'::text[], 6.85),
  ('C067.001-335.111', 70460000, '{120HC,140HC,16HC175}', '{120HC,140HC,16HC175}', 2.50),
  ('C041.002-331.111', 60140000, '{120HC,140HC,16HC175}', '{120HC,16HC175}', 10.00),
  ('C041.002-332.111', 60120000, '{120HC,140HC,16HC175}', '{120HC,16HC175}', 2.50),
  ('C041.003-332.111', 60130000, '{120HC,140HC,16HC175}', '{120HC,16HC175}', 5.00),
  ('C041.002-338.111', 50060000, '{120HC,140HC}', '{120HC,140HC,16HC175,80HC}', 10.00),
  ('C041.003-338.111', 50060000, '{120HC,140HC}', '{120HC,140HC,16HC175,80HC}', 10.00),
  ('C027.025-336.111', 50080000, '{185HC,256HC}', '{185HC}', 8.85),
  ('C064.001-335.111', 70190000, '{185HC,21HC290,256HC}', '{185HC,21HC290,256HC}', 4.14),
  ('C027.025-332.111', 60170000, '{185HC,256HC}', '{185HC}', 4.14),
  ('C075.092-332.111', 60460000, '{24HC1000,24HC1250}', '{24HC1000}', 5.70),
  ('C028.047-337.111', 50100000, '{256HC}', '{185HC,256HC}', 12.41),
  ('C028.101-337.111', 50100000, '{256HC}', '{185HC,256HC}', 12.41),
  ('C028.047-331.111', 60200000, '{21HC290,256HC}', '{185HC,21HC290,256HC}', 12.42),
  ('C028.047-332.111', 60190000, '{21HC290,256HC}', '{185HC,21HC290,256HC}', 4.14),
  ('C053.001-339.111', 60260000, '{24HC630,500HC}', '{24HC420,24HC630,355HC,500HC}', 2.90),
  ('C053.002-332.111', 60220000, '{24HC630,500HC}', '{24HC420,24HC630,355HC,500HC}', 5.80),
  ('C053.005-331.111', 60390000, '{24HC630,500HC}', '{24HC420,24HC630,355HC,500HC}', 11.60),
  ('C048.002-336.000', 50120000, '{24HC630r,500HCL,540HCL,630ECH}', '{355HC,500HC}', 12.40),
  ('C041.003-336.111', 50050000, '{120HC,140HC}', '{120HC,140HC,16HC175,80HC}', 10.00),
  ('C041.070-332.111', 60130000, '{120HC,140HC,16HC175}', '{120HC,16HC175}', 5.00),
  ('C041.070-338.111', 50060000, '{120HC,140HC}', '{120HC,140HC,16HC175,80HC}', 10.00),
  ('C027.025-331.111', 60180000, '{185HC,256HC}', '{185HC}', 12.42),
  ('C075.093-339.111', 60510000, '{24HC1000,24HC1250}', '{24HC1000}', 2.85),
  ('C028.043-332.111', 60190000, '{21HC290,256HC}', '{185HC,21HC290,256HC}', 4.14),
  ('C062.072-334.111', 50130000, '{63LC}', '{63LC}', 12.00),
  ('C062.071-332.111', 60320000, '{63LC}', '{63LC}', 3.90),
  ('C062.072-331.111', 60290000, '{63LC}', '{63LC}', 11.70),
  ('C062.072-336.111', 60300000, '{63LC}', '{63LC}', 5.85),
  ('C070.070-334.111', 50170000, '{85LC}', '{85LC}', 12.00),
  ('C070.071-332.111', 60420000, '{85LC}', '{85LC}', 3.90),
  ('C070.170-332.111', 60420000, '{85LC}', '{85LC}', 3.90)
),
comp (cx, comp) as (values ('C075.092-332.111', 5.70), ('C075.093-339.111', 2.85), ('C028.047-331.111', 12.42)),
antes as (select p.* from estoque.pecas p join dados d on d.cx = p.codigo_exibicao),
upd as (
  update estoque.pecas p set cad_pid = d.pid, snu = d.snu, sno = d.sno, heff_m = d.heff,
         comp_m = coalesce((select c.comp from comp c where c.cx = d.cx), p.comp_m),
         atualizado_por = 'cadplaner-fase1', atualizado_em = now()
  from dados d where p.codigo_exibicao = d.cx
  returning p.*
)
insert into estoque.cadastro_log (usuario, tabela, chave, antes, depois)
select 'cadplaner-fase1', 'pecas', u.codigo, to_jsonb(a), to_jsonb(u) from upd u join antes a on a.codigo = u.codigo;

-- atualizado_por preenchido = a carga das planilhas (aplicar_carga_envio) não sobrescreve mais a peça. Só as 3 de comprimento
-- corrigido precisam disso (a RELAÇÃO ainda tem o valor antigo); as outras voltam ao atualizado_por de antes.
with l as (select chave, antes from estoque.cadastro_log where usuario = 'cadplaner-fase1')
update estoque.pecas p set atualizado_por = l.antes->>'atualizado_por', atualizado_em = (l.antes->>'atualizado_em')::timestamptz
from l where p.codigo = l.chave and p.codigo_exibicao not in ('C075.092-332.111', 'C075.093-339.111', 'C028.047-331.111');
