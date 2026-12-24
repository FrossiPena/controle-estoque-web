# Controle de Estoque — notas para o Claude

App web estático (`index.html`, `app.js`, `style.css`; Comercial e Engenharia em `projetos.js` e `projetos.css`) publicado pelo GitHub Pages a partir do `main`,
com dois Google Apps Scripts como backend (`apps-script/inventario.gs` e `apps-script/consolidado.gs`).
Migração para o Supabase em andamento (ver seção Supabase e `migracao/README.md`).
Textos, comentários e mensagens de commit em português.

## Como trabalhar com o usuário
- **Regra de negócio nova: combinar antes de implementar** (pedido em 2026-12-22: "mais qualidade, menos insegurança, menos retrabalho"). Escrever a regra final em poucas linhas, com os números reais e o que falta
  decidir, esperar o "aprovo" e só então programar. Decisão tomada vai para este arquivo (conta ou valor de preço, só na pasta privada).
- Antes de gerar planilhas ou outros arquivos (xlsx, exportações, arquivos para colar), perguntar se ele quer.
  Ele costuma ajustar as planilhas do Google manualmente.

## Documentos internos (fora do Git, pasta `docs/`)
**Ler antes de mexer:** `docs/APP.md` (como técnica, preço, condições, proposta, AS e envio se ligam; quem é dono de cada informação; travas; receitas) e `docs/TECNICA.md` (encaixe, bases, torres, alturas,
limites, o que falta). As tabelas do segundo saem do banco. Mudou regra, cadastro técnico ou fluxo: atualizar `docs/APP.md` ou `docs/tecnica.modelo.md`, rodar `node docs/gerar.mjs` e `node docs/conferir.mjs`
(refaz contas e confere se tudo que é citado existe). Ficam fora do Git enquanto o repositório for público (pedido do usuário, 2026-12-24). O detalhe do preço continua só na pasta privada.

## Versão — atualizar a cada modificação (sem o usuário pedir)
Em toda mudança no app, suba a versão (ex.: v5.8.2 → v5.8.3; funcionalidade nova → v5.9.0) e mantenha
os lugares iguais:
1. `app.js`: `const APP_VERSION = "vX.Y.Z";` + linha de histórico no topo do arquivo
2. `projetos.js`: `const PROJETOS_VERSION = "vX.Y.Z";`
3. `index.html`: `<meta name="app-version" content="vX.Y.Z" />` e `?v=X.Y.Z` de `style.css`, `projetos.css`, `app.js` e `projetos.js` (sem isso o aparelho usa arquivos antigos do cache)
4. `style.css` e `projetos.css`: comentário da primeira linha

O rodapé mostra a versão; se `index.html` e `app.js` divergirem, ele avisa para recarregar.

## Apps Scripts
- Mudou um `.gs`: suba `SCRIPT_VERSION` e lembre o usuário de colar o código no projeto certo e publicar
  em **Implantar → Gerenciar implantações → lápis → Versão: Nova versão** (não "Nova implantação",
  que muda a URL). Confira depois com `…/exec?mode=diag`.
- Implantações usadas pelo app: inventário `AKfycbxClcs2…`, consolidado `AKfycbxE5uwm…`.
- `apps-script/backup.gs`: projeto próprio (não é web app, sem implantação). Gatilho diário 3h copia Inventário,
  Consolidado e RELAÇÃO para a pasta "Backup Controle de Estoque" do Drive, lixeira após 30 dias, e-mail em falha.
  Mudou: só colar no projeto de backup (não há "Nova versão" a publicar).
- **Login único (v7.9.0, decisão do usuário em 2026-12-22):** o app entra só pelo Supabase e nunca fala direto com os Apps Scripts. A função
  `google` (`supabase/functions/google`, regras em `_shared/google.mjs`) confere o login, confere o **grupo** nos modos que gravam e repassa por POST com a
  chave mestre e o **nome verdadeiro** (tirado do login, não do que o app diz). A chave fica no segredo `MESTRE_GOOGLE` do Supabase e na propriedade
  `MESTRE` dos dois scripts (mínimo de 32 caracteres; quem cria é o usuário). **Nunca pôr a chave no app, no Git ou no endereço.**
  Usuário novo = conta no Supabase Auth + grupo em Cadastros; nada no Google. Modo novo no script = acrescentar em `DESTINOS` (ler ou gravar), senão é recusado.
  Conferir: `…/functions/v1/google?modo=diag&google=1` (cada script aceita a chave?). Depois de um pedido sem resposta o app manda conferir antes de repetir (`incerto`).
- O jeito antigo (`user`/`pass` na propriedade `USUARIOS`) continua nos scripts só durante a troca: apagar a propriedade fecha esse caminho.
- Usuário `consulta` (login genérico, conta no Supabase sem grupo): só leitura. Os scripts recusam
  (`semPermissao:true`, sem deslogar) `compat_inserir`, `gravar_ajuste` (Consolidado), `log_mov`, `clear_lin` e
  `upload_foto` (Inventário); o app (`ehUsuarioConsulta`) mostra só Consultar ítem, Equipamento e Acessórios, sem "+ Inserir compatível".
  Função nova que grave: incluir o modo em `MODOS_GRAVACAO` do script.
- Planilhas lidas pelo script do Consolidado: aba `MachineCards Consolidado` (própria) e RELAÇÃO DE PRODUTOS
  (`RELACAO_SHEET_ID`: `Gruas lista`, `Validação` e uma aba por modelo de grua).
- Aba de modelo da RELAÇÃO (cabeçalho na linha 2; linha 1 é do configurador, não mexer): B DESCRIÇÃO,
  C–F COMPATÍVEL 1..4, H CÓDIGO LBR, J COMPRIMENTO, K GT (vazio = vale para todas as unidades), L em diante
  comprimentos de lança ("75m", "36,7m"…; célula = quantidade). Linha sem código = título de grupo.
  As colunas são achadas pelo nome do cabeçalho: sem o título "COMPATÍVEL n"/"GT" na linha 2, o app não vê
  compatíveis/GT. F deixou de ser "Fator de uso" (decisão do usuário): as fórmulas antigas de peso total (I3)
  e R$/kg (AG3) que liam F não valem mais.
- Aba `AJUSTE` (planilha do Consolidado, criada pelo script na primeira gravação): registro de peças que
  substituíram um machine card de fábrica. Só se acrescentam linhas (nunca editar a MachineCards); o ajuste mais
  recente de cada ID de fábrica vale. Colunas: DATAHORA | USUARIO | GT | MODELO | POSICAO (CODIGO C) | DESCRICAO |
  CODIGO9 ANTIGO | ID ANTIGO | CODIGO9 NOVO | ID NOVO | ALERTA | OBS. Código 9 conhecido só em outro modelo
  exige "CONFIRMO" e fica marcado em ALERTA.
  Inclusão (peça adicional/opcional comprado) = linha sem CODIGO9/ID ANTIGO e ALERTA começando com "INCLUSÃO";
  ela entra na posição do GT e pode ser substituída depois por outro ajuste.
  Coluna M "CODIGO C NOVO" = desenho da peça nova (substituição de outro desenho → o Código C informado e
  gravado também como compatível da posição na RELAÇÃO; mesmo desenho/inclusão → o da posição).
- Compatíveis inseridos pelo app (Equipamento → "+ Inserir compatível"): o usuário digita código 9 ou Código C;
  o script converte pela MachineCards e grava sempre o Código C padronizado na 1ª coluna COMPATÍVEL vazia (C–F)
  da linha da peça (aba do modelo na RELAÇÃO), com nota de quem/quando. Código só de outro modelo exige CONFIRMO.
  Código que não está na MachineCards não entra pelo botão ("Necessário um novo cadastro de peça"): entra pelo
  Cadastro → ajuste, respondendo que a peça é de outro desenho compatível.

## Supabase (migração, fase 1: alimentação dupla)
- Objetivo: sair do Google; o Postgres vira a fonte única no corte. Agora o Google continua sendo o principal e os
  **Apps Scripts não mudam**: o app grava no Apps Script e, só se deu certo, repete no Supabase (`espelhar(modo, dados)`
  em `app.js`; `ESPELHO_SUPABASE` liga/desliga; desligado da v5.20.1 à v6.8.0, religado para a movimentação usar o inventário;
  o `duplo.test.js` liga ao servir o `app.js`). Falha no Supabase não atrapalha: Debug + rodapé ("Supabase: N falhas"); o espelho usa `netFetch(…, semSinal)`
  para não pintar o sinal do topo (amarelo levaria o usuário a registrar de novo).
- Mesmo número de linha nas duas bases (`id` = linha da Movimentacoes / da AJUSTE). Fotos ficam no Drive (só o link).
- Projeto conectado: `xmrkwychewovxqsvqxxk` (`SUPABASE_URL`/`SUPABASE_CHAVE` publishable no `app.js`).
- Banco: schema `estoque` (não exposto na Data API, RLS sem policies), `supabase/migrations/`. Só a Edge Function
  `supabase/functions/espelho` acessa (conexão direta `SUPABASE_DB_URL`); deploy com Verify JWT desligado.
  Mudou a função: suba `VERSION` e confira `…/functions/v1/espelho?modo=diag`.
- Login: Supabase Auth, e-mail `nome@estoque.realguindastes.com` (`SUPABASE_EMAIL_DOMINIO`). No aparelho (`localStorage.ce_auth`) fica só o nome e o refresh
  token, nunca a senha; token de acesso na memória (`SB`), renovado por `sbRenovar` (código de uso único: `navigator.locks` entre abas). Só recusa do Supabase
  desloga; rede fora do ar, não. **Quem é a pessoa: sempre `usuarioDoEmail` (`_shared/acesso.mjs`), que confere o domínio** (nunca só o que vem antes do @), e o
  cadastro aberto do Supabase ("Allow new users to sign up") fica desligado. `consulta` usa só a função `google` (nem grupos, nem espelho).
- Carga inicial: `migracao/converter.mjs` (.xlsx baixado → CSV para o Table Editor); saída em `migracao/saida/` (fora do Git).
- Envio de grua (nasce no Supabase, sem Google): cadastros em `supabase/migrations/20261112120000_envio_cadastros.sql`
  (papéis `usuario_papeis`: grupos admin/comercial/engenharia/ativo/logistica/consulta, ver "Grupos de acesso"; `pecas` = uma linha por código com peso,
  comprimento, preço e Sapiens, forro, veículo exigido: mesmo Código C = mesma peça em qualquer modelo, diferença é erro
  de cadastro; `config_regras` = Base de Dados Grua). Carga: `migracao/envio.mjs` → tabelas `carga_*` →
  `aplicar_carga_envio()` (só atualiza; não apaga o que foi editado no app) + `inconsistencias.csv`. Ver `migracao/README.md`.
  Configurador (funções puras, Deno e Node): `supabase/functions/_shared/configurador.mjs` — `montarLista` (RELAÇÃO pela
  lança = fixo da grua; regras só para torre/base/lastro, carro inferior OU chumbador; lastro escolhido pelo usuário;
  **contrapeso só pela tabela por lança do usuário** (`config_regras`, `_shared/contrapeso.mjs`; decisão de 2026-12-24, v8.1.1), nunca pela RELAÇÃO; lança sem contrapeso avisa;
  ajustes do GT valem na conferência por QR, não na lista) e `distribuirVeiculos` (ordem de montagem, prancha exclusiva,
  filha com o pai sem ocupar comprimento, forro por baixo, limites de comprimento/peso; nunca trava, avisa).
  Operação: migration `20261112130000_envio_operacao` (envios, romaneios, romaneio_itens, romaneio_leituras — peça única
  por envio —, romaneio_fotos no bucket privado `romaneios`, romaneio_log). Edge Function `supabase/functions/romaneio`
  (importa o `_shared/configurador.mjs`; papéis em `usuario_papeis`: grupos admin/comercial/engenharia/ativo/logistica/consulta, ver "Grupos de acesso";
  usuário sem papel não usa). Mudou a função: suba `VERSION` e confira `…/functions/v1/romaneio?modo=diag`.
  Ajuste feito na conferência vai para a AJUSTE do Google; só chega ao Supabase com o espelho ligado.
  Status do romaneio: planejado → iniciado (1ª leitura) → conferido (Confirmar) → aguardando_nota → concluido (NF);
  sinistrado/excluido com motivo (nada se apaga); reabrir = admin.
  Limbo = romaneio `numero = 0` do envio (criado por `mover_item` com `para:"limbo"`): peças tiradas de uma carreta sem destino;
  não é veículo (não lê, foto, edita nem confirma), fica fora das contagens de veículos e o envio não conclui com peça nele.
  Tela da carreta: seção no fim "Itens não apropriados a carreta alguma" (`renderLimboRomaneio`, "Trazer para esta carreta"),
  com aviso acima das peças que rola até ela. Envio: aberto/concluido/excluido (atualizarEnvio).
  Clientes: obra = cliente com pai_id (pode ter CNPJ próprio, SPE); no novo envio a Obra é a lista do cliente + obras.
- Dashboard (só Supabase; o Google está sendo abandonado): migration `20261207120000_dashboard.sql` —
  `relacao_abas.lanca_max` (lança da máquina completa; vazio = maior lança da aba), `relacao_itens.subdivisao`
  (carro_inferior/cabine_pivo/contra_lanca/lanca/fora, só pelo grupo da RELAÇÃO: `estoque.subdivisao_do_grupo` + gatilho, migration `20261207130000_dashboard_grupo`; nunca pela descrição; "+ detalhes" mostra os grupos da planilha dentro de cada bloco) e `relacao_itens.qtd_maquina`
  (quantidade na máquina completa; null = qtd da lança máxima). Não mexe em `qtd`/`lancas` (o configurador do envio usa).
  Cálculo puro em `supabase/functions/_shared/dashboard.mjs` (mesma regra do Equipamento: machine cards do GT + AJUSTE +
  compatíveis; total = max(IDs, qtd)); modos `dashboard_opcoes`/`dashboard_maquina` (qualquer usuário logado, sem papel)
  e `composicao_listar`/`composicao_salvar` (grupo engenharia; trilha em `auditoria`).
  Lê a `movimentacoes` do Supabase: sem a carga inicial da Movimentacoes o dashboard fica perto de 0%.
- Movimentação v2 (migration `20261209120000_estoque_livro.sql`, função `romaneio` v2.0; a view `pecas_eventos` da v6.8.0
  saiu): livro de movimentos `estoque.livro` (só se acrescentam linhas; correção = `estorno` com `estorno_de`) por código 9,
  qtd, ID opcional (null = sem ID) e vínculo de GT (`gt_de`/`gt_para`; null = pool). Saldo = view `estoque.saldo` por
  local/GT/código/ID. `estoque.locais`: pátios 1–4 (`numero` = "loc" do inventário), obras (criadas ao concluir, uma por
  cliente/obra), sinistro, baixa e "desconhecido" (contrapartida do que saiu sem saldo: antes da carga inicial nenhum
  pátio fica negativo). Regras puras em `supabase/functions/_shared/livro.mjs`: consumo na origem = a própria peça com ID
  → mesma GT → pool → outra GT (realocação, avisada) → desconhecido; peça com ID lida longe de onde consta sai de lá.
  Romaneio tem `patio_id` (saída na remessa, descarga no retorno; obrigatório para confirmar, exceto transferência).
  Concluir/sinistrar lançam (`lancarRomaneio`, trava `pg_advisory_xact_lock`); reabrir/excluir/sinistrar concluído
  estornam (`estornarRomaneio`). Leitura com CONFIRMO por saldo vira `estoque.divergencias` (tela na fase 3).
  `romaneio_leituras`: `id_individual` null + `qtd` (peça sem ID; trava de duplicidade só com ID), `fora_da_origem`.
  Código 9 → Código C: MachineCards (linha da GT do envio, senão a mais comum) → AJUSTE → `estoque.codigos` (carga da
  planilha, fase 2). Inventário não mexe no saldo (fase 3: divergências para aprovar). Fases 2–4 no plano/`migracao/README.md`.
  Envio: `tipo` remessa (Real → obra, configurador) / retorno (obra → Real) / transferência (obra → obra), com
  `origem_cliente_id`/`origem`; retorno e transferência montam a lista com as peças que constam na obra de origem.
  `ler_peca`: sem ID = código 9 + `qtd`; além do saldo da origem pede CONFIRMO só se a origem já foi contada para o
  código (`saldo_inicial`/`ajuste_inventario` lá; antes da carga, aceita); peça com ID em outro envio em andamento é
  recusada. Modos `saldo_locais`, `saldo_local`, `saldo_gt`, `historico_codigo` (qualquer usuário logado).
- Encaixe CAD-Planer nas peças (migration `20261221130000_pecas_cadplaner.sql`, função `romaneio` v2.4): `pecas.cad_pid`
  (número da peça no CAD-Planer; também nomeia o 2D/3D, sem coluna), `snu`/`sno` (text[] de famílias: o que pode ficar embaixo /
  ir em cima; na tela "256HC; 185HC", mantém a caixa de 24HC630r), `heff_m` (altura útil; `comp_m` continua o comprimento do
  transporte). `torre_tipo` fica (diz o que a peça é). Preenchido só nas 32 peças aceitas pelo usuário em 2026-12-21 (página
  "Fase 1: torres no CAD-Planer"); sem ligação: bases 256HC reforçadas C028.073-337/-338 e asas 63LC/85LC C062.071-336/
  C070.071-336 (o usuário duvida que a peça real seja igual). Pendentes: largura do desenho → larg_m/alt_m; comp_m da
  C028.101-337 (12,45 no cadastro, 12,42 é o desenho da C028.047-337). Carga registrada em `cadastro_log` (usuario cadplaner-fase1).
- Desenhos 2D (vista de frente) só das peças com `pecas.cad_pid`: `node migracao/desenhos_2d.mjs <pasta da cópia do cadl5>
  <números>` lê LINE/ARC/TEXT do CAD-Planer e grava `migracao/saida/2d/<cad_pid>.svg` (fora do Git); sobem para o bucket
  **privado** `desenhos`, pasta `2D/` (`npx --yes supabase storage cp -r migracao/saida/2d ss:///desenhos/2D
  --remote=xmrkwychewovxqsvqxxk --content-type image/svg+xml --experimental --yes`). 26 desenhos (62 kB) em 2026-12-21.
  Desenho da Liebherr: bucket privado, uso interno (exceto como imagem na proposta).
- **Desenho da grua e gráfico de carga** (v7.5.0, migration `20261228120000_desenhos_grua.sql`, projetos v1.6): tabela `desenhos_grua` (modelo → PID da
  giratória e de cada lança, com `versao`: com/sem cabine, mecanismo do carrinho). Modo `maquina_desenho` (config ou id): `desenhar` → `_shared/desenho.mjs`
  (`montarDesenho` empilha pela altura útil, com cotas; peça sem SVG = caixa tracejada) e `_shared/grafico_carga.mjs` (`curvasDaLanca`, tabela só com pontos da curva).
  O SVG vem pronto do servidor (bucket privado); a tela o importa por `svgSeguro`. Escolhas da Engenharia em `config`: `desenho_versao`, `desenho_lanca`, `curva` (lk_index),
  `curva_lanca`; comprimento que não bate se escolhe na lista, nunca se deduz. 254 SVG (19 MB) em `migracao/saida/2d`, no bucket em `desenhos/2D/v2/` (o `storage cp` não sobrescreve: os 26 antigos, sem origem, ficaram em `2D/`); `data-ox`/`data-oy` = origem da peça. Sem
  desenho: carro 1000 EC-H sobre trilho (escala desconhecida). Modelo sem lança na RELAÇÃO (1000, 130, 132, 160, 200, 202) usa os comprimentos das curvas.
  O gancho desenhado na lança serve de pista para `gancho_m` (fica de 0,05 m acima a 0,44 m abaixo do cadastrado): na 160 diverge (−1,44 × −2,20) e na 1000 dá −2,46. **A confirmar com o usuário.**
- **Ancoragem no configurador** (v7.5.0, decisão do usuário): ancorada = quadro completo + gaiola, obrigatórios (o app puxa os dois pela família da torre e a quantidade pelo limite);
  reforço do quadro (`quadros[].reforco`, nome começa com "Reforço"), vigas/tirantes e sapatas são opcionais e lembrados (`lembretesAncoragem`). Composição dos quadros em
  `acessorio_componentes` (migration `20261229120000_ancoragem.sql`): 185/256HC = 2 metades + 1 viga (reforço 4), 120HC = 1 + 1 (4), 500HC = 2 metades C053.501-374.111 + 1 (4),
  24HC1000 = 2 (4; fechamento sem código). `C053.501-374.111` é **uma metade**, não o conjunto; reforço é individual. A 500HC tem também quadros mais antigos (C032.001/C032.004-374.111).
- Projeto de engenharia (`pj-dlg-ref`): o botão abre a janela de arquivo; o navegador só informa o nome, então endereço = pasta lembrada (`localStorage.ce_pasta_projeto`) + nome.
  O arquivo não é lido nem enviado.
- Configurador: base que não encaixa (ou que exige torre base, com "Sem torre base") aparece em "Não encaixam" e não pode ser escolhida.
- Curvas de carga (migration `20261221120000_curvas_carga.sql`): `estoque.curvas_carga`, uma linha por modelo (aba da RELAÇÃO)
  + curva (LM1, LM2, telescopagem KE…, 2/4 cabos; `lk_index` 1 = principal, 1001… = telescopagem) + lança, pontos raio × carga
  em `pontos` jsonb. Carga: `node migracao/curvas_carga.mjs` lê o `lkdb.script` do CAD-Planer e gera o SQL (upsert) em
  `migracao/saida/`; rodar com `npx --yes supabase db query --remote=xmrkwychewovxqsvqxxk --yes -f <arquivo>`. 71 EC-B 5
  Convencional usa a curva "71 EC-B 5 FR.tronic" (decisão do usuário). Sem tela ainda (servirá às propostas comerciais).
- **Grupos de acesso (v7.0.0, migration `20261222120000_projetos.sql`, romaneio v2.5)**: `usuario_papeis.papel` = admin,
  comercial, engenharia, ativo (controle de ativo/inventário), logistica (romaneios), consulta. Saíram expedicao/operacional
  (→ logistica) e cadastro (→ por cadastro). Matriz única em `supabase/functions/_shared/acesso.mjs` (`TELAS`, `CADASTROS_GRUPO`):
  o modo `me` (romaneio e projetos) devolve `telas`/`cadastros`; o app (`carregarAcesso`, `nivelTela`, `podeEditarTela`) esconde
  o resto do menu. **Sem grupo, sem resposta do Supabase ou consulta: só Consultar ítem, Equipamento e Acessórios** — cada
  usuário precisa de conta no Supabase Auth e de grupo (Cadastros → Usuários e grupos, só admin) antes de publicar o app.
  As telas que gravam no Google só ficam escondidas (o Apps Script não confere grupo). "+ Inserir compatível" só para quem
  edita o Equipamento (ativo). A logística cadastra obra nova pelo envio ("+ Adicionar obra"); clientes/obras são do comercial.
- **Projetos (Comercial → Engenharia)**, função `supabase/functions/projetos` v1.0 (mesmo bloco de autenticação da romaneio;
  `?modo=diag`). Obra nova salva pelo Comercial com "Pedir dimensionamento à Engenharia" (já marcado) → `pedido_criar` →
  `projetos` (solicitado → em_engenharia → configurado / cancelado; um pedido aberto por obra) + aviso ao grupo engenharia.
  `projeto_revisoes` (rascunho/confirmada; nova = cópia da última; confirmada não se edita) → `projeto_cenarios` →
  `projeto_maquinas` (`config`, `resumo`, `pecas` jsonb, `projeto_ref` = caminho de rede ou link, só texto). `revisao_confirmar`
  exige toda máquina válida (sem projeto só com `confirmar_sem_projeto`) e avisa o grupo comercial. `notificacoes` (por grupo
  ou usuário) + `notificacao_lidas`. Log em `projeto_log`. O servidor calcula a máquina (`calcular` → `_shared/grua.mjs`); o
  "Disponível" vem da romaneio (`estoque_codigos`, mesmo `statusEstoque` do painel Torres; livro vazio = "sem saldo lançado").
  `revisao_nova` (`copiar: false` = em branco; senão copia a última) e `revisao_excluir` (v7.4.0): **só rascunho**; confirmada nunca se apaga. Se a Engenharia a abriu
  por cima de uma confirmada, a proposta volta à Elaboração e o Comercial é avisado; se foi pedida pelo Comercial, o pedido continua aberto.
- **Kanban de propostas** (v7.1.0, migration `20261223120000_kanban_propostas.sql`, projetos v1.2): cartão = linha de `projetos` = uma
  proposta da obra (`proposta_numero`; `origem_id` = fork). Dois quadros sobre o mesmo cartão: `etapa` (Comercial: dados_iniciais →
  aguardando_engenharia → elaboracao → aguardando_aprovacao → envio → followup → preparar_as → emitir_as; revisao; perdido) e `status`
  (Engenharia: solicitado/em_engenharia = Recebido, pendencia, configurado = Devolvido; dados_iniciais = não pedido). Regras puras em
  `_shared/kanban.mjs` (`aplicarAcao`, `acoesDoCartao`): passagem nova se muda só lá (a tela desenha o que o servidor devolve).
  Decisões do usuário (2026-12-21): só o admin aprova; **toda revisão passa pela Engenharia** ("retornar" = R nova no mesmo cartão;
  "fork" = outro cartão em paralelo, R1 copiada, e o atual volta à etapa de antes); Perdido não vai a Emitir AS (só o admin reabre);
  "AS" são só etapas, sem documento nem aviso. `cartao_mover` (id, acao, texto); confirmar a revisão leva à Elaboração; a Engenharia só
  abre revisão por conta própria até a Elaboração. Uma proposta em andamento por obra, fora os forks.
- **CRM no Kanban** (v7.3.0, migration `20261226120000_crm.sql`, projetos v1.4): passagens podem pedir `campos` (`A[].campos`, `lerCampos` em
  `kanban.mjs`; a tela monta com `camposForm`/`lerForm`): "enviada" = próxima ação + data (obrigatórias) e validade (sugere 15 dias, item 11 do
  FORM.246); "preparar" = aceite do cliente; "perder" = motivo da lista (`MOTIVOS_PERDA`) + concorrente; "retornar"/"fork" = "só preço ou texto"
  (`so_comercial`) → a Engenharia ganha "Sem mudança técnica: devolver" (`confirmarSemMudanca` compara as máquinas com a revisão `copiada_de`).
  Tabelas `cliente_contatos`, `projeto_atividades`, `empreendimentos` (coluna em `clientes`: mesma obra, clientes diferentes), `projeto_etapas`
  (tempo por etapa, gatilho `registrar_etapa`), `crm_config` (`aviso_validade_dias`). Modos `crm_salvar`, `atividade_salvar`, `contato_salvar`,
  `crm_indicadores`, `crm_config_salvar`. **Dados comerciais só para Comercial e admin** (`limparProjeto`): coluna nova de CRM entra em `CAMPOS_CRM`.
  Avisos de data (`avisosDeData`) saem quando alguém lê o sino ou os quadros: não há agendador. Datas puras: `fmtDia` (não `new Date`).
  Decisão do usuário (2026-12-21): **nada de checklist técnico nem conferência de cargas críticas no Comercial** (é da Engenharia).
- **Anotações de projeto** (v7.2.0, migration `20261224120000_projeto_anotacoes.sql`, projetos v1.3): `nota_interna` (**nunca** pode sair em
  proposta, PDF ou qualquer coisa que vá ao cliente) e `nota_cliente`, em `projeto_cenarios` e `projeto_maquinas`; modo `anotacao_salvar`
  (comercial e engenharia, também em revisão confirmada; copiadas na nova revisão e no fork). Tela: `blocoNotas`/`salvarNotas`.
  Pendências da máquina por extenso em `resumo.pendencias_lista`; `revisao_confirmar` recalcula as pendentes antes de recusar.
- **Carros inferiores** (migration `20261224130000_carros_inferiores.sql`, romaneio v2.6): nome mostrado = `bases.rotulo` com a bitola, como o
  usuário fala (120HC 4,6 × 4,6 m; 185HC e 256HC 6 × 6 m; 500HC, 630 EC-H e 24HC1250 10 × 10 m); a chave continua a da Base de Dados Grua
  ("CARRO INFERIOR 550" = 500HC; "CARRO INFERIOR" da 1000 EC-H = 24HC1250). Na 280 EC-H 12 "CARRO INFERIOR" era o 256HC com outro nome na
  aba Altura: unido (migration `20261224140000`) e trocado nas cargas por `SINONIMOS_BASE` em `migracao/envio.mjs`. `base_tipos.torre_base`: `dispensada` no 500HC (usa-se sem
  torre base), `obrigatoria` no 630 EC-H (é o UCr-1000 reforçado), vazio = escolha explícita em `config.sem_torre_base`. Todos têm versão
  estacionária e sobre trilho.
- **Configurador de gruas** (`supabase/functions/_shared/grua.mjs`, funções puras): pilha de baixo para cima = base
  (`estoque.base_tipos`, chave modelo + nome da base da `config_regras` + `variante`: tipo, apoio, movel, heff_m, sno, cad_pid) → torre base →
  torres/adaptadores → asa (telescopagem) → grua (`relacao_abas.torres_aceitas`). Encaixe = snu de cima ∩ sno de baixo; gaiola
  (`torre_subclasse` 'gaiola', só sno) precisa abraçar o `torre_tipo` de alguma torre. Altura até o topo da torre = Σ heff_m ×
  qtd; falta dado → "informe …" e a máquina não é válida (não confirma). Lista = parte fixa da RELAÇÃO na lança (sem os grupos
  de torre/adaptador/chumbador/carro inferior/gaiola/ancoragem/telescopagem e sem peça de GT) + pilha + base/lastro da
  `config_regras` + gaiola + quadros (componentes × qtd; sem Código C ou qtd → "informe") + opcionais. Altura do gancho = topo da torre + `relacao_abas.gancho_m`
  (migration `20261224150000_altura_gancho.sql`; deduzido da aba Altura da Base de Dados Grua, ±0,1 m; vazio = mostra só o topo).
  Dados de encaixe de gruas, bases, adaptadores e gaiolas: decididos na página "Fase 2" (artefato `9c0f6120-…`, coleção `decisoes`)
  e carregados em 2026-12-21 (migration `20261222130000_fase2_encaixe.sql`, log `cadplaner-fase2`). Base com mais de uma versão
  (`variante` = estacionária / sobre trilho: todos os carros inferiores): o configurador pergunta (`config.base_variante`,
  `escolherVariante`, projetos v1.1). Sem dado, mostram "informe": CHUMBADOR REINF 256HC (**a discutir com o usuário**, não usar
  analogia), CHUMBADOR genérico da 280 EC-H 12 e adaptador
  C062.072-335.111. Limites: a lista de peças da base não muda com a versão; na 85 EC-B a lista
  sai sem as peças da base (a `config_regras` separa GT-17 e GT-25, a RELAÇÃO tem uma aba só).
- **Consultar ítem pelo Supabase** (v7.10.0, regra aprovada em 2026-12-23; migration `20261231120000_consulta_item.sql`, romaneio v2.9): modo `consulta_item`
  (qualquer usuário logado, inclusive `consulta`, sem o histórico) num pedido só; regras puras em `_shared/consulta.mjs`, iguais às do script do Google. Registro e fotos
  continuam no Google. **Descrição em português = aba do modelo onde a peça está** (GT exato → modelos da peça → primeira aba, `relacao_abas.ordem`). A tela mostra a data
  da cópia (`planilha_cargas`); se o Supabase falhar, lê do Google (`consultarNoGoogle`) e avisa.
- **Atualizar a cópia das planilhas (sob demanda):** o usuário baixa Consolidado e RELAÇÃO em .xlsx → `node migracao/planilhas.mjs <Consolidado> <RELAÇÃO> --data AAAA-MM-DD`
  mostra o que mudou e prepara `migracao/saida/planilhas/carga.sql` (não grava) → conferir com o usuário → rodar o SQL. Preserva o que foi corrigido no banco: grupo da peça
  (25 diferem da planilha), quantidade na máquina e lança máxima. Prova com todos os códigos: `consulta.mjs`, na pasta privada de testes.
- Falhas: `estoque.espelho_log`. Próximas fases (consultas lendo do Supabase; corte) em `migracao/README.md` e no plano.

## Precificação (v7.6.0): SIGILO
**Este repositório é público. Planilha de preço, valores, coeficientes, fórmulas e nomes de linhas de custo NUNCA entram aqui** (código,
migration, teste, comentário, este arquivo, mensagem de commit) **nem na memória**. Decisão do usuário (2026-12-22); vale para o preço de venda.
O preço padrão/nota das peças no cadastro continua como está.
- **Onde fica:** SQL (schema `preco`, método, API, carga), planilha original, provas e pacotes em `C:\Users\ferna\Documents\Precificacao` (fora do Git; ler o
  `LEIA-ME.md` de lá antes de mexer). O SQL é aplicado com `supabase db query -f` a partir dessa pasta, nunca como migration do repositório.
- **Trava do commit:** `.git/hooks/pre-commit` (local, não versionado) roda `verificar_commit.py` da pasta privada: recusa planilha, SQL do schema e termos/valores da
  lista de lá. Clone novo ou outra máquina: recriar o hook antes do primeiro commit. Não usar `--no-verify`.
- **Função `precos`** (`supabase/functions/precos`): só confere o login, chama a porta única do banco e devolve; erro do banco vira texto genérico. Campos do formulário, linhas,
  títulos e ajuda da tela vêm prontos do banco: linha nova de custo se cria lá, não no `app.js`.
- **Quem vê:** login pessoal do Comercial (ou admin) com a permissão dada em Projetos → TPU → Permissões. Login genérico é recusado no banco. Só o administrador de preços vê e
  edita a TPU. Engenharia e Logística não veem. Na tela, preço vive só na memória (`PR`, limpo no `sair`): nada em `localStorage` nem no Debug.
- **Versões da TPU são imutáveis** (valores **e** método): publicada, o banco recusa alterar ou apagar; mudança = versão nova; conta nova = método novo ao lado do antigo. Cada preço
  salvo guarda entrada, resultado, versão e método: "Refazer com a versão original" tem de dar idêntico, "Atualizar" cria outro. Publicou → baixar o pacote de recuperação para a pasta privada.
- **Trava da proposta** (`travaDoPreco`, função projetos): preço com TPU em rascunho, com dado pendente ou de máquina que mudou não vai para a aprovação. Máquina sem preço não trava.
- Tela: `abrirPreco`/`renderPreco`/`calcularPr` (botão "Preço" no cartão da máquina), `prNoProjeto` (resumo), `abrirTpu`/`tabelaTpu` (TPU). Teste `precos-tela.test.js` só com números inventados;
  a prova contra o Excel fica na pasta privada.
- **Conta aberta** (v7.7.0; só o administrador de preços): `abrirMapa` → modo `mapa` → `mapaVisual` (caixas que abrem, ligadas pelo sinal) e `contaDetalhada` (itemizada). A árvore vem do banco e **é** a própria
  conta: cada caixa sai das filhas, e o preço é a raiz. Aqui não há conta, só desenho. `editarNo` muda o índice no rascunho da TPU pela própria caixa e mostra o efeito em cada preço. Ponto discutível da
  conta = chave na TPU ("Regras") com aviso na caixa, nunca correção silenciosa. Lista e fontes legais em `CRITICA.md`, na pasta privada.

## Rumo a um ERP: ficha única e base (plano aprovado pelo usuário em 2026-12-23)
- **Fronteira:** fiscal e financeiro ficam no Sapiens; o app guarda os códigos de lá e vai até a medição mensal. Cadeia: pedido → revisão técnica → proposta emitida → AS/contrato →
  envio → romaneio → (medição), cada documento apontando para o anterior.
- **Regras da base:** um cadastro por coisa (modelo, grua/GT, peça, cliente, usuário), ligação por chave e não por texto, numeração por tipo e ano, uma trilha de auditoria. Não
  renomear tabela por estética nem criar tabela "para o futuro".
- **Ficha única:** cada informação tem um dono e aparece em Técnica (T), TPU (U), Proposta (P) e AS (A) por **conectores**: igual (1:1), mostra se, inverso; vários na mesma linha = E
  (ou OU). Índice de linha nunca muda nem é reaproveitado. Linha de destino não se edita. O que toca a TPU e o texto das cláusulas ficam fora do Git.
- **Preço em duas partes (decisão do usuário, 2026-12-23):** preço **da máquina** (o que depende da grua) e preço **do contrato** (o que depende da obra e da equipe, digitado uma vez
  só). A proposta em PDF e a AS são **espelho**: ninguém digita nelas. Pergunta do escopo que mexe no preço fica na tela Preço, na parte a que pertence; as outras, na aba "Condições". A
  jornada é por grua: a grua N+1 puxa a da grua N, com opção de mudar. Nomes das jornadas como no FORM.246 (ADM, XY, 24 horas). Detalhe da conta: só na pasta privada.
- **Contrato** poderá ter cláusulas por máquina (o usuário vai mandar um modelo).
- **Etapa 0 decidida (2026-12-23, 152 de 152):** respostas em `Documents\Precificacao\ficha\decisoes_2026-12-23.json` (ler com `ler.mjs`, mesma pasta). O que muda regra do app:
  - **Qual GT vai para a obra:** a Engenharia define, com o motivo, ou delega à operação (fica em aberto e é definida na AS). **Número de carretas:** sugerido pelo romaneio automático a
    partir da configuração.
  - Limitador de área e normas do fabricante: não aparece para 71k, 81k, 120k, 71, 85, 110 e 130 EC-B. Perguntas de trilho só com grua móvel; mudar a grua de lugar só para 71k e 81k.
  - Diária de carreta parada só se o transporte for da Real. Transporte, sinaleiro e rádios da operação: padrão cliente.
  - Inscrição estadual/municipal e destinatário da nota de remessa ficam no cadastro do cliente. Visita técnica: lida das atividades do CRM. Aceite: guardar o caminho de rede do documento.
  - Barras de ancoragem: perguntar sempre quem fornece (por enquanto, sem regra de comprimento). Antecedência de mobilização e montagem: 30 dias pré-marcado, 60 ou "Outro" digitado.
  - Item que o cliente fornece (cabo elétrico, seguro…) sai do preço. A conta do comprimento do cabo está na pasta privada.
  - Altura mínima do guindaste de montagem: anexo gerado do desenho da grua. Futuro: qual cabo elétrico está instalado em cada GT (acessório da máquina).
- **Impostos na proposta:** escolha na ficha, "inclusos" ou "pelo cliente". Efeito no preço: definido em cada conector.
- **Comercial e Engenharia são só para PC** (cabe em 1366, aproveita Full HD), sem versão de celular; inventário, romaneio e consulta continuam para celular.
- **MachineCards e RELAÇÃO passam a ser editadas só no app** na etapa do alicerce. Mobilização bloqueada (pagamento antecipado, contrato não assinado) impede confirmar carreta; o admin
  libera com motivo.
- **Alicerce (v7.11.0, migration `20270101120000_alicerce.sql`):** `modelos` = cadastro único de modelo (apelidos, `modelo_pai` das duas variações da 85 EC-B; `na_relacao` false = fora do
  Novo envio) com FK das tabelas de modelo; `gruas` = a frota (GT, série, ano, situação, empresa, Sapiens), dona de GT → modelo (`validacao` e `gruas_lista` são legado); `usuarios`
  (pessoa/generico/rotina), `empresas`, `listas`, `numeracao` + `proximo_numero(tipo, ano)`, `envios.projeto_id`. MachineCards ainda sem FK de GT (tem "#N/A").
- **Automontáveis (71 k, 81 k, 120 k; migration `20270102120000_automontaveis.sql`):** no configurador por `modelos.automontavel`/`lancas` (não têm aba na RELAÇÃO): só modelo, lança e altura
  do gancho do catálogo, informada pela Engenharia (`montarAutomontavel` em `_shared/grua.mjs`; `config.gancho_digitado`). Base própria, estacionária. Sem lista de peças, desenho nem curva de
  carga: a tabela da 71 k na planilha R26 tem valores fora de ordem (lanças de 42 e 31 m), conferir com o catálogo antes de carregar.
- **Trilha única `auditoria`** (gatilho `auditar`, só se acrescenta): **toda função que grava informa quem é** com `set_config('app.usuario', …, true)` na transação; carga em massa usa
  `app.carga = 'sim'` e grava uma linha de resumo. Não gravar mais em `cadastro_log` (histórico; `auditoria_geral` junta tudo). Tela: Cadastros → "Quem mudou o quê" (admin).
- Tabela nova: `comment on table` no formato "Módulo: para que serve", RLS ligada, gatilho `auditar` se for cadastro ou documento, índice em toda FK; depois rodar
  `node migracao/dicionario.mjs` (gera `migracao/DICIONARIO.md`). Prova com a função verdadeira: `alicerce.mjs`, na pasta privada de testes.
- **Preço em duas partes (v7.13.0):** modos `cenario`, `cenario_simular` e `cenario_salvar` da função `precos` (todas as gruas do cenário, salva tudo ou nada). Campos têm `nivel` (contrato/maquina), `tipo` `quem`
  (Real ou Cliente; do cliente = fora do preço), `se`, `de` e `heranca`; tudo vem do banco, a tela só desenha (`renderPreco`, `quemPr`, `porGrua`, `renderEspelho`, conta refeita sozinha por `simularPr`). Conta nova = método
  novo numa versão nova da TPU, em rascunho até o usuário publicar; preço anterior continua refazendo idêntico pela versão dele. Verba digitada diz como entra (preço final, somar impostos,
  somar BDI e impostos); chumbador e guindaste têm também faturamento direto: linha própria, fora do total e sem taxa (decisão do usuário, 2026-12-23; v7.13.1). "Impostos pelo cliente": a proposta mostra só o valor sem
  impostos, com a fórmula no texto (`nota` no espelho); trava até a contabilidade confirmar a conta. `dicas` = referência ao lado de um campo, calculada no banco.
- **POSSÍVEL DIVERGÊNCIA, lembrar o usuário (pedido dele, 2026-12-23):** o preço da operação e da hora extra na TPU com contrato **não bate, de propósito**, com a planilha original nem com preços da versão 1. Antes de procurar
  defeito, abrir `Documents\Precificacao\LEIA-ME.md`, seção "QUANDO AS CONTAS NÃO BATEREM" (motivo, números e como provar). A tela Preço mostra o aviso no alto do bloco (`alertas`, texto do banco) e ao abrir preço antigo (`obs`).
- **Condições da proposta (v7.13.0, migration `20270105120000_condicoes.sql`, projetos v2.1):** perguntas do escopo que não mexem no preço. `ficha_linhas` = catálogo (carregado por SQL da pasta privada, `condicoes.py`; o id
  nunca muda) e `projeto_ficha` = respostas por revisão (copiadas na revisão nova, mesmo em branco, e no fork). Regras puras em `_shared/ficha.mjs`: padrão conta como respondido; pergunta condicional (`movel`, `ancorada`,
  `servico`) some quando não vale. Só Comercial e admin veem. Falta resposta = não vai para a aprovação; ao ir, o padrão aceito vira resposta gravada. Muda só até a Elaboração. Quem aprova vê o que fugiu do padrão.
- **Proposta em PDF (v8.0.0, modelo e regras aprovados pelo usuário em 2026-12-23; migration `20270106120000_proposta.sql`, projetos v3.0):** aba "Proposta", espelho das outras (ninguém digita nela).
  1. **Rascunho** a qualquer momento, com marca d'água e sem número; o que falta aparece no PDF e na lista ao lado, com o caminho para resolver. 2. **Oficial** só depois da aprovação do admin, sem nada faltando: ganha
  número, fica em `propostas_emitidas` (documento + PDF no bucket privado `propostas`, com sha256) e o banco recusa mudar ou apagar. 3. Número `GT` + sequência de 4 dígitos + ano + revisão; o número nasce na primeira emissão, a revisão nova
  o mantém e sobe o final; o admin acerta o último número usado no ano. 4. Mais de um cenário sai como "Opção", o Comercial marca quais (`projeto_cenarios.na_proposta`). 5. REIDI é pergunta das Condições.
  - **O texto das cláusulas e a conta das linhas de preço não ficam aqui:** vêm do banco (`proposta_clausulas`, `proposta_textos`, `preco.proposta`), carregados pela pasta privada (`proposta/clausulas.mjs` → `carga.mjs`). Cláusula nova ou
    frase diferente se muda lá. Aqui só a regra: `_shared/proposta.mjs` (condição, texto por grua ou opção, extenso, número) e a diagramação genérica em `proposta-pdf.js` (pdfmake e fonte Carlito em `vendor/`, carregados sob demanda).
  - O servidor resolve o documento inteiro (`montarProposta`) e o navegador só desenha. PDF que não chegou ao bucket: baixar de novo gera do documento guardado, idêntico.
  - Energia por modelo em `energia_grua` (estacionária e sobre trilho, com a fonte; gerador = o dobro, recomendação das fichas da Liebherr). Sem dado, a emissão pede o kVA; nunca analogia.
- **AS, autorização de serviço (v8.1.0, modelo e regras aprovados pelo usuário em 2026-12-24; migration `20270107120000_as.sql`, projetos v4.0, romaneio v3.2):** passagem do Comercial para a operação, **só interna e sem preço nenhum**.
  1. Nasce no aceite ("Cliente aceitou" pede a proposta oficial emitida, a opção aceita quando há mais de uma e o endereço do documento). 2. Aba "AS": 46 perguntas (o que não existe em outra tela), salvas na hora; o resto é
  espelho. 3. Emite só com tudo preenchido; guardada em `as_emitidas` (documento + PDF no bucket privado `autorizacoes`), não muda; avisa Logística, Engenharia e Controle de ativo, que leem em "Autorizações (AS)". 4. **Bloqueio:** sem
  contrato assinado, ou com pagamento antecipado em aberto, planeja o envio mas não confirma carreta (`estoque.as_bloqueio`, conferida em `confirmar`); sai na hora em que o Comercial registra a data, ou com motivo do admin. 5. Mudança
  depois de emitida = revisão com o antes e o depois (`diferencas`); escopo muda pela proposta ("Pedir revisão" também em Emitir AS). 6. GT que a Engenharia deixou para a operação sai "a definir" e vem do envio. 7. Envio de remessa puxa a
  AS (`envios.projeto_id` + `as_grua`); envio sem AS continua possível, com aviso. 8. Nota de remessa em nome da empresa só em MG ou ES.
  - **Número digitado** (usuário: "acho que segue o número do contrato, ainda não sei"): sem numeração automática até ele definir; repetido é recusado. **"Regularização"** ficou fora da lista de situações: ninguém soube dizer o que é.
  - Regras puras em `_shared/as.mjs`; perguntas, fornecimentos e textos no banco (`as_campos`, `as_fornecimentos`, `as_textos`), carregados pela pasta privada (`as/carga.mjs` → `15_as.sql`). A proposta emitida guarda os ids das máquinas em
    cada quadro (`gruas[].ids`): a AS lê dali ficha, desenho e carga do que o cliente aceitou, e do preço salvo até a emissão (`preco.as_respostas`, sem valores).
- **Metros de trilho** (`config.trilho_m`) são da Engenharia, obrigatórios com base sobre trilho (`faltaTrilho`); o preço, a proposta e a AS leem dali. Máquina sem preço continua não travando a aprovação.
- Etapas: 0 organizar os blocos (página "Ficha única da proposta", artefato `a9413ffe-…`, coleções `decisoes` e `novas`); 1 alicerce (v7.11.0); 2 área de trabalho PC (v7.12.0); 3 preço em duas partes e condições (v7.13.0); 4 mapa dos conectores; 5 proposta em PDF (v8.0.0, feita); 6 AS (v8.1.0, feita).

## ISS por município (v7.8.0, migration `20261230120000_iss_municipios.sql`): regra aprovada pelo usuário em 2026-12-22
- **Com operador é serviço: nota única (máquina + pessoa), ISS sobre tudo, inclusive a locação. RENTAL é sem serviço: sem ISS.** O ISS é do município da obra (LC 218/2025).
- **O CNO decide o código** (contabilidade): obra com CNO = 07.02; sem CNO = 11.04 na maioria, 14.14 quando o cliente pede. A resposta (sim / não / não sei) fica **na obra**, não em cada preço.
  1. Sim: 07.02 (o final .01 ou .02 só difere em 12 cidades: mostrar as duas).
  2. Não: 11.04; se o 14.14 for diferente, aparece como opção.
  3. Não sei (ou não respondido): tudo igual = usa sem perguntar; diferente = **a maior**, com o aviso de que é por segurança e "ISS a confirmar" na aprovação (não trava).
  4. Cidade fora da tabela: o Comercial digita uma vez, com a fonte, e fica para as próximas propostas.
- **Edição pelo Comercial** só com login pessoal (o mesmo da permissão de preços); o valor oficial nunca é apagado: ficam os dois, com quem, quando e por quê. Carga nova não apaga edição; se o oficial mudou depois da edição, avisa.
- **Data-base = duas datas** (a da tabela do governo e a da nossa carga), sempre à vista e gravadas em cada preço salvo. Preço salvo não muda.
- **Atualização não é feita pelo usuário** (arriscado): ele só tem o link da página oficial. A carga é por script, que mostra antes quais cidades mudaram.
- Fonte: "Alíquotas de ISSQN" (gov.br/nfse → Biblioteca), zip com um .txt (`;`, 1,9 milhão de linhas) e um CSV por estado. `python -I migracao/iss_filtrar.py <zip>` filtra 07.02, 11.04 e 14.14 para
  `migracao/saida/iss/iss_filtrado_AAAA-MM-DD.csv` (fora do Git). A de 03/09/2026 tem 5.341 municípios: **faltam 11 capitais** (SP, RJ, BH, Brasília, Fortaleza, Manaus, Recife, Belém, Maceió, Campo Grande, Teresina),
  Barueri, Campinas, Guarulhos, Santos e outras grandes. O 14.14.04, citado pela contabilidade, não existe nela: usar o 14.14.02.
- **No código:** regra em `estoque.iss_da_obra` (CNO em `clientes.cno`); três grupos por cidade em `iss_grupos` (07.02 = .02.02 e .02.01; 11.04 = .04.02; 14.14 = .14.02); `iss_municipios.oficial` + `iss_edicoes`
  (só se acrescenta; `aliquota` vazia = voltou à do governo); `iss_cargas` = data-base. Tela: caixa "ISS da obra" no preço (`desenhaIss`) e "ISS por município" (`abrirIss`), pela função `precos` (modos `iss_*`, `obra_cno`).
- **Carga nova:** `iss_filtrar.py <zip>` → exportar o banco → `iss_carga.py <filtrado> --atual <export>` (mostra novas, mudanças e sumidas; não grava) → conferir com o usuário → rodar o SQL gerado.
- Pendente com a contabilidade: 07.02.01 ou .02; se a montagem usa o mesmo código da locação com operador (até lá, dois campos com a mesma alíquota); retenção do ISS no 07.02; alíquotas das cidades que faltam.

## Códigos Liebherr (Código C, código 9) e CAD-Planer
Conferido em 2026-12-21 na `estoque.machinecards` (44 desenhos com código 9 no .000 e no .111) e no cadastro `pecas`.
- **Código C** `CXXX.YYY-ZZZ.SSS`: a raiz `CXXX.YYY-ZZZ` é o desenho; o final diz o nível (regra do usuário, confirmada nos dados):
  `.000` = desenho de conjunto (ex.: torre base 256HC 12,42 m completa) · `.100` = nível intermediário, só observado (muitas vezes
  jogo/subconjunto: Traglastschilder, Turmaussteifung; mas também Hydraulikaggregat, Hilfskran) · `.111` = peça principal (a torre em si; o cadastro `pecas` usa quase sempre esta) · `.211`/`.311`/`.411` =
  2ª/3ª/4ª peça principal do mesmo conjunto (ex.: carro inferior: Tragholm 2/3/4) · `.112`, `.121`, `.131`… = subpeças (escada,
  guarda-corpo, Zugstange, Konsole). Na MachineCards o Código C às vezes vem com 3 dígitos a mais no fim (" 000", "-004"): é
  revisão/índice, não muda a peça. Para ligar duas fontes, comparar pela **raiz**, não pelo código inteiro.
- **Código 9**: os números de um mesmo desenho costumam ser **sequenciais na ordem dos níveis** — 9 dígitos sobem de 100 em 100
  (o final "01" fica: 954440**5**01 = .000, 954440**6**01 = .111; com um `.100` no meio, o .111 fica +200); 8 dígitos ficam a 1 ou 2 de distância,
  para cima ou para baixo (90001450 → 90001452; 90032906 → 90032905). **É tendência, não regra**: 35 dos 44 desenhos seguem isso (20 com +100, 4 com +200, 11 de 8 dígitos), 9 têm números sem relação. Serve de pista para
  procurar; **nunca converter um código no outro por conta** — sempre achar o par na MachineCards/cadastro.
- **CAD-Planer 3D** (programa da Liebherr instalado no PC; skill `liebherr-cadplaner-data` em
  `%LOCALAPPDATA%\hermes\skills\research\`): peça = `PID` interno (não é código 9 nem C). A tabela `AC2PART` liga o **código 9
  da Liebherr** ao PID (em torres e bases, em geral o do `.000`; chumbadores aparecem pelo `.111`); `#` junta peças de um conjunto (base = carro inferior `#` pés fixos). Encaixe
  = `SNU` (o que vai embaixo) / `SNO` (o que vai em cima), nomes de família (`256HC`, `185HC`…); uma linha por par aceito, e em
  todas as peças os pares são a combinação completa das duas listas (conferido): dá para guardar como duas listas por peça.
  `TYP` confirmado pela MachineCards: 1 chumbador (Fundamentanker; o nome da linha é o da grua), 2 base sobre pés fixos/cruz
  de fundação, 3 base estacionária (carro inferior `#` pés fixos), 4 base sobre trilho, 5 tramo de base (Grundturmstück), 6 tramo,
  7 peça de transição (tramo com asa de telescopagem que recebe a parte giratória = "Drehbarer Teil … zu Turm"; adaptador entre
  famílias = "Turm A zu Turm B"/Übergangsstück; cruz de fundação LC), 8 parte giratória, 9 lança (o código 9 da lança é a linha "AUSLADUNG xx m" da MachineCards, não uma peça física), 12 guia de
  telescopagem. Altura: cada peça fica na soma das `HEFF` (altura útil) das de baixo, não do comprimento nominal (base 256HC
  6,0 m: HEFF 4,30 m). O "Hakenhöhe" do programa (`CADPlanerSession.updateProjectList`, gravado em `projects.script`) é só a soma das
  HEFF de tudo menos a lança (torre + giratória), igual para EC-H e EC-B: **não é a altura real do gancho** (280 EC-H 12, estacionária com
  9 torres: 54,7 no programa, 56,0 confirmado pelo usuário; 85 EC-B: 1,5 m a mais que a planilha). Não há a cota do gancho no banco
  (`DELTAHH` = 0 em todas as peças): `relacao_abas.gancho_m` só com altura de catálogo ou da planilha. Sem dado estrutural (`STATIKREF` vazio): encaixar não quer dizer configuração aprovada.

## Seleção técnica de máquina (premissas do usuário, 2026-12-22)
**Implementado na v7.4.0** (migration `20261227120000_limite_torres.sql`, projetos v1.5). O encaixe é do SNU/SNO (não usar a lógica
"pé, perna, tronco, cabeça" da planilha) e a altura é a soma da pilha + `gancho_m`. O que a tabela `estoque.limite_torres` acrescenta é o
máximo de torres: **modelo E base E torre base** (versão da base opcional; null = todas) → `max_torres`, em **equivalentes** ao `multiplo_m`
(10 × 2,5 m 120HC = 5 × 5,0 m). `torres_base` = Códigos C equivalentes (vazio = sem torre base); `torres_base_2` = a segunda, empilhada em cima (`config.torre_base_2`; ex.: 140HC-S + 140HC); a base reforçada não entra sem dado próprio.
Regras puras em `_shared/grua.mjs`: `acharLimite`, `conferirLimite` (ok/excede/abaixo/sem_maximo/sem_tabela/transicao/incompleta),
`montarComLimite` (excede → a configuração volta ancorada e telescopada), `avisosLimite`. **A asa não conta** no máximo (só torres normais; decisão
do usuário). Sem limite cadastrado só avisa e a Engenharia marca à mão. Tela: `aplicarLimitePj` marca e trava "Ancorada" e "telescopável" e,
ao voltar ao limite, desmarca só o que o app marcou (`config.auto`). `relacao_abas.torre_preferida` (1ª na lista) e `asa_padrao` (130, 160).
**Sem torre asa** (`relacao_abas.asa_dispensada`, usuário): 132, 200, 280, 550 e 630 EC-H, em que a gaiola acopla na saia da mesa de giro: telescopam só com a gaiola. A 1000 EC-H
tem torre asa (C075.092-335.251, CAD-Planer 70380000, útil 5,70 m); conjunto C075.092-335.000, cód. 90043427): vai logo abaixo do suporte da coroa
giratória, com o dispositivo de montagem C075.092-328.000. Gaiola C075.091-321.000 (equipamento 934451601, só torres 24HC1000).
**Equipamento de telescopagem** = `acessorio_conjuntos` tipo `equipamento_telescopagem` (v7.5.1, migration `20261229140000`): escolher a gaiola puxa as outras peças do conjunto (componente
"Opcional: …" não entra). Outra grua: basta cadastrar o conjunto com a gaiola entre os componentes. Asas 63LC/85LC: CAD-Planer 70140000 (3,915 m); o catálogo aceita as duas famílias,
mas o usuário duvida do encaixe: cada uma só com a própria família. **Quadros e reforços não usam SNU/SNO**: a regra é a composição por família (`motivoOpcional` na busca).
Cada grua tem uma **configuração padrão de catálogo**, com:
1. **Asa na configuração padrão?** Em algumas gruas ela vai mesmo sem telescopar (130 EC-B…). É padrão, **não trava**: dá para tirar, por
   exemplo com elemento de transição (sem asa só avisa; telescopada sem transição pede a asa). O catálogo já soma a asa na altura com zero
   torres; na planilha o usuário a tirou de propósito para somar à parte, como faz o app (160: 14,3 no catálogo = 11,8 + asa 2,5).
2. **Torre preferencial**: a que a grua usa de fato, mesmo que outra encaixe (ex.: 200 EC-H 10 e 202 EC-B 10 usam 185HC, embora a 256HC encaixe).
   Encaixar (SNU/SNO) não quer dizer ser a padrão.
3. **Altura = constante + nº de torres × comprimento da torre.** Constante = altura do gancho com **zero torres** na tabela do catálogo,
   por grua + tipo de base (carro móvel, carro estacionário, chumbador) + torre base. Se a tabela não começa em zero (há gruas com
   mínimo de 1 torre), descontar da primeira altura as torres dela. Cuidado com o múltiplo da tabela (na 120HC, 2,5 m ou 5,0 m).
4. **Mínimo e máximo de torres** por grua + tipo de base + torre base: é a base que manda na altura máxima.
5. **Passou do máximo → a grua é automaticamente ancorada e telescopada.** Abaixo do máximo a telescopagem é opcional (às vezes
   facilita a montagem): nunca deduzir "não telescopada" pela altura.
6. **Com elemento de transição, o mínimo/máximo da tabela não vale**: não classificar sozinho.
Os limites vêm da tabela de catálogo que o usuário manda; grua sem tabela = "informe", nunca analogia. A Base de Dados Grua não
serve de máximo (na 110 EC-B vai a 16 torres no carro, uma acima do catálogo).

**110 EC-B 6 com torre 120HC** (catálogo, imagem enviada em 2026-12-22; torres contadas em elementos de 2,5 m; mínimo 0 em todas):

| Base | Torre base | Constante (0 torres) | Máx. de torres | Altura máx. |
|---|---|---|---|---|
| Carro 120HC móvel (4,5 m) | 6,85 m | 10,5 | 15 | 48,0 |
| Carro 120HC móvel (4,5 m) | 10,0 m | 13,6 | 15 | 51,1 |
| Carro 120HC estacionário (4,0 m) | 6,85 m | 10,0 | 15 | 47,5 |
| Carro 120HC estacionário (4,0 m) | 10,0 m | 13,1 | 15 | 50,6 |
| Chumbador (0,22 m) | 6,85 m | 6,2 | 16 | 46,2 |
| Chumbador (0,22 m) | 10,0 m | 9,3 | 15 | 46,8 |

- As notas de rodapé 1) a 4) dessa tabela eram de uma norma antiga: ignorar (usuário).
- Equivale a `gancho_m` = −0,88: base + torre base − 0,88 reproduz as seis constantes, arredondadas a 0,1 m (gravado pela migration).
- As alturas da 110 na Base de Dados Grua são do carro **estacionário** (10,0 e 13,1 com zero torres). A linha "23,01" está errada:
  é 23,1 e leva 2 torres de 5,0 m; a planilha traz 1 de 5,0 m + 1 de 2,5 m.
- Chumbador 120HC: só em `base_tipos` (110, 130, 132, 160; 0,22 m no catálogo e no CAD-Planer). Peças: 4 × C026.001-372.111
  (MachineCard da GT-01). `configurador_opcoes` passou a mostrar também as bases que só existem em `base_tipos` (por isso a 85 EC-B agora tem bases).

**Planilha de referência do usuário** (`CALCULO_COMERCIAL_R26_ROSSI.xlsm`, lida em 2026-12-22; não finalizada, **só referência**):
- `1D_TORRE` grua → famílias de torre (a 1ª é a preferida); `1D_BASE` grua → bases; `1D_TBS` família → torres base; `2D_TORRE` família →
  tramos. Essas quatro **já existem no banco** (`relacao_abas.torres_aceitas`, `base_tipos`, `pecas.torre_tipo`/`torre_subclasse`): não copiar.
  Só a aba `Altura` traz dado novo: por grua × (base + torre base) → altura com zero torres (h0), múltiplo, limite autoestável em nº de
  torres e nº de torres acima do último quadro de ancoragem. Não traz o mínimo de torres nem a 1000 EC-H.
- Conta da aba `INSERIR_EQUIPAMENTO`: n = Σ (comprimento ÷ múltiplo) de todos os tramos (torre de 5 m na 120HC = 2; a fórmula soma também a asa, mas o limite não a conta);
  altura = h0 + Σ comprimentos (+ acréscimo se móvel); quadros = arredonda para cima ((n − limite) ÷ torres acima do quadro); ancorada → gaiola obrigatória.
- Configuração padrão por grua está na macro `btnCraneSTD_Click`: asa em 130 EC-B, 132 EC-H, 160 EC-B e 200 EC-H (**errado para 132 e 200**, corrigido pelo usuário); sem asa em 71, 85, 110,
  202, 280, 550 e 630. Torre base padrão: 110 = 120HC 10 m; 130 e 160 = 140HC 10 m; 132 = 120HC 6,85 m; 200 e 202 = 185HC 8,85 m; 280 = 256HC 12,4 m; 550 e 630 = sem.
- Conferência com a pilha do app (h0 − base − torre base = `gancho_m`): 110 −0,88 · 130 −1,10 · 132 +1,65 a +1,78 · 200 +2,20 a +2,34 ·
  202 −1,90 a −1,95 · 280-16 igual à 280-12 · 160 −2,20 (11,80 = estacionário; 12,31 é o estudo com o carro sobre trilho).
- Não copiar sem corrigir: 130 no chumbador 120HC com base 140HC = 11,6 (ainda tem a asa; sem ela 9,1); colunas "torres anc." de 550/630 no chumbador 500HC
  (76,6 e 53,69 são alturas); acréscimo móvel fixo de 0,5 m (certo só no carro 120HC; pelo CAD-Planer 0,32 no 185HC e 0,65 no 256HC; nas de 10 m a planilha usa 1,3, e são 1,19/1,20);
  a Base de Dados Grua traz 8 na 85 cruciforme e 10 na 550 no carro 630: valem 9 e 11.

**Carro inferior 140HC** (C050.020-310, código 9 932833201; GT-07 e GT-24): variação do 120HC, base da 110, 130, 132 e 160 só em `base_tipos`. No CAD-Planer é o
16 HC 175 UCm-0460r (4,000 m estacionário, 4,994 m sobre trilho). Torres base aceitas (usuário): carro 120HC = 120HC e 140HC; carro 140HC = 120HC, 140HC e 140HC-S
(por isso o `snu` da 140HC-S é só "140HC-S"). Peças em `config_regras` tiradas das MachineCards; faltam pés fixos/trucks (`base_tipos.aviso_lista`).
**Chumbador 630** (CAD-Planer 10110000, 0,20 m): chumbador e carro 630 são parafusados e só recebem a torre base 630 (pé parafusado, cabeça pinada como as
torres 500HC); `torre_base` = obrigatoria. Sem as peças no cadastro (o configurador avisa).
**Máximos confirmados pelo usuário em 2026-12-22:** no chumbador 630, 12 na 550 e 10 na 630; 85 na cruciforme = 9; 550 no carro 630 = 11; 160 no carro 140HC com base 140HC = 12.
**Sem máximo cadastrado (perguntar, não deduzir):** 1000 EC-H, 110 e 132 no carro 140HC, 130 no carro 140HC com uma torre base só, bases com
adaptador e CHUMBADOR REINF 256HC. 200/202 com carro ou chumbador 256HC estão na planilha, mas essas bases não estão no cadastro da grua: não carregados.
Sem `gancho_m`: 1000 EC-H. Torres acima do quadro faltam nas de 500HC em chumbador, no carro 630 e no chumbador 630. A 130 com 140HC-S + 140HC dá 0,27 m a mais no app que na planilha (25,40 × 25,13).

## Frontend
- Chamadas ao Google sempre por `apiGet`/`googlePost` (intermediário), e às funções por `funcPost`: cuidam do login, do "acesso negado" e do sinal de comunicação.
- Janela (`<dialog>`) com campo obrigatório: o botão Cancelar precisa de `formnovalidate`, senão não fecha.
- Dados vindos da planilha entram no DOM com `textContent`, não `innerHTML`.

## Mapa do código
Telas (`index.html`, `<section id="screen-…">`, trocadas por `showScreen(nome)`, que também para o leitor de QR):
- **consulta** (Consultar ítem): QR (`iniciarLeitor`/`pararLeitor`/`processarQRCode`) → `consultarDados` (`consulta_item` → `mostrarConsulta`; reserva
  `consultarNoGoogle`; `CONS.seq` descarta resposta atrasada) → `mostrarUltimoInventario` (seção 4: fotos, GPS → `abrirLocalizacaoUlt`).
- **cadastro** (menu "Inventário ítem"): `registrarMovimentacaoUI` → `log_mov` no Inventário; `carregarUltimoNumInv`; `verificarPecaCadastro`
  (peça fora da MachineCards → botão "Criar ajuste" → tela ajuste); fotos `substituirFotoLinhaUI`/`uploadFotoParaLinha`
  (`reduzirFoto`: acima de Full HD reduz para 1080 no lado menor, JPEG 0,85; se falhar, envia o original).
- **cadacess** (2.1 Cadastro Acessórios → Viga): `carregarCadAcess` (sequencial sugerido = maior SEQ/individual das chaves "V." do
  `inv_resumo` + 1; SEQ de outra viga bloqueia), `atualizarCodigoViga` (prévia), `usarCodigoViga` (preenche campo 1/2 e vai ao
  Cadastro, onde se registra). Figura do padrão: `img/padrao-vigas.jpg`. Código "V." não é conferido na MachineCards.
  Opção **Quadro de ancoragem** (`ca-tipo` → `mudouTipoAcess`; `abrirQuadroAcess`/`onQuadroClasse`/`atualizarQuadro`/`usarQuadro`,
  estado `QA`): classe de torre → peça do quadro (Banda A, Banda B, Reforço, Suporte interno…) → código 9 cadastrado vai ao
  campo 1 (individual opcional). Código do conjunto não é bipável (só informação). Sem código cadastrado bloqueia.
  Acessório montado de várias peças = **duas tabelas para todos os tipos** (migration `20261211130000_acessorio_conjuntos`;
  não criar tabela por acessório): `acessorio_conjuntos` (tipo + classe + código do conjunto) e `acessorio_componentes`
  (nome livre, código 9/Código C, qtd por conjunto; null = não informada). Compatibilidade = `acessorio_conjuntos.torres`
  (text[], GIN; migration `20261211140000_acessorio_torres`), mesmos nomes de `pecas.torre_tipo` (um conjunto pode servir a
  várias torres; nome fora das peças só avisa); `conjuntos_listar` aceita `torre` para filtrar. Tipo novo (ex.: gaiola de
  telescopagem, a fazer) = valor no check de `tipo` e em `NOMES_CONJUNTO` da função; compatível por modelo de grua (controle
  remoto) pediria outra coluna array no conjunto. Modos `conjuntos_listar` (qualquer usuário logado) e `conjuntos_salvar` (grupo engenharia; grava
  também o código 9 fora da MachineCards em `estoque.codigos`). Editados em Cadastros → Quadros de ancoragem
  (`carregarQuadrosCad`/`salvarQuadroCad`, "+ Peça"/"Tirar"). `verificarPecaCadastro` não confere na MachineCards o código de
  quadro (`quadrosSemSinal`). Quadro não é compatível da peça: é composição (painel de quadros completos = menor saldo ÷ qtd, a fazer).
  Viga não usa essas tabelas: o código V. já descreve a peça.
- **inventario** (Consultar Inventário): `listarInventario`, `buscaCompletaUI`, `consultarLinhaInventarioUI`,
  `deletarLinhaInventarioUI`; "Itens por inventário" (`carregarInvSel` → `listarLinhasInvSel`, `linhas_inv`, estado `INVSEL`).
- **acessorios** (Acessórios → Vigas): `carregarVigas` (lista pelas chaves do `inv_resumo` com código "V.", pela linha mais recente, decrescente),
  `partesViga` (`V.TIPO.SEÇÃO.DIÂMETRO.COMPRIMENTO.FURO_E.FURO_D-SEQ`), filtros `preencherFiltrosVigas`, `renderVigas`; estado `VG`.
  Código V é inventado pelo usuário (não é Código C) e não é validado: fora do padrão também aparece.
  Seletor `ac-tipo` (`mudouTipoAcessorios`): Vigas / **Quadros de ancoragem** (`abrirQuadrosAcessorios`, estado `AQ`):
  `conjuntos_listar` com `leituras:true` (função v2.3) devolve as linhas da `movimentacoes` do Supabase cujo código 9 é peça
  de conjunto (uma linha = uma peça; `campo1_norm`). `renderListaQuadros` mostra onde cada peça foi lida (pátio/rua/andar,
  inventário, data; com individual = uma por peça, a última leitura; sem individual = agrupada por local) e
  `renderResumoQuadros`/`contarQuadros` os quadros completos por classe = menor (lidas ÷ qtd por quadro), sobra e falta.
  Conta só dentro de um inventário (padrão o mais recente; "Todos" = só lista): peça sem individual não se soma entre
  inventários. Falta código 9 ou qtd → "Informe …", sem contar. Usuário `consulta` não vê os quadros (Supabase).
- **equipamento**: grua → GT → comprimento de lança (`carregarGruasEq`, `onGruaEq`, `onGtEq`, `renderListaEq`);
  confronta com inventários (`carregarInventariosEq`, `inventariadoEq`); "+ Inserir compatível" = `abrirCompatEq`.
- **ajuste**: `abrirAjuste` → `onGtAjuste` → `renderPosicoesAjuste` → `escolherPosicaoAjuste` (IDs de fábrica /
  inclusão) → `renderCompatAjuste` (outro desenho?) → `atualizarBotaoAjuste` → `gravarAjuste`. Estado em `AJ`.
- **envio** (6) Envio de grua, só Supabase, função `romaneio` via `romPost(modo, dados)`): painéis `env-lista` →
  `env-novo` (`novoEnvio`, `envModeloMudou`/`envBaseMudou`, `gerarPrevia` → `renderPrevia` → `renderVeiculosPrevia`,
  `salvarEnvio`; arrastar peça entre veículos = `iniciarArrasto`/`linhaPecaMovel` (pointer events, alça ⠿, 1 unidade;
  "Mover para…" escolhe a qtd), `moverNaPrevia` recalcula com `ENV.previa.pecas`, veículo vazio não é salvo) → `env-detalhe`
  (`abrirEnvioDetalhe`; "vista detalhada" = `renderEnvioDetalhado`, `envio` com `detalhe:true`, arrastar chama `mover_item`) → `env-romaneio` (`abrirRomaneio`/`recarregarRomaneio`, `lerPecaEnvio` — o QR lido nesta tela vai
  para cá em `processarQRCode` —, mover, fotos `enviarFotoRomaneio`, `salvarDadosRomaneio`, `confirmarRomaneio`); estado `ENV`,
  papéis `envPode`. Peça não encontrada → "Registrar ajuste" (`abrirAjuste`, `AJ.voltar = "envio"`).
- **autorizacoes** (Consultar → Autorizações (AS)): AS emitidas para Logística, Ativo, Engenharia e Comercial, no celular também; função `projetos`, modos `as_listar` e `as_pdf`.
- **cadastros** (7): `abrirCadastros`, `carregarCadastro`, `editarCadastro`, `salvarCadastro` (`cad_listar`/`cad_salvar`); estado `CAD`.
  Opção "Composição da máquina": `carregarComposicao`/`renderComposicao`/`salvarComposicao` (lança máxima, qtd e subdivisão); estado `COMP`.
  Opção "Quadros de ancoragem": códigos e quantidade por quadro, por classe de torre (ver cadacess).
- **dashboard** (Painéis, só Supabase via `romPost`): `abrirDashboard` (`dashboard_opcoes`: modelos, GTs, NumInv da
  `movimentacoes`, todos marcados na 1ª vez) → `onModeloDb` (GT opcional = todos do modelo) → `calcularDashboardUI`
  (`dashboard_maquina`) → `renderMeiaPizza` (SVG) e `renderDetalhesDb` ("+ detalhes": subdivisões, faltantes, fora do
  cálculo); estado `DB`. Abas **Torres** e **Base da grua** (`dbAba`, `carregarTiposUI` → modo `dashboard_tipos`,
  `renderGraficosTipos` barras horizontais empilhadas, `renderTabelaTipos` com pesquisa; estado `DB.tipos`): peça no painel
  só pelo grupo da RELAÇÃO (`categoriaDoGrupo` em `_shared/dashboard.mjs`: TORRE / ADAPTADOR / CHUMBADOR / CARRO INFERIOR,
  TRUCK, PÉS FIXOS, BASE CRUCIFORME); subclasse (base/telescopagem/torre) e tipo da torre (256HC…) em `pecas.torre_subclasse`/
  `torre_tipo` (Cadastros → Peças; migration `20261210120000_dashboard_tipos`), comprimento = `pecas.comp_m`. Status
  (`statusPorCodigo`): Disponível = saldo nos pátios − reservado; Em obra = obras + trânsito de remessa (conferido/aguardando
  nota); Reservado = itens de romaneio planejado/iniciado de remessa aberta; Sinistro. Sem lançamento no livro, avisa.
  As planilhas "Estoque GRUA elementos"/"Planilha Mestre Gruas" são só referência: nada de saldo/obras vem delas.
  Aba **Acessórios** (`abrirQuadrosDashboard`, mesmo `renderResumoQuadros` da tela Acessórios): quadros completos por classe
  pelas peças lidas no inventário escolhido. Abas Por localização / Quantitativo de peças desabilitadas ("em breve").
  Usuário `consulta` não vê (não chama o Supabase).
- **estoquelocal** (Estoque por local, só Supabase): abas `elAba` Por local (`carregarEstoqueLocais` = `saldo_locais` →
  `abrirEstoqueLocal` = `saldo_local` → `renderEstoqueLocal`, por GT/pool) e Por GT (`carregarSaldoGt` = `saldo_gt` →
  `renderSaldoGt`); tocar na linha mostra o histórico (`linhaSaldoEl`); estado `EL`. No Consultar ítem, bloco
  "Localização e histórico" (`#cons-mov`, `carregarHistoricoPeca` → `historico_codigo` → `renderHistoricoCodigo`), escondido
  para `consulta`. Conferência: `env-qtd` (sem ID), `textoPeca`; pátio do romaneio `env-patio` (em `ENV_CAMPOS_ROM`).
  Novo envio: `env-tipo` (`envTipoMudou`, `envPreencherOrigem`, `envRota` = "Retorno: Obra → Real").
- **projetos** (Comercial e Engenharia, **só PC**, v7.12.0; código em `projetos.js` e `projetos.css`, só Supabase via `projPost`): abaixo de 900 px a tela mostra só o aviso (`.pc-aviso`).
  Barra `.pc-bar` (`pjIr`): Quadro, Clientes e obras, Indicadores, TPU, ISS. Telas trocadas por `pjView` (`PJ_PAINEIS`); na proposta, topo (`renderTopo`) com as abas Resumo / Máquinas / Preço
  (`pjTab`). `podeSair` pergunta antes de perder máquina não salva (`PJ.maq.base` × `pjRetrato`). Três colunas `.pc-3`: lista (`pcItem`) | trabalho | conferência.
  - Quadro: `renderQuadro` (coluna vazia recolhe, `PJ.abertas`; soltar vale nela também) → `cartaoKanban` → `renderLado` (proposta tocada ao lado, com as passagens; `acaoCartao` → `moverCartao`).
  - Resumo: `renderProjeto` (revisões e cenários à esquerda), `renderRevisao` (só o cenário `PJ.cenId`), `cartaoMaquina` (uma linha por grua + detalhes), `renderCrm`, `renderFalta`/`pjFaltas`.
  - Máquinas: `abrirMaquina` → `renderEtapas` monta todos os passos e `renderPassos` mostra um por vez (`PJ.passo`, resumo em `subPasso`); conferência com `renderNumeros`, `renderResultadoPj` e as
    vistas Desenho / Carga / Peças / Resumo (`renderVistas`, `carregarDesenhoPj`). `listaTorres` = torres com − / + (`pjMelhorVao`/`pjCabe` acham a posição). Passo **GT da obra**:
    `config.gt_obra` ("AS" = a operação define) e `gt_motivo`, obrigatórios (`faltaGt` em `_shared/grua.mjs`; a lista vem de `estoque.gruas`, sem vendida nem sucata). A GT não muda o preço.
  - AS: `abrirAs` → `renderAs` (estado `AU`), cada resposta por `asSalvar`; PDF por `asPdf` (`as-pdf.js` diagrama, `gerarDe` do `proposta-pdf.js` gera). Lista da operação: `abrirAutorizacoes` (app.js).
  - Proposta: `abrirProposta` → `renderProposta` (estado `PP`, `ppModulo` importa `proposta-pdf.js`); emitir = `ppEmitir` → `ppGuardar`. O `<iframe>` mostra o PDF pelo visor do navegador.
  - Preço: `abrirPreco` (`PR.ct`, `PR.ms`, `PR.aba`; ver "Preço em duas partes"). Condições: `abrirCondicoes` → `renderCondicoes`, cada resposta salva na hora (`cdSalvar`; estado `CD`).
  - Clientes e obras: `abrirClientesPc` **empresta o formulário de Cadastros** (`#cad-form`, mesmas regras) e `devolverCadastro` o devolve ao abrir Cadastros; `CAD.aoCarregar` redesenha a lista.
    Contatos por `contatos_cliente`/`contato_salvar` com `cliente_id`.
  Estado `PJ` (e `CLI`).
  Sino no topo (`btn-sino`, `atualizarNotificacoes` a cada 2 min sem pintar o sinal, `renderNotificacoes`; estado `NOTIF`).
  Pedido na obra nova: `#cad-pedir`/`#cad-pedido-obs` em `editarCadastro` (clientes).
- **debug** (8): `logDebug`, `copiarDebug`. Login: `fazerLogin`/`mostrarLogin`/`sbRenovar`, sessão em `localStorage.ce_auth`.
Estado da tela Equipamento em `EQ` (caches `lancasPorGrua`, `mcPorGt`…); helpers `eqGetJson`, `eqChaveC`, `eqNorm`, `eqEl`.
Caixas de inventário (Equipamento, Consultar Inventário, Acessórios; cada tela com sua seleção): `buscarInvResumo`,
`renderOpcoesInv`, `podarSelecaoInv`, `ordenarNumInv`.

Modos do `doGet`:
- `inventario.gs`: diag, login, diag_drive, log_mov, get_lin, ultimo_inv, lista_inv, linhas_inv (`numinvs=1,2`), inv_resumo,
  ultimo_numinv, clear_lin; `doPost` upload_foto (slot 1..4 → colunas I..L).
- `consolidado.gs`: diag, login, gruas_lista, gts_por_grua, gts_todos, lancas_grua (`todas=1` = todas as peças),
  h_por_l, gruas (diretos pela MachineCards + `compat` pela linha da RELAÇÃO + `ajustes`), exata (aplica AJUSTE), patrimonio_por_h (aplica AJUSTE), i_por_h, desc_pt, machinecards_por_gt (já aplica AJUSTE/inclusões),
  compat_previa, compat_inserir, verificar_peca, gravar_ajuste (`tipo=inclusao`; `compat=1` + `codigo_c_novo`).

## Testes (rodar antes de publicar)
Ver `testes/README.md`. `node testes/consolidado.test.js` (script do Consolidado simulado em Node) e
`node testes/navegador.test.js` (Playwright, Google simulado por `google-simulado.js`) e
`node testes/foto.test.js` (redução de foto no Chromium e no WebKit/Safari), `google.test.js` (intermediário e script do Inventário), `login.test.js`, `consulta.test.js`, `node testes/duplo.test.js` (alimentação
dupla) e `node testes/converter.test.js` (conversor das planilhas), `envio.test.js`, `configurador.test.js`, `envio-tela.test.js`, `dashboard.test.js`, `dashboard-tipos.test.js`, `dashboard-tela.test.js`, `livro.test.js`, `curvas.test.js`, `grua.test.js`, `desenho.test.js`, `kanban.test.js`, `ficha.test.js`, `projetos-tela.test.js`, `precos-tela.test.js`, `proposta.test.js` e `as.test.js`
(telas do envio com a função `romaneio` simulada); `npm test` roda todos. Ao mudar um fluxo, acrescente o caso.
