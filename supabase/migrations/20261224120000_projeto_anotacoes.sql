-- Anotações por cenário e por máquina (projetos v1.3, app v7.2.0), em dois campos separados:
-- nota_interna = só da empresa, nunca vai para proposta ou documento ao cliente; nota_cliente = pode ir ao cliente.
alter table estoque.projeto_cenarios add column if not exists nota_interna text, add column if not exists nota_cliente text;
alter table estoque.projeto_maquinas add column if not exists nota_interna text, add column if not exists nota_cliente text;
comment on column estoque.projeto_cenarios.nota_interna is 'Interna: nunca divulgar ao cliente';
comment on column estoque.projeto_maquinas.nota_interna is 'Interna: nunca divulgar ao cliente';
comment on column estoque.projeto_cenarios.nota_cliente is 'Pode ir na proposta ao cliente';
comment on column estoque.projeto_maquinas.nota_cliente is 'Pode ir na proposta ao cliente';
