-- Torre asa da 1000 EC-H, confirmada pelo usuário em 2026-12-22: C075.092-335.251 "TORRE 24HC1000 - ASA - 5,8M".
-- CAD-Planer 70380000 "Kletterturmstück 24 HC 1000 ECTS-0570 (5,7m)", a única peça asa dessa família: útil 5,700 m.
insert into estoque.cadastro_log (usuario, tabela, chave, antes, depois)
select 'asa-1000', 'pecas', codigo, jsonb_build_object('torre_subclasse', torre_subclasse, 'heff_m', heff_m, 'cad_pid', cad_pid),
  '{"torre_subclasse":"telescopagem","torre_tipo":"24HC1000","snu":["24HC1000","24HC1250"],"sno":["24HC1000"],"heff_m":5.7,"cad_pid":70380000}'::jsonb
from estoque.pecas where codigo = 'C075092335251' and cad_pid is null;
update estoque.pecas set torre_subclasse = 'telescopagem', torre_tipo = '24HC1000', snu = '{24HC1000,24HC1250}', sno = '{24HC1000}', heff_m = 5.700, cad_pid = 70380000,
  atualizado_por = 'asa-1000', atualizado_em = now() where codigo = 'C075092335251' and cad_pid is null;
