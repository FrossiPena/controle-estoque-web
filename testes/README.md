# Testes

Os testes rodam sem o Google e sem o Supabase: os Apps Scripts são executados em Node com planilhas simuladas e as
chamadas ao Supabase (Auth e função `espelho`) são interceptadas.

## Preparar (uma vez)
```
npm install
npx playwright install chromium webkit
```

## Rodar
```
npm test                 # todos
npm run test:script      # só o script do Consolidado (não precisa do Playwright)
npm run test:converter   # conversor das planilhas para o Supabase (não precisa do Playwright)
npm run test:envio       # conversor do envio de grua (não precisa do Playwright)
npm run test:configurador # lista de peças e distribuição nos veículos (MOSTRAR=1 imprime os veículos)
npm run test:envio-tela  # telas Envio de grua e Cadastros (Chromium; função romaneio simulada)
npm run test:dashboard   # cálculo do dashboard + tela Dashboard e Composição da máquina (Chromium)
npm run test:navegador   # app no navegador (Chromium headless)
npm run test:duplo       # alimentação dupla Google + Supabase (Chromium headless)
npm run test:foto        # redução de foto antes do envio (Chromium e WebKit/Safari)
```

## Arquivos
- `mock-consolidado.js`: carrega `apps-script/consolidado.gs` num contexto Node com `SpreadsheetApp`,
  `LockService` etc. simulados. A MachineCards e a aba AJUSTE de teste estão no próprio arquivo.
- `fixtures/relacao-mini.json`: recorte da RELAÇÃO (Validação, Gruas Lista, 280 EC-H 12 e 630 EC-H 40), sem preços
  nem nomes de pessoas. Formato: `{ "nome da aba": [[linha 1], [linha 2], …] }`, colunas a partir da A.
- `consolidado.test.js`: modos do script (compatíveis, ajuste com/sem outro desenho, inclusão, `verificar_peca`,
  `machinecards_por_gt`, compatíveis lotados).
- `navegador.test.js`: sobe um servidor local, intercepta a função `google` (`google-simulado.js`, que também acusa contato direto do app com o Google) com o mock e percorre
  Cadastro → ajuste → Equipamento → Consultar Inventário (itens por inventário) → Acessórios (vigas) → Cadastro Acessórios (código da viga).
- `duplo.test.js`: alimentação dupla. Registrar/deletar/foto/ajuste chegam ao `espelho` com a mesma linha do Google;
  Google recusou → nada vai ao Supabase; token vencido → novo login; Supabase fora do ar → app normal e falha no
  rodapé; usuário `consulta` não grava no espelho.
- `google.test.js`: regras do intermediário (modos liberados, grupo, chave, falhas) e o script do Inventário simulado.
- `login.test.js`: login único no navegador (senha errada, sessão vencida, duas abas, Supabase fora do ar, sair).
- `consulta.test.js`: Consultar ítem pelo Supabase (mesmas respostas do script do Google, script `planilhas.mjs`, tela com um pedido só e reserva no Google).
- `grua.test.js`: configurador de gruas (`_shared/grua.mjs`): encaixe, pilha, altura pela soma das alturas úteis (20,85 m),
  "informe" sem dado, telescopagem/gaiola, opções, resumo, lista de peças e estoque.
- `kanban.test.js`: passagens do Kanban de propostas (aprovação só do admin, revisão, fork, perdido, pendência).
- `ficha.test.js`: condições da proposta, regras e tela, com perguntas inventadas (o catálogo verdadeiro fica fora do repositório).
- `proposta.test.js`: proposta em PDF (condição da cláusula, texto por grua ou opção, número, geração do PDF no navegador, emissão), com textos e valores inventados.
- `as.test.js`: AS (perguntas por condição e por grua, prazo, fornecimentos, o que mudou entre emissões), aba AS, PDF, liberação e cancelamento, e a lista da operação no celular, com dados inventados.
- `projetos-tela.test.js` (Playwright; funções romaneio e projetos simuladas): telas de PC em 1366 e 1920 (abaixo de 900 px, só o aviso), menu por grupo, obra nova com pedido à
  Engenharia, sino, revisão/cenário/máquina pelo configurador (por cima e por baixo), projeto de engenharia, confirmação,
  Comercial só leitura, nova revisão copia a anterior.
- `curvas.test.js`: lkdb.script mínimo → curvas de carga só dos modelos da RELAÇÃO, pontos em ordem de raio e o SQL (upsert)
  de `migracao/curvas_carga.mjs`.
- `converter.test.js`: monta um .xlsx (fixture da RELAÇÃO + Movimentacoes/MachineCards/AJUSTE) e confere os CSVs de
  `migracao/converter.mjs` (id = linha, data/hora com fuso, grupos e quantidades por lança, aba desconhecida avisada).
- `envio.test.js`: monta, com dados inventados, RELAÇÃO com preço + Base de Dados Grua + Consolidado e confere os
  CSVs de `migracao/envio.mjs` (uma peça por código, preço por modelo, regras com condições numéricas, pai, forro,
  prancha, código 9 convertido, conflitos no relatório).
- `configurador.test.js`: `supabase/functions/_shared/configurador.mjs` com dados inventados: lista pela lança da
  RELAÇÃO + torre/base/lastro das regras (chumbador × carro inferior), nada duplicado; distribuição na ordem de montagem,
  prancha só para cabine/mecanismo, peça de 12,42 m na carreta 15 m, filha com o pai, forro, limites de comprimento e peso.
- `envio-tela.test.js`: telas 6) Envio de grua e 7) Cadastros (inclusive Gruas e a auditoria) com Auth e função `romaneio` simulados em memória
  (a prévia usa o configurador de verdade): novo envio → prévia → redistribuir → salvar → leitura ok / mover / fora do
  envio com CONFIRMO / não encontrada → ajuste → dados da carreta → confirmar; cadastro de peça; sem papel; consulta;
  leitura sem ID (código 9 + quantidade), pátio obrigatório para confirmar, avisos do livro ao concluir, envio de
  retorno (origem, lista da obra, sem configurador), histórico do livro no Consultar ítem e tela Estoque por local
  (por GT/pool, saldo negativo, aba Por GT). O SQL da função não é testado aqui.
- `livro.test.js`: `supabase/functions/_shared/livro.mjs` (livro de movimentos): saldo = entradas − saídas; conferência
  (saldo na origem, além do saldo pede CONFIRMO, código sem controle passa, só outra GT avisa realocação); consumo
  mesma GT → pool → outra GT → "origem desconhecida" (pátio nunca negativo); peça com ID sai de onde está; remessa,
  retorno, sinistro; estorno espelhado e sem repetir; leituras sem ID juntas; locais, itens do retorno, linha do tempo.
- `dashboard.test.js`: `supabase/functions/_shared/dashboard.mjs` com dados inventados: lança máxima (informada ou a
  maior), quantidade da composição × da lança, ajuste (substituição e inclusão), compatível, peça só de um GT, todos os
  GTs somados, nenhum inventário, avisos de modelo sem lança/composição.
- `dashboard-tipos.test.js`: abas Torres/Base da grua (painel pelo grupo da RELAÇÃO, status pátio/obra/trânsito/reservado/
  sinistro, barras por comprimento × tipo, torre sem tipo).
- `dashboard-tela.test.js`: abas Torres e Base da grua (barras, aviso, pesquisa) e tela Dashboard (modelo inteiro × um GT, inventários marcados, meia pizza, "+ detalhes",
  abas futuras desabilitadas), Cadastros → Composição da máquina (salva só o que mudou), Cadastro Acessórios → Quadro de
  ancoragem (classe → componente → código 9 no Inventário ítem; sem código bloqueia) e Cadastros → Quadros de ancoragem; Acessórios → Quadros de ancoragem (onde cada peça foi lida, individual repetido conta uma vez,
  sem individual agrupado por local, quadros completos/sobra/falta por inventário, sem quantidade bloqueia) e aba Acessórios dos Painéis; consulta não vê.
  O SQL da função não é testado aqui.
- `foto.test.js`: `reduzirFoto`/`uploadFotoParaLinha` no Chromium e no WebKit (Safari): foto 4032x3024 chega com
  1080 no lado menor, foto com rotação EXIF continua em pé, foto pequena vai como está.

## RELAÇÃO completa
Para testar com a planilha inteira, exporte as abas para JSON no mesmo formato, salve em `testes/dados/`
(fora do Git, ver `.gitignore`) e rode com `RELACAO_JSON=testes/dados/relacao.json npm test`.
