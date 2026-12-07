-- Dashboard "Torres" e "Base da grua" (v6.10.0, função romaneio v2.1)
-- O painel de cada peça vem do grupo da RELAÇÃO (TORRE, ADAPTADOR DE TORRE, CHUMBADOR, CARRO INFERIOR…/TRUCK/PÉS FIXOS,
-- BASE CRUCIFORME). Dentro das torres, subclasse (base / telescopagem / torre) e tipo (256HC, 500HC…) são campos
-- do cadastro da peça (mesmo Código C = mesma peça em qualquer modelo); o comprimento é o comp_m que a peça já tem.

alter table estoque.pecas add column if not exists torre_tipo text;
alter table estoque.pecas add column if not exists torre_subclasse text;
alter table estoque.pecas drop constraint if exists pecas_torre_subclasse_chk;
alter table estoque.pecas add constraint pecas_torre_subclasse_chk
  check (torre_subclasse is null or torre_subclasse in ('base', 'telescopagem', 'torre'));

-- Linhas que herdaram o grupo errado na planilha (faltava o título de grupo acima delas); corrigido a pedido do usuário.
-- O gatilho relacao_itens_subdivisao recalcula a subdivisão pelo grupo novo.
update estoque.relacao_itens set grupo = 'CARRO INFERIOR COMPLETO 500 EC-H'
  where aba = '550 EC-H 40 Litronic' and linha_planilha between 49 and 61 and upper(trim(grupo)) = 'CHUMBADOR';
update estoque.relacao_itens set grupo = 'BASE CRUCIFORME'
  where aba = '85 EC-B 5 FR.tronic' and linha_planilha between 33 and 37 and upper(trim(grupo)) = 'TORRE';
