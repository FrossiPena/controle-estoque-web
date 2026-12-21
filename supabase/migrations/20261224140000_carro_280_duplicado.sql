-- 280 EC-H 12: "CARRO INFERIOR" e "CARRO INFERIOR 256HC" são o mesmo carro (confirmado pelo usuário em 2026-12-21).
-- Na Base de Dados Grua a aba Altura usa o nome curto e as abas Base e Lastro o nome completo: escolhendo um, vinham as torres
-- sem carro nem lastro; escolhendo o outro, carro e lastro sem alturas. Fica só o 256HC. Os itens dos envios já criados não mudam.
-- A conversão (migracao/envio.mjs, SINONIMOS_BASE) aplica a mesma troca nas próximas cargas.
insert into estoque.cadastro_log (usuario, tabela, chave, antes, depois)
select 'carros-inferiores', 'config_regras', '280 EC-H 12 Litronic | CARRO INFERIOR',
       jsonb_build_object('base', 'CARRO INFERIOR', 'regras', (select count(*) from estoque.config_regras where modelo = '280 EC-H 12 Litronic' and base = 'CARRO INFERIOR'),
                          'envios', (select jsonb_agg(id) from estoque.envios where modelo = '280 EC-H 12 Litronic' and base = 'CARRO INFERIOR')),
       jsonb_build_object('base', 'CARRO INFERIOR 256HC');
update estoque.config_regras set base = 'CARRO INFERIOR 256HC' where modelo = '280 EC-H 12 Litronic' and base = 'CARRO INFERIOR';
update estoque.envios set base = 'CARRO INFERIOR 256HC' where modelo = '280 EC-H 12 Litronic' and base = 'CARRO INFERIOR';
delete from estoque.bases where modelo = '280 EC-H 12 Litronic' and base = 'CARRO INFERIOR';
