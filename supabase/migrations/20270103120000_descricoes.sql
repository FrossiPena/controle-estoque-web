-- Dicionário: descrições antigas ganham o módulo na frente ("Módulo: para que serve"). Só texto, nenhum dado
do $$ declare t record; begin
  for t in select c.relname, obj_description(c.oid) d, m.modulo from pg_class c join (values ('desenhos_grua', 'Engenharia'), ('limite_torres', 'Engenharia'), ('iss_cargas', 'Comercial'), ('iss_edicoes', 'Comercial'),
      ('iss_grupos', 'Comercial'), ('iss_municipios', 'Comercial'), ('planilha_cargas', 'Carga')) m(nome, modulo) on m.nome = c.relname
    where c.relnamespace = 'estoque'::regnamespace and c.relkind = 'r' and obj_description(c.oid) is not null and obj_description(c.oid) !~ '^[^: ]+: ' loop
    execute format('comment on table estoque.%I is %L', t.relname, t.modulo || ': ' || t.d);
  end loop;
end $$;
