-- Contrapeso pela tabela do usuário (aba "Contra-Peso" da Base de Dados Grua, em config_regras), e não mais pela RELAÇÃO.
-- Regra aprovada pelo usuário em 2026-12-24. Conferido com os manuais da Liebherr (110: 15 de 15 lanças; 630: 5 de 5).
alter table estoque.modelos add column if not exists contrapeso_aviso text;
comment on column estoque.modelos.contrapeso_aviso is 'Aviso que acompanha o contrapeso na lista de peças enquanto a tabela do modelo não estiver conferida com o manual';

-- 630 EC-H com 80 m: faltava na tabela; 8 C + 1 D = 33.230 kg (manual da 630 EC-H 40, pág. 2-37, igual à RELAÇÃO)
insert into estoque.config_regras (modelo, componente, lanca_m, codigo, quantidade, atualizado_por)
select v.modelo, 'contrapeso', 80, v.codigo, v.qtd, 'manual 630 EC-H 40, pág. 2-37'
from (values ('630 EC-H 40 Litronic', 'C032008718310', 8), ('630 EC-H 40 Litronic', 'C032020718320', 1)) v (modelo, codigo, qtd)
where not exists (select 1 from estoque.config_regras r where r.modelo = v.modelo and r.componente = 'contrapeso' and r.lanca_m = 80 and r.codigo = v.codigo);

-- 280 EC-H 12: o manual tem quatro tabelas (mecanismo de elevação × passadiço na lança), e a nossa é a de outro mecanismo
update estoque.modelos set contrapeso_aviso = 'Contrapeso da 280 EC-H 12: conferir no manual da grua. Muda conforme o mecanismo de elevação e o passadiço na lança.'
where nome = '280 EC-H 12 Litronic';
