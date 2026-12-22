-- ISS por município (v7.8.0). Regra aprovada pelo usuário em 2026-12-22 (CLAUDE.md, "ISS por município"): o CNO da obra decide o código de
-- serviço. Com CNO = 07.02; sem CNO = 11.04 (14.14 como opção); não sei = igual em tudo usa, diferente usa a maior e marca "a confirmar".
-- Dado público: "Alíquotas de ISSQN" do portal da NFS-e. Carga: migracao/iss_filtrar.py e migracao/iss_carga.py. Nada aqui apaga edição.
alter table estoque.clientes add column if not exists cno text check (cno in ('sim', 'nao', 'nao_sei')), add column if not exists cno_numero text;
comment on column estoque.clientes.cno is 'A obra tem CNO (Cadastro Nacional de Obras)? sim, nao, nao_sei; vazio = não perguntado';

create table if not exists estoque.iss_cargas (   -- data-base: a data da tabela do governo e a da nossa carga
  id bigint generated always as identity primary key, tabela_de date not null, arquivo text not null, municipios int not null, novos int, mudaram int,
  carregada_por text not null, carregada_em timestamptz not null default now());
create table if not exists estoque.iss_municipios (
  id bigint generated always as identity primary key, ibge int unique, uf text not null check (uf ~ '^[A-Z]{2}$'), nome text not null, nome_norm text not null,
  oficial jsonb not null default '{}',            -- {"07.02.01": 5, "07.02.02": 5, "11.04.02": 4, "14.14.02": 4}; vazio = fora da tabela do governo
  carga_id bigint references estoque.iss_cargas (id), criado_por text, criado_em timestamptz not null default now(), unique (uf, nome_norm));
create table if not exists estoque.iss_edicoes (  -- só se acrescenta; vale a mais nova de cada grupo. aliquota vazia = voltou para a oficial
  id bigint generated always as identity primary key, municipio_id bigint not null references estoque.iss_municipios (id), grupo text not null check (grupo in ('07.02', '11.04', '14.14')),
  aliquota numeric check (aliquota between 0 and 5), oficial_na_epoca jsonb not null default '[]', fonte text not null, usuario text not null, em timestamptz not null default now());
create index if not exists iss_edicoes_municipio on estoque.iss_edicoes (municipio_id, grupo, id desc);
alter table estoque.iss_cargas enable row level security;
alter table estoque.iss_municipios enable row level security;
alter table estoque.iss_edicoes enable row level security;

create or replace function estoque.norm_cidade(v text) returns text language sql immutable set search_path = '' as $$
  select regexp_replace(translate(lower(coalesce(v, '')), 'áàâãäéèêëíìîïóòôõöúùûüçñ', 'aaaaaeeeeiiiiooooouuuucn'), '[^a-z0-9]', '', 'g') $$;

-- Alíquotas oficiais de um grupo: [{codigo, valor}] só dos códigos que usamos
create or replace function estoque.iss_oficial(of jsonb, g text) returns jsonb language sql immutable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('codigo', c, 'valor', of->c) order by o), '[]'::jsonb)
  from (values ('07.02', '07.02.02', 1), ('07.02', '07.02.01', 2), ('11.04', '11.04.02', 3), ('14.14', '14.14.02', 4)) t(gr, c, o) where gr = g and of->>c is not null $$;

-- Os três grupos de uma cidade: oficial, edição em vigor e o valor que vale ("valores": mais de um = os códigos do grupo divergem)
create or replace function estoque.iss_grupos(mun bigint) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_agg(jsonb_build_object('grupo', t.g, 'nome', t.n, 'oficial', ofi, 'editada', e.aliquota, 'fonte', case when e.aliquota is not null then e.fonte end, 'por', case when e.aliquota is not null then e.usuario end,
      'em', case when e.aliquota is not null then e.em end, 'oficial_mudou', e.aliquota is not null and e.oficial_na_epoca is distinct from ofi,
      'valores', case when e.aliquota is not null then jsonb_build_array(jsonb_build_object('codigo', t.g, 'valor', e.aliquota))
        when (select count(distinct x->>'valor') from jsonb_array_elements(ofi) x) = 1 then jsonb_build_array(jsonb_build_object('codigo', t.g, 'valor', ofi->0->'valor')) else ofi end) order by t.o)
  from estoque.iss_municipios m cross join (values (1, '07.02', 'Obra com CNO'), (2, '11.04', 'Sem CNO, o mais usado'), (3, '14.14', 'Guindaste e içamento, quando o cliente pede')) t(o, g, n)
  cross join lateral (select estoque.iss_oficial(m.oficial, t.g) ofi) f
  left join lateral (select * from estoque.iss_edicoes d where d.municipio_id = m.id and d.grupo = t.g order by d.id desc limit 1) e on true where m.id = mun $$;

create or replace function estoque.iss_achar(cidade text, uf_ text) returns bigint language plpgsql stable set search_path = '' as $$
declare c text := trim(coalesce(cidade, '')); u text := upper(trim(coalesce(uf_, ''))); p text[]; r bigint[]; begin
  p := regexp_match(c, '^(.+?)\s*[-/,(]\s*([A-Za-z]{2})\)?$');   -- "São Paulo - SP", "São Paulo/SP"
  if p is not null and (u = '' or u = upper(p[2])) then c := p[1]; u := upper(p[2]); end if;
  select array_agg(id) into r from estoque.iss_municipios m where m.nome_norm = estoque.norm_cidade(c) and (u = '' or m.uf = u);
  return case when array_length(r, 1) = 1 then r[1] end; end $$;

create or replace function estoque.iss_base() returns jsonb language sql stable set search_path = '' as $$
  select coalesce((select jsonb_build_object('tabela_de', tabela_de, 'carregada_em', carregada_em, 'carregada_por', carregada_por, 'municipios', municipios, 'arquivo', arquivo) from estoque.iss_cargas order by id desc limit 1), '{}'::jsonb)
    || jsonb_build_object('link', 'https://www.gov.br/nfse/pt-br/biblioteca/aliquotas') $$;

-- A regra: do CNO e das alíquotas da cidade sai o ISS sugerido para a obra
create or replace function estoque.iss_da_obra(obra bigint) returns jsonb language plpgsql stable set search_path = '' as $$
declare o record; m estoque.iss_municipios; g jsonb := '[]'; a jsonb; b jsonb; d jsonb; r jsonb; todos numeric[]; faltam text; br text; v numeric; op jsonb := '[]'; sit text; tx text; conf boolean := false; pc constant text := 'FM990.99'; begin
  select id, nome, cidade, uf, cno, cno_numero into o from estoque.clientes where id = obra;
  if not found then return null; end if;
  select * into m from estoque.iss_municipios where id = estoque.iss_achar(o.cidade, o.uf);
  if m.id is not null then g := estoque.iss_grupos(m.id); end if;
  br := coalesce(m.nome || '/' || m.uf, nullif(concat_ws('/', nullif(trim(o.cidade), ''), nullif(upper(trim(o.uf)), '')), ''));
  a := coalesce(g->0->'valores', '[]'); b := coalesce(g->1->'valores', '[]'); d := coalesce(g->2->'valores', '[]');
  select array_agg(distinct (x->>'valor')::numeric) into todos from jsonb_array_elements(a || b || d) x;
  select string_agg(y->>'grupo', ' e ') into faltam from jsonb_array_elements(g) y where jsonb_array_length(y->'valores') = 0;
  if br is null then sit := 'sem_cidade'; tx := 'A obra está sem cidade no cadastro: preencha a cidade da obra ou digite o ISS.';
  elsif todos is null then sit := 'fora'; tx := format('%s não tem alíquota na tabela do governo. Cadastre as alíquotas uma vez, com a fonte: elas ficam para as próximas propostas.', br);
  elsif o.cno = 'sim' then
    if jsonb_array_length(a) = 0 then sit := 'falta'; tx := format('Obra com CNO usa o código 07.02, e ele está sem alíquota em %s.', br);
    elsif jsonb_array_length(a) = 1 then sit := 'cno'; v := (a->0->>'valor')::numeric; tx := 'Obra com CNO: código 07.02.';
    else sit := 'cno'; op := a; tx := format('Obra com CNO: em %s a alíquota muda entre o 07.02.01 (por administração) e o 07.02.02 (empreitada). Escolha.', br); end if;
  elsif o.cno = 'nao' then
    if jsonb_array_length(b) = 0 then sit := 'falta'; op := d; tx := format('Obra sem CNO usa o código 11.04, e ele está sem alíquota em %s.', br);
    else sit := 'sem_cno'; v := (b->0->>'valor')::numeric; tx := 'Obra sem CNO: código 11.04.';
      if jsonb_array_length(d) > 0 and (d->0->>'valor')::numeric <> v then op := b || d; tx := tx || ' Se o cliente pedir o 14.14, a alíquota é outra: escolha abaixo.'; end if; end if;
  else
    v := (select max(x) from unnest(todos) x); conf := array_length(todos, 1) > 1 or faltam is not null; sit := case when conf then 'maior' else 'comum' end;
    tx := case when not conf then 'Alíquota igual em todos os códigos possíveis: não faz diferença ter CNO.' when array_length(todos, 1) > 1 then 'Usando a maior alíquota por segurança: confirme se a obra tem CNO.' else 'Usando a única alíquota que temos: confirme se a obra tem CNO.' end;
  end if;
  if faltam is not null and sit not in ('fora', 'sem_cidade', 'falta') then tx := tx || format(' Falta a alíquota do %s nesta cidade.', faltam); end if;
  return jsonb_build_object('obra_id', o.id, 'cno', o.cno, 'cno_numero', o.cno_numero, 'municipio_id', m.id, 'cidade', coalesce(m.nome, o.cidade), 'uf', coalesce(m.uf, upper(o.uf)), 'lugar', br,
    'grupos', g, 'situacao', sit, 'valor', v, 'opcoes', op, 'confirmar', conf, 'texto', tx, 'base', estoque.iss_base()); end $$;

create or replace function estoque.iss_cidade(mun bigint) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('id', m.id, 'nome', m.nome, 'uf', m.uf, 'ibge', m.ibge, 'na_tabela', m.oficial <> '{}', 'tabela_de', c.tabela_de, 'grupos', estoque.iss_grupos(m.id),
    'historico', (select coalesce(jsonb_agg(jsonb_build_object('grupo', e.grupo, 'aliquota', e.aliquota, 'fonte', e.fonte, 'usuario', e.usuario, 'em', e.em) order by e.id desc), '[]') from estoque.iss_edicoes e where e.municipio_id = m.id))
  from estoque.iss_municipios m left join estoque.iss_cargas c on c.id = m.carga_id where m.id = mun $$;

-- Busca por cidade; sem texto, as cidades das nossas obras e as editadas
create or replace function estoque.iss_buscar(t text) returns jsonb language plpgsql stable set search_path = '' as $$
declare n text := estoque.norm_cidade(t); l jsonb; ob jsonb; begin
  if n <> '' then
    select coalesce(jsonb_agg(estoque.iss_cidade(id) - 'historico' order by k, nome, uf), '[]') into l from (select id, nome, uf, case when nome_norm = n then 0 when nome_norm like n || '%' then 1 else 2 end k
      from estoque.iss_municipios where nome_norm like '%' || n || '%' order by k, nome, uf limit 30) x;
  else
    select coalesce(jsonb_agg(estoque.iss_cidade(id) - 'historico' order by nome, uf), '[]') into l from estoque.iss_municipios m
      where exists (select 1 from estoque.iss_edicoes e where e.municipio_id = m.id) or m.id in (select estoque.iss_achar(c.cidade, c.uf) from estoque.clientes c where c.tipo = 'obra' and (c.ativo or exists (select 1 from estoque.projetos p where p.obra_id = c.id)));
    select jsonb_agg(distinct jsonb_build_object('cidade', trim(c.cidade), 'uf', upper(trim(c.uf)))) into ob from estoque.clientes c where c.tipo = 'obra' and (c.ativo or exists (select 1 from estoque.projetos p where p.obra_id = c.id)) and coalesce(trim(c.cidade), '') <> '' and estoque.iss_achar(c.cidade, c.uf) is null;
  end if;
  return jsonb_build_object('base', estoque.iss_base(), 'cidades', l, 'fora', coalesce(ob, '[]')); end $$;

-- Edição: grava só o que mudou, guarda a oficial da época. valores {"07.02": 5, "11.04": null}: null = volta para a oficial. Sem mun = cidade nova
create or replace function estoque.iss_editar(mun bigint, cidade text, uf_ text, valores jsonb, fonte_ text, quem text) returns bigint language plpgsql set search_path = '' as $$
declare i bigint := mun; k text; x text; at record; n int := 0; begin
  if coalesce(length(trim(fonte_)), 0) < 3 then raise exception 'informe de onde veio a alíquota (lei, site da prefeitura, contabilidade…)' using errcode = 'P0200'; end if;
  if i is null then
    if estoque.norm_cidade(cidade) = '' or upper(trim(coalesce(uf_, ''))) !~ '^[A-Z]{2}$' then raise exception 'informe a cidade e a UF' using errcode = 'P0200'; end if;
    insert into estoque.iss_municipios (uf, nome, nome_norm, criado_por) values (upper(trim(uf_)), trim(cidade), estoque.norm_cidade(cidade), quem) on conflict (uf, nome_norm) do update set nome = estoque.iss_municipios.nome returning id into i;
  end if;
  for k, x in select * from jsonb_each_text(valores) loop
    if k not in ('07.02', '11.04', '14.14') then raise exception 'código de serviço inválido' using errcode = 'P0200'; end if;
    if x is not null and (x !~ '^\d+(\.\d+)?$' or x::numeric > 5) then raise exception 'a alíquota do ISS vai de 0 a 5%%' using errcode = 'P0200'; end if;
    select y->>'editada' ed, y->'oficial' ofi, y->'valores' va into at from jsonb_array_elements(estoque.iss_grupos(i)) y where y->>'grupo' = k;
    if at.ofi is null then raise exception 'cidade não encontrada' using errcode = 'P0200'; end if;
    continue when (x is null and at.ed is null) or (x is not null and jsonb_array_length(at.va) = 1 and (at.va->0->>'valor')::numeric = x::numeric);
    insert into estoque.iss_edicoes (municipio_id, grupo, aliquota, oficial_na_epoca, fonte, usuario) values (i, k, x::numeric, at.ofi, trim(fonte_), quem); n := n + 1;
  end loop;
  if n = 0 then raise exception 'nenhuma alíquota mudou' using errcode = 'P0200'; end if;
  return i; end $$;

-- Carga da tabela do governo (dados = [{"i": ibge, "u": uf, "n": nome, "o": {código: alíquota}}]). Não apaga cidade nem edição
create or replace function estoque.iss_carregar(tabela date, arq text, quem text, dados jsonb) returns jsonb language plpgsql set search_path = '' as $$
declare c bigint; nv int; md int; ig int; begin
  if exists (select 1 from estoque.iss_cargas where tabela_de > tabela) then raise exception 'já existe uma tabela mais nova carregada'; end if;
  insert into estoque.iss_cargas (tabela_de, arquivo, municipios, carregada_por) values (tabela, arq, jsonb_array_length(dados), quem) returning id into c;
  create temp table _iss on commit drop as select (x->>'i')::int ibge, x->>'u' uf, x->>'n' nome, estoque.norm_cidade(x->>'n') nn, x->'o' o from jsonb_array_elements(dados) x;
  update estoque.iss_municipios m set ibge = t.ibge from pg_temp._iss t where m.ibge is null and m.uf = t.uf and m.nome_norm = t.nn;   -- cidade que o Comercial tinha cadastrado à mão
  select count(*) filter (where m.oficial is distinct from t.o), count(*) into md, ig from pg_temp._iss t join estoque.iss_municipios m on m.ibge = t.ibge;
  update estoque.iss_municipios m set oficial = t.o, nome = t.nome, nome_norm = t.nn, uf = t.uf, carga_id = c from pg_temp._iss t where m.ibge = t.ibge;
  insert into estoque.iss_municipios (ibge, uf, nome, nome_norm, oficial, carga_id, criado_por) select t.ibge, t.uf, t.nome, t.nn, t.o, c, quem from pg_temp._iss t where not exists (select 1 from estoque.iss_municipios m where m.ibge = t.ibge); get diagnostics nv = row_count;
  update estoque.iss_cargas set novos = nv, mudaram = md where id = c;
  return jsonb_build_object('carga', c, 'novos', nv, 'mudaram', md, 'iguais', ig - md, 'fora_desta', (select count(*) from estoque.iss_municipios where carga_id is not null and carga_id <> c)); end $$;

do $$ declare f text; begin
  for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'estoque' and (p.proname like 'iss\_%' or p.proname = 'norm_cidade') loop
    execute 'revoke all on function ' || f || ' from public';
    if exists (select 1 from pg_roles where rolname = 'anon') then execute 'revoke all on function ' || f || ' from anon, authenticated'; end if;
  end loop; end $$;
