-- Área de trabalho para PC (v7.12.0): dados fiscais do cliente, que a proposta e a AS vão repetir (decisão do usuário na página da ficha, 2026-12-23)
select set_config('app.usuario', 'claude', true), set_config('app.origem', 'migration area pc', true);
alter table estoque.clientes add column if not exists inscricao_estadual text;
alter table estoque.clientes add column if not exists inscricao_municipal text;
alter table estoque.clientes add column if not exists sapiens text;
alter table estoque.clientes add column if not exists nota_remessa text;
comment on column estoque.clientes.sapiens is 'Código do cliente no Sapiens (fiscal e financeiro ficam lá)';
comment on column estoque.clientes.nota_remessa is 'Destinatário da nota de remessa da grua: razão social e CNPJ, quando não é o próprio cliente';
