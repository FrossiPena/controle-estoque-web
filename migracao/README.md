# Migração para o Supabase — fase 1 (alimentação dupla)

O app continua usando os Apps Scripts como hoje. Quando uma gravação dá certo no Google, o app manda o mesmo registro
para a função `espelho` do Supabase, com o **mesmo número de linha**. Se o Supabase falhar, o app segue normal: a
falha aparece no Debug e no rodapé ("Supabase: N falhas"). Fotos continuam no Drive (o Supabase guarda só o link).
Liga/desliga: `ESPELHO_SUPABASE` no topo do `app.js`. Religado na v6.8.0: o dashboard e, na fase 3 da
movimentação, as divergências de inventário (inventário × saldo do livro) leem a `movimentacoes` do Supabase. Ao religar, recarregar a Movimentacoes (o que foi registrado com o espelho
desligado não está no Supabase; ver item 4) e conferir que todo usuário que faz inventário existe no Supabase Auth.

Projetos: `estoque-teste` (testes) e `estoque` (dados reais). Trocar de projeto = trocar `SUPABASE_URL` e
`SUPABASE_CHAVE` (publishable) no `app.js`.

## Ordem para publicar
Não publicar a v5.19.0 no `main` antes de 1–4 estarem prontos no projeto que o app usa (senão toda gravação falha no
espelho — o app funciona, mas o rodapé acusa falhas). Alternativa: publicar com `ESPELHO_SUPABASE = false`.
Fazer a carga (4) e publicar **no mesmo dia**: linha registrada entre o download do .xlsx e a publicação não existe no
Supabase, e foto/deletar dessa linha depois vira falha no `espelho_log`. Para reconciliar (a planilha é a referência
nesta fase): `truncate` + novo .xlsx num horário tranquilo.
Desde a v7.9.0 o login é só o do Supabase Auth (ver "Login único" no `CLAUDE.md`): senha se troca só lá.

## 1. Banco (uma vez por projeto)
SQL Editor → colar e rodar `supabase/migrations/20261103120000_estoque_inicial.sql`.
Cria o schema `estoque` (não exposto na API; só a função acessa), as tabelas e `estoque.ajustar_sequencias()`.
Não incluir `estoque` em Settings → Data API → Exposed schemas.

## 2. Função `espelho`
Edge Functions → Deploy (ou `supabase functions deploy espelho`) com `supabase/functions/espelho/index.ts` e
`deno.json`, **Verify JWT desligado** (a função valida o token ela mesma e precisa responder ao CORS).
Não há segredo para cadastrar: `SUPABASE_DB_URL` e as chaves já vêm no ambiente da função.
Conferir: `https://<projeto>.supabase.co/functions/v1/espelho?modo=diag` → `{"ok":true,"version":"espelho-v1.0",…}`.

## 3. Usuários
Authentication → Sign In / Providers: desligar "Allow new users to sign up" (**obrigatório**: ligado, qualquer pessoa cria conta).
Authentication → Users → Add user → Create new user, para cada pessoa (não precisa mais cadastrar no Google):
- e-mail `nome@estoque.realguindastes.com` (ex.: `fernando@estoque.realguindastes.com`), "Auto Confirm User" marcado.
- O usuário `consulta` também precisa de conta (sem grupo: só lê).
Se o painel recusar o domínio, trocar `SUPABASE_EMAIL_DOMINIO` no `app.js` por outro e criar com ele.

## 4. Carga inicial (planilhas → CSV)
1. No Google, baixar as três planilhas: Arquivo → Fazer download → Microsoft Excel (.xlsx)
   (Inventário, Consolidado e RELAÇÃO DE PRODUTOS).
2. `node migracao/converter.mjs Inventario.xlsx Consolidado.xlsx RELACAO.xlsx`
   → gera `migracao/saida/*.csv` (fora do Git) e lista as abas que não reconheceu.
3. Table Editor → schema `estoque` → cada tabela → Insert → Import data from CSV, **nesta ordem**:
   `movimentacoes`, `machinecards`, `ajustes`, `gruas_lista`, `validacao`, `relacao_abas`, `relacao_itens`.
4. SQL Editor: `select estoque.ajustar_sequencias();`
5. Conferir as contagens com o que o conversor mostrou:
   `select (select count(*) from estoque.movimentacoes) mov, (select count(*) from estoque.machinecards) mc, …`

Depois da primeira carga não se refaz com `truncate` (apagaria o que foi corrigido no banco): usar `node migracao/planilhas.mjs` (mostra o que mudou e gera o SQL).
Durante a fase dupla, as linhas novas chegam pelo espelho; a carga só cobre o que já existia.

## 4a. Alicerce (cadastros-mestre, trilha e dicionário)
Migration `20270101120000_alicerce.sql` (v7.11.0). Só acrescenta e liga: nenhuma tabela foi renomeada ou apagada.
- `modelos` (um nome por modelo, com apelidos), `gruas` (a frota, dona de GT → modelo), `usuarios`, `empresas`, `listas`, `numeracao`. `validacao`, `gruas_lista` e
  `cadastro_log` ficam como histórico.
- `auditoria`: quem mudou o quê. Só se acrescenta; o banco recusa alterar ou apagar. Nas cargas por SQL, começar a transação com
  `select set_config('app.usuario', '<script>', true), set_config('app.carga', 'sim', true);` e gravar uma linha de resumo.
- Empresas, unidades e gestores não vão para o Git (repositório público): SQL em `migracao/saida/`.
- `node migracao/dicionario.mjs` gera o `DICIONARIO.md` a partir do banco: rodar depois de cada migration.

## 4b. Envio de grua (cadastros do configurador)
Tabelas novas em `supabase/migrations/20261112120000_envio_cadastros.sql` (só no Supabase; o Google não é mais usado
para isso): papéis (`usuario_papeis`), `modelos`, `veiculos`, `pecas` (uma linha por Código C: peso, comprimento,
preço, Sapiens, forro, veículo exigido; mesmo código = mesma peça em qualquer modelo), `bases`, `config_regras`
(Base de Dados Grua), clientes/transportadoras/motoristas/placas, `cadastro_log`.
1. `node migracao/envio.mjs "RELAÇÃO com preço.xls" "Base de Dados Grua.xlsx" Consolidado.xlsx`
   → `migracao/saida/envio/carga_*.csv` e `inconsistencias.csv` (o Consolidado converte códigos 9 em Código C;
   divergências entre abas para o mesmo código são erro de cadastro: o conversor usa o valor mais frequente e lista).
2. Table Editor → schema `estoque` → importar cada `carga_*.csv` na tabela de mesmo nome.
3. SQL Editor: `select estoque.aplicar_carga_envio();` — **só atualiza**: peça editada no app (`atualizado_por`)
   não é sobrescrita; regras da planilha são trocadas pelas novas, as criadas/editadas no app ficam.
4. Preencher comprimento útil e carga máxima em `veiculos`; primeiro admin:
   `insert into estoque.usuario_papeis (usuario, papel) values ('fernando', 'admin');`

## 4c. Envio de grua (operação e telas)
1. Migration `20261112130000_envio_operacao.sql` (envios, romaneios, itens, leituras, fotos, histórico, bucket `romaneios`).
2. Edge Function `romaneio` (com `_shared/configurador.mjs`), Verify JWT desligado; conferir `…/functions/v1/romaneio?modo=diag`.
3. Papéis: `insert into estoque.usuario_papeis (usuario, papel) values ('fernando', 'admin');` (depois pela tela Cadastros).
4. O usuário precisa existir no Supabase Auth (seção 3). Sem a carga da RELAÇÃO/Validação/MachineCards o configurador
   não acha lanças/GTs e a conferência não acha as peças.

## 5. Acompanhar
- Falhas: `select * from estoque.espelho_log where not ok order by id desc;` (o `detalhe` traz o pedido completo).
- Tudo de um usuário: `select * from estoque.espelho_log where usuario = 'fernando' order by id desc limit 50;`
- `…/espelho?modo=diag` mostra `falhas_24h`.

## Modos da função `espelho` (POST JSON, `Authorization: Bearer <token do Auth>`)
| modo | quando o app chama | grava |
|---|---|---|
| `diag` (GET, sem login) | — | nada; versão e falhas das últimas 24 h |
| `login` | — | nada; devolve usuário e papel |
| `log_mov` | Registrar deu certo | `movimentacoes` (id = linha do Google, data/hora do Google) |
| `foto_link` | foto enviada ao Drive | `movimentacoes.fotoN` = link |
| `clear_lin` | Deletar linha | `apagado_em`/`apagado_por` (a linha não some) |
| `ajuste` | ajuste gravado | `ajustes` (id = linha da AJUSTE) + compatível na `relacao_itens` |
| `compat` | + Inserir compatível | `relacao_itens.compatN` + `relacao_compat_log` |

## Movimentação v2 (livro de movimentos) — próximas fases
Fase 1 (v6.9.0, função `romaneio` v2.0, migration `20261209120000_estoque_livro.sql`): livro, saldo, locais, conferência
sem ID, pátio no romaneio, concluir/estornar no livro, Estoque por local / Por GT. Antes da carga inicial nada tem saldo:
o que sai vai de "origem desconhecida" (aparece em Estoque por local como "saíram sem saldo na origem").
- Fase 2 — **cancelada** (decisão do usuário, 2026-12-07): o estoque será uma base nova, sem carga de saldo/obras da planilha;
  ela fica só como referência de classes. Texto antigo: carga inicial da planilha "Estoque GRUA elementos.xlsm" (`migracao/estoque-planilha.mjs`, a fazer): "Estoque C.J."
  → `saldo_inicial` nos pátios (coluna Grua com várias GTs = pool); Saídas em aberto da "Movimentação" → `saldo_inicial`
  nas obras, por GT; Cód. Liebherr/desenho → `estoque.codigos`. Antes: cadastrar as obras (mapa GT → obra pela aba "Grua").
  Conferir: em obra por GT = Saídas em aberto; total no pátio = Estoque C.J.
- Fase 3 — divergências de inventário (inventário × saldo; com ID em outro lugar, sobra; falta só com inventário
  marcado como completo) e tela para aprovar (gera `ajuste_inventario`) ou descartar; lançamento manual (baixa, troca
  de pátio, realocação de GT).
- Fase 4 — dashboard "localizado" (saldo com vínculo à GT) ao lado de "inventariado"; reserva e disponível.

## Grupos de acesso e Projetos (v7.0.0)
Migration `supabase/migrations/20261222120000_projetos.sql` (aplicar com
`npx --yes supabase db query --remote=xmrkwychewovxqsvqxxk --yes -f supabase/migrations/20261222120000_projetos.sql`).
Funções `romaneio` v2.5 e `projetos` v1.0 (`npx --yes supabase functions deploy projetos --project-ref xmrkwychewovxqsvqxxk
--no-verify-jwt --use-api --yes`; conferir `…/functions/v1/projetos?modo=diag`).
Antes de publicar o app v7.0.0: criar no Supabase Auth a conta de cada usuário (seção 3) e dar o grupo em Cadastros →
Usuários e grupos (comercial, engenharia, ativo, logistica). Quem não tiver grupo vê só as telas de consulta.
Dados do configurador (famílias por grua, bases, adaptadores, gaiolas): carga depois das decisões da página "Fase 2".

## CAD-Planer da Liebherr (encaixe das torres e curvas de carga)
Fonte: o CAD-Planer 3D instalado no PC (`C:\ProgramData\CADPlaner3D\workspace\database\`; só leitura). Só entra o que liga às
nossas peças e modelos, nunca o catálogo inteiro.
- Encaixe nas peças (`pecas.cad_pid`, `snu`, `sno`, `heff_m`): migration `20261221130000_pecas_cadplaner.sql`, com as 32 peças
  que o usuário aceitou (19 pelo código 9: Código C → MachineCards → AC2PART → PARTS; 13 pelo nome e medida). Peça nova:
  editar em Cadastros → Peças.
- Curvas de carga (`estoque.curvas_carga`): `node migracao/curvas_carga.mjs [lkdb.script]` gera
  `migracao/saida/curvas_carga.sql` (upsert por modelo + curva + lança + cabos) e lista as lanças por modelo (avisa o modelo
  sem curva). Modelo novo na RELAÇÃO: acrescentar em `MODELOS` no script (aba → nome na Liebherr) e rodar de novo:
  `npx --yes supabase db query --remote=xmrkwychewovxqsvqxxk --yes -f migracao/saida/curvas_carga.sql`.

## Atualizar a cópia do Consolidado e da RELAÇÃO (v7.10.0)
O Consultar ítem lê estas cópias. Mudou algo à mão nas planilhas: baixar as duas (Arquivo → Fazer download → .xlsx) e rodar
`node migracao/planilhas.mjs Consolidado.xlsx "RELAÇÃO….xlsx" --data AAAA-MM-DD` (dia do download). Ele mostra o que entrou, mudou e
sumiu e prepara `migracao/saida/planilhas/carga.sql`, sem gravar. Conferir com o usuário e então:
`npx --yes supabase db query --remote=xmrkwychewovxqsvqxxk --yes -f migracao/saida/planilhas/carga.sql`.
Ficam o grupo da peça corrigido no banco, a quantidade na máquina e a lança máxima. Linha que sumiu da AJUSTE não é apagada.
