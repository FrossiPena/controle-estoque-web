# Dicionário do banco (schema `estoque`)

Gerado por `node migracao/dicionario.mjs`: não editar à mão. A descrição de cada tabela vem do `comment on table` da migration.

## Cadastro

### cliente_contatos
Pessoas de contato do cliente ou da obra

- `id` inteiro, **chave**
- `cliente_id` inteiro, obrigatório → `clientes.id`
- `nome` texto, obrigatório
- `cargo` texto
- `telefone` texto
- `email` texto
- `ativo` sim/não, obrigatório
- `criado_por` texto, obrigatório
- `atualizado_por` texto
- `atualizado_em` data e hora, obrigatório

### clientes
Clientes e obras (obra = pai_id preenchido)

- `id` inteiro, **chave**
- `nome` texto, obrigatório
- `endereco_envio` texto
- `obs` texto
- `ativo` sim/não, obrigatório
- `tipo` texto, obrigatório
- `pai_id` inteiro → `clientes.id`
- `cnpj` texto
- `razao_social` texto
- `nome_fantasia` texto
- `cidade` texto
- `uf` texto
- `cep` texto
- `empreendimento_id` inteiro → `empreendimentos.id`
- `cno` texto
- `cno_numero` texto
- `inscricao_estadual` texto
- `inscricao_municipal` texto
- `sapiens` texto
- `nota_remessa` texto

### empreendimentos
Mesma obra vista por clientes diferentes

- `id` inteiro, **chave**
- `nome` texto, obrigatório
- `criado_por` texto, obrigatório
- `criado_em` data e hora, obrigatório

### empresas
Empresas do grupo que faturam

- `id` inteiro, **chave**
- `cnpj` texto, obrigatório
- `nome` texto, obrigatório
- `cidade` texto
- `uf` texto
- `sapiens` texto
- `ativo` sim/não, obrigatório
- `atualizado_por` texto
- `atualizado_em` data e hora, obrigatório

### energia_grua
potência contínua por modelo de grua, em kVA, com a fonte do dado. Gerador = o dobro (recomendação das fichas da Liebherr)

- `modelo` texto, **chave** → `modelos.nome`
- `kva` número
- `kva_trilho` número
- `fonte` texto, obrigatório
- `atualizado_por` texto
- `atualizado_em` data e hora, obrigatório

### gruas
Cada grua da frota (GT): modelo, série, ano, situação, empresa e código no Sapiens

- `gt` texto, **chave**
- `modelo` texto → `modelos.nome`
- `numero_serie` texto
- `ano` inteiro
- `situacao` texto
- `empresa_id` inteiro → `empresas.id`
- `sapiens` texto
- `obs` texto
- `atualizado_por` texto
- `atualizado_em` data e hora, obrigatório

### listas
Opções simples editáveis: unidade, gestor…

- `lista` texto, **chave**
- `valor` texto, **chave**
- `rotulo` texto
- `ordem` inteiro, obrigatório
- `ativo` sim/não, obrigatório
- `atualizado_por` texto
- `atualizado_em` data e hora, obrigatório

### modelos
Modelo de grua. Cadastro único: toda tabela que fala de modelo aponta para cá

- `nome` texto, **chave**
- `preco_kg` número
- `na_relacao` sim/não, obrigatório
- `extra` jsonb, obrigatório
- `apelidos` texto[], obrigatório
- `modelo_pai` texto → `modelos.nome`
- `ativo` sim/não, obrigatório
- `obs` texto
- `automontavel` sim/não, obrigatório
- `lancas` texto[]
- `contrapeso_aviso` texto

### usuario_papeis
Grupos de cada usuário

- `usuario` texto, **chave** → `usuarios.login`
- `papel` texto, **chave**
- `criado_em` data e hora, obrigatório
- `criado_por` texto

### usuarios
Quem usa o app: pessoa, login genérico ou rotina de carga

- `login` texto, **chave**
- `nome` texto
- `email` texto
- `tipo` texto, obrigatório
- `ativo` sim/não, obrigatório
- `obs` texto
- `criado_por` texto
- `criado_em` data e hora, obrigatório

## Comercial

### as_campos
o que se digita na AS (autorização de serviço); o resto dela é espelho do cadastro, da Engenharia, do Preço, das Condições e da proposta

- `id` texto, **chave**
- `ordem` inteiro, obrigatório
- `grupo` texto, obrigatório
- `rotulo` texto, obrigatório
- `tipo` texto, obrigatório
- `opcoes` texto[], obrigatório
- `fonte` texto
- `por_grua` sim/não, obrigatório
- `obrigatoria` sim/não, obrigatório
- `quando` texto
- `se` jsonb, obrigatório
- `obriga_se` jsonb
- `nota` texto
- `repete` sim/não, obrigatório
- `ativo` sim/não, obrigatório

### as_emitidas
AS como saíram (documento completo, PDF e o que mudou desde a anterior). Não se altera nem se apaga

- `id` inteiro, **chave**
- `as_id` inteiro, obrigatório → `autorizacoes.id`
- `proposta_id` inteiro, obrigatório → `propostas_emitidas.id`
- `numero` texto, obrigatório
- `rev_doc` inteiro, obrigatório
- `documento` jsonb, obrigatório
- `documento_hash` texto, obrigatório
- `dados` jsonb, obrigatório
- `mudancas` jsonb, obrigatório
- `arquivo` texto, obrigatório
- `caminho` texto, obrigatório
- `pdf_sha256` texto
- `pdf_bytes` inteiro
- `emitido_por` texto, obrigatório
- `emitido_em` data e hora, obrigatório

### as_fornecimentos
linhas da AS que dizem quem fornece cada item (Real, contratante ou não se aplica), e de qual resposta do Preço ou das Condições cada uma vem

- `id` texto, **chave**
- `ordem` inteiro, obrigatório
- `rotulo` texto, obrigatório
- `origem` texto, obrigatório
- `chave` texto, obrigatório
- `ativo` sim/não, obrigatório

### as_respostas
respostas digitadas na AS, do contrato e de cada grua. Vale a atual; o que já saiu fica guardado na AS emitida

- `id` inteiro, **chave**
- `as_id` inteiro, obrigatório → `autorizacoes.id`
- `campo_id` texto, obrigatório → `as_campos.id`
- `grua` inteiro
- `valor` texto, obrigatório
- `atualizado_por` texto, obrigatório
- `atualizado_em` data e hora, obrigatório

### as_textos
textos fixos da AS (títulos, avisos, rodapé) e a revisão do formulário

- `chave` texto, **chave**
- `texto` texto, obrigatório

### assinantes
quem assina a proposta pela empresa, com o telefone

- `id` inteiro, **chave**
- `nome` texto, obrigatório
- `telefone` texto
- `email` texto
- `ativo` sim/não, obrigatório
- `atualizado_por` texto
- `atualizado_em` data e hora, obrigatório

### autorizacoes
AS (autorização de serviço) de cada proposta aceita: qual proposta e qual opção o cliente aceitou, liberação da mobilização e cancelamento

- `id` inteiro, **chave**
- `projeto_id` inteiro, obrigatório → `projetos.id`
- `proposta_id` inteiro, obrigatório → `propostas_emitidas.id`
- `cenario_id` inteiro, obrigatório → `projeto_cenarios.id`
- `liberado_em` data e hora
- `liberado_por` texto
- `liberado_motivo` texto
- `cancelada_em` data e hora
- `cancelada_por` texto
- `cancelada_motivo` texto
- `criado_por` texto, obrigatório
- `criado_em` data e hora, obrigatório
- `atualizado_por` texto
- `atualizado_em` data e hora, obrigatório

### crm_config
Ajustes do acompanhamento comercial

- `chave` texto, **chave**
- `valor` jsonb
- `atualizado_por` texto
- `atualizado_em` data e hora, obrigatório

### ficha_linhas
perguntas das condições da proposta, com o padrão da empresa e onde cada uma aparece

- `id` texto, **chave**
- `ordem` inteiro, obrigatório
- `bloco` texto, obrigatório
- `rotulo` texto, obrigatório
- `tipo` texto, obrigatório
- `opcoes` texto[], obrigatório
- `outro` sim/não, obrigatório
- `padrao` texto
- `obrigatoria` sim/não, obrigatório
- `se` jsonb, obrigatório
- `nota` texto
- `na_proposta` texto
- `na_as` texto
- `ativo` sim/não, obrigatório

### iss_cargas
Data-base da tabela de ISS

- `id` inteiro, **chave**
- `tabela_de` date, obrigatório
- `arquivo` texto, obrigatório
- `municipios` inteiro, obrigatório
- `novos` inteiro
- `mudaram` inteiro
- `carregada_por` texto, obrigatório
- `carregada_em` data e hora, obrigatório

### iss_edicoes
Alíquotas corrigidas pelo Comercial, com fonte

- `id` inteiro, **chave**
- `municipio_id` inteiro, obrigatório → `iss_municipios.id`
- `grupo` texto, obrigatório
- `aliquota` número
- `oficial_na_epoca` jsonb, obrigatório
- `fonte` texto, obrigatório
- `usuario` texto, obrigatório
- `em` data e hora, obrigatório

### iss_municipios
ISS por município, tabela do governo

- `id` inteiro, **chave**
- `ibge` inteiro
- `uf` texto, obrigatório
- `nome` texto, obrigatório
- `nome_norm` texto, obrigatório
- `oficial` jsonb, obrigatório
- `carga_id` inteiro → `iss_cargas.id`
- `criado_por` texto
- `criado_em` data e hora, obrigatório

### projeto_atividades
Ligações, visitas e reuniões

- `id` inteiro, **chave**
- `projeto_id` inteiro, obrigatório → `projetos.id`
- `tipo` texto, obrigatório
- `quando` date, obrigatório
- `texto` texto, obrigatório
- `usuario` texto, obrigatório
- `criado_em` data e hora, obrigatório

### projeto_cenarios
Opções dentro da revisão

- `id` inteiro, **chave**
- `revisao_id` inteiro, obrigatório → `projeto_revisoes.id`
- `numero` inteiro, obrigatório
- `nome` texto
- `obs` texto
- `nota_interna` texto
- `nota_cliente` texto
- `na_proposta` sim/não, obrigatório

### projeto_etapas
Tempo em cada etapa do Kanban

- `id` inteiro, **chave**
- `projeto_id` inteiro, obrigatório → `projetos.id`
- `etapa` texto, obrigatório
- `entrou_em` data e hora, obrigatório
- `saiu_em` data e hora

### projeto_ficha
respostas das condições, por revisão da proposta (só o que foi respondido ou aceito na aprovação)

- `revisao_id` inteiro, **chave** → `projeto_revisoes.id`
- `linha_id` texto, **chave** → `ficha_linhas.id`
- `resposta` texto, obrigatório
- `origem` texto, obrigatório
- `atualizado_por` texto, obrigatório
- `atualizado_em` data e hora, obrigatório

### projeto_log
Histórico da proposta até a v7.10

- `id` inteiro, **chave**
- `projeto_id` inteiro, obrigatório → `projetos.id`
- `usuario` texto, obrigatório
- `acao` texto, obrigatório
- `detalhe` jsonb, obrigatório
- `em` data e hora, obrigatório

### projeto_maquinas
Grua configurada: escolhas, resumo e lista de peças

- `id` inteiro, **chave**
- `cenario_id` inteiro, obrigatório → `projeto_cenarios.id`
- `numero` inteiro, obrigatório
- `nome` texto
- `config` jsonb, obrigatório
- `resumo` jsonb, obrigatório
- `pecas` jsonb, obrigatório
- `projeto_ref` texto
- `atualizado_por` texto
- `atualizado_em` data e hora, obrigatório
- `nota_interna` texto
- `nota_cliente` texto

### projeto_revisoes
Revisão técnica da proposta. Confirmada não muda

- `id` inteiro, **chave**
- `projeto_id` inteiro, obrigatório → `projetos.id`
- `numero` inteiro, obrigatório
- `status` texto, obrigatório
- `obs` texto
- `criado_por` texto, obrigatório
- `criado_em` data e hora, obrigatório
- `confirmado_por` texto
- `confirmado_em` data e hora
- `copiada_de` inteiro → `projeto_revisoes.id`

### projetos
Proposta de uma obra: etapa, situação e dados de acompanhamento

- `id` inteiro, **chave**
- `obra_id` inteiro, obrigatório → `clientes.id`
- `status` texto, obrigatório
- `pedido_obs` texto
- `criado_por` texto, obrigatório
- `criado_em` data e hora, obrigatório
- `atualizado_em` data e hora, obrigatório
- `etapa` texto, obrigatório
- `etapa_em` data e hora, obrigatório
- `etapa_antes_revisao` texto
- `etapa_antes_perda` texto
- `motivo_perda` texto
- `nota` texto
- `proposta_numero` inteiro, obrigatório
- `origem_id` inteiro → `projetos.id`
- `contato_id` inteiro → `cliente_contatos.id`
- `responsavel` texto
- `proxima_acao` texto
- `proxima_acao_em` date
- `validade_em` date
- `valor_total` número
- `espera_ate` date
- `espera_motivo` texto
- `motivo_tipo` texto
- `concorrente` texto
- `aceite_em` date
- `aceite_por` texto
- `so_comercial` sim/não, obrigatório
- `avisado_acao_em` date
- `avisado_validade_em` date
- `gt_seq` inteiro
- `gt_ano` inteiro
- `aceite_doc` texto

### proposta_clausulas
cláusulas da proposta e quando cada uma aparece (condição sobre as respostas)

- `id` texto, **chave**
- `item` inteiro, obrigatório
- `sub` texto, obrigatório
- `ordem` inteiro, obrigatório
- `nivel` inteiro, obrigatório
- `condicao` texto, obrigatório
- `texto` texto, obrigatório
- `ativo` sim/não, obrigatório

### proposta_textos
textos fixos da proposta (capa, títulos, rodapé, aceite) e a revisão do formulário

- `chave` texto, **chave**
- `texto` texto, obrigatório

### propostas_emitidas
propostas oficiais como saíram (documento completo e PDF). Não se altera nem se apaga

- `id` inteiro, **chave**
- `projeto_id` inteiro, obrigatório → `projetos.id`
- `revisao_id` inteiro, obrigatório → `projeto_revisoes.id`
- `numero` texto, obrigatório
- `rev_doc` inteiro, obrigatório
- `documento` jsonb, obrigatório
- `documento_hash` texto, obrigatório
- `arquivo` texto, obrigatório
- `caminho` texto, obrigatório
- `pdf_sha256` texto
- `pdf_bytes` inteiro
- `emitido_por` texto, obrigatório
- `emitido_em` data e hora, obrigatório

## Engenharia

### acessorio_componentes
Peças de cada conjunto e quantidade

- `id` inteiro, **chave**
- `conjunto_id` inteiro, obrigatório → `acessorio_conjuntos.id`
- `ordem` inteiro, obrigatório
- `nome` texto, obrigatório
- `codigo9` texto
- `codigo_c` texto
- `qtd` número
- `obs` texto
- `atualizado_por` texto
- `atualizado_em` data e hora, obrigatório

### acessorio_conjuntos
Acessório montado de várias peças: quadros, telescopagem

- `id` inteiro, **chave**
- `tipo` texto, obrigatório
- `classe` texto, obrigatório
- `ordem` inteiro, obrigatório
- `codigo9` texto
- `codigo_c` texto
- `obs` texto
- `atualizado_por` texto
- `atualizado_em` data e hora, obrigatório
- `torres` texto[], obrigatório

### ajustes
Peças que substituíram ou entraram num GT depois da fábrica

- `id` inteiro, **chave**
- `datahora` data e hora
- `usuario` texto
- `gt` texto → `gruas.gt`
- `modelo` texto
- `posicao` texto
- `descricao` texto
- `c9_antigo` texto
- `id_antigo` texto
- `c9_novo` texto
- `id_novo` texto
- `alerta` texto
- `obs` texto
- `codigo_c_novo` texto

### base_tipos
Dados de encaixe e altura de cada base e versão

- `modelo` texto, **chave** → `modelos.nome`
- `nome` texto, **chave**
- `tipo` texto, obrigatório
- `apoio` texto
- `movel` sim/não
- `heff_m` número
- `sno` texto[]
- `cad_pid` inteiro
- `obs` texto
- `atualizado_por` texto
- `atualizado_em` data e hora, obrigatório
- `variante` texto, **chave**
- `torre_base` texto
- `aviso_lista` texto

### bases
Nomes das bases por modelo

- `modelo` texto, **chave** → `modelos.nome`
- `base` texto, **chave**
- `rotulo` texto

### codigos
Código 9 fora da MachineCards ligado ao Código C

- `codigo9` texto, **chave**
- `codigo_c` texto
- `descricao` texto
- `origem` texto, obrigatório
- `atualizado_por` texto
- `atualizado_em` data e hora, obrigatório

### config_regras
Regras de torre, base e lastro por altura e lança

- `id` inteiro, **chave**
- `modelo` texto, obrigatório → `modelos.nome`
- `componente` texto, obrigatório
- `lanca_m` número
- `altura_m` número
- `base` texto
- `telescopagem` sim/não
- `lastro_t` número
- `codigo` texto, obrigatório
- `quantidade` número, obrigatório
- `pai` texto
- `ordem` inteiro, obrigatório
- `origem` texto
- `extra` jsonb, obrigatório
- `atualizado_por` texto

### curvas_carga
Curvas de carga do fabricante

- `id` inteiro, **chave**
- `modelo` texto, obrigatório → `modelos.nome`
- `krantyp` texto, obrigatório
- `curva` texto, obrigatório
- `lk_index` inteiro, obrigatório
- `lm` inteiro
- `cabos` texto
- `lanca_m` número, obrigatório
- `raio_max_m` número
- `raio_min_m` número
- `carga_max_kg` número
- `carga_ponta_kg` número
- `raio_carga_max_m` número
- `pontos` jsonb, obrigatório
- `fonte` texto, obrigatório
- `carregado_em` data e hora, obrigatório

### desenhos_grua
Peças do CAD-Planer que desenham a parte giratória e a lança de cada modelo (bucket desenhos/2D)

- `modelo` texto, **chave** → `modelos.nome`
- `papel` texto, **chave**
- `versao` texto, **chave**
- `lanca_m` número, **chave**
- `cad_pid` inteiro, obrigatório
- `heff_m` número

### limite_torres
Máximo de torres autoestável (sem contar a asa) por modelo E base E torre base, em equivalentes ao multiplo_m; passou = ancorada e telescopada

- `id` inteiro, **chave**
- `modelo` texto, obrigatório → `modelos.nome`
- `base` texto, obrigatório
- `variante` texto
- `torres_base` texto[], obrigatório
- `torres_base_2` texto[], obrigatório
- `torre_tipo` texto, obrigatório
- `multiplo_m` número, obrigatório
- `min_torres` número
- `max_torres` número
- `torres_acima_quadro` número
- `fonte` texto, obrigatório
- `obs` texto
- `atualizado_por` texto
- `atualizado_em` data e hora, obrigatório

### machinecards
Peças de fábrica por GT: código 9, individual e Código C

- `id` inteiro, **chave**
- `col_a` texto
- `col_b` texto
- `col_c` texto
- `col_d` texto
- `col_e` texto
- `col_f` texto
- `col_g` texto
- `codigo9` texto
- `descricao` texto
- `col_j` texto
- `id_individual` texto
- `codigo_c` texto
- `gt` texto
- `codigo9_norm` texto
- `id_norm` texto
- `chave_c` texto

### pecas
Peça por desenho (Código C): peso, medidas, encaixe e códigos do Sapiens

- `codigo` texto, **chave**
- `codigo_exibicao` texto, obrigatório
- `descricao` texto
- `peso_kg` número
- `comp_m` número
- `larg_m` número
- `alt_m` número
- `preco_padrao` número
- `valor_unitario` número
- `sapiens_produto` texto
- `sapiens_derivacao` texto
- `veiculo_exigido` texto → `veiculos.nome`
- `vai_embaixo` sim/não, obrigatório
- `obs` texto
- `pendencias` texto
- `extra` jsonb, obrigatório
- `atualizado_em` data e hora, obrigatório
- `atualizado_por` texto
- `torre_tipo` texto
- `torre_subclasse` texto
- `cad_pid` inteiro
- `snu` texto[]
- `sno` texto[]
- `heff_m` número

### relacao_abas
Modelo na RELAÇÃO: lanças, torres aceitas, altura do gancho

- `aba` texto, **chave** → `modelos.nome`
- `linha1` jsonb, obrigatório
- `cabecalho` jsonb, obrigatório
- `colunas_compat` inteiro[], obrigatório
- `lancas` texto[], obrigatório
- `lanca_max` texto
- `torres_aceitas` texto[]
- `gancho_m` número
- `torre_preferida` texto
- `asa_padrao` sim/não, obrigatório
- `asa_dispensada` sim/não, obrigatório
- `ordem` inteiro

### relacao_compat_log
Compatíveis incluídos pelo app

- `id` inteiro, **chave**
- `criado_em` data e hora, obrigatório
- `usuario` texto
- `aba` texto
- `linha_planilha` inteiro
- `coluna` texto
- `codigo_c` texto
- `nota` texto

### relacao_itens
Composição de cada modelo: peça, quantidade por lança e compatíveis

- `aba` texto, **chave** → `relacao_abas.aba`
- `linha_planilha` inteiro, **chave**
- `grupo` texto
- `descricao` texto
- `codigo_lbr` texto
- `compat1` texto
- `compat2` texto
- `compat3` texto
- `compat4` texto
- `peso` número
- `comprimento` texto
- `gt` texto
- `qtd` jsonb, obrigatório
- `extra` jsonb, obrigatório
- `chave_c` texto
- `subdivisao` texto
- `qtd_maquina` número

## Logística

### envios
Envio, retorno ou transferência de uma grua

- `id` inteiro, **chave**
- `cliente_id` inteiro → `clientes.id`
- `cliente` texto, obrigatório
- `endereco_envio` texto
- `obra` texto
- `gt` texto, obrigatório → `gruas.gt`
- `modelo` texto, obrigatório → `modelos.nome`
- `lanca_m` número
- `altura_m` número
- `base` texto
- `telescopagem` sim/não
- `lastro_t` número
- `status` texto, obrigatório
- `obs` texto
- `criado_por` texto, obrigatório
- `criado_em` data e hora, obrigatório
- `tipo` texto, obrigatório
- `origem_cliente_id` inteiro → `clientes.id`
- `origem` texto
- `projeto_id` inteiro → `projetos.id`
- `as_grua` inteiro

### motoristas
Motoristas

- `id` inteiro, **chave**
- `nome` texto, obrigatório
- `cpf` texto
- `transportadora_id` inteiro → `transportadoras.id`
- `ativo` sim/não, obrigatório
- `placa_cavalo` texto
- `placa_carreta1` texto
- `placa_carreta2` texto
- `celular` texto
- `celular2` texto

### placas
Placas de cavalo e carreta

- `placa` texto, **chave**
- `tipo` texto, obrigatório
- `transportadora_id` inteiro → `transportadoras.id`
- `ativo` sim/não, obrigatório

### romaneio_fotos
Fotos da carreta

- `id` inteiro, **chave**
- `romaneio_id` inteiro, obrigatório → `romaneios.id`
- `caminho` texto, obrigatório
- `usuario` texto, obrigatório
- `criado_em` data e hora, obrigatório

### romaneio_itens
Peças planejadas na carreta

- `id` inteiro, **chave**
- `romaneio_id` inteiro, obrigatório → `romaneios.id`
- `codigo` texto, obrigatório
- `codigo_exibicao` texto
- `descricao` texto
- `qtd` número, obrigatório
- `forro` sim/não, obrigatório
- `filha` sim/não, obrigatório
- `origem` texto, obrigatório

### romaneio_leituras
Peças lidas por QR na conferência

- `id` inteiro, **chave**
- `envio_id` inteiro, obrigatório → `envios.id`
- `romaneio_id` inteiro, obrigatório → `romaneios.id`
- `codigo9` texto, obrigatório
- `id_individual` texto
- `codigo` texto
- `manual` sim/não, obrigatório
- `fora_do_plano` sim/não, obrigatório
- `obs` texto
- `usuario` texto, obrigatório
- `criado_em` data e hora, obrigatório
- `qtd` número, obrigatório
- `fora_da_origem` texto

### romaneio_log
Histórico do envio

- `id` inteiro, **chave**
- `envio_id` inteiro → `envios.id`
- `romaneio_id` inteiro → `romaneios.id`
- `usuario` texto, obrigatório
- `acao` texto, obrigatório
- `detalhe` jsonb, obrigatório
- `criado_em` data e hora, obrigatório

### romaneios
Uma carreta do envio

- `id` inteiro, **chave**
- `envio_id` inteiro, obrigatório → `envios.id`
- `numero` inteiro, obrigatório
- `veiculo` texto → `veiculos.nome`
- `comp_util_m` número
- `carga_max_kg` número
- `transportadora` texto
- `motorista` texto
- `cpf_motorista` texto
- `placa_cavalo` texto
- `placa_carreta1` texto
- `placa_carreta2` texto
- `nota_fiscal` texto
- `responsavel` texto
- `obs` texto
- `status` texto, obrigatório
- `justificativa` texto
- `confirmado_por` texto
- `confirmado_em` data e hora
- `status_motivo` texto
- `status_por` texto
- `status_em` data e hora
- `patio_id` inteiro → `locais.id`

### transportadoras
Transportadoras

- `id` inteiro, **chave**
- `nome` texto, obrigatório
- `cnpj` texto
- `ativo` sim/não, obrigatório
- `contato_nome` texto
- `contato_telefone` texto
- `email_nf` texto

### veiculos
Tipos de veículo e capacidade

- `nome` texto, **chave**
- `comp_util_m` número
- `carga_max_kg` número
- `padrao` sim/não, obrigatório
- `ordem` inteiro, obrigatório
- `ativo` sim/não, obrigatório
- `obs` texto

## Estoque

### divergencias
Diferenças entre inventário, conferência e saldo

- `id` inteiro, **chave**
- `criado_em` data e hora, obrigatório
- `origem` texto, obrigatório
- `tipo` texto, obrigatório
- `num_inv` texto
- `mov_id` inteiro
- `envio_id` inteiro → `envios.id`
- `romaneio_id` inteiro → `romaneios.id`
- `local_id` inteiro → `locais.id`
- `gt` texto
- `codigo9` texto, obrigatório
- `id_individual` texto
- `esperado` número
- `contado` número
- `detalhe` jsonb, obrigatório
- `status` texto, obrigatório
- `resolvido_por` texto
- `resolvido_em` data e hora
- `livro_id` inteiro → `livro.id`
- `usuario` texto

### livro
Livro de movimentos: só se acrescenta, correção é estorno

- `id` inteiro, **chave**
- `data` data e hora, obrigatório
- `tipo` texto, obrigatório
- `codigo9` texto, obrigatório
- `codigo_c` texto
- `id_individual` texto
- `qtd` número, obrigatório
- `local_de` inteiro → `locais.id`
- `gt_de` texto → `gruas.gt`
- `local_para` inteiro → `locais.id`
- `gt_para` texto → `gruas.gt`
- `envio_id` inteiro → `envios.id`
- `romaneio_id` inteiro → `romaneios.id`
- `nota_fiscal` texto
- `mov_inventario_id` inteiro
- `divergencia_id` inteiro → `divergencias.id`
- `usuario` texto, obrigatório
- `obs` texto
- `estorno_de` inteiro → `livro.id`
- `criado_em` data e hora, obrigatório

### locais
Pátios, obras e destinos do estoque

- `id` inteiro, **chave**
- `tipo` texto, obrigatório
- `nome` texto, obrigatório
- `numero` texto
- `cliente_id` inteiro → `clientes.id`
- `ativo` sim/não, obrigatório
- `criado_em` data e hora, obrigatório

### movimentacoes
Leituras do inventário por QR

- `id` inteiro, **chave**
- `campo1` texto
- `campo2` texto
- `loc` texto
- `rua` texto
- `andar` texto
- `gps` texto
- `datahora` data e hora
- `num_inv` texto
- `foto1` texto
- `foto2` texto
- `foto3` texto
- `foto4` texto
- `obs` texto
- `usuario` texto
- `campo1_norm` texto
- `campo2_norm` texto
- `apagado_em` data e hora
- `apagado_por` texto

## Geral

### auditoria
Quem mudou o quê. Só se acrescenta

- `id` inteiro, **chave**
- `em` data e hora, obrigatório
- `usuario` texto, obrigatório
- `origem` texto
- `tabela` texto, obrigatório
- `chave` texto, obrigatório
- `acao` texto, obrigatório
- `antes` jsonb
- `depois` jsonb

### cadastro_log
Histórico de cadastros até a v7.10

- `id` inteiro, **chave**
- `criado_em` data e hora, obrigatório
- `usuario` texto, obrigatório
- `tabela` texto, obrigatório
- `chave` texto, obrigatório
- `antes` jsonb
- `depois` jsonb

### espelho_log
Cópias do inventário do Google

- `id` inteiro, **chave**
- `criado_em` data e hora, obrigatório
- `usuario` texto
- `modo` texto
- `ok` sim/não, obrigatório
- `ref` texto
- `detalhe` texto

### notificacao_lidas
Quem leu cada aviso

- `notificacao_id` inteiro, **chave** → `notificacoes.id`
- `usuario` texto, **chave**
- `lida_em` data e hora, obrigatório

### notificacoes
Avisos do sino

- `id` inteiro, **chave**
- `grupo` texto
- `usuario` texto
- `tipo` texto, obrigatório
- `titulo` texto, obrigatório
- `texto` texto
- `projeto_id` inteiro → `projetos.id`
- `criado_por` texto
- `criado_em` data e hora, obrigatório

### numeracao
Último número usado por tipo de documento e ano

- `tipo` texto, **chave**
- `ano` inteiro, **chave**
- `ultimo` inteiro, obrigatório

### planilha_cargas
Data da cópia das planilhas

- `id` inteiro, **chave**
- `planilha` texto, obrigatório
- `data_planilha` date, obrigatório
- `carregado_em` data e hora, obrigatório
- `usuario` texto
- `resumo` jsonb, obrigatório

## Carga

### carga_bases
Passagem da Base de Dados Grua

- `modelo` texto
- `base` texto

### carga_config_regras
Passagem da Base de Dados Grua

- `modelo` texto
- `componente` texto
- `lanca_m` número
- `altura_m` número
- `base` texto
- `telescopagem` sim/não
- `lastro_t` número
- `codigo` texto
- `quantidade` número
- `pai` texto
- `ordem` inteiro
- `origem` texto
- `extra` jsonb

### carga_modelos
Passagem da Base de Dados Grua

- `nome` texto
- `preco_kg` número
- `na_relacao` sim/não

### carga_pecas
Passagem da Base de Dados Grua

- `codigo` texto
- `codigo_exibicao` texto
- `descricao` texto
- `peso_kg` número
- `comp_m` número
- `preco_padrao` número
- `valor_unitario` número
- `sapiens_produto` texto
- `sapiens_derivacao` texto
- `veiculo_exigido` texto
- `vai_embaixo` sim/não
- `pendencias` texto

## Legado

### gruas_lista
Lista de modelos da planilha. Use modelos

- `linha_planilha` inteiro, **chave**
- `modelo` texto, obrigatório

### validacao
GT e modelo da planilha. Use gruas

- `linha_planilha` inteiro, **chave**
- `gt` texto, obrigatório
- `modelo` texto
