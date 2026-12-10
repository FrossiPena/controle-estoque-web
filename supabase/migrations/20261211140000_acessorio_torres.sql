-- Compatibilidade do acessório com tipo de torre: coluna filtrável no conjunto (um conjunto pode servir a várias torres,
-- ex.: quadro 63LC + 85LC; gaiola 185HC + 256HC). Mesmos nomes de pecas.torre_tipo (Cadastros → Peças), para depois
-- cruzar grua → torres da RELAÇÃO → acessórios: where '256HC' = any(torres).
-- Também: Suporte interno do quadro 63LC + 85LC = 4 por quadro (informado pelo usuário em 10/12/2026).

alter table estoque.acessorio_conjuntos add column torres text[] not null default '{}';
create index acessorio_conjuntos_torres_idx on estoque.acessorio_conjuntos using gin (torres);

update estoque.acessorio_conjuntos set torres = v.torres
  from (values ('63LC + 85LC', array['63LC', '85LC']), ('120HC', array['120HC']), ('185HC', array['185HC']),
               ('256HC', array['256HC']), ('500HC', array['500HC']), ('24HC1000', array['24HC1000'])) v(classe, torres)
  where tipo = 'quadro_ancoragem' and acessorio_conjuntos.classe = v.classe;

update estoque.acessorio_componentes k set qtd = 4, obs = null, atualizado_por = 'carga', atualizado_em = now()
  from estoque.acessorio_conjuntos c
  where k.conjunto_id = c.id and c.tipo = 'quadro_ancoragem' and c.classe = '63LC + 85LC' and k.nome = 'Suporte interno';
