-- Alicerce (v7.11.0): cadastros-mestre, ligação por chave, numeração e uma trilha de auditoria. Plano aprovado pelo usuário em 2026-12-23.
-- Só acrescenta e liga: nenhuma tabela é renomeada ou apagada. Dados da empresa (CNPJ, filiais, gestores) entram por SQL fora do Git.

-- ---------- 1. Modelo de grua: um cadastro só ----------
alter table estoque.modelos add column if not exists apelidos text[] not null default '{}';   -- outras grafias (MachineCards, planilhas)
alter table estoque.modelos add column if not exists modelo_pai text references estoque.modelos (nome) on update cascade;
alter table estoque.modelos add column if not exists ativo boolean not null default true;
alter table estoque.modelos add column if not exists obs text;
create index if not exists modelos_pai_idx on estoque.modelos (modelo_pai) where modelo_pai is not null;

-- na_relacao = false: não aparece no Novo envio (não tem aba na RELAÇÃO)
insert into estoque.modelos (nome, na_relacao, obs) values
  ('85 EC-B 5 FR.tronic', true, null),
  ('71 k Automontável', false, 'Sem aba na RELAÇÃO'), ('81 k Automontável', false, 'Sem aba na RELAÇÃO'), ('120 k Automontável', false, 'Sem aba na RELAÇÃO'),
  ('85 EC-8 5 B Convencional', false, 'Grafia da aba Validação (GT-29): conferir o nome')
on conflict (nome) do nothing;
-- A Base de Dados Grua separa a 85 EC-B por GT; as duas são variações do mesmo modelo
update estoque.modelos set modelo_pai = '85 EC-B 5 FR.tronic' where nome in ('85 EC-B 5 FR.tronic - GT-17', '85 EC-B 5 FR.tronic - GT-25');
-- "280ECH" fica de fora: serve à 12 e à 16, quem diz qual é a GT
update estoque.modelos m set apelidos = a.l from (values ('71 k Automontável', '{71K}'::text[]), ('81 k Automontável', '{81K}'), ('132 EC-H 8 Litronic', '{132ECH}'),
  ('160 EC-B 8 Litronic', '{160ECB}'), ('200 EC-H 10 Litronic', '{200ECH}'), ('202 EC-B 10 Litronic', '{202ECB}'), ('550 EC-H 40 Litronic', '{550ECH}'),
  ('630 EC-H 40 Litronic', '{630ECH}'), ('1000 EC-H 40 LITRONIC', '{1000ECH}')) a(nome, l) where m.nome = a.nome;

alter table estoque.relacao_abas add constraint relacao_abas_modelo_fkey foreign key (aba) references estoque.modelos (nome) on update cascade;
alter table estoque.base_tipos add constraint base_tipos_modelo_fkey foreign key (modelo) references estoque.modelos (nome) on update cascade;
alter table estoque.curvas_carga add constraint curvas_carga_modelo_fkey foreign key (modelo) references estoque.modelos (nome) on update cascade;
alter table estoque.limite_torres add constraint limite_torres_modelo_fkey foreign key (modelo) references estoque.modelos (nome) on update cascade;
alter table estoque.desenhos_grua add constraint desenhos_grua_modelo_fkey foreign key (modelo) references estoque.modelos (nome) on update cascade;
alter table estoque.envios add constraint envios_modelo_fkey foreign key (modelo) references estoque.modelos (nome) on update cascade;
create index if not exists envios_modelo_idx on estoque.envios (modelo);

-- ---------- 2. Empresa que fatura e listas ----------
create table if not exists estoque.empresas (
  id bigint generated always as identity primary key,
  cnpj text not null unique check (cnpj ~ '^[0-9]{14}$'),
  nome text not null, cidade text, uf text check (uf ~ '^[A-Z]{2}$'), sapiens text,
  ativo boolean not null default true, atualizado_por text, atualizado_em timestamptz not null default now()
);
create table if not exists estoque.listas (   -- unidade, gestor…: opções que mudam sem mexer no código
  lista text not null check (lista ~ '^[a-z_]+$'), valor text not null, rotulo text, ordem int not null default 0,
  ativo boolean not null default true, atualizado_por text, atualizado_em timestamptz not null default now(),
  primary key (lista, valor)
);

-- ---------- 3. Grua (o ativo) ----------
create table if not exists estoque.gruas (
  gt text primary key check (gt ~ '^GT-[0-9]{2,3}$'),
  modelo text references estoque.modelos (nome) on update cascade,
  numero_serie text, ano int check (ano between 1950 and 2100),
  situacao text check (situacao in ('ativa', 'parada', 'vendida', 'sucata')),   -- vazio = não informada
  empresa_id bigint references estoque.empresas (id), sapiens text, obs text,
  atualizado_por text, atualizado_em timestamptz not null default now()
);
create index if not exists gruas_modelo_idx on estoque.gruas (modelo);
create index if not exists gruas_empresa_idx on estoque.gruas (empresa_id) where empresa_id is not null;
insert into estoque.gruas (gt, modelo) select upper(btrim(gt)), nullif(btrim(modelo), '') from estoque.validacao where btrim(gt) <> '' on conflict (gt) do nothing;

alter table estoque.envios add constraint envios_gt_fkey foreign key (gt) references estoque.gruas (gt) on update cascade;
alter table estoque.ajustes add constraint ajustes_gt_fkey foreign key (gt) references estoque.gruas (gt) on update cascade;
alter table estoque.livro add constraint livro_gt_de_fkey foreign key (gt_de) references estoque.gruas (gt) on update cascade;
alter table estoque.livro add constraint livro_gt_para_fkey foreign key (gt_para) references estoque.gruas (gt) on update cascade;
create index if not exists envios_gt_idx on estoque.envios (gt);
create index if not exists ajustes_gt_chave_idx on estoque.ajustes (gt);

-- ---------- 4. Usuário ----------
create table if not exists estoque.usuarios (
  login text primary key check (login = lower(login) and login ~ '^[a-z0-9._-]{1,60}$'),
  nome text, email text unique,
  tipo text not null default 'pessoa' check (tipo in ('pessoa', 'generico', 'rotina')),   -- rotina = carga feita por script
  ativo boolean not null default true, obs text, criado_por text, criado_em timestamptz not null default now()
);
insert into estoque.usuarios (login, tipo, ativo, obs) values
  ('real', 'pessoa', true, null), ('comercial', 'generico', true, null), ('engenharia', 'generico', true, null), ('ativo', 'generico', true, null),
  ('logistica', 'generico', true, null), ('consulta', 'generico', true, 'Só leitura'), ('fernando', 'pessoa', false, 'Aparece só no histórico'),
  ('claude', 'rotina', true, null)
on conflict (login) do nothing;
insert into estoque.usuarios (login, tipo, ativo, obs)
  select distinct u, 'rotina', false, 'Carga de dados, aparece só no histórico'
  from (select usuario u from estoque.cadastro_log union select usuario from estoque.projeto_log union select usuario from estoque.romaneio_log) x
  where u ~ '^[a-z0-9._-]{1,60}$' on conflict (login) do nothing;
insert into estoque.usuarios (login) select distinct usuario from estoque.usuario_papeis on conflict (login) do nothing;
alter table estoque.usuario_papeis add constraint usuario_papeis_usuario_fkey foreign key (usuario) references estoque.usuarios (login) on update cascade;

-- ---------- 5. Cadeia de documentos e numeração ----------
alter table estoque.envios add column if not exists projeto_id bigint references estoque.projetos (id);
create index if not exists envios_projeto_idx on estoque.envios (projeto_id) where projeto_id is not null;

create table if not exists estoque.numeracao (
  tipo text not null check (tipo ~ '^[a-z_]+$'), ano int not null check (ano between 2020 and 2100), ultimo int not null default 0 check (ultimo >= 0),
  primary key (tipo, ano)
);
-- Próximo número do documento no ano. Dentro da transação que grava o documento: se ela for desfeita, o número volta (não pula)
create or replace function estoque.proximo_numero(p_tipo text, p_ano int) returns int language sql set search_path = '' as $$
  insert into estoque.numeracao as n (tipo, ano, ultimo) values (p_tipo, p_ano, 1) on conflict (tipo, ano) do update set ultimo = n.ultimo + 1 returning ultimo $$;

-- ---------- 6. Uma trilha de auditoria ----------
create table if not exists estoque.auditoria (
  id bigint generated always as identity primary key,
  em timestamptz not null default now(), usuario text not null, origem text,
  tabela text not null, chave text not null, acao text not null check (acao in ('incluiu', 'mudou', 'apagou', 'carga')),
  antes jsonb, depois jsonb   -- na mudança, só os campos que mudaram
);
create index if not exists auditoria_registro_idx on estoque.auditoria (tabela, chave, id desc);
create index if not exists auditoria_usuario_idx on estoque.auditoria (usuario, id desc);

-- Só se acrescenta: nem o app apaga ou altera a trilha
create or replace function estoque.auditoria_imutavel() returns trigger language plpgsql set search_path = '' as $$
begin raise exception 'a trilha de auditoria não muda' using errcode = 'P0001'; end $$;
drop trigger if exists auditoria_imutavel on estoque.auditoria;
create trigger auditoria_imutavel before update or delete on estoque.auditoria for each row execute function estoque.auditoria_imutavel();

-- Quem: a função informa em app.usuario na transação; SQL direto fica como "banco". Carga em massa: app.carga = 'sim' e uma linha de resumo
create or replace function estoque.auditar() returns trigger language plpgsql set search_path = '' as $$
declare
  a jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end; d jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end;
  k text; da jsonb; dd jsonb; fora text[] := array['atualizado_em', 'atualizado_por'];
begin
  if current_setting('app.carga', true) = 'sim' then return null; end if;
  select string_agg(coalesce(coalesce(d, a) ->> c, ''), '|' order by o) into k from unnest(tg_argv) with ordinality t(c, o);
  if tg_op = 'UPDATE' then
    select jsonb_object_agg(x.key, x.value), jsonb_object_agg(x.key, d -> x.key) into da, dd
      from jsonb_each(a) x where x.value is distinct from d -> x.key and x.key <> all (fora);
    if da is null then return null; end if;   -- nada mudou de verdade
  else da := a; dd := d; end if;
  insert into estoque.auditoria (usuario, origem, tabela, chave, acao, antes, depois)
  values (coalesce(nullif(current_setting('app.usuario', true), ''), 'banco'), nullif(current_setting('app.origem', true), ''), tg_table_name, k,
          case tg_op when 'INSERT' then 'incluiu' when 'UPDATE' then 'mudou' else 'apagou' end, da, dd);
  return null;
end $$;

-- config_regras fica fora: só muda por carga, milhares de linhas de uma vez
do $$ declare t record; begin
  for t in select * from (values
    ('modelos', 'nome'), ('gruas', 'gt'), ('usuarios', 'login'), ('usuario_papeis', 'usuario,papel'), ('empresas', 'id'), ('listas', 'lista,valor'),
    ('clientes', 'id'), ('cliente_contatos', 'id'), ('empreendimentos', 'id'), ('pecas', 'codigo'), ('codigos', 'codigo9'), ('machinecards', 'id'), ('ajustes', 'id'),
    ('relacao_abas', 'aba'), ('relacao_itens', 'aba,linha_planilha'), ('bases', 'modelo,base'), ('base_tipos', 'modelo,nome,variante'), ('limite_torres', 'id'),
    ('desenhos_grua', 'modelo,papel,versao,lanca_m'), ('curvas_carga', 'id'), ('acessorio_conjuntos', 'id'), ('acessorio_componentes', 'id'),
    ('veiculos', 'nome'), ('transportadoras', 'id'), ('motoristas', 'id'), ('placas', 'placa'), ('locais', 'id'), ('crm_config', 'chave'),
    ('projetos', 'id'), ('projeto_revisoes', 'id'), ('projeto_cenarios', 'id'), ('projeto_maquinas', 'id'), ('envios', 'id'), ('romaneios', 'id'), ('romaneio_itens', 'romaneio_id,codigo')
  ) v(tabela, chave) loop
    execute format('drop trigger if exists auditar on estoque.%I', t.tabela);
    execute format('create trigger auditar after insert or update or delete on estoque.%I for each row execute function estoque.auditar(%s)', t.tabela,
                   (select string_agg(quote_literal(c), ', ') from unnest(string_to_array(t.chave, ',')) c));
  end loop;
end $$;

-- Tudo num lugar só: a trilha nova mais os históricos que já existiam
create or replace view estoque.auditoria_geral with (security_invoker = true) as
  select em, usuario, origem, tabela, chave, acao, antes, depois from estoque.auditoria
  union all select criado_em, usuario, 'cadastro_log', tabela, chave, case when antes is null then 'incluiu' else 'mudou' end, antes, depois from estoque.cadastro_log
  union all select em, usuario, 'projeto_log', 'projetos', projeto_id::text, acao, null, detalhe from estoque.projeto_log
  union all select criado_em, usuario, 'romaneio_log', case when romaneio_id is null then 'envios' else 'romaneios' end, coalesce(romaneio_id, envio_id)::text, acao, null, detalhe
    from estoque.romaneio_log;

-- ---------- 7. Índices das ligações que faltavam ----------
create index if not exists divergencias_envio_idx on estoque.divergencias (envio_id);
create index if not exists divergencias_livro_idx on estoque.divergencias (livro_id);
create index if not exists divergencias_local_idx on estoque.divergencias (local_id);
create index if not exists divergencias_romaneio_idx on estoque.divergencias (romaneio_id);
create index if not exists iss_municipios_carga_idx on estoque.iss_municipios (carga_id);
create index if not exists livro_divergencia_idx on estoque.livro (divergencia_id);
create index if not exists livro_envio_idx on estoque.livro (envio_id);
create index if not exists livro_gt_de_idx on estoque.livro (gt_de);
create index if not exists notificacoes_projeto_idx on estoque.notificacoes (projeto_id);
create index if not exists romaneios_patio_idx on estoque.romaneios (patio_id);
create index if not exists romaneios_veiculo_idx on estoque.romaneios (veiculo);

-- ---------- 8. Fechado para a internet, como o resto ----------
alter table estoque.empresas enable row level security;
alter table estoque.listas enable row level security;
alter table estoque.gruas enable row level security;
alter table estoque.usuarios enable row level security;
alter table estoque.numeracao enable row level security;
alter table estoque.auditoria enable row level security;
revoke all on estoque.empresas, estoque.listas, estoque.gruas, estoque.usuarios, estoque.numeracao, estoque.auditoria, estoque.auditoria_geral from public, anon, authenticated;
revoke all on function estoque.proximo_numero(text, int), estoque.auditar(), estoque.auditoria_imutavel() from public, anon, authenticated;

-- ---------- 9. O que é cada tabela (vira o migracao/DICIONARIO.md) ----------
do $$ declare t record; begin
  for t in select * from (values
    ('modelos', 'Cadastro', 'Modelo de grua. Cadastro único: toda tabela que fala de modelo aponta para cá'),
    ('gruas', 'Cadastro', 'Cada grua da frota (GT): modelo, série, ano, situação, empresa e código no Sapiens'),
    ('empresas', 'Cadastro', 'Empresas do grupo que faturam'),
    ('listas', 'Cadastro', 'Opções simples editáveis: unidade, gestor…'),
    ('usuarios', 'Cadastro', 'Quem usa o app: pessoa, login genérico ou rotina de carga'),
    ('usuario_papeis', 'Cadastro', 'Grupos de cada usuário'),
    ('clientes', 'Cadastro', 'Clientes e obras (obra = pai_id preenchido)'),
    ('cliente_contatos', 'Cadastro', 'Pessoas de contato do cliente ou da obra'),
    ('empreendimentos', 'Cadastro', 'Mesma obra vista por clientes diferentes'),
    ('pecas', 'Engenharia', 'Peça por desenho (Código C): peso, medidas, encaixe e códigos do Sapiens'),
    ('codigos', 'Engenharia', 'Código 9 fora da MachineCards ligado ao Código C'),
    ('machinecards', 'Engenharia', 'Peças de fábrica por GT: código 9, individual e Código C'),
    ('ajustes', 'Engenharia', 'Peças que substituíram ou entraram num GT depois da fábrica'),
    ('relacao_abas', 'Engenharia', 'Modelo na RELAÇÃO: lanças, torres aceitas, altura do gancho'),
    ('relacao_itens', 'Engenharia', 'Composição de cada modelo: peça, quantidade por lança e compatíveis'),
    ('relacao_compat_log', 'Engenharia', 'Compatíveis incluídos pelo app'),
    ('bases', 'Engenharia', 'Nomes das bases por modelo'),
    ('base_tipos', 'Engenharia', 'Dados de encaixe e altura de cada base e versão'),
    ('config_regras', 'Engenharia', 'Regras de torre, base e lastro por altura e lança'),
    ('curvas_carga', 'Engenharia', 'Curvas de carga do fabricante'),
    ('acessorio_conjuntos', 'Engenharia', 'Acessório montado de várias peças: quadros, telescopagem'),
    ('acessorio_componentes', 'Engenharia', 'Peças de cada conjunto e quantidade'),
    ('projetos', 'Comercial', 'Proposta de uma obra: etapa, situação e dados de acompanhamento'),
    ('projeto_revisoes', 'Comercial', 'Revisão técnica da proposta. Confirmada não muda'),
    ('projeto_cenarios', 'Comercial', 'Opções dentro da revisão'),
    ('projeto_maquinas', 'Comercial', 'Grua configurada: escolhas, resumo e lista de peças'),
    ('projeto_atividades', 'Comercial', 'Ligações, visitas e reuniões'),
    ('projeto_etapas', 'Comercial', 'Tempo em cada etapa do Kanban'),
    ('projeto_log', 'Comercial', 'Histórico da proposta até a v7.10'),
    ('crm_config', 'Comercial', 'Ajustes do acompanhamento comercial'),
    ('notificacoes', 'Geral', 'Avisos do sino'), ('notificacao_lidas', 'Geral', 'Quem leu cada aviso'),
    ('iss_municipios', 'Comercial', 'ISS por município, tabela do governo'), ('iss_edicoes', 'Comercial', 'Alíquotas corrigidas pelo Comercial, com fonte'),
    ('iss_cargas', 'Comercial', 'Data-base da tabela de ISS'),
    ('envios', 'Logística', 'Envio, retorno ou transferência de uma grua'), ('romaneios', 'Logística', 'Uma carreta do envio'),
    ('romaneio_itens', 'Logística', 'Peças planejadas na carreta'), ('romaneio_leituras', 'Logística', 'Peças lidas por QR na conferência'),
    ('romaneio_fotos', 'Logística', 'Fotos da carreta'), ('romaneio_log', 'Logística', 'Histórico do envio'),
    ('veiculos', 'Logística', 'Tipos de veículo e capacidade'), ('transportadoras', 'Logística', 'Transportadoras'), ('motoristas', 'Logística', 'Motoristas'),
    ('placas', 'Logística', 'Placas de cavalo e carreta'),
    ('locais', 'Estoque', 'Pátios, obras e destinos do estoque'), ('livro', 'Estoque', 'Livro de movimentos: só se acrescenta, correção é estorno'),
    ('movimentacoes', 'Estoque', 'Leituras do inventário por QR'), ('divergencias', 'Estoque', 'Diferenças entre inventário, conferência e saldo'),
    ('numeracao', 'Geral', 'Último número usado por tipo de documento e ano'), ('auditoria', 'Geral', 'Quem mudou o quê. Só se acrescenta'),
    ('cadastro_log', 'Geral', 'Histórico de cadastros até a v7.10'), ('espelho_log', 'Geral', 'Cópias do inventário do Google'),
    ('planilha_cargas', 'Geral', 'Data da cópia das planilhas'), ('gruas_lista', 'Legado', 'Lista de modelos da planilha. Use modelos'),
    ('validacao', 'Legado', 'GT e modelo da planilha. Use gruas'),
    ('carga_modelos', 'Carga', 'Passagem da Base de Dados Grua'), ('carga_pecas', 'Carga', 'Passagem da Base de Dados Grua'), ('carga_bases', 'Carga', 'Passagem da Base de Dados Grua'),
    ('carga_config_regras', 'Carga', 'Passagem da Base de Dados Grua')
  ) v(tabela, modulo, texto) loop execute format('comment on table estoque.%I is %L', t.tabela, t.modulo || ': ' || t.texto); end loop;
end $$;
