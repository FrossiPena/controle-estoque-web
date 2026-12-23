// v7.11.0 - Alicerce de ERP: cadastro de Gruas (frota: série, ano, situação, empresa, Sapiens), modelo e GT ligados por chave no banco, e "Quem mudou o quê" em
//          Cadastros (admin). Gruas automontáveis (71 k, 81 k, 120 k) no configurador, pela lança e pela altura do gancho. Funções romaneio v3.0, projetos v1.9, precos v1.2, espelho v1.2.
// v7.10.0 - Consultar ítem lê tudo do Supabase num pedido só (de até 12 s para menos de 1 s), com a data da cópia das planilhas à vista; se ele falhar, lê do
//          Google como antes. Descrição em português pela aba do modelo onde a peça está. Função romaneio v2.9 (consulta_item).
// v7.9.0 - Login único: o app entra só pelo Supabase e guarda a sessão, nunca a senha. As planilhas e as fotos do Google passam pelo intermediário
//          (função "google"), que confere o login e o grupo e grava com o nome de quem está logado. Scripts v5.11-inv e v4.14 (chave MESTRE).
// v7.8.0 - ISS por município: o CNO da obra (sim / não / não sei, guardado na obra) decide o código de serviço e a alíquota da cidade; não sei = a maior, "ISS a confirmar"
//          na aprovação. Tabela do governo com data-base, corrigível pelo Comercial com fonte e histórico. Função romaneio v2.7 (CNO no cadastro da obra).
// v7.7.0 - Preço: a conta aberta em duas vistas, Mapa (caixas que abrem, com o sinal de cada operação) e Conta detalhada (itemizada, com origem e peso); o administrador
//          edita o índice na própria caixa e vê o efeito no preço. A árvore vem do banco e é a própria conta.
// v7.6.0 - Preço de venda por máquina e TPU (tabela de preços) com versões, pela função "precos": conta, valores e nomes das linhas ficam só no banco;
//          só login pessoal com a permissão vê. Proposta com preço em rascunho, pendente ou de máquina mudada não vai para a aprovação.
// v7.5.1 - Configurador: busca de outras peças separa pela família da torre (peça de quadro de outra família não entra); gaiola da 1000 EC-H com o equipamento completo; projetos v1.7.
// v7.5.0 - Projetos: desenho da grua montada (vista de frente, com cotas) e gráfico de carga da máquina; base que não encaixa não pode mais ser escolhida; projeto de engenharia abre a janela de arquivo; 132, 200, 280, 550 e 630 EC-H telescopam sem torre asa; ancoragem puxa quadro completo e gaiola e lembra reforços, vigas e sapatas; lança dos modelos sem lança na RELAÇÃO sai das curvas; projetos v1.6.
// v7.4.0 - Configurador: máximo de torres por grua E base E torre base, contado em equivalentes (10 × 2,5 m = 5 × 5,0 m); passou = ancorada e telescopada; asa da configuração padrão, segunda torre base, carro 140HC, torre preferida, altura do gancho de mais 7 modelos; Cancelar das janelas não exige mais os campos obrigatórios; nova revisão em branco ou copiando a última, e apagar revisão em rascunho; projetos v1.5.
// v7.3.0 - CRM no Kanban: contatos (A/C), responsável, próxima ação com data, atividades, validade, valor, espera, aceite, motivo da perda em lista, empreendimento e indicadores; revisão "sem mudança técnica"; projetos v1.4.
// v7.2.0 - Projetos: anotações por cenário e por máquina (interna × ao cliente); altura do gancho; torres em lista com − / +; carros inferiores com a bitola no nome e regra da torre base; pendências por extenso; projetos v1.3, romaneio v2.6.
// v7.1.1 - Kanban: trocar de quadro volta à 1ª coluna (no celular "Recebido do comercial" ficava escondida); a tela segue o cartão movido.
// v7.1.0 - Kanban de propostas na tela Projetos: quadro do Comercial e da Engenharia (cartão = proposta; fork, pendência, aprovação); projetos v1.2.
// v7.0.1 - Configurador: base com versões (estacionária / sobre trilho, "Versão" no passo da base); projetos v1.1.
// v7.0.0 - Grupos de acesso (comercial, engenharia, ativo, logística; admin e consulta): menu por grupo pelo modo "me"
//          (matriz em _shared/acesso.mjs; sem grupo = só consulta). Projetos: obra nova pede dimensionamento à Engenharia,
//          revisões → cenários → máquinas no configurador de gruas (encaixe, altura útil, lista de peças, estoque),
//          projeto de engenharia por caminho/link, confirmação avisa o Comercial; sino de avisos. Função "projetos" v1.0.
// v6.13.0 - Cadastros → Peças: encaixe pelo CAD-Planer (número da peça, "embaixo pode ficar"/"em cima pode ir" = listas de
//           famílias, altura útil na torre); curvas de carga dos modelos da RELAÇÃO no Supabase (estoque.curvas_carga, sem tela ainda)
// v6.12.1 - Acessórios → Quadros: números centralizados sob o cabeçalho e legenda das colunas
// v6.12.0 - Acessórios: seletor Vigas / Quadros de ancoragem (onde cada peça de quadro foi lida no inventário: pátio,
//          rua, andar, inventário; quadros completos por classe) e aba Acessórios nos Painéis (romaneio v2.3)
// v6.11.0 - Cadastro Acessórios → Quadro de ancoragem (classe de torre → Banda A / Banda B / Reforço → código 9 no
//          Inventário ítem) e Cadastros → Quadros de ancoragem (códigos e quantidade por quadro; Supabase)
// v6.10.0 - Dashboard: abas Torres e Base da grua (barras empilhadas Disponível/Em obra/Reservado/Sinistro pelo saldo do
//          livro e tabela com pesquisa); peça no painel pelo grupo da RELAÇÃO; tipo e subclasse da torre em Cadastros → Peças
// v6.9.0 - Movimentação v2 (Supabase): livro de movimentos por quantidade com vínculo à GT (pool = sem GT). Conferência
//          aceita peça sem ID (código 9 + quantidade); pátio de saída/descarga no romaneio (obrigatório para confirmar);
//          concluir/sinistrar lançam no livro, reabrir/excluir estornam. Estoque por local com abas Por local / Por GT;
//          Consultar ítem mostra onde está a peça e o código e a linha do tempo do livro
// v6.8.1 - Menu: "Inventário de peças" dividido em "Consultar" (Consultar ítem, Consultar inventário, Equipamento, Acessórios)
//          e "Inventariar" (Cadastro Acessórios, Inventário ítem)
// v6.8.0 - Movimentação de peças (Supabase): envio Remessa / Retorno (obra → Real) / Transferência (obra → obra), retorno e
//          transferência montados com as peças que constam na obra de origem; leitura de peça fora da origem pede CONFIRMO;
//          Consultar ítem com "Localização e histórico"; tela Estoque por local; espelho Supabase religado
// v6.7.1 - Dashboard: blocos (carro inferior, cabine e pivô, contra lança, lança) montados só pelo grupo da RELAÇÃO; "+ detalhes"
//          mostra os grupos da planilha e, em cada um, as peças em verde (inventariada) / vermelho (falta), como no Equipamento
// v6.7.0 - Dashboard (Supabase): "Por máquina" = % inventariado da máquina completa na lança máxima, por modelo
//          (todos os GTs) ou GT, meia pizza 0–100% e "+ detalhes" por subdivisão (carro inferior, cabine e pivô,
//          contra lança, lança); abas Por localização/tipo de torre/quantitativo "em breve". Cadastros → Composição
//          da máquina: lança máxima do modelo e, por peça, quantidade na máquina e subdivisão
// v6.6.0 - Consultar ítem em blocos que abrem e fecham: "Leitura de QR Code" e "Consulta manual" (um de cada vez;
//          fechar o do QR desliga a câmera); resultado, último inventário e dados completos só aparecem após consultar
// v6.5.2 - Menu: grupos "Inventário de peças" (Consultar ítem, Consultar inventário, Inventário ítem = antiga
//          Cadastro, Cadastro Acessórios, Equipamento, Acessórios) e "Remessa de grua" (Envio de grua/romaneios,
//          Cadastros/clientes, obras, transportadoras); topo e textos usam os nomes novos
// v6.5.1 - Limbo numa seção no fim da tela da carreta (largura toda), com aviso acima das peças que leva até ela
// v6.5.0 - Menu lateral redesenhado: cabeçalho com marca e versão, ícones no lugar dos números, grupos
//          (Consultar/Registrar/Suporte; grupo sem tela visível some), tela ativa destacada, cartão do usuário
// v6.4.0 - Limbo (carreta 0): peça tirada de uma carreta sem destino; "→ nenhuma carreta (limbo)" no Mover, quadro
//          "Itens não apropriados a carreta alguma" na tela da carreta (Trazer para esta carreta), alvo na vista detalhada
// v6.3.0 - Arrastar peças entre veículos (mouse e toque; "Mover para…"): na prévia recalcula comprimento/peso e
//          avisa excesso, "+ Veículo vazio"; no envio salvo, "Vista detalhada" com as peças e arrastar (mover_item)
// v6.2.2 - "+ Novo envio" abre o formulário em branco (não traz cliente/endereço do envio anterior)
// v6.2.1 - Confirmar romaneio: lista do que falta abaixo do botão; recusa da regra não pinta o sinal de ERRO
// v6.2.0 - Motorista pelo CPF (primeiro campo, máscara, sugestões, sem duplicidade), celulares; transportadora com
//          contato operacional e e-mail da NF (CT-e); romaneio: CPF puxa o motorista
// v6.1.1 - Novo envio: avisos viram "Divergências de cadastro" com código + descrição; tocar abre o cadastro da
//          peça e "← Voltar ao novo envio" mantém o formulário
// v6.1.0 - Romaneio: planejado/iniciado/conferido/aguardando nota/concluído/sinistrado/excluído (pedir nota,
//          concluir com NF, sinistro, reabrir); Excluir envio (só planejados ou geral com EXCLUIR).
//          Novo envio: Obra = lista com o próprio cliente e as obras dele; "+ Adicionar obra" cadastra já ligada
// v6.0.2 - Motorista: transportadora escolhida pelo nome (sugestões a partir de 2 letras), não mais pelo id
// v6.0.1 - Transportadora: "Buscar CNPJ" (nome pela Receita), CNPJ vermelho até ter 14 dígitos
// v6.0.0 - Envio de grua completo (Supabase). Clientes: CNPJ vermelho até ter 14 dígitos e com máscara antes da busca; "+ Cadastrar obra" já ligada ao
//          cliente, lista das obras do cliente, obra pode ter CNPJ (SPE), trocar cliente ↔ obra; envio: obra = o cliente
// v5.23.0 - Cadastros: cliente pelo CNPJ (BrasilAPI preenche razão social e endereço), obra como sub-cadastro da
//          construtora, botão Excluir (desativa se já usado); motorista guarda as últimas placas e o romaneio as sugere
// v5.22.1 - Envio de grua: base sem regra de torre aparece marcada e a altura vazia explica o que falta
// v5.22.0 - Telas 6) Envio de grua (envios por cliente – GT, configurador → romaneios por veículo, conferência por
//          QR/digitada, mover peça, fotos, dados da carreta, confirmar) e 7) Cadastros (peças por Código C, veículos,
//          clientes, transportadoras, motoristas, placas, papéis). Só Supabase (função "romaneio"); Debug passa a ser 8
// v5.21.0 - Tela 2.1) Cadastro Acessórios → Viga: código V em campos com dicas, sequencial sugerido
//          (maior usado + 1), figura do padrão; passa código/individual para o Cadastro
// v5.20.2 - Acessórios → Vigas: ordem pela linha do inventário, mais novas primeiro (mostra a linha)
// v5.20.1 - Espelho do Supabase desligado na publicação (projeto ainda de teste; só "real" tem conta no Auth)
// v5.20.0 - Consultar Inventário: "Itens por inventário" (marca vários NumInv → todas as linhas, em ordem
//          de linha; mode=linhas_inv, Inventário v5.10-inv). Nova tela 5) Acessórios → Vigas (código "V.",
//          ordem alfabética, filtros por tipo/seção/diâmetro/comprimento, verde/vermelho por inventário)
// v5.19.0 - Migração para o Supabase, fase 1 (alimentação dupla): o que o Apps Script grava com sucesso
//          também vai para a função "espelho" do Supabase; falha lá não atrapalha (Debug + rodapé)
// v5.18.0 - Fotos maiores que Full HD são reduzidas no celular antes do envio (1080 no lado menor, JPEG 0,85)
// v5.17.0 - Usuário "consulta" (login genérico): menu só com Consulta ítem e Equipamento, sem "+ Inserir compatível"
// v5.16.2 - "+ Inserir compatível" aceita código 9 com 8 dígitos (Consolidado v4.11)
// v5.16.1 - Código 9 com 8 dígitos não fica mais vermelho (Consulta e Cadastro)
// v5.16.0 - Consulta: "Gruas aplicáveis" mostra também os GTs com peça compatível (GT → Código C usado)
//          e os que receberam a peça por ajuste (inclusão/substituição)
// v5.15.0 - Ajuste (substituição): pergunta se a peça é de outro desenho compatível; se sim, pede o Código C
//          (pré-preenchido quando conhecido) e grava o compatível junto com o ajuste
// v5.14.0 - Equipamento: "+ Inserir compatível" em cada item (código 9 ou C → confere descrições da
//          MachineCards → grava o Código C na RELAÇÃO; outro modelo pede CONFIRMO)
// v5.13.0 - Ajuste: inclusão de peça adicional (opcional comprado), sem ID de fábrica substituído;
//          Equipamento mostra peças incluídas com a etiqueta INCLUSÃO
// v5.12.0 - Ajuste de machine card: após Registrar, confere código 9 + ID na MachineCards; se não existe,
//          tela de ajuste (GT → peça → ID de fábrica substituído; alerta de outro modelo pede CONFIRMO).
//          Equipamento: ID de fábrica em cinza riscado + ID novo com etiqueta AJUSTE
// v5.11.0 - Equipamento: conferência por inventário (várias seleções); ID verde = inventariado
//          (toque abre a Consulta ítem já consultada), vermelho = não inventariado
// v5.10.0 - Tela 4) Equipamento: grua → GT → lança → lanças e tirantes com machine cards do GT
//         (Debug passa a ser 5)
// v5.9.0 - Registrar trava até terminar registro + fotos; ciclo de até 4 fotos após registrar
//        - Tempo limite: 30s registro, 60s por foto; contagem no sinal do topo e "tempo esgotado" em amarelo
// v5.8.2 - Rodapé com a versão em execução; avisa se index.html e app.js estão em versões diferentes
// v5.8.1 - index.html carrega app.js/style.css com ?v= (evita cache antigo no celular); versão no menu
// v5.8.0 - Sinal de comunicação no topo: vermelho (em andamento), verde (pronto), amarelo (terminou com erro)
// v5.7.0 - Cadastro com leitura de QR, "Último inventário" (mode=ultimo_numinv) e GPS marcado
//        - Consulta ítem seção 4: botão Localização (Google Maps a partir do GPS gravado)
// v5.6.0 - Seção 5 "Dados completos": Busca completa por Código 9 (lista_inv + patrimonio_por_h)
//        - Clique em uma ocorrência abre Consultar Inventário com a linha preenchida
// v5.5.0 - Login com usuário + senha por pessoa (validado nos Apps Scripts)
//        - Todas as chamadas enviam user/pass; "acesso negado" volta para o login
// v5.4.0 - Consulta ítem dividida em 4 seções + botão Consultar na própria tela
//        - Seção "Último inventário" (mode=ultimo_inv): Data, Pátio, Rua, Andar e fotos
// v5.2.1 - Modal foto fecha automático após selecionar
//        - Registrar (novo item): se quiser foto -> sempre slot=1 (não pergunta)
//        - Observações (obs-input) grava na coluna M (OBS) via log_mov

const APP_VERSION = "v7.11.0";

// Google (planilhas do inventário e fotos): o app nunca fala direto com os Apps Scripts. apiGet/googlePost mandam o pedido à função
// "google" do Supabase, que confere o login e o grupo e repassa. "google:<destino>" só diz qual dos dois scripts.
const ENDPOINT_CONSULTA = "google:consolidado";
const ENDPOINT_REGISTRO = "google:inventario";

// Supabase (migração, fase 1): gravações aceitas pelo Apps Script são repetidas na função "espelho".
// false = desliga o espelho (o app volta a usar só o Google).
const ESPELHO_SUPABASE = true;   // religado na v6.8.0 (a posição das peças usa o inventário do Supabase)
const SUPABASE_URL = "https://xmrkwychewovxqsvqxxk.supabase.co";
const SUPABASE_CHAVE = "sb_publishable_J7TEpA4OOKxJs6RRiil4yg_pTzDPMp8"; // chave pública (publishable)
const SUPABASE_EMAIL_DOMINIO = "estoque.realguindastes.com";            // usuário "fernando" = fernando@…
const ESPELHO_TIMEOUT_MS = 20000;

let html5QrCode;
let scannerRunning = false;
let leituraProcessada = false;
let lastHandledAt = 0;

let gpsString = "";

// URLs das fotos do último get_lin
let FOTO_URLS = { 1:"", 2:"", 3:"", 4:"" };

// URLs das fotos do último inventário (tela Consulta ítem)
let FOTO_URLS_ULT = { 1:"", 2:"", 3:"", 4:"" };

// Link do Google Maps do último inventário (tela Consulta ítem)
let ULT_GPS_URL = "";

// Modal/upload control
let pendingFoto = null; // {row, slot, origem}

/* =========================
   UI: Menu lateral + telas
========================= */

let CURRENT_SCREEN = "consulta";

function setScreenName(nome) {
  const el = document.getElementById("screenName");
  if (el) el.textContent = nome || "";
}

function openMenu() {
  document.getElementById("sidebar")?.classList.add("open");
  document.getElementById("overlay")?.classList.add("show");
}

function closeMenu() {
  document.getElementById("sidebar")?.classList.remove("open");
  document.getElementById("overlay")?.classList.remove("show");
}

function showScreen(key) {
  document.querySelector(".main")?.classList.remove("pr-largo");
  const map = {
    consulta: { id: "screen-consulta", name: "Consultar ítem" },
    cadastro: { id: "screen-cadastro", name: "Inventário ítem" },
    cadacess: { id: "screen-cadacess", name: "Cadastro Acessórios" },
    inventario: { id: "screen-inventario", name: "Consultar Inventário" },
    equipamento: { id: "screen-equipamento", name: "Equipamento" },
    dashboard: { id: "screen-dashboard", name: "Dashboard" },
    estoquelocal: { id: "screen-estoquelocal", name: "Estoque por local" },
    acessorios: { id: "screen-acessorios", name: "Acessórios" },
    ajuste: { id: "screen-ajuste", name: "Ajuste de machine card" },
    envio: { id: "screen-envio", name: "Envio de grua" },
    cadastros: { id: "screen-cadastros", name: "Cadastros" },
    projetos: { id: "screen-projetos", name: "Projetos" },
    debug: { id: "screen-debug", name: "Debug" },
  };

  // Só uma câmera por vez: trocar de tela para o leitor
  const mudou = key !== CURRENT_SCREEN;
  if (mudou) pararLeitor();

  Object.keys(map).forEach(k => {
    const sec = document.getElementById(map[k].id);
    if (sec) sec.hidden = (k !== key);
  });

  document.querySelectorAll(".nav button").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.screen === key);
  });

  CURRENT_SCREEN = key;
  setScreenName(map[key]?.name || "");

  if (key === "cadastro" && AUTH.user) carregarUltimoNumInv();
  if (key === "equipamento" && AUTH.user) {
    if (!EQ.gruasCarregadas) carregarGruasEq();
    carregarInventariosEq(); // sempre atualiza: pode ter havido registro novo
  }
  // Ao entrar na tela (não a cada linha aberta pela lista): recarrega, pode ter havido registro novo
  if (key === "inventario" && mudou && AUTH.user) carregarInvSel();
  if (key === "acessorios" && mudou && AUTH.user) mudouTipoAcessorios();
  if (key === "cadacess" && mudou && AUTH.user) carregarCadAcess();
  if (key === "dashboard" && mudou && AUTH.user) abrirDashboard();
  if (key === "estoquelocal" && mudou && AUTH.user) carregarEstoqueLocais();
  if (key === "projetos" && mudou && AUTH.user) carregarProjetos();
  if (mudou && AUTH.user && ACESSO.carregado) atualizarNotificacoes();
  // Voltando do cadastro de uma peça (divergência do novo envio): mantém o formulário como estava
  if (key === "envio" && mudou && AUTH.user) { if (ENV.manterTela) ENV.manterTela = false; else abrirEnvio(); }
  if (key !== "cadastros" && envEl("cad-voltar-envio")) envEl("cad-voltar-envio").hidden = true;
  if (key === "cadastros" && mudou && AUTH.user) abrirCadastros();
}

/* =========================
   UI: Binding (campo1/campo2 duplicados no Cadastro)
========================= */

function setCampo1Classes(el, valor) {
  if (!el) return;
  el.classList.remove("campo1-ok", "campo1-bad");
  const s = String(valor || "").trim(), len = s.length;
  if (len === 8 || len === 9 || /^V\./i.test(s)) el.classList.add("campo1-ok"); // código 9 antigo pode ter 8 dígitos; V. = viga
  else el.classList.add("campo1-bad");
}

function syncCampo1ToCadastro() {
  const master = document.getElementById("campo1");
  const slave  = document.getElementById("campo1_cad");
  if (!master || !slave) return;
  slave.value = master.value;
  setCampo1Classes(master, master.value);
  setCampo1Classes(slave, slave.value);
  atualizarBotaoBuscaCompleta();
}

function syncCampo2ToCadastro() {
  const master = document.getElementById("campo2");
  const slave  = document.getElementById("campo2_cad");
  if (!master || !slave) return;
  slave.value = master.value;
}

function syncCadastroToMaster() {
  const master1 = document.getElementById("campo1");
  const slave1  = document.getElementById("campo1_cad");
  if (master1 && slave1) {
    master1.value = slave1.value;
    setCampo1Classes(master1, master1.value);
    setCampo1Classes(slave1, slave1.value);
    atualizarBotaoBuscaCompleta();
  }

  const master2 = document.getElementById("campo2");
  const slave2  = document.getElementById("campo2_cad");
  if (master2 && slave2) master2.value = slave2.value;
}

function logDebug(msg) {
  const el = document.getElementById("debug-log");
  const ts = new Date().toLocaleTimeString();
  if (el) { el.value += `[${ts}] ${msg}\n`; el.scrollTop = el.scrollHeight; }
}

/* =========================
   LOGIN (Supabase Auth: usuário "fernando" = fernando@SUPABASE_EMAIL_DOMINIO)
   Fica guardado só o nome e o código de renovação da sessão (refresh token), nunca a senha.
========================= */

const AUTH_KEY = "ce_auth";
let AUTH = { user:"", refresh:"" };
let AVISO_LOGIN = "";

function lerAuthGuardado() {
  try {
    const j = JSON.parse(localStorage.getItem(AUTH_KEY) || "null");
    return j && j.user ? j : null;
  } catch { return null; }
}

function carregarAuth() {
  const j = lerAuthGuardado();
  if (j && j.refresh) { AUTH = { user:String(j.user), refresh:String(j.refresh) }; return; }
  if (j) {   // até a v7.8.0 ficava usuário e senha no aparelho: apaga
    try { localStorage.removeItem(AUTH_KEY); } catch {}
    AVISO_LOGIN = "O login mudou: entre com a sua senha do Supabase.";
  }
}

function salvarAuth() {
  try { localStorage.setItem(AUTH_KEY, JSON.stringify(AUTH)); } catch {}
}

// Login genérico só de leitura: vê Consulta ítem e Equipamento (o intermediário e os Apps Scripts recusam as gravações)
function ehUsuarioConsulta() {
  return AUTH.user.trim().toLowerCase() === "consulta";
}

// Grupos de acesso (v7.0.0): telas vindas do modo "me" da função romaneio (matriz em supabase/functions/_shared/acesso.mjs).
// Sem grupo, sem resposta do Supabase ou usuário consulta: só as telas de consulta, para ver.
const TELAS_CONSULTA = ["consulta", "equipamento", "acessorios"];
const ROTULO_GRUPO = { admin: "Administrador", comercial: "Comercial", engenharia: "Engenharia", ativo: "Controle de ativo",
                       logistica: "Logística", consulta: "Consulta" };
const ACESSO = { telas: null, cadastros: {}, papeis: [], carregado: false };
const nivelTela = t => (ACESSO.telas && !ehUsuarioConsulta() ? ACESSO.telas[t] || null : TELAS_CONSULTA.includes(t) ? "ver" : null);
const podeEditarTela = t => nivelTela(t) === "editar";

async function carregarAcesso() {
  Object.assign(ACESSO, { telas: null, cadastros: {}, papeis: [], carregado: false });
  if (AUTH.user && !ehUsuarioConsulta()) {
    const me = await romPost("me");
    if (me.ok) {
      Object.assign(ACESSO, { telas: me.telas || null, cadastros: me.cadastros || {}, papeis: me.papeis || [] });
      ENV.papeis = ACESSO.papeis; ENV.usuario = me.usuario;
    } else logDebug("Grupos de acesso: " + (me.error || "sem resposta") + " (só telas de consulta)");
  }
  ACESSO.carregado = true;
  atualizarUsuarioUI();
  atualizarNotificacoes();
}

function atualizarUsuarioUI() {
  const soConsulta = ehUsuarioConsulta();
  const setTxt = (id, t) => { const e = document.getElementById(id); if (e) e.textContent = t; };
  setTxt("menu-versao", APP_VERSION);
  setTxt("user-nome", AUTH.user || "—");
  setTxt("user-perfil", !AUTH.user ? "" : soConsulta ? "Somente consulta" : !ACESSO.carregado ? "Carregando grupos…"
    : ACESSO.papeis.length ? ACESSO.papeis.map(p => ROTULO_GRUPO[p] || p).join(", ") : "Sem grupo: só consulta");
  setTxt("user-avatar", (String(AUTH.user || "").trim()[0] || "?").toUpperCase());
  document.querySelectorAll(".nav button").forEach(btn => { btn.hidden = !nivelTela(btn.dataset.screen); });
  // Grupo do menu sem nenhuma tela visível some junto (título incluído)
  document.querySelectorAll(".nav-grupo").forEach(g => {
    g.hidden = !g.querySelector("button:not([hidden])");
  });
  const sino = document.getElementById("btn-sino");
  if (sino) sino.hidden = !AUTH.user || !(nivelTela("projetos") || ACESSO.papeis.includes("admin"));
  if (sino?.hidden) { const p = document.getElementById("sino-painel"); if (p) p.hidden = true; }
  if (CURRENT_SCREEN !== "ajuste" && !nivelTela(CURRENT_SCREEN)) showScreen("consulta");
}

function mostrarLogin(msg) {
  const tela = document.getElementById("login-screen");
  const st = document.getElementById("login-msg");
  if (st) st.innerText = msg || "";
  if (tela) tela.hidden = false;
  document.getElementById("login-user")?.focus();
}

function sair(msg) {
  if (SB.token) {   // encerra só a sessão deste aparelho; se falhar, ela já saiu daqui de qualquer jeito
    fetch(`${SUPABASE_URL}/auth/v1/logout?scope=local`, { method: "POST", headers: { apikey: SUPABASE_CHAVE, Authorization: `Bearer ${SB.token}` } }).catch(() => {});
  }
  AUTH = { user:"", refresh:"" };
  SB.token = ""; PJ.lista = null; PJ.quadro = null; limparPrecos();
  Object.assign(ACESSO, { telas: null, cadastros: {}, papeis: [], carregado: false });
  try { localStorage.removeItem(AUTH_KEY); } catch {}
  atualizarUsuarioUI();
  closeMenu();
  mostrarLogin(msg || "");
}

function respostaNegada(raw) {
  let j = null; try { j = JSON.parse(raw); } catch {}
  return !!(j && j.auth === false);
}

/* =========================
   SINAL DE COMUNICAÇÃO (topo da página)
   Conta as chamadas em andamento: vermelho enquanto houver alguma,
   verde quando todas terminaram, amarelo se alguma do lote falhou.
========================= */

const NET = { ativos: 0, erro: false, tempoEsgotado: false, prazos: new Set(), relogio: null };

function renderSinal() {
  const el = document.getElementById("net-status");
  const txt = document.getElementById("net-text");
  if (!el) return;
  const estado = NET.ativos > 0 ? "ocupado" : (NET.erro ? "erro" : "pronto");
  el.dataset.estado = estado;

  // Chamada com tempo limite em andamento (registro/foto): mostra a contagem regressiva
  const prazo = NET.prazos.size ? Math.max(...NET.prazos) : 0;
  const resta = prazo ? Math.max(0, Math.ceil((prazo - Date.now()) / 1000)) : 0;

  const rotulo = {
    ocupado: prazo ? `Gravando… ${resta}s` : "Consultando…",
    pronto: "Pronto",
    erro: NET.tempoEsgotado ? "tempo esgotado" : "erro"
  }[estado];
  const dica = {
    ocupado: prazo ? `Gravação em andamento (tempo limite em ${resta}s)` : "Consulta em andamento",
    pronto: "Consulta terminou",
    erro: NET.tempoEsgotado ? "O servidor não respondeu dentro do tempo limite (ver Debug)" : "Consulta terminou com erro (ver Debug)"
  }[estado];
  if (txt) txt.textContent = rotulo;
  el.title = NET.ativos > 1 ? `${dica} (${NET.ativos} chamadas)` : dica;
}

function netInicio() {
  if (NET.ativos === 0) { NET.erro = false; NET.tempoEsgotado = false; } // novo lote
  NET.ativos++;
  renderSinal();
}

function netFim(ok) {
  if (!ok) NET.erro = true;
  NET.ativos = Math.max(0, NET.ativos - 1);
  renderSinal();
}

function prazoInicio(ms) {
  const prazo = Date.now() + ms;
  NET.prazos.add(prazo);
  if (!NET.relogio) NET.relogio = setInterval(renderSinal, 1000);
  return prazo;
}

function prazoFim(prazo) {
  NET.prazos.delete(prazo);
  if (!NET.prazos.size && NET.relogio) { clearInterval(NET.relogio); NET.relogio = null; }
}

// Erro lançado quando a chamada passa do tempo limite
function erroTempoEsgotado(err) {
  return !!(err && err.name === "TempoEsgotado");
}

// Resposta "ok" = HTTP 2xx, JSON válido e sem ok:false
function respostaOk(resp, raw) {
  if (!resp.ok) return false;
  let j = null; try { j = JSON.parse(raw); } catch {}
  return !!(j && j.ok !== false);
}

// fetch com sinal; retorna { resp, raw } (o texto completo da resposta).
// tempoMs: se informado, desiste depois desse tempo e lança erro "TempoEsgotado".
// semSinal: não mexe no sinal do topo (espelho do Supabase: falha lá não pode parecer que o registro falhou)
async function netFetch(url, opts, tempoMs, semSinal) {
  if (!semSinal) netInicio();
  let ok = false, prazo = 0, timer = null;
  const ctrl = tempoMs ? new AbortController() : null;
  if (ctrl) {
    if (!semSinal) prazo = prazoInicio(tempoMs);
    timer = setTimeout(() => ctrl.abort(), tempoMs);
  }
  try {
    const resp = await fetch(url, Object.assign({}, opts, ctrl ? { signal: ctrl.signal } : {}));
    const raw = await resp.text();
    ok = respostaOk(resp, raw);
    return { resp, raw };
  } catch (err) {
    if (ctrl && ctrl.signal.aborted) {
      if (!semSinal) NET.tempoEsgotado = true;
      const e = new Error(`Tempo esgotado (${Math.round(tempoMs / 1000)}s)`);
      e.name = "TempoEsgotado";
      throw e;
    }
    throw err;
  } finally {
    if (timer) clearTimeout(timer);
    if (prazo) prazoFim(prazo);
    if (!semSinal) netFim(ok);
  }
}

// Pedido a um dos Apps Scripts pelo intermediário (função "google"). Retorna { resp, raw } como a netFetch.
// Login vencido: renova e manda de novo (o intermediário recusa antes de repassar, então nada é gravado duas vezes).
async function googlePost(destino, dados, tempoMs) {
  const enviar = async () => {
    try { if (!SB.token || Date.now() > SB.expira) await sbEntrar(); }
    catch (err) { netInicio(); netFim(false); err.naoEnviado = true; throw err; }   // sinal amarelo: o pedido nem saiu
    return netFetch(`${SUPABASE_URL}/functions/v1/google`, {
      method: "POST",
      headers: { Authorization: `Bearer ${SB.token}`, apikey: SUPABASE_CHAVE, "Content-Type": "application/json" },
      body: JSON.stringify(Object.assign({}, dados, { destino }))
    }, tempoMs);
  };
  let r = await enviar();
  if (respostaNegada(r.raw)) { SB.token = ""; r = await enviar(); }
  if (respostaNegada(r.raw)) {
    logDebug("Acesso negado pelo servidor. Voltando para o login.");
    sair("Acesso negado. Entre novamente.");
  }
  return r;
}

// "google:<destino>?mode=…&…" → texto da resposta do Apps Script
async function apiGet(url, tempoMs) {
  const [, destino, busca] = /^google:(\w+)\?(.*)$/.exec(url) || [];
  if (!destino) throw new Error("endereço inválido: " + url);
  const dados = Object.fromEntries(new URLSearchParams(busca));
  delete dados.t;   // só evitava cache do GET
  return (await googlePost(destino, dados, tempoMs)).raw;
}

async function fazerLogin(ev) {
  if (ev) ev.preventDefault();
  const user = (document.getElementById("login-user")?.value || "").trim().toLowerCase();
  const pass = document.getElementById("login-pass")?.value || "";
  const st = document.getElementById("login-msg"), btn = document.getElementById("btn-entrar");
  const dizer = t => { if (st) st.innerText = t; };

  if (!user || !pass) return dizer("Informe usuário e senha.");
  if (btn?.disabled) return;
  if (btn) btn.disabled = true;
  dizer("Verificando...");
  try {
    const j = await sbPedirToken("password", { email: `${user}@${SUPABASE_EMAIL_DOMINIO}`, password: pass });
    AUTH = { user, refresh: j.refresh_token };
    SB.token = j.access_token; SB.expira = j.expira;
    salvarAuth();
    document.getElementById("login-pass").value = "";
    document.getElementById("login-screen").hidden = true;
    dizer("");
    logDebug(`Login OK: ${user}`);
    atualizarUsuarioUI();
    if (!ehUsuarioConsulta()) carregarAcesso();
    else { ACESSO.carregado = true; atualizarUsuarioUI(); }
  } catch (err) {
    const cod = (err && err.codigo) || "";
    dizer(!err.recusado ? "Não consegui falar com o Supabase. Confira a internet e tente de novo."
      : cod === "email_not_confirmed" ? "Esta conta ainda não foi confirmada no Supabase."
      : cod === "user_banned" ? "Esta conta está bloqueada no Supabase."
      : "Usuário ou senha inválidos.");
    logDebug(`Login recusado: ${user} (${(err && err.message) || err})`);
  } finally {
    if (btn) btn.disabled = false;
  }
}

carregarAuth();

/* =========================
   SUPABASE: alimentação dupla (fase 1 da migração)
   O Google continua sendo o principal. Depois que o Apps Script confirma uma gravação, o mesmo registro
   vai para a função "espelho" (mesmo número de linha). Falha no Supabase só aparece no Debug e no rodapé.
   Token de acesso só na memória; quando vence, é renovado com o refresh token guardado no login.
========================= */

const SB = { token: "", expira: 0, falhas: 0 };

// Pede token ao Supabase Auth. Erro com "recusado" = o Supabase respondeu que não (senha errada, sessão encerrada);
// sem ele = rede ou servidor fora do ar, e ninguém é deslogado por isso.
async function sbPedirToken(tipo, corpo) {
  const { resp, raw } = await netFetch(`${SUPABASE_URL}/auth/v1/token?grant_type=${tipo}`, {
    method: "POST",
    headers: { apikey: SUPABASE_CHAVE, "Content-Type": "application/json" },
    body: JSON.stringify(corpo)
  }, ESPELHO_TIMEOUT_MS, true);
  let j = null; try { j = JSON.parse(raw); } catch {}
  if (resp.ok && j && j.access_token && j.refresh_token) {
    return Object.assign(j, { expira: Date.now() + ((Number(j.expires_in) || 3600) - 60) * 1000 });
  }
  const erro = new Error("login no Supabase recusado: " + ((j && (j.msg || j.error_description || j.error)) || `HTTP ${resp.status}`));
  erro.recusado = !!j && resp.status >= 400 && resp.status < 500 && resp.status !== 429;
  erro.codigo = (j && j.error_code) || "";
  throw erro;
}

// Dois pedidos ao mesmo tempo (espelho + outra consulta) usam a mesma renovação
function sbEntrar() {
  if (!SB.entrando) SB.entrando = sbRenovar().finally(() => { SB.entrando = null; });
  return SB.entrando;
}

// O código de renovação vale uma vez. Com duas abas abertas, uma espera a outra (navigator.locks) e usa o código mais novo do aparelho.
function sbRenovar() {
  const renovar = async () => {
    SB.token = "";
    const g = lerAuthGuardado(), eu = AUTH.user;
    if (g && g.refresh && g.user === eu) AUTH.refresh = String(g.refresh);
    if (!AUTH.refresh) throw new Error("sem sessão: entre com usuário e senha");
    try {
      const j = await sbPedirToken("refresh_token", { refresh_token: AUTH.refresh });
      if (AUTH.user !== eu) throw new Error("a pessoa saiu durante a renovação");
      AUTH.refresh = j.refresh_token;
      SB.token = j.access_token; SB.expira = j.expira;
      const agora = lerAuthGuardado();
      if (!agora || agora.user === eu) salvarAuth();   // outra aba pode ter entrado com outra pessoa
    } catch (err) {
      if (err.recusado && AUTH.user === eu) { logDebug("Sessão encerrada: " + err.message); sair("Sua sessão terminou. Entre novamente."); }
      throw err;
    }
  };
  return navigator.locks ? navigator.locks.request("ce_sessao", renovar) : renovar();
}

async function espelhoPost(modo, dados) {
  if (!SB.token || Date.now() > SB.expira) await sbEntrar();
  const { raw } = await netFetch(`${SUPABASE_URL}/functions/v1/espelho`, {
    method: "POST",
    headers: { Authorization: `Bearer ${SB.token}`, apikey: SUPABASE_CHAVE, "Content-Type": "application/json" },
    body: JSON.stringify(Object.assign({ modo }, dados))
  }, ESPELHO_TIMEOUT_MS, true);
  let j = null; try { j = JSON.parse(raw); } catch {}
  return j || { ok: false, error: "resposta inválida: " + String(raw).slice(0, 200) };
}

// Chamar só depois que o Apps Script confirmou a gravação. Não é esperado pela tela e nunca lança erro.
function espelhar(modo, dados) {
  if (!ESPELHO_SUPABASE || ehUsuarioConsulta()) return Promise.resolve();
  return (async () => {
    try {
      let j = await espelhoPost(modo, dados);
      if (j.auth === false) { SB.token = ""; j = await espelhoPost(modo, dados); } // token vencido: entra de novo
      if (!j.ok) throw new Error(j.error || "ok:false");
      logDebug(`Supabase ${modo}: ${j.detalhe || "ok"}`);
    } catch (err) {
      SB.falhas++;
      logDebug(`Supabase ${modo} FALHOU: ${(err && err.message) || err}`);
      atualizarRodapeVersao();
    }
  })();
}

// Rodapé: mostra a versão do app.js; se o index.html for de outra versão, há arquivo antigo em cache
function atualizarRodapeVersao() {
  const el = document.getElementById("app-footer");
  if (!el) return;
  const versaoHtml = document.querySelector('meta[name="app-version"]')?.content || "";
  const espelho = SB.falhas ? ` · Supabase: ${SB.falhas} falha${SB.falhas > 1 ? "s" : ""} (ver Debug)` : "";
  if (versaoHtml && versaoHtml !== APP_VERSION) {
    el.textContent = `Controle de Estoque · ${APP_VERSION} · página ${versaoHtml}: recarregue para atualizar${espelho}`;
    el.classList.add("app-footer-aviso");
    logDebug(`Versões diferentes: index.html=${versaoHtml}, app.js=${APP_VERSION}`);
  } else {
    el.textContent = `Controle de Estoque · ${APP_VERSION}${espelho}`;
  }
}

logDebug(`Carregado app.js versão ${APP_VERSION}`);
logDebug(`Google (planilhas e fotos): pelo intermediário ${SUPABASE_URL}/functions/v1/google`);
logDebug(`Espelho Supabase: ${ESPELHO_SUPABASE ? SUPABASE_URL : "desligado"}`);

window.addEventListener("DOMContentLoaded", () => {

  // Menu lateral
  const btnMenu = document.getElementById("btnMenu");
  const btnClose = document.getElementById("btnClose");
  const overlay = document.getElementById("overlay");

  if (btnMenu) btnMenu.addEventListener("click", openMenu);
  if (btnClose) btnClose.addEventListener("click", closeMenu);
  if (overlay) overlay.addEventListener("click", closeMenu);

  document.querySelectorAll(".nav button").forEach(btn => {
    btn.addEventListener("click", () => {
      showScreen(btn.dataset.screen);
      closeMenu();
    });
  });

  // Consultar ítem: fechar o bloco da leitura de QR desliga a câmera
  document.getElementById("cons-qr")?.addEventListener("toggle", e => {
    if (!e.target.open) pararLeitor();
  });

  // ESC fecha o menu
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeMenu();
  });

  atualizarRodapeVersao();

  // Tela padrão
  showScreen("consulta");

  // Ajuste de machine card
  document.getElementById("aj-gt")?.addEventListener("change", onGtAjuste);
  document.getElementById("aj-confirmo")?.addEventListener("input", atualizarBotaoAjuste);
  document.getElementById("aj-gravar")?.addEventListener("click", gravarAjuste);
  document.getElementById("aj-voltar")?.addEventListener("click", () => showScreen(AJ.voltar || "cadastro"));

  // Equipamento
  document.getElementById("eq-grua")?.addEventListener("change", onGruaEq);
  document.getElementById("eq-gt")?.addEventListener("change", onGtEq);
  document.getElementById("eq-lanca")?.addEventListener("change", renderListaEq);
  // Cadastro Acessórios → Viga
  VC_NUM.forEach(id => document.getElementById(id)?.addEventListener("input", e => {
    const so = e.target.value.replace(/\D/g, "");
    if (so !== e.target.value) e.target.value = so;
    atualizarCodigoViga();
  }));
  ["vc-tipo", "vc-secao"].forEach(id => document.getElementById(id)?.addEventListener("change", atualizarCodigoViga));
  document.getElementById("vc-usar")?.addEventListener("click", usarCodigoViga);
  // Cadastro Acessórios → Quadro de ancoragem
  document.getElementById("ca-tipo")?.addEventListener("change", mudouTipoAcess);
  document.getElementById("qa-classe")?.addEventListener("change", onQuadroClasse);
  document.getElementById("qa-comp")?.addEventListener("change", atualizarQuadro);
  document.getElementById("qa-ind")?.addEventListener("input", e => {
    const so = e.target.value.replace(/\D/g, "");
    if (so !== e.target.value) e.target.value = so;
    atualizarQuadro();
  });
  document.getElementById("qa-usar")?.addEventListener("click", usarQuadro);
  ["vg-tipo", "vg-secao", "vg-diametro", "vg-comprimento"].forEach(id =>
    document.getElementById(id)?.addEventListener("change", renderVigas));
  document.getElementById("ac-tipo")?.addEventListener("change", mudouTipoAcessorios);
  ["aq-inv", "aq-classe"].forEach(id => document.getElementById(id)?.addEventListener("change", renderQuadrosAcessorios));

  // Login
  document.getElementById("login-form")?.addEventListener("submit", fazerLogin);
  document.getElementById("btn-sair")?.addEventListener("click", () => sair());
  atualizarUsuarioUI();
  if (!AUTH.user || !AUTH.refresh) mostrarLogin(AVISO_LOGIN);
  else if (!ehUsuarioConsulta()) carregarAcesso();
  else { ACESSO.carregado = true; atualizarUsuarioUI(); }

  const rua = document.getElementById("rua-input");
  const andar = document.getElementById("andar-input");
  const campo1 = document.getElementById("campo1");
  const codigoC = document.getElementById("codigo-c-input");
  const numInv = document.getElementById("numinv-input");
  const campo1Cad = document.getElementById("campo1_cad");
  const campo2Cad = document.getElementById("campo2_cad");


  function onlyDigits(el, label) {
    if (!el) return;
    el.addEventListener("input", () => {
      const before = el.value;
      const after = before.replace(/\D+/g, "");
      if (before !== after) {
        el.value = after;
        logDebug(`${label}: removidos caracteres não numéricos.`);
      }
    });
  }

  onlyDigits(rua, "Rua");
  onlyDigits(andar, "Andar");
  onlyDigits(numInv, "NumInv");
  onlyDigits(codigoC, "Codigo C");
  if (codigoC) codigoC.addEventListener("input", atualizarBotaoBuscaCompleta);

  if (campo1) campo1.addEventListener("input", () => setCampo1CorPorTamanho(campo1.value.trim()));

  // Bind: master (Consulta) <-> Cadastro (duplicados)
  if (campo1) campo1.addEventListener("input", () => { syncCampo1ToCadastro(); });
  if (campo2) campo2.addEventListener("input", () => { syncCampo2ToCadastro(); });

  if (campo1Cad) campo1Cad.addEventListener("input", () => { syncCadastroToMaster(); });
  if (campo2Cad) campo2Cad.addEventListener("input", () => { syncCadastroToMaster(); });

  // Inicializa duplicados
  syncCampo1ToCadastro();
  syncCampo2ToCadastro();


  // Substituir foto (pede slot 1..4)
  const btnSub = document.getElementById("btn-substfoto");
  if (btnSub) btnSub.addEventListener("click", () => substituirFotoLinhaUI());

  // Modal handlers
  const btnOpen = document.getElementById("foto-modal-open");
  const btnCancel = document.getElementById("foto-modal-cancel");
  const fileInput = document.getElementById("foto-input");

  if (btnOpen && fileInput) {
    btnOpen.addEventListener("click", () => {
      fileInput.value = ""; // permite escolher o mesmo arquivo novamente
      fileInput.click();    // gesto do usuário => mobile abre câmera
    });
  }

  // Cancelar / Concluir: encerra o ciclo de fotos (e destrava o Registrar, se veio dele)
  if (btnCancel) {
    btnCancel.addEventListener("click", () => encerrarCicloFotos());
  }

  if (fileInput) {
    fileInput.addEventListener("change", async () => {
      const file = fileInput.files && fileInput.files[0];
      if (!file) return; // câmera cancelada: a janela continua aberta

      if (!pendingFoto || !pendingFoto.row || !pendingFoto.slot) {
        logDebug("foto-input: pendingFoto vazio. Cancelando upload.");
        encerrarCicloFotos();
        return;
      }

      const { row, slot, origem } = pendingFoto;
      logDebug(`Foto selecionada (${origem}). row=${row}, slot=${slot}, name=${file.name}, type=${file.type}, size=${file.size}`);

      // A janela fica aberta mostrando o envio (botões travados)
      estadoModalFoto({ texto: `Linha ${row} — enviando Foto ${slot}…`, abrir: null, fechar: null });
      setStatusCadastro(`Enviando Foto ${slot} da linha ${row}…`);

      try {
        const j = await uploadFotoParaLinha(row, slot, file);
        logDebug(`Foto OK: row=${j.row} slot=${j.slot} url=${j.fotoUrl}`);
        setStatusCadastro(`Foto ${slot} enviada (linha ${row}).`);
        consultarLinhaInventario(row); // atualiza resumo + habilita/desabilita botões

        if (origem === "registrar" && slot < 4) {
          // Próxima foto: precisa de um toque do usuário para abrir a câmera
          pendingFoto = { row, slot: slot + 1, origem };
          estadoModalFoto({
            texto: `Linha ${row} — Foto ${slot} enviada ✓. Adicionar outra foto?`,
            abrir: `Tirar Foto ${slot + 1}`, fechar: "Concluir"
          });
        } else {
          estadoModalFoto({ texto: `Linha ${row} — Foto ${slot} enviada ✓.`, abrir: null, fechar: "Concluir" });
        }
      } catch (e) {
        logDebug("Erro ao processar/enviar foto: " + e);
        const motivo = erroTempoEsgotado(e)
          ? `tempo esgotado (${FOTO_TIMEOUT_MS / 1000}s). Confira em Consultar Inventário antes de reenviar.`
          : "falha no envio (ver Debug).";
        setStatusCadastro(`Foto ${slot} da linha ${row}: ${motivo}`);
        estadoModalFoto({
          texto: `Linha ${row} — Foto ${slot}: ${motivo}`,
          abrir: "Tentar de novo", fechar: "Concluir"
        });
      }
    });
  }

  // Inicializa botões visíveis e desabilitados
  atualizarBotoesFotos({ fotoUrl:"", fotoUrl2:"", fotoUrl3:"", fotoUrl4:"" });
});

function setCampo1CorPorTamanho(valor) {
  const el = document.getElementById("campo1");
  setCampo1Classes(el, valor);
  const elCad = document.getElementById("campo1_cad");
  setCampo1Classes(elCad, valor);
}

function limparDebug() { const el = document.getElementById("debug-log"); if (el) el.value = ""; }
function copiarDebug() { const el = document.getElementById("debug-log"); if (!el) return; el.select(); document.execCommand("copy"); }

/* =========================
   Fotos: botões sempre visíveis (disabled quando vazio)
========================= */

function atualizarBotoesFotos(d) {
  FOTO_URLS[1] = String(d.fotoUrl  || "").trim();
  FOTO_URLS[2] = String(d.fotoUrl2 || "").trim();
  FOTO_URLS[3] = String(d.fotoUrl3 || "").trim();
  FOTO_URLS[4] = String(d.fotoUrl4 || "").trim();

  for (let i=1;i<=4;i++){
    const btn = document.getElementById(`btn-abrirfoto${i}`);
    if (!btn) continue;
    const url = FOTO_URLS[i];
    btn.disabled = !url;
    btn.title = url ? url : "Sem foto nesta posição";
  }
}

function abrirFoto(slot) {
  const url = FOTO_URLS[Number(slot)] || "";
  if (!url) return;
  window.open(url, "_blank", "noopener,noreferrer");
}

function atualizarBotoesFotosUlt(d) {
  FOTO_URLS_ULT[1] = String(d.fotoUrl  || "").trim();
  FOTO_URLS_ULT[2] = String(d.fotoUrl2 || "").trim();
  FOTO_URLS_ULT[3] = String(d.fotoUrl3 || "").trim();
  FOTO_URLS_ULT[4] = String(d.fotoUrl4 || "").trim();

  for (let i=1;i<=4;i++){
    const btn = document.getElementById(`btn-ult-foto${i}`);
    if (!btn) continue;
    const url = FOTO_URLS_ULT[i];
    btn.disabled = !url;
    btn.title = url ? url : "Sem foto nesta posição";
  }
}

function abrirFotoUlt(slot) {
  const url = FOTO_URLS_ULT[Number(slot)] || "";
  if (!url) return;
  window.open(url, "_blank", "noopener,noreferrer");
}

/* =========================
   Modal foto
========================= */

function abrirModalFoto(row, slot, origem) {
  pendingFoto = { row:Number(row), slot:Number(slot), origem:String(origem||"") };

  estadoModalFoto({
    texto: `Linha ${row} — Foto ${slot}: toque em "Abrir câmera / selecionar arquivo"`,
    abrir: "Abrir câmera / selecionar arquivo", fechar: "Cancelar"
  });
  const modal = document.getElementById("foto-modal");
  if (modal) modal.style.display = "block";
}

// Atualiza texto e botões da janela de foto. abrir/fechar = rótulo, ou null para esconder/travar.
function estadoModalFoto({ texto, abrir, fechar }) {
  const txt = document.getElementById("foto-modal-text");
  const btnOpen = document.getElementById("foto-modal-open");
  const btnCancel = document.getElementById("foto-modal-cancel");
  if (txt) txt.innerText = texto || "";
  if (btnOpen) {
    btnOpen.hidden = !abrir;
    if (abrir) btnOpen.textContent = abrir;
  }
  if (btnCancel) {
    btnCancel.disabled = !fechar;
    btnCancel.textContent = fechar || "Aguarde…";
  }
}

function fecharModalFoto() {
  const modal = document.getElementById("foto-modal");
  if (modal) modal.style.display = "none";
}

function encerrarCicloFotos() {
  fecharModalFoto();
  const veioDoRegistro = pendingFoto && pendingFoto.origem === "registrar";
  pendingFoto = null;
  if (veioDoRegistro || REGISTRO_EM_CURSO) travarRegistro(false);
}

/* =========================
   QR / Scanner
========================= */

function iniciarLeitor(alvoId = "qr-reader") {
  if (scannerRunning) return;
  logDebug(`Iniciando leitor (${alvoId})...`);
  html5QrCode = new Html5Qrcode(alvoId);

  leituraProcessada = false;
  lastHandledAt = 0;

  const config = { fps: 10, qrbox: 250 };

  html5QrCode.start(
    { facingMode: { exact: "environment" } },
    config,
    qrCodeMessage => processarQRCode(qrCodeMessage)
  ).then(() => {
    scannerRunning = true;
    logDebug("Leitor iniciado com facingMode=environment.");
  }).catch(async (err) => {
    logDebug("Falhou facingMode=environment, listando câmeras... " + err);
    try {
      const cameras = await Html5Qrcode.getCameras();
      if (!cameras || !cameras.length) { logDebug("Nenhuma câmera encontrada."); return; }
      const preferidas = cameras.filter(c => /back|rear|traseira|environment/i.test(c.label || ""));
      const escolhida = preferidas[0] || cameras[cameras.length - 1];
      logDebug("Câmera escolhida: " + (escolhida.label || escolhida.id));
      html5QrCode.start(
        escolhida.id,
        config,
        qrCodeMessage => processarQRCode(qrCodeMessage)
      ).then(() => {
        scannerRunning = true;
        leituraProcessada = false;
        lastHandledAt = 0;
        logDebug("Leitor iniciado com cameraId selecionada.");
      }).catch(e2 => logDebug("Erro ao iniciar com cameraId: " + e2));
    } catch (e) {
      logDebug("Erro ao obter lista de câmeras: " + e);
    }
  });
}

function pararLeitor() {
  if (html5QrCode && scannerRunning) {
    logDebug("Parando leitor...");
    html5QrCode.stop().then(() => {
      html5QrCode.clear();
      scannerRunning = false;
      logDebug("Leitor parado e área limpa.");
    }).catch(err => logDebug("Erro ao parar leitor: " + err));
  }
}

function processarQRCode(qrCodeMessage) {
  const now = Date.now();
  if (leituraProcessada || (now - lastHandledAt) < 800) {
    logDebug("Leitura ignorada (debounce ativo).");
    return;
  }
  leituraProcessada = true;
  lastHandledAt = now;

  logDebug("QR bruto lido: " + qrCodeMessage);
  const partes = qrCodeMessage.split("|").filter(Boolean);
  logDebug("Partes após split('|'): " + JSON.stringify(partes));

  if (partes.length < 2) {
    logDebug("Formato inválido: esperado ao menos parte0 e parte1.");
    leituraProcessada = false;
    return;
  }

  pararLeitor();

  const parte0 = String(partes[0]).trim();
  const parte1Original = String(partes[1] || "").trim();
  let parte1Limpo = parte1Original.replace(/^0+/, "");
  if (parte1Limpo === "") parte1Limpo = "0";

  // Envio de grua: a leitura vai para o romaneio aberto (conferência), não para a Consulta
  if (CURRENT_SCREEN === "envio" && ENV.view === "romaneio") {
    leituraProcessada = false;
    lerPecaEnvio(parte0, parte1Limpo === "0" ? "" : parte1Limpo, { manual: false });
    return;
  }

  document.getElementById("codigo-lido").value = qrCodeMessage;
  const lidoCad = document.getElementById("codigo-lido-cad");
  if (lidoCad) lidoCad.value = qrCodeMessage;
  document.getElementById("campo1").value = parte0;
  document.getElementById("campo2").value = parte1Limpo;

  // sincroniza duplicados no Cadastro
  syncCampo1ToCadastro();
  syncCampo2ToCadastro();

  setCampo1CorPorTamanho(parte0);
  logDebug(`Parte[1] original: ${parte1Original} | limpa: ${parte1Limpo}`);

  consultarDados();
}

/* =========================
   CONSULTA (Consolidado) - mantém seu fluxo atual
========================= */

// Consultar ítem: os blocos do resultado ficam escondidos até a primeira consulta; depois abrem e a tela rola até eles
function mostrarResultadoConsulta() {
  const box = document.getElementById("cons-resultado");
  if (!box) return;
  box.hidden = false;
  ["cons-res", "cons-ult", "cons-mov"].forEach(id => { const d = document.getElementById(id); if (d) d.open = true; });
  // Histórico de movimentação vem do Supabase: o usuário consulta não o chama
  const mov = document.getElementById("cons-mov");
  if (mov) mov.hidden = ehUsuarioConsulta();
  if (CURRENT_SCREEN === "consulta") {
    setTimeout(() => box.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  }
}

// Consultar ítem (v7.10.0): um pedido só ao Supabase (modo consulta_item, cópia das planilhas com a data à vista). Se ele falhar, vai ao
// Google como antes (consultarNoGoogle). CONS.seq descarta a resposta de uma peça anterior.
const CONS = { seq: 0 };
const CONSULTA_TIMEOUT_MS = 12000;   // a função responde em ~0,5 s (até ~4 s depois de parada); passou disso, tenta o Google
const CAMPOS_CONS = ["resultado-google", "gruas-aplicaveis", "correspondencia-exata", "descricao-pt"];
const consCampo = (id, v) => { const e = document.getElementById(id); if (e) e.value = v; };
const consTodos = v => CAMPOS_CONS.forEach(id => consCampo(id, v));
const consFonte = msg => { const e = document.getElementById("cons-fonte"); if (e) e.textContent = msg || ""; };

async function consultarDados() {
  mostrarResultadoConsulta();
  const seq = ++CONS.seq;
  const parte0 = (document.getElementById("campo1")?.value || "").trim();
  let parte1 = (document.getElementById("campo2")?.value || "").trim();
  const codigoC = (document.getElementById("codigo-c-input")?.value || "").trim();

  consTodos("");
  consFonte("");
  limparUltimoInventario("");
  limparListaInventario();
  const mov = document.getElementById("mov-corpo");
  if (mov) mov.replaceChildren();

  if (!parte0 && !codigoC) {
    consTodos("Não encontrado");
    limparUltimoInventario("Informe Código 9 + Código individual ou o Código C.");
    logDebug("ConsultarUI: campo1 e Codigo C vazios. Nada a fazer.");
    return;
  }

  // Último inventário exige Código 9 AND Código individual (antes de normalizar vazio -> "0")
  const individualInformado = parte1 !== "";
  if (parte0) {
    parte1 = parte1.replace(/^0+/, "") || "0";
    consCampo("campo2", parte1);
    setCampo1CorPorTamanho(parte0);
  }

  consFonte("Consultando…");
  const pedido = parte0 ? { codigo9: parte0, id_individual: individualInformado ? parte1 : "" }
    : { codigo_c: codigoC, id_individual: individualInformado ? parte1.replace(/^0+/, "") || "0" : "" };
  logDebug("Consulta (Supabase): " + JSON.stringify(pedido));
  const j = await funcPost("romaneio", "consulta_item", pedido, false, CONSULTA_TIMEOUT_MS);
  if (seq !== CONS.seq) return;   // outra peça já foi consultada
  if (!j.ok) {
    logDebug("Consulta: o Supabase falhou, lendo do Google.");
    consFonte("O Supabase não respondeu: lido direto das planilhas do Google.");
    consultarNoGoogle(parte0, parte1, individualInformado, codigoC);
    return;
  }
  logDebug("Resposta consulta_item: " + JSON.stringify(Object.assign({}, j, { historico: j.historico ? "(…)" : j.historico })));
  mostrarConsulta(j, individualInformado);
}

const dataBr = d => /^\d{4}-\d{2}-\d{2}$/.test(d || "") ? d.split("-").reverse().join("/") : "";

// j = resposta de consulta_item
function mostrarConsulta(j, individualInformado) {
  if (!j.codigo9) {   // Código C que não está na MachineCards
    consTodos("Não encontrado");
    limparUltimoInventario("Código C não encontrado.");
  } else {
    if (!(document.getElementById("campo1")?.value || "").trim()) { consCampo("campo1", j.codigo9); setCampo1CorPorTamanho(j.codigo9); }   // veio pelo Código C
    consCampo("resultado-google", j.resultado || "Não encontrado");
    consCampo("correspondencia-exata", j.exata || "Não encontrado");
    consCampo("descricao-pt", j.descricao || "Não encontrado");
    mostrarGruasConsulta(j);
    if (individualInformado) mostrarUltimoInventario(j.ultimo);
    else limparUltimoInventario("Informe o Código individual para ver o último inventário.");
    const mov = document.getElementById("mov-corpo");
    if (mov && !individualInformado) mov.replaceChildren(eqEl("p", "secao-info", "Informe o Código individual para ver onde a peça está."));
    else if (mov && j.historico) renderHistoricoCodigo(mov, Object.assign({ ok: true }, j.historico));
  }
  if (!j.copia) { consFonte(""); return; }
  const mc = dataBr(j.copia.machinecards), rel = dataBr(j.copia.relacao);
  consFonte(mc && mc === rel ? `Planilhas de ${mc}.` : mc || rel ? `MachineCards de ${mc || "data não informada"}, RELAÇÃO de ${rel || "data não informada"}.` : "Data das planilhas não informada.");
}

function mostrarGruasConsulta(j) {
  const el = document.getElementById("gruas-aplicaveis");
  if (!el) return;
  const listaC = Array.isArray(j.gruasC) ? j.gruasC : [];
  const listaM = Array.isArray(j.gruasM) ? j.gruasM : [];
  const linhas = [];
  if (listaC.length) linhas.push(`Modelos (C): ${listaC.join(", ")}`);
  if (listaM.length) linhas.push(`Aplicações (M): ${listaM.join(", ")}`);
  // Compatíveis: uma linha por código compatível, com os GTs que o usam
  const porCodigo = {};
  (Array.isArray(j.compat) ? j.compat : []).forEach(x => {
    (porCodigo[x.codigoC] = porCodigo[x.codigoC] || []).push(x.gt + (x.ajuste ? " (ajuste)" : ""));
  });
  Object.keys(porCodigo).forEach(c => linhas.push(`Compatíveis: ${porCodigo[c].join(", ")} → ${c}`));
  const ajustes = Array.isArray(j.ajustes) ? j.ajustes : [];
  if (ajustes.length) {
    linhas.push(`Por ajuste: ${ajustes.map(a => `${a.gt} (${a.inclusao ? "inclusão" : "substituição"})`).join(", ")}`);
  }
  el.value = linhas.length ? linhas.join("\n") : "Não encontrado";
  el.style.height = "auto";                       // cresce com as linhas (e quebras no celular)
  el.style.height = (el.scrollHeight + 2) + "px";
}

// Reserva: as cinco leituras do Google, como até a v7.9.0
function consultarNoGoogle(parte0, parte1, individualInformado, codigoC) {
  const elI = document.getElementById("resultado-google"), seq = CONS.seq;   // resposta atrasada de outra peça é descartada
  if (!parte0) {
    const chaveL = formatarCodigoC(codigoC);
    logDebug(`ConsultarUI: campo1 vazio -> buscando H por L usando chave "${chaveL}".`);

    const urlHporL = `${ENDPOINT_CONSULTA}?mode=h_por_l&l=${encodeURIComponent(chaveL)}&t=${Date.now()}`;
    logDebug("GET Buscar H por L (L->H): " + urlHporL);

    apiGet(urlHporL).then(raw=>{
      if (seq !== CONS.seq) return;
      logDebug("Resposta (L->H) raw: " + raw);
      let j=null; try{ j=JSON.parse(raw); }catch{}

      if (j && j.ok && (j.h||"").trim()) {
        const h = String(j.h).trim();
        document.getElementById("campo1").value = h;
        setCampo1CorPorTamanho(h);
        consultarNoGoogle(h, individualInformado ? parte1 : "0", individualInformado, "");
      } else {
        logDebug("ConsultarUI: não encontrou ocorrência em L.");
        consTodos("Não encontrado");
        limparUltimoInventario("Código C não encontrado.");
      }
    });

    return;
  }

  const urlI = `${ENDPOINT_CONSULTA}?mode=i_por_h&codigo=${encodeURIComponent(parte0)}`;
  logDebug("GET Resultado da consulta (H->I): " + urlI);
  apiGet(urlI).then(raw=>{
    if (seq !== CONS.seq) return;
    logDebug("Resposta (H->I) raw: " + raw);
    let j=null; try{ j=JSON.parse(raw); }catch{}
    if (j && j.ok) { const v=(j.resultado||"").trim(); if (elI) elI.value = v || "Não encontrado"; }
    else { if (elI) elI.value = "Não encontrado"; }
  });

  const urlGruas = `${ENDPOINT_CONSULTA}?mode=gruas&h=${encodeURIComponent(parte0)}`;
  logDebug("GET Gruas aplicáveis (H->C[] & M[]): " + urlGruas);
  apiGet(urlGruas).then(raw=>{
    if (seq !== CONS.seq) return;
    logDebug("Resposta Gruas raw: " + raw);
    let j=null; try{ j=JSON.parse(raw); }catch{}
    if (j && j.ok) {
      mostrarGruasConsulta(j);
    } else {
      document.getElementById("gruas-aplicaveis").value = "Não encontrado";
    }
  });

  const urlExata = `${ENDPOINT_CONSULTA}?mode=exata&h=${encodeURIComponent(parte0)}&k=${encodeURIComponent(parte1)}`;
  logDebug("GET Correspondência exata (H&K->M): " + urlExata);
  apiGet(urlExata).then(raw=>{
    if (seq !== CONS.seq) return;
    logDebug("Resposta Exata raw: " + raw);
    let j=null; try{ j=JSON.parse(raw); }catch{}
    document.getElementById("correspondencia-exata").value =
      (j && j.ok && (j.exata||"").trim()) ? (j.exata||"").trim() : "Não encontrado";
  });

  const urlDescPT = `${ENDPOINT_CONSULTA}?mode=desc_pt&h=${encodeURIComponent(parte0)}`;
  logDebug("GET Descrição Português: " + urlDescPT);
  apiGet(urlDescPT).then(raw=>{
    if (seq !== CONS.seq) return;
    logDebug("Resposta Descrição PT raw: " + raw);
    let j=null; try{ j=JSON.parse(raw); }catch{}
    document.getElementById("descricao-pt").value =
      (j && j.ok && (j.descricao||"").trim()) ? (j.descricao||"").trim() : "Não encontrado";
  });

  if (individualInformado) {
    consultarUltimoInventario(parte0, parte1);
    carregarHistoricoPeca(parte0, parte1);
  } else {
    limparUltimoInventario("Informe o Código individual para ver o último inventário.");
    const mc = document.getElementById("mov-corpo");
    if (mc) mc.replaceChildren(eqEl("p", "secao-info", "Informe o Código individual para ver onde a peça está."));
  }
}

/* =========================
   ÚLTIMO INVENTÁRIO (Código 9 + Código individual)
========================= */

/* =========================
   EQUIPAMENTO: grua → GT → comprimento de lança → lanças e tirantes (+ machine cards do GT)
========================= */

const EQ = {
  gruasCarregadas: false,
  lancasPorGrua: {},   // grua -> resposta de lancas_grua
  mcPorGt: {},         // GT -> mapa Código C -> [{id, codigo9, codigoC}]
  inv: null,           // resposta de inv_resumo (planilha de inventário)
  invSel: new Set(),   // NumInv marcados para conferir
  seq: 0               // descarta respostas de uma seleção anterior
};

function eqNorm(v) {
  return String(v == null ? "" : v).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
}

// Código C só com letras/dígitos, sem sufixo (mesma regra do Apps Script)
function eqChaveC(v) {
  const d = String(v == null ? "" : v).toUpperCase().replace(/[^0-9A-Z]/g, "");
  const m = d.match(/^C\d{12}/);
  return m ? m[0] : "";
}

function eqSelect(id, opcoes, placeholder) {
  const sel = document.getElementById(id);
  if (!sel) return;
  sel.replaceChildren();
  const ph = document.createElement("option");
  ph.value = ""; ph.textContent = placeholder;
  sel.appendChild(ph);
  opcoes.forEach(v => { const o = document.createElement("option"); o.value = v; o.textContent = v; sel.appendChild(o); });
  sel.disabled = !opcoes.length;
}

function eqStatus(msg) {
  const el = document.getElementById("eq-status");
  if (el) el.textContent = msg || "";
}

async function eqGetJson(url) {
  const raw = await apiGet(url);
  logDebug("Resposta Equipamento raw: " + raw.slice(0, 500));
  let j = null; try { j = JSON.parse(raw); } catch {}
  return j;
}

async function carregarGruasEq() {
  eqSelect("eq-grua", [], "Carregando…");
  eqStatus("");
  try {
    const j = await eqGetJson(`${ENDPOINT_CONSULTA}?mode=gruas_lista&t=${Date.now()}`);
    if (!(j && j.ok && Array.isArray(j.gruas))) throw new Error(j && j.error || "resposta inválida");
    eqSelect("eq-grua", j.gruas, "Selecione a grua…");
    EQ.gruasCarregadas = true;
  } catch (err) {
    logDebug("Erro gruas_lista: " + err);
    eqSelect("eq-grua", [], "Erro ao carregar");
    eqStatus("Não foi possível carregar a lista de gruas (ver Debug). Abra a tela de novo para tentar.");
  }
}

/* Caixas "Inventário N (x registros)": Equipamento, Consultar Inventário e Acessórios (cada tela com a sua seleção) */

function ordenarNumInv(lista) {
  return [...lista].sort((a, b) => (Number(a) - Number(b)) || String(a).localeCompare(String(b)));
}

// inv_resumo: { numinvs:[{numInv, registros}], chaves:{"código9|individual": {NumInv: linha}} }
async function buscarInvResumo() {
  const j = await eqGetJson(`${ENDPOINT_REGISTRO}?mode=inv_resumo&t=${Date.now()}`);
  if (!(j && j.ok && Array.isArray(j.numinvs))) throw new Error(j && j.error || "resposta inválida");
  return j;
}

// Mantém só seleções que ainda existem na planilha
function podarSelecaoInv(sel, numinvs) {
  const existentes = new Set(numinvs.map(n => n.numInv));
  sel.forEach(n => { if (!existentes.has(n)) sel.delete(n); });
}

function atualizarResumoInv(resumoId, sel) {
  const resumo = document.getElementById(resumoId);
  if (!resumo) return;
  const lista = ordenarNumInv(sel);
  resumo.textContent = lista.length ? `Inventário ${lista.join(", ")}` : "Nenhum selecionado (toque para escolher)";
}

function renderOpcoesInv(boxId, resumoId, numinvs, sel, aoMudar) {
  const box = document.getElementById(boxId);
  if (!box) return;
  box.replaceChildren();
  if (!numinvs.length) box.textContent = "Nenhum número de inventário na planilha.";
  numinvs.forEach(({ numInv, registros }) => {
    const lab = document.createElement("label");
    lab.className = "eq-inv-opcao";
    const cb = document.createElement("input");
    cb.type = "checkbox"; cb.value = numInv; cb.checked = sel.has(numInv);
    cb.addEventListener("change", () => {
      if (cb.checked) sel.add(numInv); else sel.delete(numInv);
      atualizarResumoInv(resumoId, sel);
      aoMudar();
    });
    lab.appendChild(cb);
    lab.appendChild(document.createTextNode(` Inventário ${numInv} (${registros} registros)`));
    box.appendChild(lab);
  });
  atualizarResumoInv(resumoId, sel);
}

async function carregarInventariosEq() {
  const resumo = document.getElementById("eq-inv-resumo");
  if (resumo && !EQ.inv) resumo.textContent = "Carregando…";
  try {
    const j = await buscarInvResumo();
    EQ.inv = j;
    podarSelecaoInv(EQ.invSel, j.numinvs);
    renderOpcoesInvEq();
    renderListaEq();
  } catch (err) {
    logDebug("Erro inv_resumo: " + err);
    if (resumo) resumo.textContent = "Erro ao carregar os inventários (ver Debug)";
  }
}

function renderOpcoesInvEq() {
  if (EQ.inv) renderOpcoesInv("eq-inv-opcoes", "eq-inv-resumo", EQ.inv.numinvs, EQ.invSel, renderListaEq);
}

// Linhas de inventário (NumInv marcados) para o par Código 9 + código individual
function inventariadoEq(codigo9, id) {
  if (!EQ.inv || !EQ.invSel.size) return null;
  const regs = EQ.inv.chaves[`${semZeros(codigo9)}|${semZeros(id)}`] || {};
  const achados = [...EQ.invSel].filter(n => regs[n]).map(n => ({ numInv: n, row: regs[n] }));
  return achados;
}

// Abre a Consulta ítem com Código 9 + código individual e já consulta
function abrirConsultaPecaEq(codigo9, id) {
  showScreen("consulta");
  document.getElementById("campo1").value = String(codigo9);
  document.getElementById("campo2").value = String(id);
  const cc = document.getElementById("codigo-c-input");
  if (cc) cc.value = "";
  syncCampo1ToCadastro();
  syncCampo2ToCadastro();
  window.scrollTo(0, 0);
  consultarDados();
}

/* =========================
   2.1) CADASTRO ACESSÓRIOS → VIGA
   Monta V.TIPO.SEÇÃO.DIÂMETRO.COMPRIMENTO.FURO_E.FURO_D-SEQ campo a campo e passa para o Cadastro
   (código no campo 1, sequencial sem zeros à esquerda no individual). Sequencial sugerido = maior já usado + 1.
========================= */

const VC = { seqUsados: new Map(), sugerido: "" }; // seqUsados: nº → código já registrado com ele
const VC_NUM = ["vc-diam", "vc-comp", "vc-furoe", "vc-furod", "vc-seq"];

async function carregarCadAcess() {
  if (document.getElementById("ca-tipo")?.value === "quadro") abrirQuadroAcess();
  const dica = document.getElementById("vc-seq-dica");
  try {
    const j = await buscarInvResumo();
    VC.seqUsados = new Map();
    Object.keys(j.chaves || {}).filter(k => /^V\./i.test(k)).forEach(k => {
      const i = k.lastIndexOf("|");
      const codigo = k.slice(0, i), id = k.slice(i + 1);
      const m = codigo.match(/-(\d+)\s*$/);
      [m && m[1], id].forEach(s => {
        const n = parseInt(s, 10);
        if (n > 0 && !VC.seqUsados.has(n)) VC.seqUsados.set(n, codigo);
      });
    });
    const maior = Math.max(0, ...VC.seqUsados.keys());
    VC.sugerido = String(Math.min(maior + 1, 99)).padStart(2, "0");
    const seq = document.getElementById("vc-seq");
    if (seq) seq.value = VC.sugerido;
    if (dica) dica.textContent = `Nº sequencial (sugerido ${VC.sugerido}; último usado ${String(maior).padStart(2, "0")})`;
  } catch (err) {
    logDebug("Erro inv_resumo (Cadastro Acessórios): " + err);
    if (dica) dica.textContent = "Nº sequencial (não foi possível sugerir; ver Debug)";
  }
  atualizarCodigoViga();
}

function codigoVigaAtual() {
  const v = id => (document.getElementById(id)?.value || "").trim();
  const seq = v("vc-seq");
  return {
    tipo: v("vc-tipo"), secao: v("vc-secao"), diam: v("vc-diam"), comp: v("vc-comp"),
    furoE: v("vc-furoe"), furoD: v("vc-furod"), seq: seq ? seq.padStart(2, "0") : "",
  };
}

// Atualiza a prévia e a mensagem; devolve o código quando pode ser usado (senão "")
function atualizarCodigoViga() {
  const c = codigoVigaAtual();
  const q = s => s === "" ? "?" : s;
  const codigo = `V.${q(c.tipo)}.${q(c.secao)}.${q(c.diam)}.${q(c.comp)}.${q(c.furoE)}.${q(c.furoD)}-${q(c.seq)}`;
  document.getElementById("vc-codigo").textContent = codigo;

  const faltam = [];
  if (!c.tipo) faltam.push("tipo");
  if (!c.secao) faltam.push("seção");
  if (!Number(c.diam)) faltam.push("diâmetro");
  if (!Number(c.comp)) faltam.push("comprimento");
  if (!c.furoE) faltam.push("furo esquerdo");
  if (!c.furoD) faltam.push("furo direito");
  if (!Number(c.seq)) faltam.push("sequencial");

  let texto = "", classe = "", ok = !faltam.length;
  if (!ok) texto = "Falta: " + faltam.join(", ") + ".";
  else {
    const usado = VC.seqUsados.get(Number(c.seq));
    if (usado && usado.toUpperCase() === codigo.toUpperCase()) {
      texto = "Essa viga já está no inventário: será um novo registro dela (ex.: outro inventário).";
      classe = "vc-aviso";
    } else if (usado) {
      texto = `O sequencial ${c.seq} já é da viga ${usado}. Use outro (sugerido ${VC.sugerido}).`;
      classe = "vc-erro"; ok = false;
    }
  }
  const msg = document.getElementById("vc-msg");
  msg.textContent = texto;
  msg.className = "secao-info " + classe;
  document.getElementById("vc-usar").disabled = !ok;
  return ok ? codigo : "";
}

function usarCodigoViga() {
  const codigo = atualizarCodigoViga();
  if (!codigo) return;
  const individual = String(Number(codigoVigaAtual().seq));
  document.getElementById("campo1_cad").value = codigo;
  document.getElementById("campo2_cad").value = individual;
  syncCadastroToMaster();
  showScreen("cadastro");
  window.scrollTo(0, 0);
  setStatusCadastro(`Viga ${codigo} (individual ${individual}) preenchida. Complete inventário, pátio, rua e andar e toque em Registrar.`);
}

/* =========================
   2.1) CADASTRO ACESSÓRIOS → QUADRO DE ANCORAGEM
   Classe de torre → componente (Banda A, Banda B, Reforço). O código do conjunto não é bipável: cada componente vai
   ao Inventário ítem pelo código 9 cadastrado (Cadastros → Quadros de ancoragem; Supabase, modo conjuntos_listar tipo quadro_ancoragem).
   Código ainda não cadastrado bloqueia ("informe o código 9"): nada é inventado.
========================= */

const QA = { dados: null, tentou: false };

async function carregarQuadros(forcar) {
  if (QA.dados && !forcar) return QA.dados;
  const j = await romPost("conjuntos_listar", { tipo: "quadro_ancoragem" });
  if (!j.ok) { logDebug("Erro conjuntos_listar: " + j.error); return null; }
  QA.dados = j;
  return j;
}

// Para a conferência do Inventário ítem: uma tentativa por sessão, sem pintar o sinal do topo (falha só vai ao Debug)
async function quadrosSemSinal() {
  if (QA.dados || QA.tentou) return;
  QA.tentou = true;
  try {
    if (!SB.token || Date.now() > SB.expira) await sbEntrar();
    const { raw } = await netFetch(`${SUPABASE_URL}/functions/v1/romaneio`, {
      method: "POST",
      headers: { Authorization: `Bearer ${SB.token}`, apikey: SUPABASE_CHAVE, "Content-Type": "application/json" },
      body: JSON.stringify({ modo: "conjuntos_listar", tipo: "quadro_ancoragem" })
    }, ROMANEIO_TIMEOUT_MS, true);
    const j = JSON.parse(raw);
    if (j && j.ok) QA.dados = j; else logDebug("Quadros (Inventário ítem): " + ((j && j.error) || "falhou"));
  } catch (e) { QA.tentou = false; logDebug("Quadros (Inventário ítem): " + ((e && e.message) || e)); }   // sem rede: tenta de novo no próximo
}

function quadroDoCodigo(c9) {
  const n = String(c9 || "").trim().replace(/^0+(?=.)/, "");
  if (!n || !QA.dados) return null;
  for (const k of QA.dados.conjuntos) {
    const comp = k.componentes.find(x => x.codigo9 && x.codigo9 === n);
    if (comp) return { classe: k.classe, nome: comp.nome };
  }
  return null;
}

function mudouTipoAcess() {
  const t = document.getElementById("ca-tipo").value;
  document.getElementById("vc-box").hidden = t !== "viga";
  document.getElementById("qa-box").hidden = t !== "quadro";
  if (t === "quadro") abrirQuadroAcess();
}

async function abrirQuadroAcess() {
  const msg = document.getElementById("qa-msg");
  if (ehUsuarioConsulta()) { msg.textContent = "O usuário consulta não inventaria."; return; }
  msg.textContent = "Carregando…"; msg.className = "secao-info";
  const j = await carregarQuadros(true);
  if (!j) { msg.textContent = "Não foi possível carregar os quadros (ver Debug)."; msg.className = "secao-info vc-erro"; return; }
  const sel = document.getElementById("qa-classe"), antes = sel.value;
  sel.replaceChildren(); envOpcao(sel, "", "?");
  j.conjuntos.forEach(k => envOpcao(sel, k.classe));
  if (j.conjuntos.some(k => k.classe === antes)) sel.value = antes;
  onQuadroClasse();
}

function onQuadroClasse() {
  const k = (QA.dados?.conjuntos || []).find(x => x.classe === document.getElementById("qa-classe").value);
  const sel = document.getElementById("qa-comp"), antes = sel.value;
  sel.replaceChildren(); envOpcao(sel, "", "?");
  (k?.componentes || []).forEach(c => envOpcao(sel, String(c.id), c.nome + (c.qtd ? ` (${c.qtd} por quadro)` : "")));
  if ([...sel.options].some(o => o.value === antes)) sel.value = antes;
  const cj = document.getElementById("qa-conjunto");
  cj.textContent = !k ? "" : `Torres: ${(k.torres || []).join("; ") || "?"} · Conjunto (não bipável): ` +
    ([k.codigo9, k.codigo_c].filter(Boolean).join(" · ") || "código ainda não cadastrado") +
    (k.obs ? ` — ${k.obs}` : "");
  atualizarQuadro();
}

// Devolve { c9, individual } quando dá para usar; senão null (e a mensagem diz o que falta)
function atualizarQuadro() {
  const k = (QA.dados?.conjuntos || []).find(x => x.classe === document.getElementById("qa-classe").value);
  const c = k?.componentes.find(x => String(x.id) === document.getElementById("qa-comp").value);
  const ind = document.getElementById("qa-ind").value.trim().replace(/^0+/, "");
  const cod = document.getElementById("qa-codigo"), msg = document.getElementById("qa-msg");
  let texto = "", classe = "", ok = false;
  cod.textContent = c ? [c.codigo9 || "código 9 ?", c.codigo_c || "Código C ?"].join(" · ") : "—";
  if (!k) texto = "Escolha a classe de torre.";
  else if (!c) texto = "Escolha o componente.";
  else if (!c.codigo9) { texto = `Informe o código 9 de ${c.nome} (${k.classe}) em Cadastros → Quadros de ancoragem.`; classe = "vc-erro"; }
  else {
    ok = true;
    if (c.obs) { texto = c.obs; classe = "vc-aviso"; }
  }
  msg.textContent = texto;
  msg.className = "secao-info " + classe;
  document.getElementById("qa-usar").disabled = !ok;
  return ok ? { c9: c.codigo9, individual: ind, nome: c.nome, classe: k.classe } : null;
}

function usarQuadro() {
  const q = atualizarQuadro();
  if (!q) return;
  document.getElementById("campo1_cad").value = q.c9;
  document.getElementById("campo2_cad").value = q.individual;
  syncCadastroToMaster();
  showScreen("cadastro");
  window.scrollTo(0, 0);
  setStatusCadastro(`${q.nome} do quadro ${q.classe} (código 9 ${q.c9}${q.individual ? ", individual " + q.individual : ", sem individual"}) preenchido. Complete inventário, pátio, rua e andar e toque em Registrar.`);
}

/* =========================
   ACESSÓRIOS → VIGAS: peças do inventário com código "V." (V.TIPO.SEÇÃO.DIÂMETRO.COMPRIMENTO.FURO_E.FURO_D-SEQ)
   A lista vem do inv_resumo (código|individual → {NumInv: linha}); códigos fora do padrão também aparecem.
========================= */

const VG = { inv: null, sel: new Set(), vigas: [] };
const VG_TIPOS = { V: "Viga completa", I: "Intermediária", R: "Regulável", P: "Ponta simples" };
const VG_SECOES = { T: "Tubular", P: "Perfil I" };
const VG_FILTROS = ["tipo", "secao", "diametro", "comprimento"];

function partesViga(codigo) {
  const [, tipo = "", secao = "", diametro = "", comprimento = "", furoE = "", resto = ""] =
    String(codigo || "").toUpperCase().split(".");
  const [furoD = "", seq = ""] = resto.split("-");
  return { tipo, secao, diametro, comprimento, furoE, furoD, seq };
}

function descricaoViga(p) {
  const t = [];
  if (p.tipo) t.push(VG_TIPOS[p.tipo] || p.tipo);
  if (p.secao) t.push(VG_SECOES[p.secao] || p.secao);
  if (p.diametro) t.push(`Ø ${p.diametro} mm`);
  if (p.comprimento) t.push(`${p.comprimento} mm`);
  if (p.furoE || p.furoD) t.push(`furos ${p.furoE || "?"}/${p.furoD || "?"}`);
  return t.join(" · ");
}

async function carregarVigas() {
  const resumo = document.getElementById("vg-inv-resumo");
  if (resumo && !VG.inv) resumo.textContent = "Carregando…";
  const st = document.getElementById("vg-status");
  if (st && !VG.inv) st.textContent = "Carregando vigas…";
  try {
    const j = await buscarInvResumo();
    VG.inv = j;
    podarSelecaoInv(VG.sel, j.numinvs);
    renderOpcoesInv("vg-inv-opcoes", "vg-inv-resumo", j.numinvs, VG.sel, renderVigas);
    VG.vigas = Object.keys(j.chaves || {})
      .filter(k => /^V\./i.test(k))
      .map(k => {
        const i = k.lastIndexOf("|");
        const codigo = k.slice(0, i), id = k.slice(i + 1);
        const regs = j.chaves[k] || {};
        const linha = Math.max(0, ...Object.values(regs).map(Number).filter(n => n > 0)); // registro mais recente
        return { codigo, id, regs, linha, p: partesViga(codigo) };
      })
      .sort((a, b) => (b.linha - a.linha) || a.codigo.localeCompare(b.codigo, "pt", { numeric: true }));
    preencherFiltrosVigas();
    renderVigas();
  } catch (err) {
    logDebug("Erro inv_resumo (Acessórios): " + err);
    if (resumo) resumo.textContent = "Erro ao carregar os inventários (ver Debug)";
    if (st) st.textContent = "Não foi possível carregar as vigas (ver Debug). Abra a tela de novo para tentar.";
  }
}

function preencherFiltrosVigas() {
  const rotulo = {
    tipo: v => VG_TIPOS[v] ? `${v} – ${VG_TIPOS[v]}` : v,
    secao: v => VG_SECOES[v] ? `${v} – ${VG_SECOES[v]}` : v,
  };
  VG_FILTROS.forEach(f => {
    const sel = document.getElementById("vg-" + f);
    if (!sel) return;
    const atual = sel.value;
    const valores = [...new Set(VG.vigas.map(v => v.p[f]).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b, "pt", { numeric: true }));
    sel.replaceChildren();
    const todos = document.createElement("option");
    todos.value = ""; todos.textContent = "Todos";
    sel.appendChild(todos);
    valores.forEach(v => {
      const o = document.createElement("option");
      o.value = v; o.textContent = rotulo[f] ? rotulo[f](v) : v;
      sel.appendChild(o);
    });
    sel.value = valores.includes(atual) ? atual : "";
  });
}

function renderVigas() {
  const box = document.getElementById("vg-lista");
  const st = document.getElementById("vg-status");
  if (!box) return;
  box.replaceChildren();
  if (!VG.inv) return;
  if (!VG.vigas.length) {
    if (st) st.textContent = 'Nenhuma viga (código começando por "V.") no inventário.';
    return;
  }

  const filtro = {};
  VG_FILTROS.forEach(f => { filtro[f] = document.getElementById("vg-" + f)?.value || ""; });
  const lista = VG.vigas.filter(v => VG_FILTROS.every(f => !filtro[f] || v.p[f] === filtro[f]));
  const sel = ordenarNumInv(VG.sel);
  let registradas = 0;

  lista.forEach(v => {
    const achados = sel.filter(n => v.regs[n]);
    if (achados.length) registradas++;
    const card = document.createElement("div");
    card.className = "eq-item" + (sel.length ? (achados.length ? " eq-item-ok" : " eq-item-falta") : "");

    const t = document.createElement("div");
    t.className = "eq-item-titulo eq-item-codigo";
    t.textContent = v.codigo;
    card.appendChild(t);

    const d = document.createElement("div");
    d.textContent = descricaoViga(v.p);
    card.appendChild(d);

    const ids = document.createElement("div");
    ids.className = "eq-item-ids";
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "eq-id vg-id" + (sel.length ? (achados.length ? " eq-id-ok" : " eq-id-falta") : "");
    chip.textContent = `Individual ${v.id}`;
    chip.title = "Abrir em Consultar ítem";
    chip.addEventListener("click", () => abrirConsultaPecaEq(v.codigo, v.id));
    ids.appendChild(chip);
    const invs = Object.keys(v.regs);
    if (invs.length) {
      const s = document.createElement("span");
      s.textContent = `Inventário(s): ${ordenarNumInv(invs).join(", ")}` + (v.linha ? ` · linha ${v.linha}` : "");
      ids.appendChild(s);
    }
    card.appendChild(ids);
    box.appendChild(card);
  });

  if (st) {
    const total = lista.length === VG.vigas.length ? `${lista.length} viga(s)` : `${lista.length} de ${VG.vigas.length} viga(s)`;
    st.textContent = total + (sel.length ? ` · ${registradas} registrada(s) no(s) inventário(s) ${sel.join(", ")}` : "");
  }
}

/* =========================
   ACESSÓRIOS → QUADROS DE ANCORAGEM (e aba Acessórios dos Painéis)
   conjuntos_listar com leituras:true = peças dos quadros lidas no inventário (Movimentacoes do Supabase; uma linha =
   uma peça). Contagem só dentro de um inventário: peça sem individual não dá para somar entre inventários.
========================= */

const AQ = { dados: null, seq: 0 };

async function carregarLeiturasQuadros(statusEl) {
  if (ehUsuarioConsulta()) { if (statusEl) statusEl.textContent = "Quadros de ancoragem não ficam disponíveis para o usuário consulta."; return null; }
  if (statusEl) statusEl.textContent = "Carregando quadros…";
  const seq = ++AQ.seq;
  const j = await romPost("conjuntos_listar", { tipo: "quadro_ancoragem", leituras: true });
  if (seq !== AQ.seq) return null;
  if (!j.ok) { if (statusEl) statusEl.textContent = "Erro: " + (j.error || "acesso negado"); return null; }
  AQ.dados = j;
  if (statusEl) statusEl.textContent = "";
  return j;
}

// Inventários com leitura de peça de quadro, mais novo primeiro; "" = todos (só lista, sem contagem)
function preencherInvQuadros(sel, dados) {
  const atual = sel.value;
  const invs = ordenarNumInv([...new Set((dados.leituras || []).map(l => String(l.num_inv ?? "").trim()).filter(Boolean))]).reverse();
  sel.replaceChildren();
  invs.forEach(n => sel.appendChild(new Option(`Inventário ${n}`, n)));
  sel.appendChild(new Option("Todos os inventários (só a lista)", ""));
  sel.value = invs.includes(atual) ? atual : (invs[0] || "");
}

// Por conjunto: peças lidas de cada componente no inventário e quadros completos (bloqueia se faltar código ou qtd)
function contarQuadros(dados, numInv) {
  const lidas = (dados.leituras || []).filter(l => String(l.num_inv ?? "").trim() === numInv);
  return dados.conjuntos.map(k => {
    const comps = k.componentes.map(c => {
      const minhas = lidas.filter(l => l.componente_id === c.id);
      const comId = new Set(minhas.filter(l => l.individual).map(l => l.individual)).size;
      const semId = minhas.filter(l => !l.individual).length;
      return { ...c, lidas: comId + semId, comId, semId };
    });
    const faltaCad = comps.filter(c => !c.codigo9 || !(c.qtd > 0)).map(c => !c.codigo9 ? `código 9 de ${c.nome}` : `quantidade por quadro de ${c.nome}`);
    const completos = !comps.length || faltaCad.length ? null : Math.min(...comps.map(c => Math.floor(c.lidas / c.qtd)));
    return { conjunto: k, comps, faltaCad, completos, total: comps.reduce((s, c) => s + c.lidas, 0) };
  });
}

function renderResumoQuadros(box, dados, numInv, classe) {
  box.replaceChildren();
  if (!numInv) { box.appendChild(eqEl("p", "secao-info", "Escolha um inventário para contar os quadros (peça sem individual não se soma entre inventários).")); return; }
  contarQuadros(dados, numInv).filter(r => !classe || r.conjunto.classe === classe).forEach(r => {
    const card = eqEl("div", "eq-item aq-classe" + (r.completos > 0 ? " eq-item-ok" : ""));
    card.appendChild(eqEl("div", "eq-item-titulo", `Quadro ${r.conjunto.classe}`));
    const torres = (r.conjunto.torres || []).join(", ");
    if (torres) card.appendChild(eqEl("div", "secao-info", `Torres: ${torres}`));
    if (r.faltaCad.length) {
      card.appendChild(eqEl("p", "eq-aviso", `Informe ${r.faltaCad.join(", ")} em Cadastros → Quadros de ancoragem.`));
    } else {
      card.appendChild(eqEl("div", "aq-completos", `${r.completos} quadro(s) completo(s) no inventário ${numInv}`));
    }
    const t = eqEl("table", "db-tabela aq-tabela");
    const th = t.createTHead().insertRow();
    ["Peça", "Por quadro", "Lidas", "Sobra", "Falta p/ +1"].forEach(h => th.appendChild(eqEl("th", "", h)));
    const tb = t.createTBody();
    r.comps.forEach(c => {
      const tr = tb.insertRow();
      const sobra = r.completos == null || !(c.qtd > 0) ? "–" : String(c.lidas - r.completos * c.qtd);
      const falta = r.completos == null || !(c.qtd > 0) ? "–" : String(Math.max(0, (r.completos + 1) * c.qtd - c.lidas));
      // Só o número na coluna; com/sem individual vai numa linha menor embaixo, para não desalinhar
      const obsLidas = c.comId && c.semId ? `${c.comId} com individual` : c.semId ? "sem individual" : "";
      [c.nome, c.qtd > 0 ? String(c.qtd) : "–", String(c.lidas), sobra, falta].forEach((v, i) => {
        const td = tr.insertCell();
        td.textContent = v;
        if (i === 2 && obsLidas) td.appendChild(eqEl("small", "", obsLidas));
      });
    });
    card.appendChild(t);
    card.appendChild(eqEl("p", "aq-legenda", "Por quadro: peças desse tipo em um quadro · Lidas: peças lidas no inventário · " +
      "Sobra: lidas além dos quadros completos · Falta p/ +1: quantas faltam para montar mais um quadro."));
    box.appendChild(card);
  });
}

// Onde cada peça foi lida: com individual = um cartão por peça (última leitura); sem individual = agrupado por local
function renderListaQuadros(box, dados, numInv, classe) {
  box.replaceChildren();
  const compDe = new Map();
  dados.conjuntos.forEach(k => k.componentes.forEach(c => compDe.set(c.id, { classe: k.classe, nome: c.nome, codigo9: c.codigo9 })));
  const lidas = (dados.leituras || []).filter(l => (!numInv || String(l.num_inv ?? "").trim() === numInv)
    && compDe.has(l.componente_id) && (!classe || compDe.get(l.componente_id).classe === classe));
  const grupos = new Map();   // leituras vêm da mais nova para a mais velha
  lidas.forEach(l => {
    const chave = l.individual ? `${l.componente_id}|id|${l.individual}`
      : `${l.componente_id}|sem|${l.num_inv}|${l.loc}|${l.rua}|${l.andar}`;
    if (!grupos.has(chave)) grupos.set(chave, { ...l, n: 0 });
    grupos.get(chave).n++;
  });
  if (!grupos.size) { box.appendChild(eqEl("p", "secao-info", "Nenhuma peça de quadro lida" + (numInv ? ` no inventário ${numInv}.` : " no inventário."))); return; }
  const local = l => [`Pátio ${l.loc || "?"}`, l.rua ? `rua ${l.rua}` : "", l.andar ? `andar ${l.andar}` : ""].filter(Boolean).join(" · ");
  const quando = d => d ? new Date(d).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "";
  [...grupos.values()].forEach(g => {
    const c = compDe.get(g.componente_id);
    const card = eqEl("div", "eq-item");
    card.appendChild(eqEl("div", "eq-item-titulo", `${c.nome} · quadro ${c.classe}`));
    card.appendChild(eqEl("div", "", local(g)));
    const ids = eqEl("div", "eq-item-ids");
    if (g.individual) {
      const chip = eqEl("button", "eq-id vg-id", `Individual ${g.individual}`);
      chip.type = "button"; chip.title = "Abrir em Consultar ítem";
      chip.addEventListener("click", () => abrirConsultaPecaEq(g.codigo9, g.individual));
      ids.appendChild(chip);
    } else {
      ids.appendChild(eqEl("span", "", `${g.n} peça(s) sem individual`));
    }
    ids.appendChild(eqEl("span", "", [`Código 9 ${g.codigo9}`, `Inventário ${g.num_inv || "?"}`, quando(g.datahora), g.usuario || ""]
      .filter(Boolean).join(" · ") + (g.individual && g.n > 1 ? ` (lida ${g.n} vezes; mostra a última)` : "")));
    card.appendChild(ids);
    box.appendChild(card);
  });
}

function mudouTipoAcessorios() {
  const tipo = document.getElementById("ac-tipo")?.value || "vigas";
  document.getElementById("ac-vigas").hidden = tipo !== "vigas";
  document.getElementById("ac-quadros").hidden = tipo !== "quadros";
  if (tipo === "vigas") carregarVigas(); else abrirQuadrosAcessorios();
}

async function abrirQuadrosAcessorios() {
  const st = document.getElementById("aq-status");
  const j = await carregarLeiturasQuadros(st);
  if (!j) return;
  preencherInvQuadros(document.getElementById("aq-inv"), j);
  const sc = document.getElementById("aq-classe"), atual = sc.value;
  sc.replaceChildren(new Option("Todas", ""));
  j.conjuntos.forEach(k => sc.appendChild(new Option(k.classe, k.classe)));
  sc.value = j.conjuntos.some(k => k.classe === atual) ? atual : "";
  renderQuadrosAcessorios();
}

function renderQuadrosAcessorios() {
  if (!AQ.dados) return;
  const numInv = document.getElementById("aq-inv").value, classe = document.getElementById("aq-classe").value;
  const n = (AQ.dados.leituras || []).length;
  document.getElementById("aq-status").textContent = n ? "" : "Nenhuma peça de quadro lida no inventário ainda.";
  renderResumoQuadros(document.getElementById("aq-resumo"), AQ.dados, numInv, classe);
  renderListaQuadros(document.getElementById("aq-lista"), AQ.dados, numInv, classe);
}

async function abrirQuadrosDashboard() {
  const j = await carregarLeiturasQuadros(envEl("db-aq-status"));
  if (!j) return;
  preencherInvQuadros(envEl("db-aq-inv"), j);
  renderQuadrosDashboard();
}

function renderQuadrosDashboard() {
  if (AQ.dados) renderResumoQuadros(envEl("db-aq-resumo"), AQ.dados, envEl("db-aq-inv").value, "");
}

async function onGruaEq() {
  const grua = document.getElementById("eq-grua")?.value || "";
  const seq = ++EQ.seq;
  eqSelect("eq-gt", [], grua ? "Carregando…" : "Escolha a grua");
  eqSelect("eq-lanca", [], grua ? "Carregando…" : "Escolha a grua");
  document.getElementById("eq-lista")?.replaceChildren();
  eqStatus("");
  if (!grua) return;

  try {
    const [jGt, jL] = await Promise.all([
      eqGetJson(`${ENDPOINT_CONSULTA}?mode=gts_por_grua&grua=${encodeURIComponent(grua)}&t=${Date.now()}`),
      EQ.lancasPorGrua[grua]
        ? Promise.resolve(EQ.lancasPorGrua[grua])
        : eqGetJson(`${ENDPOINT_CONSULTA}?mode=lancas_grua&grua=${encodeURIComponent(grua)}&t=${Date.now()}`)
    ]);
    if (seq !== EQ.seq) return;
    if (!(jGt && jGt.ok) || !(jL && jL.ok)) throw new Error((jGt && jGt.error) || (jL && jL.error) || "resposta inválida");
    EQ.lancasPorGrua[grua] = jL;

    const gts = jGt.gts || [];
    eqSelect("eq-gt", gts, gts.length ? "Selecione o GT…" : "Nenhum GT na Validação");
    eqSelect("eq-lanca", jL.lancas || [], (jL.lancas || []).length ? "Selecione o comprimento…" : "Sem dados de lança");

    const avisos = [];
    if (!jL.encontrado) avisos.push(`Sem dados de lança para "${grua}" (a planilha Lanças e tirantes não tem aba com esse nome).`);
    if (!gts.length) avisos.push(`Nenhum GT cadastrado para "${grua}" na aba Validação.`);
    eqStatus(avisos.join(" "));

    if (gts.length === 1) {               // só um GT: já seleciona
      document.getElementById("eq-gt").value = gts[0];
      onGtEq();
    }
  } catch (err) {
    if (seq !== EQ.seq) return;
    logDebug("Erro Equipamento (grua): " + err);
    eqSelect("eq-gt", [], "Erro ao carregar");
    eqSelect("eq-lanca", [], "Erro ao carregar");
    eqStatus("Erro ao carregar os dados da grua (ver Debug).");
  }
}

async function onGtEq() {
  const gt = document.getElementById("eq-gt")?.value || "";
  if (!gt || EQ.mcPorGt[gt]) { renderListaEq(); return; }
  const seq = EQ.seq;
  eqStatus(`Buscando machine cards do ${gt}…`);
  try {
    const j = await eqGetJson(`${ENDPOINT_CONSULTA}?mode=machinecards_por_gt&gt=${encodeURIComponent(gt)}&t=${Date.now()}`);
    if (!(j && j.ok)) throw new Error(j && j.error || "resposta inválida");
    EQ.mcPorGt[gt] = j.mapa || {};
    if (seq !== EQ.seq) return;
    eqStatus("");
  } catch (err) {
    logDebug("Erro machinecards_por_gt: " + err);
    eqStatus(`Não foi possível buscar os machine cards do ${gt} (ver Debug). A lista sai sem IDs.`);
  }
  renderListaEq();
}

// Monta a lista: peças com quantidade no comprimento escolhido, GT vazio ou = GT escolhido
function renderListaEq() {
  const ul = document.getElementById("eq-lista");
  if (!ul) return;
  ul.replaceChildren();

  const grua = document.getElementById("eq-grua")?.value || "";
  const gt = document.getElementById("eq-gt")?.value || "";
  const lanca = document.getElementById("eq-lanca")?.value || "";
  const dados = EQ.lancasPorGrua[grua];
  if (!grua || !gt || !lanca || !dados) return;

  const itens = (dados.itens || []).filter(it => it.qtd && it.qtd[lanca] > 0 && (!it.gt || eqNorm(it.gt) === eqNorm(gt)));
  const mapa = EQ.mcPorGt[gt] || null;

  const titulo = document.createElement("p");
  titulo.className = "lista-inv-titulo";
  ul.appendChild(titulo);
  const conferindo = !!(mapa && EQ.inv && EQ.invSel.size);
  let idsTotal = 0, idsOk = 0;

  let grupoAtual = null;
  itens.forEach(it => {
    if (it.grupo !== grupoAtual) {
      grupoAtual = it.grupo;
      const h = document.createElement("h3");
      h.className = "eq-grupo";
      h.textContent = grupoAtual || "Outros";
      ul.appendChild(h);
    }
    const qtd = it.qtd[lanca];
    const card = document.createElement("div");
    card.className = "eq-item";

    const t = document.createElement("div");
    t.className = "eq-item-titulo";
    t.textContent = `${it.descricao}${qtd > 1 ? `  ×${qtd}` : ""}${it.tamanho ? ` · ${it.tamanho}` : ""}`;
    card.appendChild(t);

    const c = document.createElement("div");
    c.className = "eq-item-codigo";
    c.textContent = it.codigo + (it.compat && it.compat.length ? `  (compatível: ${it.compat.join(", ")})` : "");
    card.appendChild(c);

    const ids = document.createElement("div");
    ids.className = "eq-item-ids";
    let okNoItem = 0, totalNoItem = 0;
    if (!mapa) {
      ids.textContent = "Machine card: —";
    } else {
      // IDs do próprio código; depois dos compatíveis
      const achados = [];
      [it.codigo].concat(it.compat || []).forEach((cod, i) => {
        (mapa[eqChaveC(cod)] || []).forEach(mc => achados.push({ id: mc.id, codigo9: mc.codigo9, compat: i > 0 ? cod : "", ajuste: mc.ajuste || null, inclusao: mc.inclusao || null }));
      });
      if (!achados.length) {
        const a = document.createElement("span");
        a.className = "eq-aviso";
        a.textContent = `Sem machine card no ${gt}`;
        ids.appendChild(a);
      } else {
        achados.forEach(fab => {
          // Com ajuste: o ID de fábrica fica em cinza riscado e a conferência usa a peça nova
          if (fab.ajuste) {
            const velho = document.createElement("span");
            velho.className = "eq-id eq-id-antigo";
            velho.textContent = `[ID = ${fab.id}]`;
            velho.title = `ID de fábrica substituído em ${fab.ajuste.data} por ${fab.ajuste.usuario} (aba AJUSTE, linha ${fab.ajuste.linha})`;
            ids.appendChild(velho);
          }
          const mc = fab.ajuste ? { id: fab.ajuste.id, codigo9: fab.ajuste.codigo9, compat: fab.compat, ajuste: fab.ajuste }
                                : fab;
          const inv = inventariadoEq(mc.codigo9, mc.id);   // null = sem conferência
          const chip = document.createElement(inv && inv.length ? "button" : "span");
          chip.className = "eq-id" + (inv === null ? "" : (inv.length ? " eq-id-ok" : " eq-id-falta"));
          chip.textContent = `[ID = ${mc.id}]` + (mc.compat ? ` (compatível ${mc.compat})` : "");
          if (mc.ajuste || mc.inclusao) {
            const tag = document.createElement("span");
            tag.className = "eq-tag-ajuste";
            tag.textContent = mc.ajuste ? "AJUSTE" : "INCLUSÃO";
            chip.appendChild(tag);
          }
          if (inv && inv.length) {
            chip.type = "button";
            chip.title = "Inventariado: " + inv.map(x => `inv. ${x.numInv} (linha ${x.row})`).join(", ") + ". Toque para consultar.";
            chip.addEventListener("click", () => abrirConsultaPecaEq(mc.codigo9, mc.id));
            okNoItem++;
          } else if (inv) {
            chip.title = "Sem registro nos inventários selecionados";
          }
          totalNoItem++;
          ids.appendChild(chip);
        });
        if (achados.length < qtd) {
          const a = document.createElement("span");
          a.className = "eq-aviso";
          a.textContent = `faltam ${qtd - achados.length}`;
          ids.appendChild(a);
        }
      }
      if (conferindo) {
        const completo = totalNoItem > 0 && okNoItem === totalNoItem && totalNoItem >= qtd;
        card.classList.add(completo ? "eq-item-ok" : "eq-item-falta");
      }
    }
    idsTotal += Math.max(totalNoItem, qtd); idsOk += okNoItem;
    card.appendChild(ids);

    if (!ehUsuarioConsulta() && podeEditarTela("equipamento")) {
      const btnCompat = document.createElement("button");
      btnCompat.type = "button";
      btnCompat.className = "eq-compat-btn";
      btnCompat.textContent = "+ Inserir compatível";
      btnCompat.addEventListener("click", () => abrirCompatEq(card, it, grua, gt));
      card.appendChild(btnCompat);
    }
    ul.appendChild(card);
  });

  titulo.textContent = `${grua} · ${gt} · ${lanca}: ${itens.length} itens` +
    (conferindo ? ` · inventariados ${idsOk} de ${idsTotal} peças` : "");
}

/* =========================
   EQUIPAMENTO: inserir compatível (painel dentro do item, em 2 passos)
   1) código 9 ou C → valida formato e busca na MachineCards (compat_previa)
   2) mostra a descrição (coluna I) do original e do novo para conferir → grava (compat_inserir)
========================= */

function formatoCodigoOk(entrada) {
  const d = String(entrada || "").toUpperCase().replace(/[^0-9A-Z]/g, "");
  return /^\d{8,9}$/.test(d) || /^C?\d{12}$/.test(d);
}

function eqEl(tag, cls, texto) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (texto != null) e.textContent = texto;
  return e;
}

function abrirCompatEq(card, it, grua, gt) {
  document.querySelectorAll(".eq-compat-painel").forEach(p => p.remove());
  const painel = eqEl("div", "eq-compat-painel");
  card.appendChild(painel);
  const titulo = `${it.descricao}${it.tamanho ? ` · ${it.tamanho}` : ""}`;

  const passo1 = (valor) => {
    painel.replaceChildren();
    painel.appendChild(eqEl("label", "campo-label", `Código 9 ou Código C compatível com ${titulo}`));
    const inp = eqEl("input"); inp.type = "text"; inp.value = valor || "";
    inp.placeholder = "ex.: 146000099 ou C051.001-631.111"; inp.autocapitalize = "characters";
    painel.appendChild(inp);
    const msg = eqEl("p", "eq-compat-msg");
    const acoes = eqEl("div", "eq-compat-acoes");
    const bIns = eqEl("button", "eq-compat-ok", "Inserir"); bIns.type = "button";
    const bCan = eqEl("button", "", "Cancelar"); bCan.type = "button";
    acoes.append(bIns, bCan);
    painel.append(msg, acoes);
    inp.focus();
    bCan.addEventListener("click", () => painel.remove());
    bIns.addEventListener("click", async () => {
      const entrada = inp.value.trim();
      if (!formatoCodigoOk(entrada)) {
        msg.textContent = "Formato inválido: código 9 = 8 ou 9 dígitos; Código C = C + 12 dígitos (ex.: C051.001-631.111).";
        return;
      }
      bIns.disabled = true; msg.textContent = "Buscando na MachineCards…";
      try {
        const j = await eqGetJson(`${ENDPOINT_CONSULTA}?mode=compat_previa&grua=${encodeURIComponent(grua)}&gt=${encodeURIComponent(gt)}` +
          `&codigo=${encodeURIComponent(it.codigo)}&entrada=${encodeURIComponent(entrada)}&t=${Date.now()}`);
        if (!(j && j.ok)) { msg.textContent = (j && j.error) || "Erro ao consultar (ver Debug)."; bIns.disabled = false; return; }
        passo2(entrada, j);
      } catch (err) {
        logDebug("Erro compat_previa: " + err);
        msg.textContent = "Erro ao consultar (ver Debug)."; bIns.disabled = false;
      }
    });
  };

  const bloco = (rotulo, linha1, info) => {
    const b = eqEl("div", "eq-compat-bloco");
    b.appendChild(eqEl("div", "eq-compat-rotulo", rotulo));
    if (linha1) b.appendChild(eqEl("div", "", linha1));
    b.appendChild(eqEl("div", "", "Descrição (machine card): " + (info && info.descricao ? info.descricao : "—")));
    b.appendChild(eqEl("div", "eq-item-codigo", info ? `Código 9: ${info.codigo9 || "—"} · Código C: ${info.codigoC || "—"}`
                                                      : "Sem machine card para esta peça"));
    return b;
  };

  const passo2 = (entrada, j) => {
    painel.replaceChildren();
    painel.appendChild(eqEl("p", "eq-compat-titulo", "Confira se a descrição de machine card é compatível"));
    painel.appendChild(bloco("Original", "Descrição português: " + titulo, j.original || { codigoC: it.codigo }));
    painel.appendChild(bloco("Novo", "Você digitou: " + entrada, j.novo));
    let conf = null;
    if (j.alerta) {
      const al = eqEl("div", "aj-alerta");
      al.appendChild(eqEl("p", "", "⚠ " + j.alerta + ". A intercambiabilidade entre modelos é baixa. Tem certeza?"));
      al.appendChild(eqEl("label", "campo-label", "Para continuar, digite CONFIRMO"));
      conf = eqEl("input"); conf.type = "text"; conf.autocapitalize = "characters";
      al.appendChild(conf);
      painel.appendChild(al);
    }
    const msg = eqEl("p", "eq-compat-msg");
    const acoes = eqEl("div", "eq-compat-acoes");
    const bIns = eqEl("button", "eq-compat-ok", "Inserir"); bIns.type = "button";
    const bCan = eqEl("button", "", "Cancelar"); bCan.type = "button";
    acoes.append(bIns, bCan);
    painel.append(msg, acoes);
    const habilita = () => { bIns.disabled = !!conf && conf.value.trim().toUpperCase() !== "CONFIRMO"; };
    if (conf) conf.addEventListener("input", habilita);
    habilita();
    bCan.addEventListener("click", () => painel.remove());
    bIns.addEventListener("click", async () => {
      bIns.disabled = true; msg.textContent = "Gravando na RELAÇÃO…";
      try {
        const r = await eqGetJson(`${ENDPOINT_CONSULTA}?mode=compat_inserir&grua=${encodeURIComponent(grua)}&gt=${encodeURIComponent(gt)}` +
          `&codigo=${encodeURIComponent(it.codigo)}&entrada=${encodeURIComponent(entrada)}` +
          `&confirmacao=${encodeURIComponent(conf ? conf.value.trim() : "")}&t=${Date.now()}`);
        if (r && r.ok && r.gravado) {
          espelhar("compat", { grua, gt, linha: r.linha, coluna: r.coluna, codigoC: r.codigoC, entrada,
                               alerta: (j && j.alerta) || "" });
          it.compat = (it.compat || []).concat(r.codigoC);   // vale na hora (mesmo objeto da lista em cache)
          renderListaEq();
          eqStatus(`✓ ${r.codigoC} incluído como compatível de ${titulo} (RELAÇÃO, linha ${r.linha}).`);
          return;
        }
        msg.textContent = (r && (r.error || r.alerta)) || "Não gravado (ver Debug).";
      } catch (err) {
        logDebug("Erro compat_inserir: " + err);
        msg.textContent = "Erro ao gravar (ver Debug).";
      }
      habilita();
    });
  };

  passo1("");
}

/* =========================
   AJUSTE DE MACHINE CARD
   Após Registrar: código 9 + ID existe na MachineCards (ou num ajuste)? Se não, oferece o ajuste:
   GT → peça (posição) → ID de fábrica substituído → grava na aba AJUSTE (script do Consolidado).
========================= */

const AJ = {
  c9: "", id: "",          // peça física registrada
  conhecido: [],           // onde o código 9 já é conhecido (MachineCards / ajustes)
  gts: null,               // [{gt, modelo}] da Validação
  gt: "", modelo: "",
  posicao: null,           // {codigo, descricao, compat}
  fab: null,               // ID substituído {id, codigo9} ou {inclusao:true} (peça adicional)
  compat: null,            // substituição: {resposta:"sim"|"nao"|null, codigoC} — peça de outro desenho?
  codigoCConhecido: "",    // Código C da peça nova, quando a MachineCards/AJUSTE já o conhece
  pecasModelo: {}          // modelo -> itens da RELAÇÃO (todas as peças)
};

function mostrarMcCadastro(estado) {
  const box = document.getElementById("cad-mc");
  if (!box) return;
  box.replaceChildren();
  box.className = "cad-mc";
  box.hidden = !estado;
  if (!estado) return;
  const p = document.createElement("div");
  p.textContent = estado.texto;
  box.appendChild(p);
  box.classList.add(estado.ok ? "cad-mc-ok" : "cad-mc-falta");
  if (estado.botao) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = "Criar ajuste de machine card";
    b.addEventListener("click", estado.botao);
    box.appendChild(b);
  }
}

async function verificarPecaCadastro(c9, id) {
  if (!c9 || !id) return;
  if (/^V\./i.test(String(c9))) { // acessório (viga): não existe na MachineCards
    mostrarMcCadastro({ ok: true, texto: "Acessório (código V.): não é conferido na MachineCards." });
    return;
  }
  if (!ehUsuarioConsulta()) {   // quadro de ancoragem (Banda A/B, Reforço): também fora da MachineCards
    await quadrosSemSinal();
    const q = quadroDoCodigo(c9);
    if (q) { mostrarMcCadastro({ ok: true, texto: `Acessório: ${q.nome} do quadro de ancoragem ${q.classe} (não é conferido na MachineCards).` }); return; }
  }
  try {
    const j = await eqGetJson(`${ENDPOINT_CONSULTA}?mode=verificar_peca&codigo9=${encodeURIComponent(c9)}&id=${encodeURIComponent(id)}&t=${Date.now()}`);
    if (!(j && j.ok)) throw new Error(j && j.error || "resposta inválida");
    if (j.existe) {
      mostrarMcCadastro({ ok: true, texto: `✓ Machine card encontrado: ${c9} / ID ${id} (${j.gt}${j.origem === "ajuste" ? ", por ajuste" : ""}).` });
    } else {
      mostrarMcCadastro({
        ok: false,
        texto: `⚠ A peça ${c9} / ID ${id} não consta na MachineCards. Se ela substituiu uma peça de fábrica, crie um ajuste.`,
        botao: () => abrirAjuste(c9, id, j.conhecido || [])
      });
    }
  } catch (err) {
    logDebug("Erro verificar_peca: " + err);
    mostrarMcCadastro({ ok: false, texto: "Não foi possível conferir a peça na MachineCards (ver Debug)." });
  }
}

function ajStatus(msg) {
  const el = document.getElementById("aj-status");
  if (el) el.textContent = msg || "";
}

async function abrirAjuste(c9, id, conhecido) {
  Object.assign(AJ, { voltar: "", c9: String(c9), id: String(id), conhecido, gt: "", modelo: "", posicao: null, fab: null, compat: null, codigoCConhecido: "" });
  showScreen("ajuste");
  window.scrollTo(0, 0);
  document.getElementById("aj-peca").textContent = `Peça registrada: código 9 ${c9} · ID ${id}`;
  document.getElementById("aj-obs").value = "";
  document.getElementById("aj-confirmo").value = "";
  document.getElementById("aj-alerta").hidden = true;
  document.getElementById("aj-posicao").replaceChildren();
  document.getElementById("aj-ids").replaceChildren();
  renderCompatAjuste();
  ajStatus(conhecido.length
    ? "Código 9 já conhecido: " + [...new Set(conhecido.map(x => x.modelo || x.gt))].join(", ") + "."
    : "Código 9 inédito: escolha a peça na lista do modelo.");
  atualizarBotaoAjuste();

  const sel = document.getElementById("aj-gt");
  try {
    if (!AJ.gts) {
      sel.disabled = true;
      const j = await eqGetJson(`${ENDPOINT_CONSULTA}?mode=gts_todos&t=${Date.now()}`);
      if (!(j && j.ok && Array.isArray(j.gts))) throw new Error(j && j.error || "resposta inválida");
      AJ.gts = j.gts;
    }
    sel.replaceChildren();
    const ph = document.createElement("option"); ph.value = ""; ph.textContent = "Selecione o GT…"; sel.appendChild(ph);
    AJ.gts.forEach(g => { const o = document.createElement("option"); o.value = g.gt; o.textContent = `${g.gt} · ${g.modelo}`; sel.appendChild(o); });
    sel.disabled = false;
  } catch (err) {
    logDebug("Erro gts_todos: " + err);
    ajStatus("Erro ao carregar os GTs (ver Debug).");
  }
}

async function onGtAjuste() {
  const gt = document.getElementById("aj-gt").value;
  const g = (AJ.gts || []).find(x => x.gt === gt);
  Object.assign(AJ, { gt, modelo: g ? g.modelo : "", posicao: null, fab: null });
  document.getElementById("aj-posicao").replaceChildren();
  document.getElementById("aj-ids").replaceChildren();
  document.getElementById("aj-alerta").hidden = true;
  atualizarBotaoAjuste();
  if (!gt) return;

  // Peças do modelo (RELAÇÃO): descrições para as posições conhecidas e lista para escolha
  let pecas = AJ.pecasModelo[AJ.modelo];
  if (!pecas) {
    ajStatus("Carregando as peças do " + AJ.modelo + "…");
    try {
      const j = await eqGetJson(`${ENDPOINT_CONSULTA}?mode=lancas_grua&todas=1&grua=${encodeURIComponent(AJ.modelo)}&t=${Date.now()}`);
      if (!(j && j.ok)) throw new Error(j && j.error || "resposta inválida");
      pecas = AJ.pecasModelo[AJ.modelo] = j.itens || [];
      ajStatus(j.encontrado ? "" : `A RELAÇÃO não tem aba "${AJ.modelo}".`);
    } catch (err) {
      logDebug("Erro peças do modelo: " + err);
      ajStatus("Erro ao carregar as peças do modelo (ver Debug).");
      return;
    }
  }
  if (gt !== AJ.gt) return; // trocou de GT enquanto carregava

  const doModelo = AJ.conhecido.filter(x => eqNorm(x.modelo) === eqNorm(AJ.modelo));
  if (doModelo.length) {
    // Código 9 conhecido neste modelo: posição(ões) já identificadas
    const pos = [];
    doModelo.forEach(x => {
      const k = eqChaveC(x.posicao || x.codigoC);
      if (pos.some(p => eqChaveC(p.codigo) === k)) return;
      const it = pecas.find(p => eqChaveC(p.codigo) === k || (p.compat || []).some(c => eqChaveC(c) === k));
      pos.push(it ? { codigo: it.codigo, descricao: it.descricao, compat: it.compat || [], grupo: it.grupo }
                  : { codigo: x.posicao || x.codigoC, descricao: x.descricao || "(peça não encontrada na RELAÇÃO)", compat: [], grupo: "" });
    });
    renderPosicoesAjuste(pos, pos.length === 1 ? "Peça identificada pelo código 9:" : "O código 9 aparece em mais de uma peça; escolha:", false);
    if (pos.length === 1) escolherPosicaoAjuste(pos[0]);
  } else {
    if (AJ.conhecido.length) {
      // Trava contra engano: código 9 só conhecido em outro modelo
      const outros = [...new Set(AJ.conhecido.map(x => `${x.modelo || "?"} (${x.gt})`))].join(", ");
      document.getElementById("aj-alerta-texto").textContent =
        `⚠ Este código 9 pertence a outro modelo de grua: ${outros}. A intercambiabilidade estrutural entre modelos é baixa. ` +
        `Tem certeza absoluta de que a peça está no ${AJ.gt} (${AJ.modelo})?`;
      document.getElementById("aj-alerta").hidden = false;
    }
    renderPosicoesAjuste(pecas, "Qual é esta peça? (lista do " + AJ.modelo + ")", true);
  }
}

// Lista de posições (peças da RELAÇÃO) para escolher; com busca quando é a lista completa
function renderPosicoesAjuste(pecas, titulo, comBusca) {
  const box = document.getElementById("aj-posicao");
  box.replaceChildren();
  const h = document.createElement("p"); h.className = "campo-label"; h.textContent = titulo; box.appendChild(h);
  let busca = null;
  if (comBusca) {
    busca = document.createElement("input");
    busca.type = "search"; busca.placeholder = "Buscar (ex.: lança 1, tirante 8756, C051…)";
    box.appendChild(busca);
  }
  const lista = document.createElement("div"); lista.className = "aj-bloco"; box.appendChild(lista);
  const desenhar = () => {
    lista.replaceChildren();
    const termo = eqNorm(busca ? busca.value : "");
    let grupo = null;
    pecas.filter(p => !termo || eqNorm(`${p.grupo} ${p.descricao} ${p.codigo}`).includes(termo)).forEach(p => {
      if (comBusca && p.grupo !== grupo) {
        grupo = p.grupo;
        const g = document.createElement("p"); g.className = "aj-grupo"; g.textContent = grupo || "Outros"; lista.appendChild(g);
      }
      const b = document.createElement("button");
      b.type = "button";
      b.className = "aj-opcao" + (AJ.posicao && eqChaveC(AJ.posicao.codigo) === eqChaveC(p.codigo) ? " aj-opcao-sel" : "");
      b.textContent = `${p.descricao} · ${p.codigo}`;
      b.addEventListener("click", () => { escolherPosicaoAjuste(p); desenhar(); });
      lista.appendChild(b);
    });
    if (!lista.children.length) { const v = document.createElement("p"); v.className = "secao-info"; v.textContent = "Nenhuma peça encontrada."; lista.appendChild(v); }
  };
  if (busca) busca.addEventListener("input", desenhar);
  desenhar();
}

// Posição escolhida: lista os IDs de fábrica daquele GT nessa posição (código ou compatíveis)
async function escolherPosicaoAjuste(p) {
  AJ.posicao = { codigo: p.codigo, descricao: p.descricao, compat: p.compat || [] };
  AJ.fab = null;
  AJ.compat = null;
  // Desenho da peça nova, se já conhecido (de preferência no mesmo modelo)
  const conh = AJ.conhecido.filter(x => eqNorm(x.modelo) === eqNorm(AJ.modelo)).concat(AJ.conhecido);
  AJ.codigoCConhecido = (conh.find(x => eqChaveC(x.codigoC)) || {}).codigoC || "";
  renderCompatAjuste();
  atualizarBotaoAjuste();
  const box = document.getElementById("aj-ids");
  box.replaceChildren();
  const gt = AJ.gt;
  let mapa = EQ.mcPorGt[gt];
  if (!mapa) {
    try {
      const j = await eqGetJson(`${ENDPOINT_CONSULTA}?mode=machinecards_por_gt&gt=${encodeURIComponent(gt)}&t=${Date.now()}`);
      if (!(j && j.ok)) throw new Error(j && j.error || "resposta inválida");
      mapa = EQ.mcPorGt[gt] = j.mapa || {};
    } catch (err) {
      logDebug("Erro machinecards_por_gt (ajuste): " + err);
      ajStatus("Erro ao buscar os machine cards do " + gt + " (ver Debug).");
      return;
    }
  }
  if (gt !== AJ.gt || !AJ.posicao || AJ.posicao.codigo !== p.codigo) return;

  const fabs = [];
  [p.codigo].concat(p.compat || []).forEach(c => (mapa[eqChaveC(c)] || []).forEach(mc => fabs.push(mc)));
  const h = document.createElement("p"); h.className = "campo-label";
  h.textContent = fabs.length
    ? `Qual ID do ${gt} esta peça substitui? Se é uma peça a mais (opcional comprado), escolha "inclusão".`
    : `Nenhum machine card do ${gt} nesta posição. Se é uma peça a mais (opcional comprado), registre como inclusão.`;
  box.appendChild(h);
  const desenhar = () => {
    box.querySelectorAll(".aj-opcao").forEach(b => b.remove());
    fabs.forEach(mc => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "aj-opcao" + (AJ.fab && !AJ.fab.inclusao && AJ.fab.id === mc.id && AJ.fab.codigo9 === mc.codigo9 ? " aj-opcao-sel" : "");
      b.textContent = `ID ${mc.id} · código 9 ${mc.codigo9}` + (mc.inclusao ? ` (incluída em ${mc.inclusao.data})` : "") +
        (mc.ajuste ? ` (já ajustado para ID ${mc.ajuste.id} em ${mc.ajuste.data})` : "");
      b.addEventListener("click", () => { AJ.fab = { id: mc.id, codigo9: mc.codigo9 }; desenhar(); renderCompatAjuste(); });
      box.appendChild(b);
    });
    const inc = document.createElement("button");
    inc.type = "button";
    inc.className = "aj-opcao aj-opcao-inclusao" + (AJ.fab && AJ.fab.inclusao ? " aj-opcao-sel" : "");
    inc.textContent = `➕ Inclusão: peça adicional no ${gt} (não substitui nenhum ID)`;
    inc.addEventListener("click", () => { AJ.fab = { inclusao: true }; desenhar(); renderCompatAjuste(); });
    box.appendChild(inc);
  };
  desenhar();
}

// Substituição: "Esta peça é de outro desenho, compatível com a posição?" (Sim → Código C da peça nova)
function renderCompatAjuste() {
  const box = document.getElementById("aj-compat");
  if (!box) return;
  box.replaceChildren();
  box.hidden = true;
  if (!AJ.fab || AJ.fab.inclusao || !AJ.posicao) { AJ.compat = null; atualizarBotaoAjuste(); return; }

  const conhecido = AJ.codigoCConhecido;
  if (conhecido && eqChaveC(conhecido) === eqChaveC(AJ.posicao.codigo)) {
    AJ.compat = { resposta: "nao", codigoC: conhecido };     // mesmo desenho: nada a perguntar
    atualizarBotaoAjuste();
    return;
  }
  AJ.compat = AJ.compat || { resposta: null, codigoC: conhecido };
  box.hidden = false;
  box.appendChild(eqEl("p", "campo-label",
    `Esta peça é de outro desenho, compatível com ${AJ.posicao.descricao} · ${AJ.posicao.codigo}?`));
  const desenhar = () => {
    box.querySelectorAll(".aj-opcao, .aj-compat-campo").forEach(e => e.remove());
    [["sim", "Sim: é de outro desenho (gravar também como compatível)"], ["nao", "Não: é o mesmo desenho da posição"]].forEach(([v, txt]) => {
      const b = eqEl("button", "aj-opcao" + (AJ.compat.resposta === v ? " aj-opcao-sel" : ""), txt);
      b.type = "button";
      b.addEventListener("click", () => { AJ.compat.resposta = v; desenhar(); atualizarBotaoAjuste(); });
      box.appendChild(b);
    });
    if (AJ.compat.resposta === "sim") {
      const campo = eqEl("div", "aj-compat-campo");
      campo.appendChild(eqEl("label", "campo-label", "Código C da peça nova" + (conhecido ? " (conhecido pela MachineCards)" : " (da plaqueta ou do manual)")));
      const inp = eqEl("input"); inp.type = "text"; inp.id = "aj-compat-codigo";
      inp.placeholder = "ex.: C051.001-631.111"; inp.autocapitalize = "characters"; inp.value = AJ.compat.codigoC || "";
      inp.addEventListener("input", () => { AJ.compat.codigoC = inp.value.trim(); atualizarBotaoAjuste(); });
      campo.appendChild(inp);
      campo.appendChild(eqEl("p", "eq-compat-msg"));
      box.appendChild(campo);
    }
  };
  desenhar();
  atualizarBotaoAjuste();
}

// Código C válido para o compatível do ajuste: C + 12 dígitos e diferente da posição
function erroCompatAjuste() {
  if (!AJ.compat || AJ.compat.resposta !== "sim") return "";
  const d = String(AJ.compat.codigoC || "").toUpperCase().replace(/[^0-9A-Z]/g, "");
  if (!/^C?\d{12}$/.test(d)) return "Código C: C + 12 dígitos (ex.: C051.001-631.111).";
  if (eqChaveC("C" + d.replace(/^C/, "")) === eqChaveC(AJ.posicao.codigo)) return "É o mesmo desenho da posição: responda \"Não\".";
  return "";
}

function atualizarBotaoAjuste() {
  const btn = document.getElementById("aj-gravar");
  if (!btn) return;
  const alerta = !document.getElementById("aj-alerta").hidden;
  const confirmado = document.getElementById("aj-confirmo").value.trim().toUpperCase() === "CONFIRMO";
  const erroC = erroCompatAjuste();
  const msg = document.querySelector("#aj-compat .eq-compat-msg");
  if (msg) msg.textContent = AJ.compat && AJ.compat.codigoC ? erroC : "";
  const compatOk = !AJ.compat || (AJ.compat.resposta && !erroC);
  btn.disabled = !(AJ.gt && AJ.posicao && AJ.fab && compatOk && (!alerta || confirmado));
}

async function gravarAjuste() {
  const btn = document.getElementById("aj-gravar");
  if (btn.disabled) return;
  btn.disabled = true;
  ajStatus("Gravando ajuste…");
  const inclusao = !!AJ.fab.inclusao;
  const p = new URLSearchParams({
    mode: "gravar_ajuste", tipo: inclusao ? "inclusao" : "substituicao",
    gt: AJ.gt, posicao: AJ.posicao.codigo, descricao: AJ.posicao.descricao,
    c9_antigo: inclusao ? "" : AJ.fab.codigo9, id_antigo: inclusao ? "" : AJ.fab.id, c9_novo: AJ.c9, id_novo: AJ.id,
    compat: AJ.compat && AJ.compat.resposta === "sim" ? "1" : "0",
    codigo_c_novo: AJ.compat && AJ.compat.resposta === "sim" ? AJ.compat.codigoC : (AJ.codigoCConhecido || ""),
    obs: document.getElementById("aj-obs").value.trim(),
    confirmacao: document.getElementById("aj-confirmo").value.trim(), t: String(Date.now())
  });
  try {
    const j = await eqGetJson(`${ENDPOINT_CONSULTA}?${p.toString()}`);
    if (j && j.ok && j.gravado) {
      espelhar("ajuste", {
        linha: j.linha, gt: AJ.gt, modelo: AJ.modelo, posicao: p.get("posicao"), descricao: p.get("descricao"),
        c9_antigo: p.get("c9_antigo"), id_antigo: p.get("id_antigo"), c9_novo: AJ.c9, id_novo: AJ.id,
        alerta: j.alerta || "", obs: p.get("obs"), codigo_c_novo: j.codigoCNovo || "",
        compat: j.compat && j.compat.gravado ? { linha: j.compat.linha, codigoC: j.compat.codigoC } : null
      });
      delete EQ.mcPorGt[AJ.gt];          // Equipamento passa a mostrar o ajuste
      const oque = inclusao ? `incluída como peça adicional` : `substitui o ID ${AJ.fab.id}`;
      const comp = j.compat ? (j.compat.gravado ? ` Compatível ${j.compat.codigoC} gravado na RELAÇÃO.`
                                                : ` ${j.compat.codigoC} já era compatível desta peça.`) : "";
      ajStatus(`Ajuste gravado (aba AJUSTE, linha ${j.linha}): ${AJ.gt}, ${AJ.posicao.descricao}, ID ${AJ.id} ${oque}.${comp}`);
      mostrarMcCadastro({ ok: true, texto: `✓ Ajuste gravado: ${AJ.c9} / ID ${AJ.id} ${oque} no ${AJ.gt}.${comp}` });
      AJ.conhecido = [{ modelo: AJ.modelo, gt: AJ.gt, codigoC: j.codigoCNovo || AJ.posicao.codigo, posicao: AJ.posicao.codigo, origem: "ajuste" }];
      if (j.compat && j.compat.gravado) {   // listas em cache passam a ver o compatível novo
        Object.keys(EQ.lancasPorGrua).filter(g => eqNorm(g) === eqNorm(AJ.modelo)).forEach(g => delete EQ.lancasPorGrua[g]);
        delete AJ.pecasModelo[AJ.modelo];
      }
      return; // botão fica travado: ajuste concluído
    }
    if (j && j.precisaConfirmar) {
      document.getElementById("aj-alerta-texto").textContent = "⚠ " + j.alerta;
      document.getElementById("aj-alerta").hidden = false;
      ajStatus("Confirme digitando CONFIRMO.");
    } else {
      ajStatus("Não gravado: " + ((j && j.error) || "resposta inválida (ver Debug)"));
    }
  } catch (err) {
    logDebug("Erro gravar_ajuste: " + err);
    ajStatus("Erro ao gravar o ajuste (ver Debug).");
  }
  atualizarBotaoAjuste();
}

/* =========================
   DADOS COMPLETOS: todas as ocorrências de inventário do Código 9
========================= */

function atualizarBotaoBuscaCompleta() {
  const btn = document.getElementById("btn-busca-completa");
  if (!btn) return;
  const c9 = (document.getElementById("campo1")?.value || "").trim();
  const cc = (document.getElementById("codigo-c-input")?.value || "").trim();
  btn.disabled = !(c9 || cc);
}

function limparListaInventario(msg) {
  const ul = document.getElementById("lista-inv");
  if (ul) ul.replaceChildren();
  const tit = document.getElementById("lista-inv-titulo");
  if (tit) tit.innerText = msg || "";
}

// Compara códigos sem zeros à esquerda (a planilha pode guardar como número)
function semZeros(v) {
  const s = String(v == null ? "" : v).trim().replace(/^0+/, "");
  return s === "" ? "0" : s;
}

async function buscaCompletaUI() {
  let c9 = (document.getElementById("campo1")?.value || "").trim();
  const codigoC = (document.getElementById("codigo-c-input")?.value || "").trim();

  if (!c9 && !codigoC) { limparListaInventario("Informe o Código 9 ou o Código C."); return; }

  if (!c9) {
    limparListaInventario("Convertendo Código C...");
    const urlHporL = `${ENDPOINT_CONSULTA}?mode=h_por_l&l=${encodeURIComponent(formatarCodigoC(codigoC))}&t=${Date.now()}`;
    logDebug("GET Busca completa (L->H): " + urlHporL);
    try {
      const raw = await apiGet(urlHporL);
      logDebug("Resposta Busca completa (L->H) raw: " + raw);
      let j=null; try{ j=JSON.parse(raw); }catch{}
      c9 = (j && j.ok) ? String(j.h || "").trim() : "";
    } catch (err) {
      logDebug("Erro Busca completa (L->H): " + err);
    }
    if (!c9) { limparListaInventario("Código C não encontrado."); return; }

    document.getElementById("campo1").value = c9;
    syncCampo1ToCadastro();
  }

  await listarInventario(c9);
}

async function listarInventario(c9) {
  limparListaInventario("Buscando ocorrências de inventário...");

  const urlLista = `${ENDPOINT_REGISTRO}?mode=lista_inv&campo1=${encodeURIComponent(c9)}&t=${Date.now()}`;
  const urlPat = `${ENDPOINT_CONSULTA}?mode=patrimonio_por_h&h=${encodeURIComponent(c9)}&t=${Date.now()}`;
  logDebug("GET Lista inventário (lista_inv): " + urlLista);
  logDebug("GET Patrimônio (patrimonio_por_h): " + urlPat);

  let j = null, mapa = {};
  try {
    const [rawLista, rawPat] = await Promise.all([
      apiGet(urlLista),
      apiGet(urlPat).catch(err => { logDebug("Erro patrimonio_por_h: " + err); return ""; })
    ]);
    logDebug("Resposta lista_inv raw: " + rawLista);
    logDebug("Resposta patrimonio_por_h raw: " + rawPat);
    try { j = JSON.parse(rawLista); } catch {}
    try {
      const p = JSON.parse(rawPat);
      if (p && p.ok && p.mapa) Object.keys(p.mapa).forEach(k => { mapa[semZeros(k)] = p.mapa[k]; });
    } catch {}
  } catch (err) {
    logDebug("Erro lista_inv: " + err);
    limparListaInventario("Erro ao buscar ocorrências (ver debug).");
    return;
  }

  if (!(j && j.ok && Array.isArray(j.itens))) {
    limparListaInventario("Falha ao buscar ocorrências (ver debug).");
    return;
  }
  if (!j.itens.length) {
    limparListaInventario(`Nenhuma ocorrência de inventário para o código ${c9}.`);
    return;
  }

  const extra = j.truncado ? ` (mostrando ${j.itens.length} de ${j.total})` : "";
  limparListaInventario(`Ocorrências de inventário para código ${c9}${extra}`);

  const ul = document.getElementById("lista-inv");
  j.itens.forEach(d => {
    const gt = mapa[semZeros(d.campo2)] || "GT-?";
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "item-inv";
    btn.textContent =
      `[${d.numInv || "—"}] Inventário – Código 9 ${d.campo1 || ""} – Código individual ${d.campo2 || ""} – ` +
      `${gt} – Pátio ${d.loc || ""} – Rua ${d.rua || ""} – Andar ${d.andar || ""} – Linha inventário: ${d.row}`;
    btn.addEventListener("click", () => abrirLinhaInventario(d.row));
    const li = document.createElement("li");
    li.appendChild(btn);
    ul.appendChild(li);
  });
}

/* =========================
   CONSULTAR INVENTÁRIO: itens por inventário (vários NumInv → todas as linhas, em ordem de linha)
========================= */

const INVSEL = { numinvs: null, sel: new Set(), seq: 0 };

async function carregarInvSel() {
  const resumo = document.getElementById("invsel-resumo");
  if (resumo && !INVSEL.numinvs) resumo.textContent = "Carregando…";
  try {
    const j = await buscarInvResumo();
    INVSEL.numinvs = j.numinvs;
    podarSelecaoInv(INVSEL.sel, j.numinvs);
    renderOpcoesInv("invsel-opcoes", "invsel-resumo", j.numinvs, INVSEL.sel, listarLinhasInvSel);
    if (INVSEL.sel.size) listarLinhasInvSel();
  } catch (err) {
    logDebug("Erro inv_resumo (Consultar Inventário): " + err);
    if (resumo) resumo.textContent = "Erro ao carregar os inventários (ver Debug)";
  }
}

async function listarLinhasInvSel() {
  const ul = document.getElementById("invsel-lista");
  const st = document.getElementById("invsel-status");
  const seq = ++INVSEL.seq;
  ul?.replaceChildren();
  const sel = ordenarNumInv(INVSEL.sel);
  if (!sel.length) { if (st) st.textContent = ""; return; }
  if (st) st.textContent = `Buscando as linhas do(s) inventário(s) ${sel.join(", ")}…`;

  let j = null;
  try {
    j = await eqGetJson(`${ENDPOINT_REGISTRO}?mode=linhas_inv&numinvs=${encodeURIComponent(sel.join(","))}&t=${Date.now()}`);
  } catch (err) {
    logDebug("Erro linhas_inv: " + err);
  }
  if (seq !== INVSEL.seq) return; // a seleção mudou enquanto buscava

  if (!(j && j.ok && Array.isArray(j.itens))) {
    if (st) st.textContent = "Falha ao buscar as linhas (ver Debug)." + (j && j.error ? ` ${j.error}` : "");
    return;
  }
  if (!j.itens.length) {
    if (st) st.textContent = `Nenhuma linha no(s) inventário(s) ${sel.join(", ")}.`;
    return;
  }
  const extra = j.truncado ? ` (mostrando ${j.itens.length} de ${j.total})` : "";
  if (st) st.textContent = `${j.total} linha(s) no(s) inventário(s) ${sel.join(", ")}${extra}`;

  [...j.itens].sort((a, b) => a.row - b.row).forEach(d => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "item-inv";
    btn.textContent =
      `Linha ${d.row} – [${d.numInv || "—"}] – ${d.campo1 || ""} – Individual ${d.campo2 || ""} – ` +
      `Pátio ${d.loc || ""} – Rua ${d.rua || ""} – Andar ${d.andar || ""} – ${d.dataHora || ""}` +
      (d.usuario ? ` – ${d.usuario}` : "");
    btn.addEventListener("click", () => abrirLinhaInventario(d.row));
    const li = document.createElement("li");
    li.appendChild(btn);
    ul?.appendChild(li);
  });
}

function abrirLinhaInventario(row) {
  showScreen("inventario");
  const inp = document.getElementById("linha_consulta");
  if (inp) inp.value = String(row);
  window.scrollTo(0, 0);
  consultarLinhaInventario(Number(row));
}

// GPS gravado por obterGpsString ("lat=..., lon=..., acc_m=..., ts=...") ou "lat, lon" -> link do Google Maps
function gpsParaMapsUrl(gps) {
  const s = String(gps || "").trim();
  if (!s) return "";
  let m = s.match(/lat\s*=\s*(-?\d+(?:\.\d+)?)[\s\S]*?lon\s*=\s*(-?\d+(?:\.\d+)?)/i);
  if (!m) m = s.match(/^\s*(-?\d+(?:\.\d+)?)\s*[,;]\s*(-?\d+(?:\.\d+)?)/);
  if (!m) return "";
  const lat = Number(m[1]), lon = Number(m[2]);
  if (!isFinite(lat) || !isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return "";
  if (lat === 0 && lon === 0) return "";
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`;
}

function atualizarBotaoLocalUlt(gps) {
  ULT_GPS_URL = gpsParaMapsUrl(gps);
  const btn = document.getElementById("btn-ult-local");
  if (!btn) return;
  btn.disabled = !ULT_GPS_URL;
  btn.title = ULT_GPS_URL ? "Abrir no Google Maps" : "Sem GPS neste registro";
}

function abrirLocalizacaoUlt() {
  if (!ULT_GPS_URL) return;
  window.open(ULT_GPS_URL, "_blank", "noopener,noreferrer");
}

/* =========================
   CADASTRO: último NumInv (coluna H) ao lado do campo Inventário
========================= */

async function carregarUltimoNumInv() {
  const el = document.getElementById("ult-numinv");
  if (!el) return;
  el.textContent = "Último inventário: …";

  const url = `${ENDPOINT_REGISTRO}?mode=ultimo_numinv&t=${Date.now()}`;
  logDebug("GET Último NumInv (ultimo_numinv): " + url);
  try {
    const raw = await apiGet(url);
    logDebug("Resposta ultimo_numinv raw: " + raw);
    let j=null; try{ j=JSON.parse(raw); }catch{}
    if (j && j.ok) el.textContent = `Último inventário: ${String(j.numInv || "").trim() || "—"}`;
    else el.textContent = "Último inventário: ?";
  } catch (err) {
    logDebug("Erro ultimo_numinv: " + err);
    el.textContent = "Último inventário: ?";
  }
}

function limparUltimoInventario(msg) {
  ["ult-data","ult-patio","ult-rua","ult-andar"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });
  atualizarBotoesFotosUlt({ fotoUrl:"", fotoUrl2:"", fotoUrl3:"", fotoUrl4:"" });
  atualizarBotaoLocalUlt("");
  const st = document.getElementById("ult-status");
  if (st) st.innerText = msg || "";
}

async function consultarUltimoInventario(campo1, campo2) {
  const st = document.getElementById("ult-status");
  if (st) st.innerText = "Buscando último inventário...";

  const url =
    `${ENDPOINT_REGISTRO}?mode=ultimo_inv` +
    `&campo1=${encodeURIComponent(campo1)}` +
    `&campo2=${encodeURIComponent(campo2)}` +
    `&t=${Date.now()}`;
  logDebug("GET Último inventário (ultimo_inv): " + url);

  try {
    const raw = await apiGet(url);
    logDebug("Resposta ultimo_inv raw: " + raw);

    let j=null; try{ j=JSON.parse(raw); }catch{}
    if (!(j && j.ok)) {
      limparUltimoInventario("Falha ao buscar último inventário (ver debug).");
      return;
    }
    mostrarUltimoInventario(j);
  } catch (err) {
    logDebug("Erro ultimo_inv: " + err);
    limparUltimoInventario("Erro ao buscar último inventário (ver debug).");
  }
}

// j = { row, data } (data no formato do script do Inventário) ou null
function mostrarUltimoInventario(j) {
    const st = document.getElementById("ult-status");
    if (!j || !j.data) {
      limparUltimoInventario("Nenhum registro de inventário para este ítem.");
      return;
    }

    const d = j.data;
    document.getElementById("ult-data").value  = d.dataHora || "";
    document.getElementById("ult-patio").value = d.loc || "";
    document.getElementById("ult-rua").value   = d.rua || "";
    document.getElementById("ult-andar").value = d.andar || "";
    atualizarBotoesFotosUlt(d);
    atualizarBotaoLocalUlt(d.gps);

    const quem = d.usuario ? ` Registrado por ${d.usuario}.` : "";
    if (st) st.innerText = j.row ? `Linha ${j.row} da tabela de inventário.${quem}` : quem.trim();
}

function formatarCodigoC(apenasNumeros) {
  const raw = String(apenasNumeros || "").trim();
  const s = raw.replace(/\s+/g, "");
  if (s.length >= 12) {
    const a = s.substring(0,3);
    const b = s.substring(3,6);
    const c = s.substring(6,9);
    const d = s.substring(9,12);
    return `C${a}.${b}-${c}.${d}`;
  }
  return `C${s}`;
}

/* =========================
   GPS
========================= */

function obterGpsString() {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) {
      reject(new Error("Geolocation não suportado neste navegador."));
      return;
    }
    const options = { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 };
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        const acc = pos.coords.accuracy;
        const ts = new Date(pos.timestamp).toISOString();
        resolve(`lat=${lat}, lon=${lon}, acc_m=${acc}, ts=${ts}`);
      },
      (err) => reject(new Error(`Falha ao obter GPS: ${err.message}`)),
      options
    );
  });
}

/* =========================
   REGISTRAR (Inventário)
========================= */

// Tempos limite das gravações (ms)
const REGISTRO_TIMEOUT_MS = 30000;
const FOTO_TIMEOUT_MS = 60000;

// Registrar fica travado do toque até o fim do registro e das fotos daquele ítem
let REGISTRO_EM_CURSO = false;

function travarRegistro(on) {
  REGISTRO_EM_CURSO = !!on;
  const btn = document.getElementById("btn-registrar");
  if (!btn) return;
  btn.disabled = REGISTRO_EM_CURSO;
  btn.textContent = REGISTRO_EM_CURSO ? "Gravando…" : "Registrar";
}

function setStatusCadastro(msg) {
  const status = document.getElementById("status-msg");
  if (status) status.innerText = msg || "";
}

async function registrarMovimentacaoUI() {
  if (REGISTRO_EM_CURSO) return;
  travarRegistro(true);
  mostrarMcCadastro(null);
  let liberar = true; // vira false quando o ciclo de fotos assume a liberação
  try {
    liberar = await registrarMovimentacao();
  } finally {
    if (liberar) travarRegistro(false);
  }
}

// Retorna true se o botão pode ser liberado já; false se o ciclo de fotos vai liberar depois
async function registrarMovimentacao() {
  const status = document.getElementById("status-msg");

  const campo1 = (document.getElementById("campo1")?.value || "").trim();
  let campo2 = (document.getElementById("campo2")?.value || "").trim();

  const loc   = (document.getElementById("loc-select")?.value || "").trim();
  const rua   = (document.getElementById("rua-input")?.value || "").trim();
  const andar = (document.getElementById("andar-input")?.value || "").trim();
  const numInv = (document.getElementById("numinv-input")?.value || "").trim();

  const obs = (document.getElementById("obs-input")?.value || "").trim();

  const gpsOn = !!document.getElementById("gps-check")?.checked;

  campo2 = campo2.replace(/^0+/, "");
  if (campo2 === "") campo2 = "0";
  if (document.getElementById("campo2")) document.getElementById("campo2").value = campo2;

  setCampo1CorPorTamanho(campo1);

  if (!campo1) {
    logDebug("Registrar: campo1 vazio. Cancelando.");
    if (status) status.innerText = "Preencha o campo1 antes de registrar.";
    return true;
  }

  gpsString = "";
  if (status) status.innerText = gpsOn ? "Obtendo GPS..." : "Registrando...";

  if (gpsOn) {
    try {
      gpsString = await obterGpsString();
      logDebug("GPS capturado: " + gpsString);
    } catch (e) {
      logDebug("Erro GPS: " + e);
      gpsString = "";
    }
  }

  const urlLog =
    `${ENDPOINT_REGISTRO}?mode=log_mov` +
    `&campo1=${encodeURIComponent(campo1)}` +
    `&campo2=${encodeURIComponent(campo2)}` +
    `&loc=${encodeURIComponent(loc)}` +
    `&rua=${encodeURIComponent(rua)}` +
    `&andar=${encodeURIComponent(andar)}` +
    `&gpsString=${encodeURIComponent(gpsString)}` +
    `&numInv=${encodeURIComponent(numInv)}` +
    `&obs=${encodeURIComponent(obs)}`;

  logDebug("GET Registrar (log_mov): " + urlLog);

  try {
    const raw = await apiGet(urlLog, REGISTRO_TIMEOUT_MS);
    logDebug("Resposta Registrar raw: " + raw);

    let j = null;
    try { j = JSON.parse(raw); } catch {}

    if (j && j.ok && j.appended) {
      if (status) status.innerText = `Registrado com sucesso (linha ${j.row} em ${j.sheet} às ${j.dataHora}).`;
      logDebug(`Registro OK: row=${j.row} dataHora=${j.dataHora}`);
      espelhar("log_mov", { row: j.row, dataHora: j.dataHora, campo1, campo2, loc, rua, andar, gps: gpsString, numInv, obs });
      carregarUltimoNumInv();

      const inpLinha = document.getElementById("linha_consulta");
      if (inpLinha) inpLinha.value = String(j.row);

      verificarPecaCadastro(campo1, campo2); // em paralelo: a peça existe na MachineCards?
      limparCamposAposRegistroOK();

      // Registrar => começa pela Foto 1; depois de cada envio a janela oferece a próxima (até 4)
      const querFoto = confirm(`Deseja adicionar fotos para a linha ${j.row}?`);
      if (querFoto) {
        abrirModalFoto(j.row, 1, "registrar");
        return false; // o botão Registrar só destrava ao Concluir/Cancelar as fotos
      }
      return true;
    } else {
      // Resposta que não diz "não gravei" (Google mudo, erro do servidor no meio do caminho) = a linha pode existir
      if (status) status.innerText = !j || j.ok !== false || j.incerto ? "Sem confirmação do servidor. Confira em 'Último inventário' antes de registrar de novo."
        : /ocupado/i.test(j.error || "") ? "Servidor ocupado, nada foi gravado. Tente de novo."
        : j.google ? `Não registrado: ${j.error}.`
        : "Falha ao registrar (ver debug).";
      logDebug("Registrar: resposta inválida/sem ok.");
    }
  } catch (err) {
    // Sem resposta: a linha pode ter sido gravada mesmo assim
    if (status) status.innerText = err.naoEnviado ? "Não registrado: sem conexão com o login do Supabase. Tente de novo." : (erroTempoEsgotado(err)
      ? `Tempo esgotado (${REGISTRO_TIMEOUT_MS / 1000}s). `
      : "Erro de rede. ") + "Sem confirmação do servidor. Confira em 'Último inventário' antes de registrar de novo.";
    logDebug("Erro Registrar: " + err);
  }
  return true;
}

function limparCamposAposRegistroOK() {
  // limpa itens por item
  const ids = ["campo1","codigo-c-input","campo2","rua-input","andar-input","obs-input","codigo-lido","codigo-lido-cad"];
  ids.forEach(id => { const el = document.getElementById(id); if (el) el.value = ""; });
  setCampo1CorPorTamanho("");
  syncCampo1ToCadastro();
  syncCampo2ToCadastro();
}


/* =========================
   LINHA: consultar / deletar (clear)
========================= */

async function consultarLinhaInventarioUI() {
  const inp = document.getElementById("linha_consulta");
  const row = parseInt(String(inp?.value || "").trim(), 10);
  await consultarLinhaInventario(row);
}

async function consultarLinhaInventario(row) {
  const txt = document.getElementById("txt-lin");

  if (!row || row < 2) {
    logDebug("Consultar linha: informe um número de linha válido (>=2).");
    if (txt) txt.value = "Linha inválida (>=2).";
    atualizarBotoesFotos({ fotoUrl:"", fotoUrl2:"", fotoUrl3:"", fotoUrl4:"" });
    return;
  }

  const url = `${ENDPOINT_REGISTRO}?mode=get_lin&row=${row}&t=${Date.now()}`;
  logDebug("GET Consultar linha (get_lin): " + url);

  try {
    const raw = await apiGet(url);
    logDebug("Resposta get_lin raw: " + raw);

    let j=null; try{ j=JSON.parse(raw); }catch{}
    if (!(j && j.ok && j.data)) {
      if (txt) txt.value = "Não encontrado";
      atualizarBotoesFotos({ fotoUrl:"", fotoUrl2:"", fotoUrl3:"", fotoUrl4:"" });
      return;
    }

    const d = j.data;

    const resumo =
      `Linha ${row} | NumInv=${d.numInv || ""} | Campo1=${d.campo1 || ""} | Campo2=${d.campo2 || ""} | ` +
      `Pátio=${d.loc || ""} | Rua=${d.rua || ""} | Andar=${d.andar || ""} | OBS=${d.obs || ""} | DataHora=${d.dataHora || ""} | Usuário=${d.usuario || ""}`;

    if (txt) txt.value = resumo;

    atualizarBotoesFotos({
      fotoUrl: d.fotoUrl || "",
      fotoUrl2: d.fotoUrl2 || "",
      fotoUrl3: d.fotoUrl3 || "",
      fotoUrl4: d.fotoUrl4 || ""
    });

  } catch (err) {
    logDebug("Erro get_lin: " + err);
    if (txt) txt.value = "Erro ao consultar (ver debug).";
    atualizarBotoesFotos({ fotoUrl:"", fotoUrl2:"", fotoUrl3:"", fotoUrl4:"" });
  }
}

async function deletarLinhaInventarioUI() {
  const inp = document.getElementById("linha_consulta");
  const txt = document.getElementById("txt-lin");

  const row = parseInt(String(inp?.value || "").trim(), 10);
  if (!row || row < 2) {
    logDebug("Deletar linha: informe um número de linha válido (>=2).");
    if (txt) txt.value = "Linha inválida (>=2).";
    return;
  }

  const ok = confirm(`Deseja deletar (limpar) a linha ${row}?`);
  if (!ok) return;

  const urlClear = `${ENDPOINT_REGISTRO}?mode=clear_lin&row=${row}&t=${Date.now()}`;
  logDebug("GET clear_lin: " + urlClear);

  try {
    const raw = await apiGet(urlClear);
    logDebug("Resposta clear_lin raw: " + raw);
    let j=null; try{ j=JSON.parse(raw); }catch{}

    if (j && j.ok && j.cleared) {
      espelhar("clear_lin", { row });
      if (txt) txt.value = `Linha ${row} limpa com sucesso.`;
      atualizarBotoesFotos({ fotoUrl:"", fotoUrl2:"", fotoUrl3:"", fotoUrl4:"" });
    } else {
      if (txt) txt.value = "Falha ao limpar linha (ver debug).";
    }
  } catch (err) {
    logDebug("Erro clear_lin: " + err);
    if (txt) txt.value = "Erro ao limpar (ver debug).";
  }
}

/* =========================
   FOTO: substituir (slot 1..4)
========================= */

function perguntarSlotFoto() {
  const ans = prompt("Qual foto deseja usar/substituir? Digite 1, 2, 3 ou 4:", "1");
  if (ans == null) return 0;
  const slot = parseInt(String(ans).trim(), 10);
  if (![1,2,3,4].includes(slot)) {
    alert("Valor inválido. Digite 1, 2, 3 ou 4.");
    return 0;
  }
  return slot;
}

async function substituirFotoLinhaUI() {
  const inp = document.getElementById("linha_consulta");
  const row = parseInt(String(inp?.value || "").trim(), 10);
  if (!row || row < 2) {
    logDebug("Substituir foto: informe linha válida (>=2).");
    alert("Informe uma linha válida (>=2) em linha_consulta.");
    return;
  }

  const slot = perguntarSlotFoto();
  if (!slot) return;

  abrirModalFoto(row, slot, "substituir");
}

/* =========================
   Upload Foto (POST text/plain)
========================= */

// Foto maior que Full HD: reduz no próprio celular para FOTO_LADO_MENOR no lado menor, mesma proporção, JPEG.
// O navegador já aplica a rotação EXIF ao desenhar. Qualquer falha → envia o arquivo original (como antes).
const FOTO_LADO_MENOR = 1080;
const FOTO_QUALIDADE = 0.85;

async function reduzirFoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const w = img.naturalWidth, h = img.naturalHeight;
    const escala = FOTO_LADO_MENOR / Math.min(w, h);
    if (!w || !h || escala >= 1) return file;   // já é Full HD ou menor

    const canvas = document.createElement("canvas");
    canvas.width = Math.round(w * escala);
    canvas.height = Math.round(h * escala);
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise(r => canvas.toBlob(r, "image/jpeg", FOTO_QUALIDADE));
    canvas.width = canvas.height = 0;            // libera a memória (iPhone/Android fraco)
    if (!blob || blob.size >= file.size) return file;

    logDebug(`Foto reduzida: ${w}x${h} ${file.size} B → ${Math.round(w * escala)}x${Math.round(h * escala)} ${blob.size} B`);
    return blob;
  } catch (e) {
    logDebug("Redução da foto falhou, enviando o original: " + e);
    return file;
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function uploadFotoParaLinha(row, slot, file) {
  file = await reduzirFoto(file);
  const base64 = await new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => {
      const s = String(fr.result || "");
      const idx = s.indexOf("base64,");
      resolve(idx >= 0 ? s.substring(idx + 7) : s);
    };
    fr.onerror = () => reject(fr.error || new Error("Falha ao ler arquivo"));
    fr.readAsDataURL(file);
  });

  const payload = {
    mode: "upload_foto",
    row: Number(row),
    slot: Number(slot),
    mime: file.type || "image/jpeg",
    base64
  };

  logDebug(`POST upload_foto: row=${payload.row}, slot=${payload.slot}, mime=${payload.mime}, base64_len=${base64.length}`);

  const { resp, raw } = await googlePost("inventario", payload, FOTO_TIMEOUT_MS);

  logDebug("Resposta upload_foto raw: " + raw);
  logDebug(`upload_foto HTTP status: ${resp.status}`);

  let j = null;
  try { j = JSON.parse(raw); } catch {}

  if (!(j && j.ok && j.fotoUrl)) {
    throw new Error("upload_foto: " + ((j && j.error) || "resposta inválida/sem ok"));
  }
  espelhar("foto_link", { row: j.row, slot: j.slot, fotoUrl: j.fotoUrl }); // a foto fica no Drive: só o link
  return j;
}

/* =========================
   ENVIO DE GRUA (Supabase, função "romaneio")
   Lista por cliente – GT → novo envio (configuração → prévia → salvar) → veículos → romaneio (conferência por QR
   ou digitada, mover peça, fotos, dados da carreta, confirmar). Não usa o Google. Permissões pelos papéis.
========================= */

const ENV = { papeis: null, usuario: "", opcoes: null, view: "lista", envioId: null, romaneioId: null,
              previa: null, rom: null, leitorAtivo: false };
const ROMANEIO_TIMEOUT_MS = 30000;

const romPost = (modo, dados) => funcPost("romaneio", modo, dados);
const projPost = (modo, dados) => funcPost("projetos", modo, dados);
// semSinal: consulta de fundo (sino de avisos) não pinta o sinal do topo
async function funcPost(funcao, modo, dados, semSinal, tempoMs) {
  // Sinal do topo: só falha de comunicação fica amarela. Recusa da regra ("faltam dados") chega como resposta
  // válida e aparece na própria tela (status/hint), não como ERRO.
  const enviar = async () => {
    if (!SB.token || Date.now() > SB.expira) await sbEntrar();
    if (!semSinal) netInicio();
    let comunicou = false;
    try {
      const { resp, raw } = await netFetch(`${SUPABASE_URL}/functions/v1/${funcao}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${SB.token}`, apikey: SUPABASE_CHAVE, "Content-Type": "application/json" },
        body: JSON.stringify(Object.assign({ modo }, dados || {}))
      }, tempoMs || ROMANEIO_TIMEOUT_MS, true);
      let j = null; try { j = JSON.parse(raw); } catch {}
      comunicou = resp.ok && !!j;
      return j || { ok: false, error: "resposta inválida: " + String(raw).slice(0, 200) };
    } finally {
      if (!semSinal) netFim(comunicou);
    }
  };
  try {
    let j = await enviar();
    if (j.auth === false) { SB.token = ""; j = await enviar(); }   // token vencido: entra de novo
    if (!j.ok) logDebug(`${funcao} ${modo}: ${j.error || "ok:false"}`);
    return j;
  } catch (e) {
    logDebug(`${funcao} ${modo} FALHOU: ${(e && e.message) || e}`);
    return { ok: false, error: (e && e.message) || String(e) };
  }
}

const envPode = (...p) => !!ENV.papeis && (ENV.papeis.includes("admin") || p.some(x => ENV.papeis.includes(x)));
const envEl = (id) => document.getElementById(id);
function envStatus(msg) { const e = envEl("env-status"); if (e) e.textContent = msg || ""; }
function envOpcao(sel, valor, texto) { const o = document.createElement("option"); o.value = valor; o.textContent = texto ?? valor; sel.appendChild(o); }
const fmtDataHora = d => { const x = new Date(d); return isNaN(x) ? "—" : x.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }); };
const fmtData = d => { const x = new Date(d); return isNaN(x) ? "—" : x.toLocaleDateString("pt-BR"); };

// ---------- Movimentação: livro de movimentos e saldo (Supabase, função romaneio) ----------
const MOV_TIPO = { saldo_inicial: "Saldo inicial", remessa: "Remessa", retorno: "Retorno", transferencia: "Transferência",
                   troca_patio: "Troca de pátio", realocacao: "Realocação de GT", ajuste_inventario: "Ajuste de inventário",
                   baixa: "Baixa", sinistro: "Sinistro", estorno: "Estorno" };
const gtOuPool = g => g || "pool";
const fmtQtd = q => `${fmtNum(q, 2)} un`;
function textoLinhaLivro(e) {
  const rota = [e.de, e.para].filter(Boolean).join(" → ");
  const gts = e.gt_de !== e.gt_para && e.de && e.para ? `${gtOuPool(e.gt_de)} → ${gtOuPool(e.gt_para)}` : gtOuPool(e.gt_para ?? e.gt_de);
  return [`${MOV_TIPO[e.tipo] || e.tipo}: ${rota}`, fmtQtd(e.qtd) + (e.id_individual ? ` (ID ${e.id_individual})` : ""), gts,
          e.nota_fiscal ? "NF " + e.nota_fiscal : "", e.envio_id ? `envio #${e.envio_id}` : "", e.usuario || ""].filter(Boolean).join(" · ")
    + (e.obs ? ` — ${e.obs}` : "") + (e.estornada ? " (estornada)" : "");
}
// Saldo por local de um código: "Pátio 3: 5 (GT-13 2 · pool 3)"
function textoOnde(linhas) {
  const por = new Map();
  linhas.forEach(s => { const x = por.get(s.local_nome) || []; x.push(s); por.set(s.local_nome, x); });
  return [...por].map(([nome, xs]) => `${nome}: ${fmtNum(xs.reduce((t, s) => t + s.qtd, 0), 2)}` +
    (xs.length > 1 || xs[0].gt ? ` (${xs.map(s => `${gtOuPool(s.gt)} ${fmtNum(s.qtd, 2)}`).join(" · ")})` : ""));
}
// j = resposta de historico_codigo
function renderHistoricoCodigo(box, j) {
  box.replaceChildren();
  if (!j.ok) { box.appendChild(eqEl("p", "eq-aviso", "Erro: " + j.error)); return; }
  if (j.peca) box.appendChild(eqEl("p", "secao-info", `${j.peca.descricao || ""} · ${j.peca.codigoExib || j.peca.codigo || ""}`));
  const atual = eqEl("div", "mov-atual");
  if (j.id_individual) {
    const esta = j.onde.filter(s => s.id_individual === j.id_individual && s.qtd > 0);
    atual.appendChild(eqEl("strong", "", esta.length ? `Esta peça (ID ${j.id_individual}): ${esta.map(s => s.local_nome).join(", ")}`
      : `Esta peça (ID ${j.id_individual}): sem movimento registrado`));
    if (esta[0]) atual.appendChild(eqEl("div", "env-sub", `${gtOuPool(esta[0].gt)} · desde ${fmtData(esta[0].desde)}`));
    if (esta.some(s => s.local_tipo === "sinistro")) atual.classList.add("mov-sinistro");
  }
  const pos = j.onde.filter(s => s.qtd > 0), neg = j.onde.filter(s => s.qtd < 0);
  atual.appendChild(eqEl(j.id_individual ? "div" : "strong", j.id_individual ? "env-sub" : "",
    pos.length ? (j.id_individual ? "Código (todas as unidades): " : "") + textoOnde(pos).join(" · ")
               : "Sem saldo registrado deste código (carga inicial ainda não feita ou nunca movimentado)."));
  if (neg.length) atual.appendChild(eqEl("div", "el-negativo", "Saldo negativo (confira): " + textoOnde(neg).join(" · ")));
  box.appendChild(atual);
  (j.emTransito || []).forEach(t => box.appendChild(eqEl("p", "eq-aviso",
    `Em trânsito: ${t.qtd} un${t.id_individual ? " (ID " + t.id_individual + ")" : ""} no envio #${t.envio_id} (romaneio ${t.numero}, ${t.status}) → ${t.destino || "?"}`)));
  if (!j.historico.length) return;
  const ul = eqEl("ul", "mov-historico");
  j.historico.forEach(e => {
    const li = eqEl("li", "mov-ev mov-ev-" + e.tipo + (e.estornada ? " mov-estornada" : ""));
    li.appendChild(eqEl("span", "mov-data", fmtDataHora(e.data)));
    li.appendChild(eqEl("span", "", textoLinhaLivro(e)));
    ul.appendChild(li);
  });
  box.appendChild(ul);
}
async function carregarHistoricoPeca(c9, id) {
  const box = document.getElementById("mov-corpo");
  if (!box || ehUsuarioConsulta()) return;
  box.replaceChildren(eqEl("p", "secao-info", "Buscando a movimentação…"));
  renderHistoricoCodigo(box, await romPost("historico_codigo", { codigo9: c9, id_individual: id }));
}

// Tela Estoque por local: abas Por local (locais → saldo do local por GT) e Por GT (onde estão as peças da GT)
const EL = { local: null, pecas: [], gts: [], aba: "local", gtPecas: [] };
function elAba(aba) {
  EL.aba = aba;
  envEl("el-aba-local").classList.toggle("ativa", aba === "local");
  envEl("el-aba-gt").classList.toggle("ativa", aba === "gt");
  envEl("el-por-local").hidden = aba !== "local";
  envEl("el-por-gt").hidden = aba !== "gt";
}
async function carregarEstoqueLocais() {
  const box = envEl("el-locais"), st = envEl("el-status");
  envEl("el-local").hidden = true; box.hidden = false;
  box.replaceChildren(); st.textContent = "Carregando…";
  const j = await romPost("saldo_locais");
  if (!j.ok) { st.textContent = "Erro: " + j.error; return; }
  st.textContent = [j.emTransito ? `${j.emTransito} unidade(s) em trânsito (romaneio conferido, aguardando a nota).` : "",
    j.semOrigem > 0 ? `${fmtNum(j.semOrigem, 2)} unidade(s) saíram sem saldo na origem (aguardam carga inicial/inventário).` : ""]
    .filter(Boolean).join(" ");
  EL.gts = j.gts || [];
  const sel = envEl("el-gt"), atual = sel.value;
  sel.replaceChildren(); envOpcao(sel, "", "Escolha a GT");
  EL.gts.forEach(g => envOpcao(sel, g));
  if (EL.gts.includes(atual)) sel.value = atual;
  if (!j.locais.length) { box.appendChild(eqEl("p", "secao-info", "Nenhum saldo no livro ainda (carga inicial pendente).")); return; }
  j.locais.forEach(l => {
    const card = eqEl("button", "env-card el-local-" + l.tipo); card.type = "button";
    card.appendChild(eqEl("div", "eq-item-titulo", l.nome));
    card.appendChild(eqEl("div", "env-sub", `${fmtQtd(l.unidades)} · ${l.codigos} código(s) · ${l.gts} GT/pool`));
    if (l.negativos) card.appendChild(eqEl("div", "el-negativo", `${l.negativos} saldo(s) negativo(s): confira`));
    card.addEventListener("click", () => abrirEstoqueLocal(l));
    box.appendChild(card);
  });
}
async function abrirEstoqueLocal(l) {
  EL.local = l;
  envEl("el-locais").hidden = true; envEl("el-local").hidden = false;
  envEl("el-local-titulo").textContent = l.nome;
  envEl("el-busca").value = "";
  const box = envEl("el-pecas"); box.replaceChildren(eqEl("p", "secao-info", "Carregando…"));
  const j = await romPost("saldo_local", { local_id: l.local_id });
  if (!j.ok) { box.replaceChildren(eqEl("p", "eq-aviso", "Erro: " + j.error)); return; }
  EL.pecas = j.pecas;
  renderEstoqueLocal();
}
// Linha de saldo (código + qtd) que abre o histórico ao tocar
function linhaSaldoEl(p, sub) {
  const linha = eqEl("button", "env-card el-peca" + (p.qtd < 0 ? " el-negativo" : "")); linha.type = "button";
  linha.appendChild(eqEl("div", "eq-item-titulo", `${fmtNum(p.qtd, 2)} × ${p.descricao || "sem descrição"} · ${p.codigoExib || p.codigo || "?"}`));
  linha.appendChild(eqEl("div", "env-sub", `${p.codigo9}${p.id_individual ? " / ID " + p.id_individual : ""} · desde ${fmtData(p.desde)}` +
    (sub ? " · " + sub : "") + (p.qtd < 0 ? " · saldo negativo: confira" : "")));
  const hist = eqEl("div", "el-hist"); hist.hidden = true;
  linha.addEventListener("click", async () => {
    hist.hidden = !hist.hidden;
    if (!hist.hidden && !hist.childNodes.length) {
      hist.appendChild(eqEl("p", "secao-info", "Carregando…"));
      renderHistoricoCodigo(hist, await romPost("historico_codigo", { codigo9: p.codigo9, id_individual: p.id_individual || "" }));
    }
  });
  return [linha, hist];
}
const filtroSaldo = (lista, campoExtra) => {
  const f = eqNorm(envEl(campoExtra).value);
  return lista.filter(p => !f || eqNorm(`${p.gt || "pool"} ${p.codigoExib} ${p.codigo} ${p.descricao} ${p.codigo9} ${p.id_individual || ""} ${p.local_nome || ""}`).includes(f));
};
function renderEstoqueLocal() {
  const box = envEl("el-pecas"); box.replaceChildren();
  const pecas = filtroSaldo(EL.pecas, "el-busca");
  box.appendChild(eqEl("p", "secao-info", `${pecas.length} linha(s) · ${fmtQtd(pecas.filter(p => p.qtd > 0).reduce((t, p) => t + p.qtd, 0))}`));
  let gt;
  pecas.forEach(p => {
    if (p.gt !== gt) { gt = p.gt; box.appendChild(eqEl("h4", "eq-grupo", gt || "Pool (sem GT)")); }
    box.append(...linhaSaldoEl(p));
  });
}
async function carregarSaldoGt() {
  const gt = envEl("el-gt").value, box = envEl("el-gt-pecas");
  EL.gtPecas = [];
  if (!gt) { box.replaceChildren(); return; }
  box.replaceChildren(eqEl("p", "secao-info", "Carregando…"));
  const j = await romPost("saldo_gt", { gt });
  if (!j.ok) { box.replaceChildren(eqEl("p", "eq-aviso", "Erro: " + j.error)); return; }
  EL.gtPecas = j.pecas;
  renderSaldoGt();
}
function renderSaldoGt() {
  const box = envEl("el-gt-pecas"); box.replaceChildren();
  const pecas = filtroSaldo(EL.gtPecas, "el-gt-busca");
  box.appendChild(eqEl("p", "secao-info", `${pecas.length} linha(s) · ${fmtQtd(pecas.filter(p => p.qtd > 0).reduce((t, p) => t + p.qtd, 0))}`));
  let local;
  pecas.forEach(p => {
    if (p.local_nome !== local) { local = p.local_nome; box.appendChild(eqEl("h4", "eq-grupo", local)); }
    box.append(...linhaSaldoEl(p));
  });
}

const fmtNum = (n, casas = 1) => (n == null || isNaN(n)) ? "—" : Number(n).toLocaleString("pt-BR", { maximumFractionDigits: casas });
// Romaneio: planejado → iniciado (1ª leitura) → conferido (Confirmar) → aguardando nota → concluído;
// fora do fluxo: sinistrado e excluído. Só planejado/iniciado aceita leitura, mover, fotos e edição.
const ROM_EM_CARGA = ["planejado", "iniciado"];
const ROM_FECHADO = ["conferido", "aguardando_nota", "concluido", "sinistrado", "excluido"];
const ROM_STATUS = { planejado: "Planejado", iniciado: "Iniciado", conferido: "Conferido", aguardando_nota: "Aguardando nota",
  concluido: "Concluído", sinistrado: "Sinistrado", excluido: "Excluído" };
const ENVIO_STATUS = { aberto: "Em aberto", concluido: "Concluído", excluido: "Excluído" };

function envView(nome) {
  ENV.view = nome;
  ["lista", "novo", "detalhe", "romaneio"].forEach(v => { const e = envEl("env-" + v); if (e) e.hidden = v !== nome; });
  if (nome !== "romaneio") { ENV.leitorAtivo = false; pararLeitor(); }
  window.scrollTo(0, 0);
}

async function abrirEnvio() {
  envView("lista");
  envEl("env-envios").replaceChildren();
  envStatus("Conectando ao Supabase…");
  const me = await romPost("me");
  if (!me.ok) { envStatus("Sem acesso ao Supabase: " + (me.error || "acesso negado")); return; }
  ENV.papeis = me.papeis || []; ENV.usuario = me.usuario;
  if (!ENV.papeis.length) {
    envStatus(`Usuário ${me.usuario} sem grupo: peça a um admin (Cadastros → Usuários e grupos).`);
    return;
  }
  const op = await romPost("opcoes");
  if (!op.ok) { envStatus("Erro: " + op.error); return; }
  ENV.opcoes = op;
  envEl("env-btn-novo").hidden = !envPode("logistica");
  envStatus(`Grupos: ${ENV.papeis.map(x => ROTULO_GRUPO[x] || x).join(", ")}`);
  await carregarEnvios();
}

// ---------- Lista ----------
// Filtro da lista por status do romaneio; a escolha fica guardada no aparelho
const FILTRO_PADRAO = ["planejado", "iniciado", "conferido", "aguardando_nota"];
function envFiltroStatus() {
  const marcados = [...document.querySelectorAll("#env-filtro input:checked")].map(i => i.value);
  try { localStorage.setItem("ce_env_filtro", JSON.stringify(marcados)); } catch {}
  return marcados;
}
function montarFiltroEnvios() {
  const box = envEl("env-filtro");
  if (!box || box.childElementCount) return;
  let salvos = null;
  try { salvos = JSON.parse(localStorage.getItem("ce_env_filtro") || "null"); } catch {}
  Object.entries(ROM_STATUS).forEach(([k, rot]) => {
    const lab = eqEl("label", "env-check");
    const c = document.createElement("input"); c.type = "checkbox"; c.value = k; c.id = "env-f-" + k;
    c.checked = (Array.isArray(salvos) ? salvos : FILTRO_PADRAO).includes(k);
    c.addEventListener("change", carregarEnvios);
    lab.append(c, document.createTextNode(" " + rot));
    box.appendChild(lab);
  });
}

async function carregarEnvios() {
  montarFiltroEnvios();
  const box = envEl("env-envios");
  box.replaceChildren(eqEl("p", "secao-info", "Carregando envios…"));
  const marcados = envFiltroStatus();
  const j = await romPost("envios", { todos: true });
  box.replaceChildren();
  if (!j.ok) { box.appendChild(eqEl("p", "eq-aviso", "Erro: " + j.error)); return; }
  // Envio aparece se algum romaneio dele está num status marcado (envio sem romaneio conta como planejado)
  const envios = j.envios.filter(e => {
    const st = Object.keys(e.por_status || {});
    return (st.length ? st : ["planejado"]).some(x => marcados.includes(x));
  });
  if (!envios.length) { box.appendChild(eqEl("p", "secao-info", "Nenhum envio com romaneio nos status marcados.")); return; }
  let grupo = null;
  envios.forEach(e => {
    const g = `${e.cliente} – ${e.gt}`;
    if (g !== grupo) { grupo = g; box.appendChild(eqEl("h3", "eq-grupo", g)); }
    const card = eqEl("button", "env-card env-envio-" + e.status);
    card.type = "button";
    card.appendChild(eqEl("div", "eq-item-titulo", `${envRota(e)} #${e.id} · ${e.modelo}`));
    card.appendChild(eqEl("div", "", `${e.validos ?? e.romaneios} veículo(s) · peças ${e.lidas}/${e.previstas}`));
    const resumo = Object.keys(ROM_STATUS).filter(k => (e.por_status || {})[k]).map(k => `${e.por_status[k]} ${ROM_STATUS[k].toLowerCase()}`).join(" · ");
    if (resumo) card.appendChild(eqEl("div", "env-sub", "Romaneios: " + resumo));
    if (e.no_limbo) card.appendChild(eqEl("div", "eq-aviso", `${e.no_limbo} peça(s) no limbo (sem carreta)`));
    card.appendChild(eqEl("div", "env-sub", `${ENVIO_STATUS[e.status] || e.status} · criado por ${e.criado_por} em ${new Date(e.criado_em).toLocaleDateString("pt-BR")}`));
    card.addEventListener("click", () => abrirEnvioDetalhe(e.id));
    box.appendChild(card);
  });
}

// "Remessa: Real → Obra X" / "Retorno: Obra X → Real" / "Transferência: Obra X → Obra Y"
function envRota(e) {
  const tipo = e.tipo || "remessa";
  const de = tipo === "remessa" ? "Real" : (e.origem || "obra");
  const para = tipo === "retorno" ? "Real" : (e.obra || e.cliente || "sem obra");
  return `${ENV_TIPO[tipo] || tipo}: ${de} → ${para}`;
}

// ---------- Novo envio ----------
function novoEnvio() {
  const op = ENV.opcoes;
  ENV.previa = null;
  envEl("env-previa").hidden = true;
  const dl = envEl("env-clientes"); dl.replaceChildren();
  envClientes().forEach(c => envOpcao(dl, c.rotulo));
  // Formulário sempre em branco: nada do envio anterior (cliente, endereço, obra nova, telescopagem)
  ["env-cliente", "env-endereco", "env-nova-obra-nome", "env-nova-obra-endereco"].forEach(id => { envEl(id).value = ""; });
  envEl("env-telesc").value = "nao";
  envEl("env-nova-obra").hidden = true;
  envEl("env-tipo").value = "remessa";
  envEl("env-so-gt").checked = true;
  envPreencherOrigem();
  envTipoMudou();
  envPreencherObras();
  const gt = envEl("env-gt"); gt.replaceChildren();
  envOpcao(gt, "", op.gts.length ? "Selecione o GT…" : "Sem GTs (carga da Validação)");
  op.gts.forEach(g => envOpcao(gt, g.gt, `${g.gt} · ${g.modelo || ""}`));
  const mod = envEl("env-modelo"); mod.replaceChildren(); envOpcao(mod, "", "Selecione o modelo…");
  op.modelos.forEach(m => envOpcao(mod, m.nome));
  envModeloMudou();
  envView("novo");
}

// Nome mostrado da base (com a bitola); a chave gravada continua a da Base de Dados Grua
const rotuloBase = (modelo, base) => (ENV.opcoes?.bases || []).find(b => eqNorm(b.modelo) === eqNorm(modelo) && eqNorm(b.base) === eqNorm(base))?.rotulo || base;
function envModeloMudou() {
  const op = ENV.opcoes, modelo = envEl("env-modelo").value;
  const m = op.modelos.find(x => x.nome === modelo);
  const lan = envEl("env-lanca"); lan.replaceChildren();
  const lancas = (m && m.lancas) || [];
  if (!lancas.length) envOpcao(lan, "", modelo ? "Sem lanças (RELAÇÃO não carregada?)" : "Escolha o modelo");
  lancas.forEach(l => envOpcao(lan, l));
  const bas = envEl("env-base"); bas.replaceChildren(); envOpcao(bas, "", "Selecione a base…");
  // Bases sem regra de torre (aba Altura da Base de Dados) ficam marcadas: não há altura para escolher
  const comTorre = new Set(op.torres.filter(t => eqNorm(t.modelo) === eqNorm(modelo)).map(t => eqNorm(t.base)));
  const temTorreSemBase = op.torres.some(t => eqNorm(t.modelo) === eqNorm(modelo) && !t.base);
  op.bases.filter(b => eqNorm(b.modelo) === eqNorm(modelo))
    .forEach(b => envOpcao(bas, b.base, (b.rotulo || b.base) + (comTorre.has(eqNorm(b.base)) || temTorreSemBase ? "" : " (sem alturas cadastradas)")));
  envBaseMudou();
}

function envBaseMudou() {
  const op = ENV.opcoes, modelo = envEl("env-modelo").value, base = envEl("env-base").value;
  const telesc = envEl("env-telesc").value === "sim";
  const doModelo = x => eqNorm(x.modelo) === eqNorm(modelo) && (!x.base || eqNorm(x.base) === eqNorm(base));
  const alt = envEl("env-altura"); alt.replaceChildren();
  const alturas = [...new Set(op.torres.filter(t => doModelo(t) && (t.telescopagem == null || t.telescopagem === telesc)).map(t => t.altura_m))]
    .sort((a, b) => a - b);
  const aviso = envEl("env-altura-aviso");
  if (alturas.length || !modelo || !base) {
    envOpcao(alt, "", "Selecione a altura…");
    if (aviso) aviso.textContent = "";
  } else {
    envOpcao(alt, "", "Sem altura cadastrada");
    // Onde há altura para este modelo (base/telescopagem), para o usuário saber o que falta na Base de Dados
    const combos = [...new Set(op.torres.filter(t => eqNorm(t.modelo) === eqNorm(modelo))
      .map(t => `${t.base ? rotuloBase(modelo, t.base) : "qualquer base"} (telescopagem ${t.telescopagem ? "sim" : "não"})`))];
    if (aviso) aviso.textContent = combos.length
      ? `Sem regra de torre para ${rotuloBase(modelo, base)} / telescopagem ${telesc ? "sim" : "não"}. Há alturas para: ${combos.join("; ")}.`
      : `O modelo ${modelo} não tem nenhuma regra de torre (aba Altura da Base de Dados Grua): a torre fica fora da lista; inclua-a à mão na prévia ou cadastre as regras.`;
  }
  alturas.forEach(a => envOpcao(alt, a, fmtNum(a, 2) + " m"));
  const las = envEl("env-lastro"); las.replaceChildren(); envOpcao(las, "", "Sem lastro");
  [...new Set(op.lastros.filter(doModelo).map(l => l.lastro_t))].sort((a, b) => a - b).forEach(l => envOpcao(las, l, fmtNum(l, 2) + " t"));
}

// Tipo de envio: remessa (Real → obra, configurador), retorno (obra → Real) e transferência (obra → obra):
// nos dois últimos a lista vem das peças que constam na obra de origem
const envTipo = () => envEl("env-tipo")?.value || "remessa";
const ENV_TIPO = { remessa: "Remessa", retorno: "Retorno", transferencia: "Transferência" };
function envTipoMudou() {
  const t = envTipo();
  envEl("env-origem-bloco").hidden = t === "remessa";
  envEl("env-config-bloco").hidden = t !== "remessa";
  envEl("env-destino-bloco").hidden = t === "retorno";
  envEl("env-destino-real").hidden = t !== "retorno";
  ENV.previa = null;
  envEl("env-previa").hidden = true;
}
// Obras (e clientes) cadastrados para a origem: "Obra · Cliente"
function envPreencherOrigem() {
  const sel = envEl("env-origem"); sel.replaceChildren();
  const cls = ENV.opcoes?.clientes || [];
  envOpcao(sel, "", "Selecione a obra de origem…");
  cls.map(c => ({ id: c.id, rotulo: c.tipo === "obra"
      ? `${c.nome} · ${(cls.find(p => String(p.id) === String(c.pai_id)) || {}).nome || "sem cliente"}` : `${c.nome} (o próprio cliente)` }))
    .sort((a, b) => a.rotulo.localeCompare(b.rotulo, "pt-BR"))
    .forEach(o => envOpcao(sel, o.id, o.rotulo));
}
const envOrigemEscolhida = () => (ENV.opcoes?.clientes || []).find(c => String(c.id) === envEl("env-origem").value) || null;

function envCfg() {
  return {
    gt: envEl("env-gt").value, modelo: envEl("env-modelo").value, lanca_m: envEl("env-lanca").value.replace(/m$/i, ""),
    base: envEl("env-base").value, telescopagem: envEl("env-telesc").value === "sim",
    altura_m: envEl("env-altura").value || null, lastro_t: envEl("env-lastro").value || null,
  };
}

async function gerarPrevia(redistribuir) {
  const cfg = envCfg(), tipo = envTipo();
  const dados = { cfg, tipo };
  if (tipo === "remessa") {
    if (!cfg.gt || !cfg.modelo || !cfg.lanca_m) { envStatus("Escolha GT, modelo e lança."); return; }
  } else {
    if (!cfg.gt) { envStatus("Escolha o GT."); return; }
    if (!envOrigemEscolhida()) { envStatus("Escolha a obra de origem."); return; }
    Object.assign(dados, { origem_cliente_id: envOrigemEscolhida().id, so_gt: envEl("env-so-gt").checked });
  }
  if (redistribuir && ENV.previa) {
    dados.itens = ENV.previa.itens.map((it, i) => ({ ...it, qtd: Number(envEl("env-qtd-" + i)?.value) || 0 }));
  }
  envStatus("Montando os romaneios…");
  const j = await romPost("previa", dados);
  if (!j.ok) { envStatus("Erro: " + j.error); return; }
  ENV.previa = j;
  ENV.previaEditada = false;
  envStatus(j.pecasOrigem != null ? `${j.pecasOrigem} peça(s) constam na obra de origem.` : "");
  renderPrevia();
}

function renderPrevia() {
  const p = ENV.previa;
  envEl("env-previa").hidden = false;
  renderDivergencias(p);
  const it = envEl("env-itens"); it.replaceChildren();
  let grupo = null;
  p.itens.forEach((x, i) => {
    if (x.grupo !== grupo) { grupo = x.grupo; it.appendChild(eqEl("h4", "eq-grupo", grupo || "Outros")); }
    const linha = eqEl("div", "env-item-linha");
    linha.appendChild(eqEl("span", "", `${x.descricao || ""} · ${x.codigoExib}`));
    const q = document.createElement("input");
    q.type = "number"; q.min = "0"; q.step = "1"; q.value = x.qtd; q.id = "env-qtd-" + i; q.className = "env-qtd";
    linha.appendChild(q);
    it.appendChild(linha);
  });
  const sel = envEl("env-previa-tipo"); sel.replaceChildren();
  (p.frota || ENV.opcoes?.frota || []).forEach(v => envOpcao(sel, v.nome));
  renderVeiculosPrevia();
}

/* ---------- Arrastar peças entre veículos (mouse e toque: segurar a alça ⠿ e soltar no outro veículo) ---------- */
function iniciarArrasto(ev, rotulo, onSoltar) {
  ev.preventDefault();
  const fantasma = eqEl("div", "env-fantasma", rotulo);
  document.body.appendChild(fantasma);
  let alvo = null;
  const mover = e => {
    fantasma.style.left = (e.clientX + 10) + "px";
    fantasma.style.top = (e.clientY + 10) + "px";
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const novo = el && el.closest ? el.closest("[data-alvo]") : null;
    if (novo !== alvo) { alvo?.classList.remove("env-alvo-ativo"); alvo = novo; alvo?.classList.add("env-alvo-ativo"); }
    if (e.clientY < 60) window.scrollBy(0, -18); else if (e.clientY > window.innerHeight - 60) window.scrollBy(0, 18);
  };
  const fim = e => {
    window.removeEventListener("pointermove", mover);
    window.removeEventListener("pointerup", fim);
    window.removeEventListener("pointercancel", fim);
    fantasma.remove();
    alvo?.classList.remove("env-alvo-ativo");
    if (e.type === "pointerup" && alvo) onSoltar(alvo);
  };
  mover(ev);
  window.addEventListener("pointermove", mover);
  window.addEventListener("pointerup", fim);
  window.addEventListener("pointercancel", fim);
}

// Linha de peça com alça de arrastar e "Mover para…" (destinos: [{valor, rotulo}]; maxQtd = quanto pode sair)
function linhaPecaMovel(texto, maxQtd, destinos, onMover, cls) {
  const linha = eqEl("div", "env-peca-linha" + (cls ? " " + cls : ""));
  const pode = maxQtd > 0 && destinos.length;
  const alca = eqEl("span", "env-alca", pode ? "⠿" : "");
  alca.title = "Segure e arraste para outro veículo";
  linha.append(alca, eqEl("span", "env-peca-texto", texto));
  if (!pode) return linha;
  alca.addEventListener("pointerdown", ev => iniciarArrasto(ev, texto, alvo => {
    const para = alvo.dataset.alvo;
    if (destinos.some(d => String(d.valor) === para)) onMover(para, 1);
  }));
  const b = eqEl("button", "env-mini", "Mover para…"); b.type = "button";
  b.addEventListener("click", () => {
    const aberto = linha.querySelector(".env-mover"); if (aberto) { aberto.remove(); return; }
    const box = eqEl("div", "env-mover");
    const q = document.createElement("input"); q.type = "number"; q.min = "1"; q.max = String(maxQtd); q.value = "1"; q.className = "env-qtd";
    const dest = document.createElement("select");
    destinos.forEach(d => envOpcao(dest, d.valor, d.rotulo));
    const ok = eqEl("button", "", "Mover"); ok.type = "button";
    ok.addEventListener("click", () => {
      const n = Math.max(1, Math.min(maxQtd, Number(q.value) || 1));
      onMover(dest.value, n);
    });
    box.append(eqEl("span", "env-sub", `até ${maxQtd}`), q, dest, ok);
    linha.appendChild(box);
  });
  linha.appendChild(b);
  return linha;
}

// Prévia: recalcula comprimento (em cima / forro) e peso de um veículo a partir das peças dele
function recalcVeiculoPrevia(v) {
  const med = ENV.previa.pecas || {};
  v.comp_usado = 0; v.forro_usado = 0; v.peso_kg = 0;
  v.itens.forEach(x => {
    const m = med[x.codigo] || {};
    const comp = (Number(m.comp_m) || 0) * x.qtd, peso = (Number(m.peso_kg) || 0) * x.qtd;
    if (x.forro) v.forro_usado += comp; else if (!x.filha) v.comp_usado += comp;
    v.peso_kg += peso;
  });
}
const chaveItemPrevia = x => `${x.codigo}|${!!x.forro}|${!!x.filha}`;

function moverNaPrevia(de, chave, para, qtd) {
  const vs = ENV.previa.veiculos, origem = vs[de], destino = vs[para];
  const it = origem.itens.find(x => chaveItemPrevia(x) === chave);
  if (!it || !destino || de === para) return;
  const n = Math.min(qtd, it.qtd);
  it.qtd -= n;
  const ja = destino.itens.find(x => chaveItemPrevia(x) === chave);
  if (ja) ja.qtd += n; else destino.itens.push({ ...it, qtd: n });
  origem.itens = origem.itens.filter(x => x.qtd > 0);
  recalcVeiculoPrevia(origem); recalcVeiculoPrevia(destino);
  ENV.previaEditada = true;
  envStatus(`${n} × ${it.descricao || it.codigoExib}: veículo ${origem.n} → veículo ${destino.n}.`);
  renderVeiculosPrevia();
}

function renderVeiculosPrevia() {
  const p = ENV.previa, vs = envEl("env-veiculos"); vs.replaceChildren();
  envEl("env-previa-editada").hidden = !ENV.previaEditada;
  p.veiculos.forEach((v, i) => {
    const excComp = v.comp_util_m && (v.comp_usado > v.comp_util_m + 1e-6 || v.forro_usado > v.comp_util_m + 1e-6);
    const excPeso = v.carga_max_kg && v.peso_kg > v.carga_max_kg + 1e-6;
    const card = eqEl("div", "eq-item env-veiculo" + (excComp || excPeso ? " env-excedido" : ""));
    card.dataset.alvo = String(i);
    const comp = v.comp_util_m ? `${fmtNum(v.comp_usado, 2)}/${fmtNum(v.comp_util_m, 2)} m` : `${fmtNum(v.comp_usado, 2)} m`;
    const peso = v.carga_max_kg ? `${fmtNum(v.peso_kg, 0)}/${fmtNum(v.carga_max_kg, 0)} kg` : `${fmtNum(v.peso_kg, 0)} kg`;
    card.appendChild(eqEl("div", "eq-item-titulo", `${v.n}) ${v.tipo} · ${comp} · forro ${fmtNum(v.forro_usado, 2)} m · ${peso}`));
    if (excComp || excPeso) card.appendChild(eqEl("div", "eq-aviso",
      [excComp ? "passou do comprimento útil" : "", excPeso ? "passou da carga máxima" : ""].filter(Boolean).join(" e ")));
    if (!v.itens.length) card.appendChild(eqEl("div", "env-sub", "Vazio: arraste peças para cá (veículo vazio não é salvo)."));
    const destinos = p.veiculos.map((o, k) => ({ valor: k, rotulo: `→ veículo ${o.n} (${o.tipo})` })).filter(d => d.valor !== i);
    v.itens.forEach(x => {
      const texto = `${x.qtd} × ${x.descricao || x.codigoExib}${x.forro ? " (forro)" : ""}${x.filha ? " (junto do pai)" : ""}`;
      card.appendChild(linhaPecaMovel(texto, x.qtd, destinos, (para, n) => moverNaPrevia(i, chaveItemPrevia(x), Number(para), n)));
    });
    vs.appendChild(card);
  });
}

function addVeiculoPrevia() {
  const p = ENV.previa; if (!p) return;
  const tipo = envEl("env-previa-tipo").value;
  const t = (p.frota || ENV.opcoes?.frota || []).find(v => v.nome === tipo) || {};
  p.veiculos.push({ n: p.veiculos.length + 1, tipo, comp_util_m: t.comp_util_m ?? null, carga_max_kg: t.carga_max_kg ?? null,
                    comp_usado: 0, forro_usado: 0, peso_kg: 0, itens: [] });
  ENV.previaEditada = true;
  renderVeiculosPrevia();
}

// Clientes do envio (sem as obras: elas aparecem no campo Obra depois de escolher o cliente)
function envClientes() {
  return (ENV.opcoes?.clientes || []).filter(c => c.tipo !== "obra").map(c => ({ ...c, rotulo: c.nome }));
}
const envClienteEscolhido = () => envClientes().find(c => eqNorm(c.rotulo) === eqNorm(envEl("env-cliente").value)) || null;

// Campo Obra: o próprio cliente e as obras dele (cadastradas). Valor = id do cadastro escolhido.
function envPreencherObras(selecionarId) {
  const sel = envEl("env-obra"); sel.replaceChildren();
  const cli = envClienteEscolhido(), nome = envEl("env-cliente").value.trim();
  envEl("env-btn-add-obra").disabled = !cli;
  if (!nome) { envOpcao(sel, "", "Escolha o cliente"); return; }
  if (!cli) { envOpcao(sel, "", `${nome} (cliente sem cadastro)`); return; }
  envOpcao(sel, cli.id, `${cli.nome} (o próprio cliente)`);
  (ENV.opcoes?.clientes || []).filter(o => o.tipo === "obra" && String(o.pai_id) === String(cli.id))
    .sort((a, b) => a.nome.localeCompare(b.nome))
    .forEach(o => envOpcao(sel, o.id, o.nome + (o.cidade ? ` · ${o.cidade}${o.uf ? "/" + o.uf : ""}` : "")));
  sel.value = selecionarId != null ? String(selecionarId) : String(cli.id);
  envObraMudou();
}
function envObraEscolhida() {
  const id = envEl("env-obra").value;
  return id ? (ENV.opcoes?.clientes || []).find(c => String(c.id) === id) || null : null;
}
function envObraMudou() {
  const o = envObraEscolhida(), cli = envClienteEscolhido();
  const end = (o && o.endereco_envio) || (cli && cli.endereco_envio) || "";
  if (end) envEl("env-endereco").value = end;
}

// "+ Adicionar obra": cadastra a obra já ligada ao cliente e a escolhe
async function envAdicionarObra() {
  const cli = envClienteEscolhido();
  const nome = envEl("env-nova-obra-nome").value.trim();
  if (!cli) { envStatus("Escolha um cliente cadastrado antes de adicionar obra."); return; }
  if (!nome) { envStatus("Informe o nome da obra."); return; }
  const j = await romPost("cad_salvar", { tabela: "clientes", dados: { tipo: "obra", pai_id: cli.id, nome,
    endereco_envio: envEl("env-nova-obra-endereco").value, cidade: cli.cidade, uf: cli.uf, ativo: true } });
  if (!j.ok) { envStatus("Obra não cadastrada: " + j.error); return; }
  const op = await romPost("opcoes");
  if (op.ok) ENV.opcoes = op;
  envEl("env-nova-obra").hidden = true;
  envEl("env-nova-obra-nome").value = ""; envEl("env-nova-obra-endereco").value = "";
  envStatus(`Obra ${nome} cadastrada em ${cli.nome}.`);
  envPreencherObras(j.linha ? j.linha.id : null);
}

// Avisos da prévia ("C028.073-338.111: sem peso"): código + descrição; tocar abre o cadastro da peça
function renderDivergencias(p) {
  const av = envEl("env-avisos"); av.replaceChildren();
  const avisos = [...(p.avisos || []), ...(p.avisosDistribuicao || [])];
  envEl("env-diverg").hidden = !avisos.length;
  envEl("env-diverg-titulo").textContent = `Divergências de cadastro (${avisos.length})`;
  const porExib = new Map(p.itens.map(i => [String(i.codigoExib || i.codigo), i]));
  const porChave = new Map(p.itens.map(i => [String(i.codigo), i]));
  avisos.forEach(a => {
    const li = document.createElement("li");
    const m = String(a).match(/^(.+?): (.*)$/);
    const it = m && (porExib.get(m[1]) || porChave.get(m[1]));
    if (!it) { li.textContent = a; av.appendChild(li); return; }
    // O texto também pode citar outra peça pela chave (ex.: "o pai C051001635111"): troca pela descrição se estiver na lista
    const resto = m[2].replace(/\b(C\d{12})\b/g, k => porChave.get(k) ? `${porChave.get(k).codigoExib} (${porChave.get(k).descricao})` : k);
    const link = document.createElement("a");
    link.href = "#"; link.className = "env-diverg-link";
    link.textContent = `${it.codigoExib || it.codigo} · ${it.descricao || "sem descrição"}`;
    link.title = "Abrir o cadastro desta peça";
    link.addEventListener("click", e => { e.preventDefault(); abrirCadastroPeca(it.codigo); });
    li.append(link, document.createTextNode(": " + resto));
    av.appendChild(li);
  });
}

// Cadastros → Peças já na peça; "← Voltar ao novo envio" volta sem perder o formulário (refaça a prévia depois)
async function abrirCadastroPeca(codigo) {
  ENV.manterTela = false;
  showScreen("cadastros");
  envEl("cad-voltar-envio").hidden = false;
  envEl("cad-tabela").value = "pecas";
  envEl("cad-busca").value = codigo;
  await carregarCadastro();
  const l = CAD.linhas.find(x => x.codigo === codigo);
  if (l) editarCadastro(l);
  else cadStatus(`A peça ${codigo} não tem cadastro: use "+ Novo" para criar.`);
}

async function salvarEnvio() {
  if (!ENV.previa) return;
  const tipo = envTipo(), origem = envOrigemEscolhida();
  // Retorno: o cliente é o da obra de origem (o destino é a Real)
  const doPai = origem && origem.tipo === "obra" ? (ENV.opcoes.clientes.find(c => String(c.id) === String(origem.pai_id)) || origem) : origem;
  const cliente = tipo === "retorno" ? (doPai ? doPai.nome : "") : envEl("env-cliente").value.trim();
  if (!cliente) { envStatus(tipo === "retorno" ? "Escolha a obra de origem." : "Informe o cliente."); return; }
  const btn = envEl("env-btn-salvar"); btn.disabled = true;
  envStatus("Salvando o envio…");
  const cli = envClienteEscolhido(), obra = envObraEscolhida();
  const veiculos = ENV.previa.veiculos.filter(v => v.itens.length).map((v, k) => ({ ...v, n: k + 1 }));
  const j = await romPost("salvar_envio", { cfg: ENV.previa.cfg, tipo, origem_cliente_id: origem ? origem.id : null, cliente,
    cliente_id: tipo === "retorno" ? null : (obra || cli || {}).id ?? null,
    endereco_envio: tipo === "retorno" ? "" : envEl("env-endereco").value, obra: obra ? obra.nome : cliente, veiculos });
  btn.disabled = false;
  if (!j.ok) { envStatus("Não salvo: " + j.error); return; }
  envStatus(`Envio #${j.id} salvo com ${j.romaneios} romaneio(s).`);
  abrirEnvioDetalhe(j.id);
}

// ---------- Detalhe do envio ----------
async function abrirEnvioDetalhe(id) {
  ENV.envioId = id;
  envView("detalhe");
  const box = envEl("env-romaneios"); box.replaceChildren(eqEl("p", "secao-info", "Carregando…"));
  const detalhada = envEl("env-detalhada").checked;
  const j = await romPost("envio", { id, detalhe: detalhada });
  box.replaceChildren();
  if (!j.ok) { box.appendChild(eqEl("p", "eq-aviso", "Erro: " + j.error)); return; }
  const e = j.envio;
  envEl("env-det-titulo").textContent = `${e.cliente} – ${e.gt}`;
  envEl("env-det-info").textContent = `Envio #${e.id} · ${envRota(e)} · ${e.modelo}` + (e.lanca_m != null ? ` · lança ${fmtNum(e.lanca_m)} m` : "") +
    (e.altura_m ? ` · altura ${fmtNum(e.altura_m, 2)} m` : "") + (e.base ? ` · ${rotuloBase(e.modelo, e.base)}` : "") +
    (e.lastro_t ? ` · lastro ${fmtNum(e.lastro_t, 2)} t` : "") + ` · ${ENVIO_STATUS[e.status] || e.status}`;
  ENV.envio = j;
  envEl("env-excluir").hidden = true;
  envEl("env-btn-excluir-envio").hidden = !envPode("logistica") || e.status === "excluido";
  if (detalhada) { renderEnvioDetalhado(j); }
  else j.romaneios.forEach(r => {
    if (r.numero === 0) {   // limbo: só aparece se tem peça
      if (r.status === "excluido" || !r.previstas) return;
      const lb = eqEl("div", "env-card env-limbo");
      lb.appendChild(eqEl("div", "eq-item-titulo", `Sem carreta (limbo) · ${r.previstas} peça(s)`));
      lb.appendChild(eqEl("div", "env-sub", "Peças tiradas de uma carreta e ainda sem destino. Use a vista detalhada ou a tela da carreta para alocá-las."));
      box.prepend(lb);
      return;
    }
    const card = eqEl("button", "env-card env-st-" + r.status);
    card.type = "button";
    card.appendChild(eqEl("div", "eq-item-titulo", `Romaneio ${r.numero} · ${r.veiculo || "veículo a definir"}`));
    card.appendChild(eqEl("div", "", `peças ${r.lidas}/${r.previstas} · ${fmtNum(r.comp_m, 2)} m · ${fmtNum(r.peso_kg, 0)} kg`));
    card.appendChild(eqEl("div", "env-sub", `${ROM_STATUS[r.status] || r.status}${r.placa_cavalo ? " · " + r.placa_cavalo : ""}${r.motorista ? " · " + r.motorista : ""}`));
    card.addEventListener("click", () => abrirRomaneio(r.id));
    box.appendChild(card);
  });
  const sel = envEl("env-novo-veiculo"); sel.replaceChildren();
  (ENV.opcoes?.frota || []).forEach(v => envOpcao(sel, v.nome));
  envEl("env-btn-novo-veiculo").disabled = !envPode("logistica");
}

// Vista detalhada do envio salvo: peças de cada romaneio; arrastar grava na hora (mover_item: só o não lido,
// só entre romaneios em carga — planejado/iniciado). Tocar no título abre o romaneio.
function renderEnvioDetalhado(j) {
  const box = envEl("env-romaneios");
  const podeMover = envPode("logistica");
  // Limbo (carreta 0): sempre aparece como alvo; se ainda não existe, a função cria ao mover
  const roms = j.romaneios.filter(r => r.numero !== 0 || r.status !== "excluido");
  if (!roms.some(r => r.numero === 0)) roms.unshift({ id: "limbo", numero: 0, status: "planejado", previstas: 0, lidas: 0, itens: [] });
  const abertos = roms.filter(r => ROM_EM_CARGA.includes(r.status));
  const rotuloDest = o => o.numero === 0 ? "→ nenhuma carreta (limbo)" : `→ romaneio ${o.numero}${o.veiculo ? " (" + o.veiculo + ")" : ""}`;
  roms.forEach(r => {
    const limbo = r.numero === 0;
    const emCarga = ROM_EM_CARGA.includes(r.status);
    const card = eqEl("div", "eq-item env-veiculo env-st-" + r.status + (limbo ? " env-limbo" : ""));
    if (emCarga) card.dataset.alvo = String(r.id);
    if (limbo) {
      card.appendChild(eqEl("div", "eq-item-titulo", "Sem carreta (limbo)"));
      card.appendChild(eqEl("div", "env-sub", "Peças que saíram de uma carreta e ainda não têm destino."));
    } else {
      const tit = eqEl("button", "env-card-titulo", `Romaneio ${r.numero} · ${r.veiculo || "veículo a definir"} · ${ROM_STATUS[r.status] || r.status}`);
      tit.type = "button";
      tit.addEventListener("click", () => abrirRomaneio(r.id));
      card.appendChild(tit);
      card.appendChild(eqEl("div", "env-sub", `peças ${r.lidas}/${r.previstas} · ${fmtNum(r.comp_m, 2)} m · ${fmtNum(r.peso_kg, 0)} kg`));
    }
    const destinos = abertos.filter(o => o.id !== r.id).map(o => ({ valor: o.id, rotulo: rotuloDest(o) }));
    (r.itens || []).forEach(x => {
      const livres = emCarga && podeMover ? Math.max(0, x.qtd - x.lidos) : 0;
      const texto = `${x.lidos}/${x.qtd} × ${x.descricao || x.codigo_exibicao}${x.forro ? " (forro)" : ""}${x.filha ? " (junto do pai)" : ""}`;
      card.appendChild(linhaPecaMovel(texto, livres, destinos, async (para, n) => {
        const k = await romPost("mover_item", { de: r.id, para: para === "limbo" ? "limbo" : Number(para), codigo: x.codigo, qtd: n });
        envStatus(k.ok ? `${n} × ${x.descricao || x.codigo_exibicao} movida(s).` : "Não movida: " + k.error);
        abrirEnvioDetalhe(ENV.envioId);
      }, x.lidos >= x.qtd ? "env-peca-ok" : ""));
    });
    if (!(r.itens || []).length) card.appendChild(eqEl("div", "env-sub", limbo ? "Vazio: arraste para cá a peça que não deve ficar na carreta." : "Sem peças."));
    box.appendChild(card);
  });
  if (podeMover) box.prepend(eqEl("p", "secao-info", "Segure ⠿ e arraste a peça para outro romaneio (planejado/iniciado). Só o que ainda não foi lido se move."));
}

async function novoVeiculoEnvio() {
  const j = await romPost("novo_romaneio", { envio_id: ENV.envioId, veiculo: envEl("env-novo-veiculo").value });
  if (!j.ok) { envStatus("Erro: " + j.error); return; }
  abrirEnvioDetalhe(ENV.envioId);
}

// ---------- Romaneio ----------
async function abrirRomaneio(id) {
  ENV.romaneioId = id;
  envView("romaneio");
  envEl("env-leitura").hidden = true;
  envEl("env-just").value = "";
  await recarregarRomaneio();
}

// Quadro do limbo na tela da carreta: peças do envio sem carreta, com "Trazer para esta carreta"
// Seção no fim da tela (largura toda) + aviso curto acima das peças que leva até ela
function renderLimboRomaneio(j, soLeitura) {
  const sec = envEl("env-limbo-sec"), box = envEl("env-limbo"), aviso = envEl("env-limbo-aviso");
  if (!sec || !box) return;
  box.replaceChildren();
  const itens = (j.limbo && j.limbo.itens) || [];
  const total = itens.reduce((s, x) => s + x.qtd, 0);
  sec.hidden = !itens.length;
  if (aviso) {
    aviso.hidden = !itens.length;
    aviso.replaceChildren();
    if (itens.length) {
      const a = eqEl("button", "env-link", `${total} peça(s) deste envio sem carreta (limbo) ↓`); a.type = "button";
      a.addEventListener("click", () => sec.scrollIntoView({ behavior: "smooth", block: "start" }));
      aviso.appendChild(a);
    }
  }
  itens.forEach(x => {
    const li = eqEl("div", "eq-item env-limbo");
    li.appendChild(eqEl("div", "eq-item-titulo", `${x.qtd} × ${x.descricao || x.codigo_exibicao}`));
    li.appendChild(eqEl("div", "eq-item-codigo", x.codigo_exibicao || x.codigo));
    if (!soLeitura) {
      const b = eqEl("button", "env-mini", "Trazer para esta carreta"); b.type = "button";
      b.addEventListener("click", async () => {
        const n = x.qtd > 1 ? Number(prompt(`Quantas trazer? (até ${x.qtd})`, "1")) : 1;
        if (!(n > 0)) return;
        const k = await romPost("mover_item", { de: j.limbo.id, para: j.romaneio.id, codigo: x.codigo, qtd: Math.min(n, x.qtd) });
        envStatus(k.ok ? `${Math.min(n, x.qtd)} × ${x.descricao || x.codigo_exibicao} trazida(s) do limbo.` : "Não movida: " + k.error);
        recarregarRomaneio();
      });
      li.appendChild(b);
    }
    box.appendChild(li);
  });
}

async function recarregarRomaneio() {
  const j = await romPost("romaneio", { id: ENV.romaneioId });
  if (!j.ok) { envStatus("Erro: " + j.error); return; }
  ENV.rom = j;
  const r = j.romaneio;
  const fechado = ROM_FECHADO.includes(r.status);
  const podeConferir = envPode("logistica");
  envEl("env-rom-titulo").textContent = `Romaneio ${r.numero} · ${r.cliente} – ${r.gt}`;
  envEl("env-rom-info").textContent = `${r.modelo} · ${r.veiculo || "veículo a definir"} · ${ROM_STATUS[r.status] || r.status}` +
    (r.status_por && !ROM_EM_CARGA.includes(r.status) ? ` por ${r.status_por}` : "") +
    (r.status_motivo ? ` · ${r.status_motivo}` : "") + (r.nota_fiscal ? ` · NF ${r.nota_fiscal}` : "") +
    (r.patio_nome ? ` · ${r.patio_nome}` : "");
  renderSituacaoRomaneio(r);
  setTimeout(() => renderHintConfirmar(), 0);

  // Itens: previsto × lido
  const box = envEl("env-rom-itens"); box.replaceChildren();
  const prev = j.itens.reduce((s, i) => s + i.qtd, 0), lid = j.itens.reduce((s, i) => s + Math.min(i.lidos, i.qtd), 0);
  box.appendChild(eqEl("p", "lista-inv-titulo", `${lid}/${prev} peças conferidas`));
  j.itens.filter(i => i.qtd > 0 || i.lidos > 0).forEach(i => {
    const st = i.lidos >= i.qtd ? "ok" : (i.lidos ? "parcial" : "falta");
    const card = eqEl("div", "eq-item env-it-" + st);
    card.appendChild(eqEl("div", "eq-item-titulo", `${i.lidos}/${i.qtd} · ${i.descricao || i.codigo_exibicao}` +
      (i.forro ? " (forro)" : "") + (i.filha ? " (junto do pai)" : "") + (i.origem === "manual" ? " (fora do plano)" : "")));
    card.appendChild(eqEl("div", "eq-item-codigo", `${i.codigo_exibicao || i.codigo}` +
      (i.comp_m != null ? ` · ${fmtNum(i.comp_m, 2)} m` : "") + (i.peso_kg != null ? ` · ${fmtNum(i.peso_kg, 0)} kg` : "")));
    const livres = i.qtd - i.lidos;
    const destinos = j.outros.filter(o => !ROM_FECHADO.includes(o.status));
    if (!fechado && livres > 0 && podeConferir) {
      const mv = eqEl("div", "env-mover");
      const q = document.createElement("input"); q.type = "number"; q.min = "1"; q.max = String(livres); q.value = "1"; q.className = "env-qtd";
      const dest = document.createElement("select");
      destinos.forEach(o => envOpcao(dest, o.id, `→ romaneio ${o.numero}${o.veiculo ? " (" + o.veiculo + ")" : ""}`));
      envOpcao(dest, "limbo", "→ nenhuma carreta (limbo)");
      const b = eqEl("button", "", "Mover"); b.type = "button";
      b.addEventListener("click", async () => {
        const k = await romPost("mover_item", { de: r.id, para: dest.value === "limbo" ? "limbo" : Number(dest.value), codigo: i.codigo, qtd: Number(q.value) });
        envStatus(k.ok ? (dest.value === "limbo" ? "Peça foi para o limbo (sem carreta)." : "Peça movida.") : "Não movida: " + k.error);
        recarregarRomaneio();
      });
      mv.append(q, dest, b);
      card.appendChild(mv);
    }
    box.appendChild(card);
  });

  renderLimboRomaneio(j, fechado || !podeConferir);

  // Fotos
  const fotos = envEl("env-fotos"); fotos.replaceChildren();
  j.fotos.forEach(f => {
    const a = document.createElement("a"); a.href = f.url; a.target = "_blank"; a.rel = "noopener";
    const img = document.createElement("img"); img.src = f.url; img.alt = "foto do carregamento";
    a.appendChild(img); fotos.appendChild(a);
  });
  envEl("env-foto").disabled = fechado || !podeConferir;

  // Dados da carreta
  const vs = envEl("env-veiculo"); vs.replaceChildren(); envOpcao(vs, "", "A definir");
  (ENV.opcoes?.frota || []).forEach(v => envOpcao(vs, v.nome));
  vs.value = r.veiculo || "";
  const ps = envEl("env-patio"); ps.replaceChildren(); envOpcao(ps, "", "A definir");
  (j.patios || []).forEach(x => envOpcao(ps, x.id, x.nome));
  envEl("env-patio-bloco").hidden = r.envio_tipo === "transferencia";
  envEl("env-patio-label").textContent = r.envio_tipo === "retorno" ? "Pátio onde a carreta descarrega" : "Pátio de onde a carreta sai";
  const dt = envEl("env-transps"); dt.replaceChildren(); (ENV.opcoes?.transportadoras || []).forEach(t => envOpcao(dt, t.nome));
  const dm = envEl("env-motoristas"); dm.replaceChildren(); (ENV.opcoes?.motoristas || []).forEach(m => envOpcao(dm, m.nome));
  Object.entries(ENV_CAMPOS_ROM).forEach(([id, k]) => { envEl(id).value = r[k] == null ? "" : String(r[k]); envEl(id).disabled = fechado; });
  vs.disabled = fechado;
  ["env-btn-dados", "env-btn-confirmar", "env-btn-ler", "env-btn-registrar"].forEach(id => envEl(id).disabled = fechado || !podeConferir);

  // Leituras e histórico
  const lb = envEl("env-leituras"); lb.replaceChildren();
  if (!j.leituras.length) lb.appendChild(eqEl("p", "secao-info", "Nenhuma peça conferida ainda."));
  j.leituras.forEach(l => {
    const linha = eqEl("div", "env-item-linha");
    linha.appendChild(eqEl("span", "", `${l.quando} · ${textoPeca(l.codigo9, l.id_individual, l.qtd)}${l.manual ? " (digitado)" : ""}` +
      `${l.fora_do_plano ? " (fora do plano)" : ""}${l.fora_da_origem ? ` (constava em ${l.fora_da_origem})` : ""} · ${l.usuario}`));
    if (!fechado && podeConferir) {
      const b = eqEl("button", "env-mini", "desfazer"); b.type = "button";
      b.addEventListener("click", async () => {
        const k = await romPost("desfazer_leitura", { leitura_id: l.id });
        envStatus(k.ok ? "Leitura desfeita." : "Erro: " + k.error);
        recarregarRomaneio();
      });
      linha.appendChild(b);
    }
    lb.appendChild(linha);
  });
  const hb = envEl("env-historico"); hb.replaceChildren();
  j.historico.forEach(h => hb.appendChild(eqEl("div", "env-sub", `${h.quando} · ${h.usuario} · ${h.acao}`)));
}

const ENV_CAMPOS_ROM = { "env-patio": "patio_id", "env-transp": "transportadora", "env-motorista": "motorista", "env-cpf": "cpf_motorista",
  "env-placa-cavalo": "placa_cavalo", "env-placa-c1": "placa_carreta1", "env-placa-c2": "placa_carreta2",
  "env-nf": "nota_fiscal", "env-resp": "responsavel", "env-obs": "obs" };

// Leitura (QR ou digitada). Sem ID (vazio ou 0): conta pelo código 9, qtd unidades. opcoes: { manual, mover, confirmo, qtd }
const textoPeca = (c9, id, qtd) => id && !/^0*$/.test(String(id)) ? `${c9} / ID ${id}` : `${c9} (sem ID) × ${qtd || 1}`;
async function lerPecaEnvio(c9, id, opcoes) {
  const o = opcoes || {};
  const msg = envEl("env-leitura-msg"), acoes = envEl("env-leitura-acoes");
  envEl("env-leitura").hidden = false;
  acoes.replaceChildren();
  msg.className = "";
  msg.textContent = `Conferindo ${textoPeca(c9, id, o.qtd)}…`;
  const j = await romPost("ler_peca", { romaneio_id: ENV.romaneioId, codigo9: c9, id_individual: id, qtd: o.qtd || 1,
                                        manual: !!o.manual, mover: !!o.mover, confirmo: o.confirmo || "" });
  const botao = (texto, fn) => { const b = eqEl("button", "", texto); b.type = "button"; b.addEventListener("click", fn); acoes.appendChild(b); };
  if (j.ok) {
    await recarregarRomaneio();   // lista atualizada antes do "OK" (quem lê a tela vê os dois juntos)
    msg.className = "env-msg-ok";
    msg.textContent = `OK: ${j.qtd > 1 ? j.qtd + " × " : ""}${j.descricao || j.codigo}` + (j.fora ? " (fora do plano)" : "") +
      (j.movidoDe ? " (movida de outro romaneio)" : "") + (j.aviso ? ` · ${j.aviso}` : "");
    if (ENV.leitorAtivo) setTimeout(() => { if (ENV.leitorAtivo && ENV.view === "romaneio") iniciarLeitor("env-qr"); }, 900);
    return;
  }
  msg.className = "env-msg-erro";
  msg.textContent = j.error || "Não conferida.";
  if (j.pedeMover) botao("Mover para este romaneio", () => lerPecaEnvio(c9, id, { ...o, mover: true }));
  if (j.pedeConfirmo) {
    const inp = document.createElement("input"); inp.placeholder = "Digite CONFIRMO"; inp.className = "env-confirmo";
    acoes.appendChild(inp);
    botao("Incluir mesmo assim", () => lerPecaEnvio(c9, id, { ...o, confirmo: inp.value }));
  }
  if (j.naoEncontrada && !j.semId) {
    botao("Registrar ajuste", () => { ENV.leitorAtivo = false; abrirAjuste(c9, id, []); AJ.voltar = "envio"; });
  }
  botao("Continuar lendo", () => { envEl("env-leitura").hidden = true; if (ENV.leitorAtivo) iniciarLeitor("env-qr"); });
}

async function salvarDadosRomaneio() {
  const d = { id: ENV.romaneioId };
  Object.entries(ENV_CAMPOS_ROM).forEach(([id, k]) => { d[k] = envEl(id).value; });
  if (envEl("env-veiculo").value) d.veiculo = envEl("env-veiculo").value;
  const j = await romPost("editar_romaneio", d);
  if (j.ok) await recarregarRomaneio();
  envStatus(j.ok ? "Dados do romaneio salvos." : "Não salvo: " + j.error);
}

async function enviarFotoRomaneio(file) {
  if (!file) return;
  envStatus("Enviando foto…");
  try {
    const blob = await reduzirFoto(file);
    const j = await romPost("foto_upload", { romaneio_id: ENV.romaneioId });
    if (!j.ok) throw new Error(j.error);
    const { resp } = await netFetch(j.url, { method: "PUT", headers: { "Content-Type": "image/jpeg" }, body: blob }, 60000);
    if (!resp.ok) throw new Error(`upload HTTP ${resp.status}`);
    const k = await romPost("foto_registrar", { romaneio_id: ENV.romaneioId, caminho: j.caminho });
    if (!k.ok) throw new Error(k.error);
    envStatus("Foto enviada.");
  } catch (e) {
    envStatus("Foto não enviada: " + (e.message || e));
  }
  envEl("env-foto").value = "";
  recarregarRomaneio();
}

// Botões do status: conferido → pedir nota; aguardando nota → concluir com o número da nota; sinistro; reabrir (admin)
function renderSituacaoRomaneio(r) {
  const box = envEl("env-situacao"); box.replaceChildren();
  envEl("env-confirmar-sec").hidden = !ROM_EM_CARGA.includes(r.status);
  const linha = eqEl("div", "env-acoes");
  const botao = (id, texto, fn, cls) => { const b = eqEl("button", cls || "", texto); b.type = "button"; b.id = id; b.addEventListener("click", fn); linha.appendChild(b); return b; };
  const acao = async (modo, dados, ok) => {
    const j = await romPost(modo, Object.assign({ id: r.id }, dados));
    envStatus(j.ok ? ok(j) : "Não feito: " + j.error);
    if (j.ok) recarregarRomaneio();
  };
  box.appendChild(eqEl("p", "env-status-rom env-st-" + r.status, `Situação: ${ROM_STATUS[r.status] || r.status}`));
  if (r.status === "conferido" && envPode("logistica"))
    botao("env-btn-pedir-nota", "Solicitar nota fiscal", () => acao("solicitar_nota", {}, () => "Romaneio aguardando nota."));
  if (r.status === "aguardando_nota" && envPode("logistica")) {
    const nf = document.createElement("input"); nf.id = "env-nf-concluir"; nf.placeholder = "Número da nota fiscal"; nf.value = r.nota_fiscal || "";
    linha.appendChild(nf);
    botao("env-btn-concluir", "Concluir (nota emitida)", () => acao("concluir", { nota_fiscal: nf.value },
      j => "Romaneio concluído." + (j.envioConcluido ? " Envio concluído." : "") + (j.avisos?.length ? " Estoque: " + j.avisos.join("; ") : "")));
  }
  if (!["sinistrado", "excluido"].includes(r.status) && envPode("logistica")) {
    const mot = document.createElement("input"); mot.id = "env-sinistro-motivo"; mot.placeholder = "O que aconteceu (sinistro)";
    const b = botao("env-btn-sinistro", "Registrar sinistro", () => {
      if (mot.hidden) { mot.hidden = false; mot.focus(); return; }
      if (!mot.value.trim()) { envStatus("Descreva o sinistro."); return; }
      acao("sinistrar", { motivo: mot.value }, () => "Sinistro registrado.");
    }, "env-perigo");
    mot.hidden = true; b.before(mot);
  }
  if (!ROM_EM_CARGA.includes(r.status) && envPode("admin"))
    botao("env-btn-reabrir", "Reabrir (admin)", () => acao("reabrir", {}, () => "Romaneio reaberto (iniciado)."));
  box.appendChild(linha);
}

// Excluir envio: só os romaneios planejados ou exclusão geral (qualquer status; pede EXCLUIR). Marca excluído, não apaga.
async function excluirEnvio(escopo) {
  const motivo = envEl("env-excluir-motivo").value.trim();
  if (!motivo) { envStatus("Informe o motivo da exclusão."); return; }
  const dados = { envio_id: ENV.envioId, escopo, motivo };
  if (escopo === "geral") {
    dados.confirmo = envEl("env-excluir-confirmo").value.trim().toUpperCase();
    if (dados.confirmo !== "EXCLUIR") { envStatus("Para a exclusão geral, digite EXCLUIR."); return; }
  }
  const j = await romPost("excluir_envio", dados);
  if (!j.ok) { envStatus("Não excluído: " + j.error); return; }
  envStatus(`${j.excluidos} romaneio(s) excluído(s).` + (j.envio === "excluido" ? " Envio excluído." : ""));
  abrirEnvioDetalhe(ENV.envioId);
}

// O que ainda falta para confirmar (mesmas regras da função), mostrado abaixo do botão
function pendenciasConfirmar(j) {
  const r = j.romaneio, falta = [];
  const faltas = j.itens.filter(i => i.lidos < i.qtd);
  if (faltas.length && !envEl("env-just").value.trim())
    falta.push(`${faltas.length} peça(s) sem conferir: ` + faltas.slice(0, 5).map(i => `${i.descricao || i.codigo_exibicao} (${i.lidos}/${i.qtd})`).join("; ")
      + (faltas.length > 5 ? "…" : "") + " — confira ou escreva a justificativa");
  if (!r.placa_cavalo) falta.push("placa do cavalo");
  if (!r.motorista) falta.push("motorista");
  if (!r.transportadora) falta.push("transportadora");
  if (r.envio_tipo !== "transferencia" && r.patio_id == null) falta.push(r.envio_tipo === "retorno" ? "pátio de descarga" : "pátio de saída");
  if (!j.fotos.length) falta.push("ao menos uma foto");
  return falta;
}
function renderHintConfirmar(extra) {
  const box = envEl("env-confirmar-hint");
  if (!box || !ENV.rom) return;
  box.replaceChildren();
  const falta = extra || pendenciasConfirmar(ENV.rom);
  box.hidden = !falta.length;
  if (!falta.length) return;
  box.appendChild(eqEl("p", "", "Para confirmar, falta:"));
  const ul = document.createElement("ul");
  falta.forEach(f => ul.appendChild(eqEl("li", "", f)));
  box.appendChild(ul);
  const naoSalvo = Object.entries(ENV_CAMPOS_ROM).some(([id, k]) => (envEl(id).value || "") !== String(ENV.rom.romaneio[k] ?? ""));
  if (naoSalvo) box.appendChild(eqEl("p", "", "Há dados da carreta digitados e não salvos: toque em \"Salvar dados\" antes."));
}

async function confirmarRomaneio() {
  const falta = pendenciasConfirmar(ENV.rom);
  if (falta.length) { renderHintConfirmar(falta); envStatus("Romaneio não confirmado: veja o que falta abaixo do botão."); return; }
  if (!confirm("Confirmar (conferido) este romaneio? Depois só um admin reabre.")) return;
  const j = await romPost("confirmar", { id: ENV.romaneioId, justificativa: envEl("env-just").value });
  if (!j.ok) {
    renderHintConfirmar([j.error + (j.faltas ? ": " + j.faltas.join("; ") : "")]);
    envStatus("Romaneio não confirmado: veja o que falta abaixo do botão.");
    return;
  }
  envStatus("Romaneio conferido. Próximo passo: solicitar a nota fiscal.");
  recarregarRomaneio();
}

/* ---------- Cadastros ---------- */
const CAD = { tabela: "", colunas: [], linhas: [], podeEditar: false, empresas: [], todosClientes: [], todosMotoristas: [] };
const CAD_ROTULOS = { gt: "GT", modelo: "Modelo", numero_serie: "Número de série", ano: "Ano", situacao: "Situação", empresa_id: "Empresa", sapiens: "Código no Sapiens", codigo: "Código", codigo_exibicao: "Código (como escrito)", descricao: "Descrição", peso_kg: "Peso (kg)",
  comp_m: "Comprimento (m)", larg_m: "Largura (m)", alt_m: "Altura (m)", preco_padrao: "Preço padrão", valor_unitario: "Valor unitário (NF)",
  sapiens_produto: "Sapiens produto", sapiens_derivacao: "Sapiens derivação", veiculo_exigido: "Veículo exigido",
  torre_tipo: "Tipo de torre (ex.: 256HC)", torre_subclasse: "Subclasse da torre",
  cad_pid: "Peça no CAD-Planer (número)", heff_m: "Altura útil na torre (m)",
  snu: "Embaixo pode ficar (famílias, separe com ;)", sno: "Em cima pode ir (famílias, separe com ;)",
  vai_embaixo: "Vai embaixo (forro)", obs: "Observação", pendencias: "Pendências de cadastro", nome: "Nome",
  comp_util_m: "Comprimento útil (m)", carga_max_kg: "Carga máxima (kg)", padrao: "Veículo padrão", ordem: "Ordem", ativo: "Ativo",
  endereco_envio: "Endereço de envio", cnpj: "CNPJ", cpf: "CPF", transportadora_id: "Transportadora", placa: "Placa",
  tipo: "Tipo", pai_id: "Empresa (construtora)", razao_social: "Razão social", nome_fantasia: "Nome fantasia",
  cidade: "Cidade", uf: "UF", cep: "CEP", cno: "A obra tem CNO?", cno_numero: "Número do CNO", placa_cavalo: "Última placa do cavalo", placa_carreta1: "Última placa da carreta 1",
  placa_carreta2: "Última placa da carreta 2", celular: "Celular", celular2: "Celular alternativo",
  contato_nome: "Contato operacional (nome)", contato_telefone: "Contato operacional (telefone)",
  email_nf: "E-mail para envio da nota fiscal (emissão do CT-e)", usuario: "Usuário", papel: "Papel", id: "Id" };
const CAD_BOOL = new Set(["vai_embaixo", "padrao", "ativo"]);
// Encaixe do CAD-Planer: listas de famílias (256HC; 185HC). Na tela, texto separado por "; ".
const CAD_LISTA = new Set(["snu", "sno"]);
const cadValor = (k, v) => CAD_LISTA.has(k) && Array.isArray(v) ? v.join("; ") : v;
const PAPEIS = ["admin", "comercial", "engenharia", "ativo", "logistica", "consulta"];

function cadStatus(m) { envEl("cad-status").textContent = m || ""; }

async function abrirCadastros() {
  cadStatus("Conectando ao Supabase…");
  const me = await romPost("me");
  if (!me.ok) { cadStatus("Sem acesso ao Supabase: " + (me.error || "acesso negado")); return; }
  ENV.papeis = me.papeis || [];
  if (!ENV.opcoes && ENV.papeis.length) { const op = await romPost("opcoes"); if (op.ok) ENV.opcoes = op; }
  cadStatus(`Usuário ${me.usuario} · grupos: ${ENV.papeis.map(x => ROTULO_GRUPO[x] || x).join(", ") || "nenhum"}`);
  // Só os cadastros do grupo (matriz em _shared/acesso.mjs); o primeiro permitido fica escolhido
  const sel = envEl("cad-tabela"), cads = me.cadastros || {};
  [...sel.options].forEach(o => { o.hidden = o.disabled = !cads[o.value]; });
  if (!cads[sel.value]) { const o = [...sel.options].find(x => !x.disabled); if (o) sel.value = o.value; else { cadStatus("Seu grupo não edita nenhum cadastro."); return; } }
  carregarCadastro();
}

// Transportadora por nome: a partir de 2 letras mostra as que batem logo abaixo; tocar escolhe (guarda o id)
function campoBuscaTransportadora(oculto, desabilitado) {
  const lista = ENV.opcoes?.transportadoras || [];
  const texto = document.createElement("input");
  texto.id = "cad-f-transportadora"; texto.autocomplete = "off"; texto.placeholder = "Digite o nome (2 letras ou mais)";
  texto.disabled = desabilitado;
  texto.value = (lista.find(t => String(t.id) === String(oculto.value)) || {}).nome || "";
  const sug = eqEl("div", "cad-sugestoes"); sug.id = "cad-sug-transportadora";
  const mostrar = () => {
    sug.replaceChildren();
    const q = eqNorm(texto.value);
    const exata = lista.find(t => eqNorm(t.nome) === q);
    oculto.value = exata ? exata.id : "";
    if (q.length < 2 || exata) return;
    const achadas = lista.filter(t => eqNorm(t.nome).includes(q)).slice(0, 8);
    if (!achadas.length) { sug.appendChild(eqEl("div", "env-sub", "Nenhuma transportadora com esse nome (cadastre em Transportadoras).")); return; }
    achadas.forEach(t => {
      const b = eqEl("button", "cad-sugestao", t.nome); b.type = "button";
      b.addEventListener("click", () => { texto.value = t.nome; oculto.value = t.id; sug.replaceChildren(); });
      sug.appendChild(b);
    });
  };
  texto.addEventListener("input", mostrar);
  return [texto, sug];
}

const SITUACOES_GRUA = [["ativa", "Ativa"], ["parada", "Parada"], ["vendida", "Vendida"], ["sucata", "Sucata"]];
const nomeEmpresa = id => { const e = (ENV.opcoes?.empresas || []).find(x => String(x.id) === String(id)); return e ? [e.nome, e.cidade].filter(Boolean).join(" · ") : String(id); };

// Trilha única: cada mudança com o que era e o que ficou. Só leitura, só admin
async function carregarAuditoria() {
  envEl("cad-form").hidden = true;
  const lista = envEl("cad-lista"); lista.replaceChildren(eqEl("p", "secao-info", "Carregando…"));
  const j = await romPost("auditoria_listar", { busca: envEl("cad-busca").value });
  lista.replaceChildren();
  if (!j.ok) { lista.appendChild(eqEl("p", "eq-aviso", "Erro: " + j.error)); envEl("cad-total").textContent = ""; return; }
  envEl("cad-total").textContent = j.linhas.length ? `${j.linhas.length} mudança(s), a mais recente primeiro${j.linhas.length === 200 ? " (as 200 últimas; use a busca)" : ""}` : "Nenhuma mudança encontrada.";
  const nomes = Object.fromEntries(j.tabelas.map(x => [x.nome, x.texto.replace(/^[^:]*: /, "").split(/[:.]/)[0]])), mostra = v => v == null || v === "" ? "vazio" : typeof v === "object" ? JSON.stringify(v).slice(0, 160) : String(v).slice(0, 160);
  j.linhas.forEach(l => {
    const card = eqEl("div", "env-card");
    card.appendChild(eqEl("div", "eq-item-titulo", `${l.usuario} ${l.acao} · ${l.chave}`));
    card.appendChild(eqEl("div", "env-sub", `${fmtDataHora(l.em)} · ${nomes[l.tabela] || l.tabela}`));
    const d = l.depois || {}, a = l.antes || {}, ks = l.acao === "mudou" ? Object.keys(d) : [];
    if (ks.length) {
      const ul = eqEl("ul", "aud-dif");
      ks.slice(0, 12).forEach(k => { const li = eqEl("li", "", (CAD_ROTULOS[k] || k) + ": "); if (k in a) li.append(eqEl("s", "", mostra(a[k])), document.createTextNode(" → ")); li.append(eqEl("b", "", mostra(d[k]))); ul.appendChild(li); });
      if (ks.length > 12) ul.appendChild(eqEl("li", "", `e mais ${ks.length - 12} campo(s)`));
      card.appendChild(ul);
    }
    lista.appendChild(card);
  });
}

async function carregarCadastro() {
  const tabela = envEl("cad-tabela").value;
  const especial = tabela === "composicao" || tabela === "quadros";
  if (tabela === "auditoria") { envEl("cad-btn-novo").hidden = true; ["cad-busca", "cad-btn-buscar"].forEach(id => envEl(id).hidden = false); return carregarAuditoria(); }
  ["cad-busca", "cad-btn-buscar"].forEach(id => envEl(id).hidden = especial);
  if (tabela === "composicao") { envEl("cad-btn-novo").hidden = true; return carregarComposicao(); }
  if (tabela === "quadros") { envEl("cad-btn-novo").hidden = true; return carregarQuadrosCad(); }
  if ((tabela === "motoristas" && !ENV.opcoes?.transportadoras) || (tabela === "gruas" && !ENV.opcoes?.modelos_todos)) { const op = await romPost("opcoes"); if (op.ok) ENV.opcoes = op; }
  envEl("cad-form").hidden = true;
  const lista = envEl("cad-lista"); lista.replaceChildren(eqEl("p", "secao-info", "Carregando…"));
  const j = await romPost("cad_listar", { tabela, busca: envEl("cad-busca").value });
  lista.replaceChildren();
  if (!j.ok) { lista.appendChild(eqEl("p", "eq-aviso", "Erro: " + j.error)); envEl("cad-total").textContent = ""; return; }
  // Clientes: a lista completa (sem a busca) dá o cliente de cada obra e as obras de cada cliente
  let todos = j.linhas;
  if ((tabela === "clientes" || tabela === "motoristas") && envEl("cad-busca").value) {
    const k = await romPost("cad_listar", { tabela, busca: "" });
    if (k.ok) todos = k.linhas;
  }
  Object.assign(CAD, { colunas: j.colunas, linhas: j.linhas, podeEditar: j.podeEditar, tabela,
    todosClientes: tabela === "clientes" ? todos : [],
    todosMotoristas: tabela === "motoristas" ? todos : [],
    empresas: tabela === "clientes" ? todos.filter(l => l.tipo !== "obra").sort((a, b) => a.nome.localeCompare(b.nome)) : [] });
  envEl("cad-btn-novo").hidden = !j.podeEditar;
  envEl("cad-total").textContent = `${j.total} registro(s)` + (j.total > j.linhas.length ? ` (mostrando ${j.linhas.length}; use a busca)` : "");
  j.linhas.forEach(l => {
    const card = eqEl("button", "env-card" + (l.pendencias ? " cad-pendente" : ""));
    card.type = "button";
    const chave = j.colunas[0];
    const titulo = tabela === "pecas" ? `${l.codigo_exibicao} · ${l.descricao || ""}`
                 : tabela === "usuario_papeis" ? `${l.usuario} · ${l.papel}`
                 : tabela === "gruas" ? `${l.gt} · ${l.modelo || "modelo não informado"}`
                 : tabela === "motoristas" ? `${l.nome}${l.cpf ? " · CPF " + fmtCpf(l.cpf) : ""}`
                 : tabela === "clientes" ? (l.tipo === "obra"
                     ? `Obra ${l.nome} · de ${(CAD.todosClientes.find(c => String(c.id) === String(l.pai_id)) || {}).nome || "cliente não encontrado"}`
                     : `${l.nome}${l.cnpj ? " · " + fmtCnpj(l.cnpj) : ""}`)
                 : `${l[chave]}${l.nome && chave !== "nome" ? " · " + l.nome : ""}`;
    card.appendChild(eqEl("div", "eq-item-titulo", titulo));
    const resumo = j.colunas.slice(1).filter(k => l[k] != null && l[k] !== "" && !["descricao", "nome", "pendencias", "codigo_exibicao"].includes(k) && !(tabela === "gruas" && k === "modelo"))
      .slice(0, 5).map(k => `${CAD_ROTULOS[k] || k}: ${k === "transportadora_id"
        ? ((ENV.opcoes?.transportadoras || []).find(t => String(t.id) === String(l[k])) || {}).nome || l[k]
        : k === "empresa_id" ? nomeEmpresa(l[k]) : cadValor(k, l[k])}`).join(" · ");
    if (resumo) card.appendChild(eqEl("div", "env-sub", resumo));
    if (l.pendencias) card.appendChild(eqEl("div", "eq-aviso", l.pendencias));
    card.addEventListener("click", () => editarCadastro(l));
    lista.appendChild(card);
  });
}

// padrao: valores iniciais de um registro novo (ex.: obra já ligada ao cliente: { tipo: "obra", pai_id })
function editarCadastro(linha, padrao) {
  const f = envEl("cad-form"); f.replaceChildren(); f.hidden = false;
  const novo = !linha, tabela = CAD.tabela;
  if (novo && padrao) linha = null;
  const ini = k => (linha ? linha[k] : padrao?.[k]);
  f.appendChild(eqEl("h3", "", novo ? (padrao?.tipo === "obra" ? "Nova obra" : "Novo registro") : "Editar"));
  if (tabela === "usuario_papeis") {
    const u = document.createElement("input"); u.id = "cad-f-usuario"; u.value = linha?.usuario || ""; u.placeholder = "usuário (e-mail antes do @)";
    const p = document.createElement("select"); p.id = "cad-f-papel"; PAPEIS.forEach(x => envOpcao(p, x, ROTULO_GRUPO[x] || x)); if (linha) p.value = linha.papel;
    f.append(eqEl("label", "campo-label", "Usuário"), u, eqEl("label", "campo-label", "Grupo"), p);
    const add = eqEl("button", "", "Adicionar grupo"); add.type = "button";
    const del = eqEl("button", "", "Remover grupo"); del.type = "button";
    add.addEventListener("click", () => salvarCadastro({ usuario: u.value, papel: p.value }, false));
    del.addEventListener("click", () => salvarCadastro({ usuario: u.value, papel: p.value }, true));
    const ac = eqEl("div", "env-acoes"); ac.append(add, del); f.appendChild(ac);
    f.scrollIntoView({ behavior: "smooth" });
    return;
  }
  const campos = {};
  const chave = CAD.colunas[0];
  CAD.colunas.forEach(k => {
    if (k === "id" && novo) return;
    let inp;
    if (CAD_BOOL.has(k)) { inp = document.createElement("select"); envOpcao(inp, "false", "Não"); envOpcao(inp, "true", "Sim"); inp.value = String(novo && k === "ativo" ? true : !!linha?.[k]); }   // registro novo nasce ativo
    else if (k === "torre_subclasse") { inp = document.createElement("select"); envOpcao(inp, "", "—");
      [["base", "Torre base"], ["telescopagem", "Torre telescopável (asa)"], ["torre", "Torre"], ["adaptador", "Adaptador de torre"],
       ["gaiola", "Gaiola de telescopagem"]].forEach(([v, n]) => envOpcao(inp, v, n));
      inp.value = linha?.[k] || ""; }
    else if (tabela === "gruas" && ["modelo", "situacao", "empresa_id"].includes(k)) {
      inp = document.createElement("select"); envOpcao(inp, "", "Não informado");
      const ops = k === "modelo" ? (ENV.opcoes?.modelos_todos || []).map(m => [m, m]) : k === "situacao" ? SITUACOES_GRUA : (ENV.opcoes?.empresas || []).map(e => [e.id, nomeEmpresa(e.id)]);
      if (linha?.[k] && !ops.some(o => String(o[0]) === String(linha[k]))) ops.push([linha[k], String(linha[k])]);
      ops.forEach(o => envOpcao(inp, ...o)); inp.value = linha?.[k] ?? "";
    }
    else if (k === "cno") { inp = document.createElement("select"); [["", "Não perguntado"], ["sim", "Sim"], ["nao", "Não"], ["nao_sei", "Não sei"]].forEach(([v, n]) => envOpcao(inp, v, n)); inp.value = linha?.cno || ""; }
    else if (k === "veiculo_exigido") { inp = document.createElement("select"); envOpcao(inp, "", "Nenhum"); (ENV.opcoes?.frota || []).forEach(v => envOpcao(inp, v.nome)); inp.value = linha?.[k] || ""; }
    else if (k === "pendencias" || k === "obs") { inp = document.createElement("textarea"); inp.rows = 3; inp.value = linha?.[k] ?? ""; }
    else if (CAD_LISTA.has(k)) { inp = document.createElement("input"); inp.placeholder = "ex.: 256HC; 185HC"; inp.value = cadValor(k, linha?.[k]) ?? ""; }
    else if (k === "tipo" && tabela === "clientes") { inp = document.createElement("select"); envOpcao(inp, "empresa", "Cliente (escritório/empresa)"); envOpcao(inp, "obra", "Obra de um cliente"); inp.value = ini("tipo") || "empresa"; }
    else if (k === "pai_id") {
      inp = document.createElement("select"); envOpcao(inp, "", "—");
      CAD.empresas.filter(e => !linha || e.id !== linha.id).forEach(e => envOpcao(inp, e.id, `${e.nome}${e.cnpj ? " · " + fmtCnpj(e.cnpj) : ""}`));
      inp.value = ini("pai_id") ? String(ini("pai_id")) : "";
    }
    else if (k === "cnpj") { inp = document.createElement("input"); inp.inputMode = "numeric"; inp.value = linha?.cnpj ? fmtCnpj(linha.cnpj) : ""; }
    else if (k === "transportadora_id") { inp = document.createElement("input"); inp.type = "hidden"; inp.value = ini(k) ?? ""; }
    else if (k === "cpf") { inp = document.createElement("input"); inp.inputMode = "numeric"; inp.value = linha?.cpf ? fmtCpf(linha.cpf) : ""; }
    else if (["celular", "celular2", "contato_telefone"].includes(k)) { inp = document.createElement("input"); inp.inputMode = "tel"; inp.value = fmtFone(linha?.[k]); }
    else if (k === "email_nf") { inp = document.createElement("input"); inp.type = "email"; inp.value = linha?.[k] ?? ""; }
    else { inp = document.createElement("input"); inp.value = ini(k) ?? ""; }
    inp.id = "cad-f-" + k;
    inp.disabled = !CAD.podeEditar || k === "id" || (k === chave && !novo);
    campos[k] = inp;
    f.append(eqEl("label", "campo-label", CAD_ROTULOS[k] || k), inp);
    if (k === "transportadora_id") inp.before(...campoBuscaTransportadora(inp, !CAD.podeEditar));
    if (["celular", "celular2", "contato_telefone"].includes(k)) inp.addEventListener("input", () => { inp.value = fmtFone(inp.value); });
    if (k === "cpf" && tabela === "motoristas") inp.after(campoBuscaCpf(inp, linha));
    if (k === "sno") inp.after(eqEl("p", "secao-info", "Encaixe pelo CAD-Planer: a peça de cima precisa ter, em \"embaixo pode ficar\", "
      + "uma família do \"em cima pode ir\" da peça de baixo. Encaixar não quer dizer configuração aprovada."));
    if (k === "cnpj" && (tabela === "clientes" || tabela === "transportadoras") && CAD.podeEditar) {
      const b = eqEl("button", "", "Buscar CNPJ"); b.type = "button"; b.id = "cad-btn-cnpj";
      b.addEventListener("click", () => buscarCnpj(campos));
      f.appendChild(b);
    }
  });
  if (tabela === "transportadoras") {
    campos.cnpj.addEventListener("input", () => validarCnpjCampo(campos.cnpj, true));
    validarCnpjCampo(campos.cnpj, true);
  }
  const filhas = tabela === "clientes" && linha ? CAD.todosClientes.filter(c => c.tipo === "obra" && String(c.pai_id) === String(linha.id)) : [];
  if (tabela === "clientes") {
    // Obra: mostra o cliente (pai); o CNPJ é opcional (obra SPE tem o próprio). Cliente: CNPJ obrigatório.
    const aviso = eqEl("p", "env-aviso"); aviso.id = "cad-tipo-aviso";
    campos.tipo.after(aviso);
    const ajusta = () => {
      const obra = campos.tipo.value === "obra";
      ["pai_id", "cno", "cno_numero"].forEach(k => { if (campos[k]) campos[k].hidden = campos[k].previousSibling.hidden = !obra; });
      campos.cnpj.previousSibling.textContent = obra ? "CNPJ (opcional: obra SPE com CNPJ próprio)" : "CNPJ";
      aviso.textContent = obra && filhas.length
        ? `Este cliente tem ${filhas.length} obra(s). Se virar obra, elas continuam ligadas a ele: troque o cliente delas antes.` : "";
      validarCnpjCampo(campos.cnpj, !obra);
    };
    campos.tipo.addEventListener("change", ajusta);
    campos.cnpj.addEventListener("input", () => validarCnpjCampo(campos.cnpj, campos.tipo.value !== "obra"));
    // Obra nova cadastrada pelo Comercial: pedido de dimensionamento à Engenharia (já marcado)
    if (novo && (ACESSO.papeis.includes("comercial") || ACESSO.papeis.includes("admin"))) {
      const caixa = eqEl("div", "cad-pedido"); caixa.id = "cad-pedido";
      const lb = eqEl("label", "cad-check");
      const ck = document.createElement("input"); ck.type = "checkbox"; ck.id = "cad-pedir"; ck.checked = true;
      lb.append(ck, document.createTextNode(" Pedir dimensionamento à Engenharia"));
      const obs = document.createElement("textarea"); obs.id = "cad-pedido-obs"; obs.rows = 2;
      obs.placeholder = "Observação para a Engenharia (altura, prazo, restrições da obra…)";
      ck.addEventListener("change", () => { obs.hidden = !ck.checked; });   // desmarcado = proposta em Dados iniciais
      caixa.append(lb, obs);
      f.appendChild(caixa);
      const mostra = () => { caixa.hidden = campos.tipo.value !== "obra"; };
      campos.tipo.addEventListener("change", mostra); mostra();
    }
    ajusta();
  }
  if (CAD.podeEditar) {
    const b = eqEl("button", "", "Salvar"); b.type = "button"; b.id = "cad-btn-salvar";
    b.addEventListener("click", () => {
      const d = {};
      Object.entries(campos).forEach(([k, el]) => { if (k !== "id") d[k] = el.value; });
      if (!novo) d[chave] = linha[chave];
      if (tabela === "clientes") {
        if (d.tipo === "empresa") { d.pai_id = ""; if ("cno" in d) d.cno = d.cno_numero = ""; }   // virou cliente: sai da construtora e perde o CNO
        else if (!d.pai_id) { cadStatus("Escolha o cliente ao qual a obra pertence."); return; }
        const n = String(d.cnpj || "").replace(/\D/g, "");
        if (d.tipo === "empresa" && n.length !== 14) { cadStatus("CNPJ do cliente precisa ter 14 dígitos."); return; }
        if (n && n.length !== 14) { cadStatus("CNPJ da obra incompleto (deixe vazio se ela não tiver)."); return; }
      }
      if (tabela === "transportadoras" && String(d.cnpj || "").replace(/\D/g, "").length !== 14) {
        cadStatus("CNPJ da transportadora precisa ter 14 dígitos."); return;
      }
      if (tabela === "transportadoras" && d.email_nf && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email_nf.trim())) {
        cadStatus("E-mail da nota fiscal inválido."); return;
      }
      if (tabela === "motoristas") {
        const cpf = String(d.cpf || "").replace(/\D/g, "");
        if (cpf.length !== 11) { cadStatus("CPF do motorista precisa ter 11 dígitos."); return; }
        const outro = CAD.todosMotoristas.find(m => m.cpf === cpf && (novo || String(m.id) !== String(linha.id)));
        if (outro) { cadStatus(`CPF já cadastrado para ${outro.nome}: não dá para cadastrar de novo.`); return; }
        if (!String(d.nome || "").trim()) { cadStatus("Informe o nome do motorista."); return; }
      }
      const proposta = tabela === "clientes" && novo && d.tipo === "obra" && !!envEl("cad-pedir"), pedir = !!envEl("cad-pedir")?.checked;
      const obsPedido = envEl("cad-pedido-obs")?.value || "";
      salvarCadastro(d, false).then(async j => {
        if (!proposta || !j?.ok || !j.linha) return;
        const r = await projPost("pedido_criar", { obra_id: j.linha.id, obs: pedir ? obsPedido : "", pedir });
        cadStatus(r.ok && !pedir ? "Salvo. A proposta desta obra está em Dados iniciais (tela Projetos)." : r.ok ? `Salvo. Pedido de dimensionamento enviado à Engenharia (projeto ${r.projeto.id}).`
                       : "Obra salva, mas a proposta não foi criada: " + r.error + " (crie pela tela Projetos).");
      });
    });
    const ac = eqEl("div", "env-acoes"); ac.appendChild(b); f.appendChild(ac);
    if (!novo) {
      const x = eqEl("button", "env-perigo", "Excluir"); x.type = "button"; x.id = "cad-btn-excluir";
      x.addEventListener("click", () => excluirCadastro(linha[chave]));
      ac.appendChild(x);
    }
  }
  // Cliente salvo: as obras dele e o botão para cadastrar uma nova já ligada a ele
  if (tabela === "clientes" && linha && linha.tipo !== "obra") {
    const sec = eqEl("div", "cad-obras"); sec.id = "cad-obras";
    sec.appendChild(eqEl("h4", "", `Obras de ${linha.nome} (${filhas.length})`));
    if (!filhas.length) sec.appendChild(eqEl("p", "secao-info", "Nenhuma obra cadastrada para este cliente."));
    filhas.sort((a, b) => a.nome.localeCompare(b.nome)).forEach(o => {
      const c = eqEl("button", "env-card"); c.type = "button";
      c.appendChild(eqEl("div", "eq-item-titulo", o.nome + (o.ativo === false ? " (inativa)" : "")));
      const sub = [o.cnpj ? "CNPJ " + fmtCnpj(o.cnpj) : "", o.endereco_envio, [o.cidade, o.uf].filter(Boolean).join("/")].filter(Boolean).join(" · ");
      if (sub) c.appendChild(eqEl("div", "env-sub", sub));
      c.addEventListener("click", () => editarCadastro(o));
      sec.appendChild(c);
    });
    if (CAD.podeEditar) {
      const nb = eqEl("button", "", "+ Cadastrar obra"); nb.type = "button"; nb.id = "cad-btn-nova-obra";
      nb.addEventListener("click", () => editarCadastro(null, { tipo: "obra", pai_id: linha.id, cidade: linha.cidade, uf: linha.uf }));
      sec.appendChild(nb);
    }
    f.appendChild(sec);
  }
  f.scrollIntoView({ behavior: "smooth" });
}

const fmtCpf = c => {
  const n = String(c || "").replace(/\D/g, "").slice(0, 11);
  return n.replace(/^(\d{3})(\d)/, "$1.$2").replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3").replace(/\.(\d{3})(\d{1,2})$/, ".$1-$2");
};
const fmtFone = t => {
  const n = String(t || "").replace(/\D/g, "").slice(0, 11);
  if (n.length <= 2) return n ? `(${n}` : "";
  if (n.length <= 6) return `(${n.slice(0, 2)}) ${n.slice(2)}`;
  if (n.length <= 10) return `(${n.slice(0, 2)}) ${n.slice(2, 6)}-${n.slice(6)}`;
  return `(${n.slice(0, 2)}) ${n.slice(2, 7)}-${n.slice(7)}`;
};

// CPF do motorista primeiro: máscara, vermelho até 11 dígitos e, a partir de 3 dígitos, os CPFs cadastrados
// que começam igual (tocar abre o cadastro). CPF completo já cadastrado em outro motorista: abre esse cadastro.
function campoBuscaCpf(inp, linha) {
  const sug = eqEl("div", "cad-sugestoes"); sug.id = "cad-sug-cpf";
  const outros = () => CAD.todosMotoristas.filter(m => m.cpf && (!linha || String(m.id) !== String(linha.id)));
  const atualizar = () => {
    const n = inp.value.replace(/\D/g, "").slice(0, 11);
    inp.value = fmtCpf(n);
    inp.classList.toggle("campo-invalido", n.length !== 11);
    sug.replaceChildren();
    if (n.length < 3) return;
    const iguais = outros().filter(m => m.cpf.startsWith(n)).slice(0, 6);
    const exato = iguais.find(m => m.cpf === n);
    if (exato) sug.appendChild(eqEl("div", "eq-aviso", `CPF já cadastrado para ${exato.nome}.`));
    iguais.forEach(m => {
      const b = eqEl("button", "cad-sugestao", `${fmtCpf(m.cpf)} · ${m.nome}`); b.type = "button";
      b.addEventListener("click", () => editarCadastro(m));
      sug.appendChild(b);
    });
  };
  inp.addEventListener("input", atualizar);
  setTimeout(atualizar, 0);
  return sug;
}

// CNPJ incompleto fica vermelho (obrigatório só para o cliente; obra pode ficar vazia)
function validarCnpjCampo(el, obrigatorio) {
  const n = el.value.replace(/\D/g, "").length;
  el.classList.toggle("campo-invalido", n ? n !== 14 : obrigatorio);
}

const fmtCnpj = c => String(c || "").replace(/\D/g, "").replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5");

// Dados públicos da Receita pela BrasilAPI (sem chave). Preenche só o que vier.
async function buscarCnpj(campos) {
  const cnpj = campos.cnpj.value.replace(/\D/g, "");
  if (cnpj.length !== 14) { cadStatus("CNPJ precisa ter 14 dígitos."); return; }
  campos.cnpj.value = fmtCnpj(cnpj);   // já mostra 00.000.000/0000-00 antes de consultar
  validarCnpjCampo(campos.cnpj, false);
  cadStatus("Consultando o CNPJ na Receita (BrasilAPI)…");
  try {
    const { resp, raw } = await netFetch(`https://brasilapi.com.br/api/cnpj/v1/${cnpj}`, undefined, 20000);
    const j = JSON.parse(raw);
    if (!resp.ok) throw new Error(j.message || `HTTP ${resp.status}`);
    const end = [[j.descricao_tipo_de_logradouro, j.logradouro].filter(Boolean).join(" "), j.numero, j.complemento, j.bairro]
      .filter(x => x && String(x).trim()).join(", ");
    const set = (k, v) => { if (campos[k] && v) campos[k].value = v; };
    set("cnpj", fmtCnpj(cnpj));
    set("razao_social", j.razao_social);
    set("nome_fantasia", j.nome_fantasia);
    if (campos.nome && !campos.nome.value) set("nome", j.nome_fantasia || j.razao_social);
    set("endereco_envio", end);
    set("cidade", j.municipio); set("uf", j.uf); set("cep", j.cep);
    cadStatus(`CNPJ encontrado: ${j.razao_social || ""}${j.descricao_situacao_cadastral ? " · situação " + j.descricao_situacao_cadastral : ""}. Confira e salve.`);
  } catch (e) {
    cadStatus("CNPJ não encontrado: " + (e.message || e));
  }
}

async function excluirCadastro(chave) {
  if (!confirm("Excluir este registro? Se ele já foi usado em algum envio, ele só fica desativado.")) return;
  cadStatus("Excluindo…");
  const j = await romPost("cad_excluir", { tabela: CAD.tabela, chave });
  cadStatus(j.ok ? `Registro ${j.acao}.` : "Não excluído: " + j.error);
  if (j.ok) { carregarCadastro(); ENV.opcoes = null; }
}

async function salvarCadastro(dados, excluir) {
  cadStatus("Salvando…");
  const j = await romPost("cad_salvar", { tabela: CAD.tabela, dados, excluir });
  cadStatus(j.ok ? "Salvo." : "Não salvo: " + j.error);
  if (j.ok) { carregarCadastro(); ENV.opcoes = null; }   // listas do envio recarregam na próxima vez
  return j;
}

window.addEventListener("DOMContentLoaded", () => {
  envEl("env-btn-novo")?.addEventListener("click", novoEnvio);
  document.querySelectorAll(".env-voltar").forEach(b => b.addEventListener("click", () => {
    if (b.dataset.voltar === "detalhe" && ENV.envioId) abrirEnvioDetalhe(ENV.envioId);
    else { envView("lista"); carregarEnvios(); }
  }));
  envEl("env-gt")?.addEventListener("change", () => {
    const g = (ENV.opcoes?.gts || []).find(x => x.gt === envEl("env-gt").value);
    const m = g && ENV.opcoes.modelos.find(x => eqNorm(x.nome) === eqNorm(g.modelo));
    if (m) { envEl("env-modelo").value = m.nome; envModeloMudou(); }
  });
  envEl("env-modelo")?.addEventListener("change", envModeloMudou);
  envEl("env-tipo")?.addEventListener("change", envTipoMudou);
  envEl("el-btn-atualizar")?.addEventListener("click", () => EL.aba === "gt" ? carregarSaldoGt()
    : EL.local && !envEl("el-local").hidden ? abrirEstoqueLocal(EL.local) : carregarEstoqueLocais());
  envEl("el-voltar")?.addEventListener("click", carregarEstoqueLocais);
  envEl("el-busca")?.addEventListener("input", renderEstoqueLocal);
  envEl("el-aba-local")?.addEventListener("click", () => elAba("local"));
  envEl("el-aba-gt")?.addEventListener("click", () => elAba("gt"));
  envEl("el-gt")?.addEventListener("change", carregarSaldoGt);
  envEl("el-gt-busca")?.addEventListener("input", renderSaldoGt);
  envEl("env-origem")?.addEventListener("change", () => { ENV.previa = null; envEl("env-previa").hidden = true; });
  envEl("env-base")?.addEventListener("change", envBaseMudou);
  envEl("env-telesc")?.addEventListener("change", envBaseMudou);
  envEl("env-cliente")?.addEventListener("change", () => envPreencherObras());
  envEl("env-obra")?.addEventListener("change", envObraMudou);
  envEl("env-btn-add-obra")?.addEventListener("click", () => { envEl("env-nova-obra").hidden = !envEl("env-nova-obra").hidden; });
  envEl("env-btn-salvar-obra")?.addEventListener("click", envAdicionarObra);
  envEl("env-btn-previa")?.addEventListener("click", () => gerarPrevia(false));
  envEl("env-btn-redistribuir")?.addEventListener("click", () => gerarPrevia(true));
  envEl("env-btn-salvar")?.addEventListener("click", salvarEnvio);
  envEl("env-btn-novo-veiculo")?.addEventListener("click", novoVeiculoEnvio);
  envEl("env-btn-previa-veiculo")?.addEventListener("click", addVeiculoPrevia);
  try { envEl("env-detalhada").checked = localStorage.getItem("ce_env_detalhada") === "1"; } catch {}
  envEl("env-detalhada")?.addEventListener("change", e => {
    try { localStorage.setItem("ce_env_detalhada", e.target.checked ? "1" : "0"); } catch {}
    if (ENV.envioId) abrirEnvioDetalhe(ENV.envioId);
  });
  envEl("env-btn-excluir-envio")?.addEventListener("click", () => { envEl("env-excluir").hidden = !envEl("env-excluir").hidden; });
  envEl("env-btn-excluir-planejados")?.addEventListener("click", () => excluirEnvio("planejados"));
  envEl("env-btn-excluir-geral")?.addEventListener("click", () => excluirEnvio("geral"));
  envEl("env-btn-ler")?.addEventListener("click", () => { ENV.leitorAtivo = true; envEl("env-leitura").hidden = true; iniciarLeitor("env-qr"); });
  envEl("env-btn-parar")?.addEventListener("click", () => { ENV.leitorAtivo = false; pararLeitor(); });
  envEl("env-btn-registrar")?.addEventListener("click", () => {
    const c9 = envEl("env-c9").value.trim(), id = envEl("env-id").value.trim();
    const qtd = Math.floor(Number(envEl("env-qtd").value) || 1);
    if (!c9) { envStatus("Digite o código 9 (e o ID, se a peça tiver)."); return; }
    lerPecaEnvio(c9, id, { manual: true, qtd: id && id !== "0" ? 1 : qtd });
    envEl("env-c9").value = ""; envEl("env-id").value = ""; envEl("env-qtd").value = "1";
  });
  envEl("env-id")?.addEventListener("input", () => { const comId = !!envEl("env-id").value.trim().replace(/^0+$/, "");
    envEl("env-qtd").disabled = comId; if (comId) envEl("env-qtd").value = "1"; });
  envEl("env-btn-dados")?.addEventListener("click", salvarDadosRomaneio);
  envEl("env-btn-confirmar")?.addEventListener("click", confirmarRomaneio);
  envEl("env-just")?.addEventListener("input", () => renderHintConfirmar());
  envEl("env-foto")?.addEventListener("change", e => enviarFotoRomaneio(e.target.files && e.target.files[0]));
  envEl("env-cpf")?.addEventListener("input", () => {
    const n = envEl("env-cpf").value.replace(/\D/g, "");
    envEl("env-cpf").value = fmtCpf(n);
    envEl("env-cpf").classList.toggle("campo-invalido", n.length > 0 && n.length !== 11);
    const m = n.length === 11 && (ENV.opcoes?.motoristas || []).find(x => x.cpf === n);
    if (!m) return;
    envEl("env-motorista").value = m.nome;
    [["env-placa-cavalo", "placa_cavalo"], ["env-placa-c1", "placa_carreta1"], ["env-placa-c2", "placa_carreta2"]]
      .forEach(([id, k]) => { if (m[k] && !envEl(id).value) envEl(id).value = m[k]; });
  });
  envEl("env-motorista")?.addEventListener("change", () => {
    const m = (ENV.opcoes?.motoristas || []).find(x => eqNorm(x.nome) === eqNorm(envEl("env-motorista").value));
    if (!m) return;
    // Últimas placas usadas por este motorista (pode trocar: a ligação do dia fica no romaneio)
    [["env-cpf", "cpf"], ["env-placa-cavalo", "placa_cavalo"], ["env-placa-c1", "placa_carreta1"], ["env-placa-c2", "placa_carreta2"]]
      .forEach(([id, k]) => { if (m[k] && !envEl(id).value) envEl(id).value = m[k]; });
  });
  envEl("cad-tabela")?.addEventListener("change", carregarCadastro);
  envEl("cad-voltar-envio")?.addEventListener("click", () => {
    ENV.manterTela = true;
    showScreen("envio");
    envView("novo");
    envStatus("De volta ao novo envio: toque em \"Gerar romaneios\" para usar o cadastro corrigido.");
  });
  envEl("cad-btn-buscar")?.addEventListener("click", carregarCadastro);
  envEl("cad-busca")?.addEventListener("keydown", e => { if (e.key === "Enter") carregarCadastro(); });
  envEl("cad-btn-novo")?.addEventListener("click", () => editarCadastro(null));
  envEl("db-modelo")?.addEventListener("change", onModeloDb);
  envEl("db-gt")?.addEventListener("change", calcularDashboardUI);
  envEl("db-aba-maquina")?.addEventListener("click", () => dbAba("maquina"));
  envEl("db-aba-torres")?.addEventListener("click", () => dbAba("torres"));
  envEl("db-aba-base")?.addEventListener("click", () => dbAba("base"));
  envEl("db-aba-acess")?.addEventListener("click", () => dbAba("acess"));
  envEl("db-aq-inv")?.addEventListener("change", renderQuadrosDashboard);
  envEl("db-tipos-busca")?.addEventListener("input", renderTabelaTipos);
  envEl("db-btn-detalhes")?.addEventListener("click", () => {
    const d = envEl("db-detalhes"); d.hidden = !d.hidden;
    envEl("db-btn-detalhes").textContent = d.hidden ? "+ detalhes" : "− detalhes";
  });
});

/* =========================
   DASHBOARD (Supabase, função "romaneio": dashboard_opcoes / dashboard_maquina)
   Por máquina: % inventariado da máquina completa (lança máxima) de um GT ou de todos os GTs do modelo.
   O cálculo é o da tela Equipamento, feito na função (supabase/functions/_shared/dashboard.mjs).
========================= */

const DB = { opcoes: null, invSel: new Set(), invIniciado: false, seq: 0, ultimo: null, aba: "maquina", tipos: null, seqTipos: 0 };

function dbStatus(m) { envEl("db-status").textContent = m || ""; }

async function abrirDashboard() {
  if (DB.aba !== "maquina") { carregarTiposUI(); return; }
  dbStatus("Conectando ao Supabase…");
  const sel = envEl("db-modelo");
  const j = await romPost("dashboard_opcoes");
  if (!j.ok) { dbStatus("Sem acesso ao Supabase: " + (j.error || "acesso negado")); return; }
  DB.opcoes = j;
  const atual = sel.value;
  sel.replaceChildren(); envOpcao(sel, "", "Escolha o modelo");
  j.modelos.forEach(m => envOpcao(sel, m.aba, m.aba + (m.lanca_max ? ` · lança ${m.lanca_max}` : " · sem lança máxima")));
  sel.disabled = false;
  if (atual && j.modelos.some(m => m.aba === atual)) sel.value = atual;
  // Inventários: todos marcados na primeira vez; depois mantém a escolha (some só o que deixou de existir)
  const numinvs = ordenarNumInv(j.numinvs.map(n => n.num_inv)).map(n => ({ numInv: n, registros: j.numinvs.find(x => x.num_inv === n).registros }));
  if (!DB.invIniciado) { numinvs.forEach(n => DB.invSel.add(n.numInv)); DB.invIniciado = true; }
  else podarSelecaoInv(DB.invSel, numinvs);
  renderOpcoesInv("db-inv-opcoes", "db-inv-resumo", numinvs, DB.invSel, calcularDashboardUI);
  if (!numinvs.length) envEl("db-inv-resumo").textContent = "Nenhum inventário no Supabase (carga da Movimentacoes pendente)";
  dbStatus("");
  if (sel.value) onModeloDb(); else envEl("db-resultado").hidden = true;
}

function onModeloDb() {
  const modelo = envEl("db-modelo").value, gtSel = envEl("db-gt");
  gtSel.replaceChildren(); envOpcao(gtSel, "", "Todos os GTs do modelo");
  (DB.opcoes?.gts || []).filter(g => eqNorm(g.modelo) === eqNorm(modelo)).forEach(g => envOpcao(gtSel, g.gt));
  gtSel.disabled = !modelo;
  calcularDashboardUI();
}

async function calcularDashboardUI() {
  const modelo = envEl("db-modelo").value;
  const res = envEl("db-resultado");
  if (!modelo) { res.hidden = true; dbStatus(""); return; }
  const seq = ++DB.seq;
  dbStatus("Calculando…");
  const j = await romPost("dashboard_maquina", { modelo, gt: envEl("db-gt").value, numinvs: [...DB.invSel] });
  if (seq !== DB.seq) return;   // o usuário trocou a seleção enquanto calculava
  if (!j.ok) { res.hidden = true; dbStatus("Erro: " + j.error); return; }
  DB.ultimo = j;
  dbStatus("");
  res.hidden = false;
  renderMeiaPizza(envEl("db-gauge"), j.pct);
  const gts = j.gts.length === 1 ? j.gts[0] : `${j.gts.length} GTs (${j.gts.join(", ")})`;
  envEl("db-legenda").textContent = `${fmtNum(j.ok, 0)} de ${fmtNum(j.total, 0)} peças inventariadas · ${gts} · lança ${j.lanca_max || "—"}` +
    (DB.invSel.size ? "" : " · nenhum inventário marcado");
  const av = envEl("db-avisos"); av.replaceChildren();
  j.avisos.forEach(a => av.appendChild(eqEl("p", "eq-aviso", a)));
  renderDetalhesDb(j);
}

// ---------- Abas Torres / Base da grua (função "romaneio": dashboard_tipos) ----------
// Peças pelo grupo da RELAÇÃO; subclasse/tipo da torre no cadastro da peça; quantidades pelo saldo do livro.
const DB_STATUS = [["disponivel", "Disponível"], ["em_obra", "Em obra"], ["reservado", "Reservado"], ["sinistro", "Sinistro"]];

function dbAba(aba) {
  DB.aba = aba;
  ["maquina", "torres", "base", "acess"].forEach(a => {
    const b = envEl("db-aba-" + a);
    b.classList.toggle("ativa", a === aba);
    b.setAttribute("aria-selected", String(a === aba));
  });
  envEl("db-painel-maquina").hidden = aba !== "maquina";
  envEl("db-painel-tipos").hidden = aba !== "torres" && aba !== "base";
  envEl("db-painel-acess").hidden = aba !== "acess";
  if (aba === "maquina") { if (!DB.opcoes) abrirDashboard(); return; }
  if (aba === "acess") { abrirQuadrosDashboard(); return; }
  carregarTiposUI();
}

async function carregarTiposUI() {
  const painel = DB.aba, seq = ++DB.seqTipos;
  envEl("db-tipos-info").textContent = painel === "torres"
    ? "Torres pelo grupo TORRE da RELAÇÃO; subclasse e tipo vêm do cadastro da peça (Cadastros → Peças)."
    : "Carro inferior / base cruciforme, adaptador de torre e chumbador pelos grupos da RELAÇÃO.";
  envEl("db-tipos-status").textContent = "Carregando…";
  envEl("db-tipos-graficos").replaceChildren(); envEl("db-tipos-avisos").replaceChildren();
  envEl("db-tipos-tabela").tBodies[0].replaceChildren();
  const j = await romPost("dashboard_tipos", { painel });
  if (seq !== DB.seqTipos) return;
  if (!j.ok) { envEl("db-tipos-status").textContent = "Erro: " + (j.error || "acesso negado"); return; }
  DB.tipos = j;
  envEl("db-tipos-status").textContent = "";
  const av = envEl("db-tipos-avisos");
  if (j.livroVazio) av.appendChild(eqEl("p", "eq-aviso", "Sem saldo: o livro de movimentos ainda não tem lançamentos. As quantidades aparecem conforme as peças forem movimentadas."));
  if (j.semTipo && j.semTipo.length) av.appendChild(eqEl("p", "eq-aviso", `${j.semTipo.length} torre(s) sem subclasse/tipo no cadastro: ${j.semTipo.join(", ")}`));
  renderGraficosTipos(j);
  renderTabelaTipos();
}

// Barras horizontais empilhadas (uma por tipo/comprimento), largura proporcional à maior barra do gráfico
function renderGraficosTipos(j) {
  const box = envEl("db-tipos-graficos"); box.replaceChildren();
  j.graficos.forEach(g => {
    const sec = eqEl("div", "db-grafico");
    sec.appendChild(eqEl("h3", "db-grafico-titulo", g.nome));
    if (!g.barras.length) { sec.appendChild(eqEl("p", "secao-info", "Nenhuma peça com saldo.")); box.appendChild(sec); return; }
    const max = Math.max(...g.barras.map(b => b.total), 1);
    g.barras.forEach(b => {
      const linha = eqEl("div", "db-barra-tipo");
      linha.appendChild(eqEl("span", "db-barra-rotulo", b.rotulo));
      const trilho = eqEl("div", "db-barra-trilho");
      trilho.setAttribute("role", "img");
      trilho.setAttribute("aria-label", `${b.rotulo}: ` + DB_STATUS.map(([k, n]) => `${n} ${b[k]}`).join(", "));
      DB_STATUS.forEach(([k, n]) => {
        if (!b[k]) return;
        const seg = eqEl("span", "db-seg db-cor-" + k, String(b[k]));
        seg.style.width = `${(b[k] / max) * 100}%`;
        seg.title = `${n}: ${b[k]}`;
        trilho.appendChild(seg);
      });
      linha.appendChild(trilho);
      linha.appendChild(eqEl("span", "db-barra-total", String(b.total)));
      sec.appendChild(linha);
    });
    box.appendChild(sec);
  });
}

function renderTabelaTipos() {
  const tb = envEl("db-tipos-tabela").tBodies[0]; tb.replaceChildren();
  if (!DB.tipos) return;
  const q = eqNorm(envEl("db-tipos-busca").value);
  const linhas = DB.tipos.linhas.filter(l => !q || eqNorm(`${l.descricao} ${l.codigoExib} ${l.tipo}`).includes(q));
  linhas.forEach(l => {
    const tr = document.createElement("tr");
    const td = eqEl("td");
    td.appendChild(eqEl("div", "", l.descricao || l.codigoExib));
    td.appendChild(eqEl("div", "env-sub", [l.codigoExib, l.tipo, l.comprimento].filter(Boolean).join(" · ")));
    tr.appendChild(td);
    DB_STATUS.forEach(([k]) => tr.appendChild(eqEl("td", "db-num", String(l[k] || 0))));
    tb.appendChild(tr);
  });
  if (!linhas.length) { const tr = document.createElement("tr"); const td = eqEl("td", "secao-info", "Nenhuma peça."); td.colSpan = 5; tr.appendChild(td); tb.appendChild(tr); }
}

// Meia pizza de 0 a 100% (SVG próprio): arco de fundo + arco preenchido, número no centro
function renderMeiaPizza(box, pct) {
  const p = Math.max(0, Math.min(100, Number(pct) || 0));
  const R = 80, cx = 100, cy = 100, ang = Math.PI * (1 - p / 100);
  const x = cx + R * Math.cos(ang), y = cy - R * Math.sin(ang);
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 200 118");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", `${fmtNum(p)}% inventariado`);
  const arco = (d, cls) => { const e = document.createElementNS(ns, "path"); e.setAttribute("d", d); e.setAttribute("class", cls); svg.appendChild(e); };
  arco(`M ${cx - R} ${cy} A ${R} ${R} 0 0 1 ${cx + R} ${cy}`, "db-arco-fundo");
  if (p > 0) arco(`M ${cx - R} ${cy} A ${R} ${R} 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)}`, "db-arco " + (p >= 80 ? "db-bom" : p >= 40 ? "db-medio" : "db-baixo"));
  const t = (txt, yy, cls) => { const e = document.createElementNS(ns, "text"); e.setAttribute("x", cx); e.setAttribute("y", yy);
    e.setAttribute("class", cls); e.setAttribute("text-anchor", "middle"); e.textContent = txt; svg.appendChild(e); };
  t(`${fmtNum(p)}%`, 92, "db-pct");
  t("0%", 114, "db-escala"); svg.lastChild.setAttribute("x", cx - R);
  t("100%", 114, "db-escala"); svg.lastChild.setAttribute("x", cx + R);
  box.replaceChildren(svg);
}

function renderDetalhesDb(j) {
  const box = envEl("db-detalhes"); box.replaceChildren();
  j.subdivisoes.forEach(s => {
    const d = eqEl("details", "db-sub");
    const sum = eqEl("summary");
    sum.appendChild(eqEl("span", "db-sub-nome", s.nome));
    sum.appendChild(eqEl("span", "db-sub-num", s.total ? `${fmtNum(s.pct)}% · ${s.ok}/${s.total}` : "sem peças"));
    const barra = eqEl("div", "db-barra"), cheio = eqEl("div", "db-barra-cheia");
    cheio.style.width = `${Math.max(0, Math.min(100, s.pct))}%`;
    barra.appendChild(cheio); sum.appendChild(barra);
    if (s.extras && s.extras.length) sum.appendChild(eqEl("span", "db-sub-extras", "Inclui: " + s.extras.join(" · ")));
    d.appendChild(sum);
    const itens = s.itens || [];
    if (!itens.length) d.appendChild(eqEl("p", "secao-info", "Nenhuma peça desta subdivisão na composição."));
    // Grupos da RELAÇÃO dentro do bloco; em cada um, as peças como na tela Equipamento (verde = inventariada, vermelho = falta)
    (s.grupos || []).forEach(g => {
      const dg = eqEl("details", "db-grupo");
      const sg = eqEl("summary");
      sg.appendChild(eqEl("span", "db-grupo-nome", g.grupo));
      sg.appendChild(eqEl("span", "db-sub-num", `${fmtNum(g.pct)}% · ${g.ok}/${g.total}`));
      const bg = eqEl("div", "db-barra"), cg = eqEl("div", "db-barra-cheia");
      cg.style.width = `${Math.max(0, Math.min(100, g.pct))}%`;
      bg.appendChild(cg); sg.appendChild(bg);
      dg.appendChild(sg);
      dg.appendChild(listaPecasDb(itens.filter(f => f.grupo === g.grupo), j.gts.length > 1));
      d.appendChild(dg);
    });
    box.appendChild(d);
  });
  if (j.fora.length) {
    const d = eqEl("details", "db-sub db-fora");
    d.appendChild(eqEl("summary", "", `Fora do cálculo (${j.fora.length}): torre, chumbador, lastro, contrapeso…`));
    j.fora.forEach(f => d.appendChild(eqEl("div", "env-sub", `${f.descricao} · ${f.codigo} · ×${f.qtd}`)));
    box.appendChild(d);
  }
}

// Peças de um grupo do Dashboard: cartão verde/vermelho e cada ID, como na tela Equipamento
function listaPecasDb(itens, mostrarGt) {
  const ul = eqEl("ul", "eq-lista db-itens");
  itens.forEach(f => {
    const card = eqEl("li", "eq-item " + (f.ok >= f.total && f.total > 0 ? "eq-item-ok" : "eq-item-falta"));
    card.appendChild(eqEl("div", "eq-item-titulo", f.descricao));
    card.appendChild(eqEl("div", "eq-item-codigo", `${f.codigo} · ${f.ok}/${f.total}` + (mostrarGt ? ` · ${f.gt}` : "")));
    const ids = eqEl("div", "eq-item-ids");
    if (!f.ids.length) ids.appendChild(eqEl("span", "eq-aviso", "Sem machine card no GT"));
    f.ids.forEach(mc => {
      const chip = eqEl("span", "eq-id " + (mc.ok ? "eq-id-ok" : "eq-id-falta"),
        `[ID = ${mc.id}]` + (mc.compat ? ` (compatível ${mc.compat})` : ""));
      chip.title = `Código 9 ${mc.codigo9}: ` + (mc.ok ? "inventariado" : "sem registro nos inventários selecionados");
      if (mc.ajuste || mc.inclusao) chip.appendChild(eqEl("span", "eq-tag-ajuste", mc.ajuste ? "AJUSTE" : "INCLUSÃO"));
      ids.appendChild(chip);
    });
    if (f.ids.length && f.semMachineCard) ids.appendChild(eqEl("span", "eq-aviso", `faltam ${f.semMachineCard}`));
    card.appendChild(ids);
    ul.appendChild(card);
  });
  return ul;
}

/* ---------- Cadastros → Quadros de ancoragem (conjuntos_listar / conjuntos_salvar) ----------
   Por classe de torre: conjunto (código 9 / Código C, não bipável) e as peças dele (nome livre, "+ Peça"/"Tirar") com
   código 9, Código C e quantidade por quadro. Vazio = não informado (o app não inventa código nem quantidade). */
async function carregarQuadrosCad() {
  const lista = envEl("cad-lista"), form = envEl("cad-form");
  form.hidden = true; envEl("cad-total").textContent = "";
  lista.replaceChildren(eqEl("p", "secao-info", "Carregando…"));
  const j = await carregarQuadros(true);
  lista.replaceChildren();
  if (!j) { lista.appendChild(eqEl("p", "eq-aviso", "Erro ao carregar os quadros (ver Debug).")); return; }
  const ed = j.podeEditar;
  const dl = document.createElement("datalist"); dl.id = "qa-torres-conhecidas";
  (j.torresConhecidas || []).forEach(t => envOpcao(dl, t));
  lista.appendChild(dl);
  lista.appendChild(eqEl("p", "secao-info", "Torres compatíveis = mesmos nomes do tipo de torre em Cadastros → Peças (filtro por grua). Código 9 = o da plaqueta/QR (vai para o inventário). Quantidade = peças daquela no quadro; vazia = não informada." +
    (ed ? "" : " Somente leitura (precisa do papel cadastro).")));
  j.conjuntos.forEach(k => {
    const box = eqEl("div", "secao qa-cad"); box.dataset.id = k.id; box.dataset.classe = k.classe;
    box.appendChild(eqEl("h3", "", k.classe));
    const campo = (rotulo, cls, valor, ph) => {
      const w = eqEl("div", "vc-campo");
      const i = document.createElement("input"); i.className = cls; i.value = valor == null ? "" : valor;
      i.placeholder = ph || ""; i.disabled = !ed; i.setAttribute("aria-label", `${rotulo} (${k.classe})`);
      if (cls.endsWith("c9")) i.inputMode = "numeric";
      if (cls === "qa-qtd") i.inputMode = "decimal";
      w.append(i, eqEl("small", "", rotulo));
      return w;
    };
    const cj = eqEl("div", "vc-campos qa-conj");
    cj.append(campo("Torres compatíveis (separe com ;)", "qa-cj-torres", (k.torres || []).join("; "), "ex.: 63LC; 85LC"),
              campo("Conjunto: código 9", "qa-cj-c9", k.codigo9), campo("Conjunto: Código C", "qa-cj-cc", k.codigo_c),
              campo("Observação", "qa-cj-obs", k.obs));
    cj.querySelector(".qa-cj-torres").setAttribute("list", "qa-torres-conhecidas");
    box.appendChild(cj);
    const pecas = eqEl("div", "qa-pecas");
    const linha = c => {
      const lin = eqEl("div", "vc-campos qa-comp-lin"); if (c.id) lin.dataset.id = c.id;
      lin.append(campo("Peça", "qa-nome", c.nome, "ex.: Banda A"), campo("Código 9", "qa-c9", c.codigo9),
                 campo("Código C", "qa-cc", c.codigo_c, "C000.000-000.000"), campo("Qtd por quadro", "qa-qtd", c.qtd),
                 campo("Observação", "qa-obs", c.obs));
      if (ed) {
        const x = eqEl("button", "qa-tirar", "Tirar"); x.type = "button";
        x.addEventListener("click", () => { if (lin.dataset.id) { lin.dataset.excluir = "1"; lin.hidden = true; } else lin.remove(); });
        lin.appendChild(x);
      }
      pecas.appendChild(lin);
    };
    k.componentes.forEach(linha);
    box.appendChild(pecas);
    if (ed) {
      const mais = eqEl("button", "", "+ Peça"); mais.type = "button";
      mais.addEventListener("click", () => linha({}));
      const b = eqEl("button", "", `Salvar ${k.classe}`); b.type = "button";
      b.addEventListener("click", () => salvarQuadroCad(box));
      box.append(mais, b);
    }
    box.appendChild(eqEl("p", "secao-info qa-cad-msg"));
    lista.appendChild(box);
  });
}

async function salvarQuadroCad(box) {
  const v = cls => box.querySelector("." + cls).value.trim();
  const dados = { id: Number(box.dataset.id), torres: v("qa-cj-torres").split(/[;,]/).map(t => t.trim()).filter(Boolean), codigo9: v("qa-cj-c9"), codigo_c: v("qa-cj-cc"), obs: v("qa-cj-obs"),
    componentes: [...box.querySelectorAll(".qa-comp-lin")].map(lin => {
      const w = cls => lin.querySelector("." + cls).value.trim();
      const d = { nome: w("qa-nome"), codigo9: w("qa-c9"), codigo_c: w("qa-cc"), qtd: w("qa-qtd"), obs: w("qa-obs") };
      if (lin.dataset.id) d.id = Number(lin.dataset.id);
      if (lin.dataset.excluir) d.excluir = true;
      return d;
    }) };
  const msg = box.querySelector(".qa-cad-msg");
  msg.textContent = "Salvando…"; msg.className = "secao-info qa-cad-msg";
  const r = await romPost("conjuntos_salvar", dados);
  if (!r.ok) { msg.textContent = "Erro: " + r.error; msg.className = "secao-info qa-cad-msg vc-erro"; return; }
  await carregarQuadrosCad();
  const m2 = envEl("cad-lista").querySelector(`.qa-cad[data-id="${dados.id}"] .qa-cad-msg`);
  if (m2) {
    m2.textContent = "Salvo." + (r.avisos?.length ? " Atenção: " + r.avisos.join("; ") + "." : "");
    if (r.avisos?.length) m2.className = "secao-info qa-cad-msg vc-aviso";
  }
}

/* ---------- Cadastros → Composição da máquina (composicao_listar / composicao_salvar) ---------- */
const COMP_SUBS = [["carro_inferior", "Carro inferior"], ["cabine_pivo", "Cabine e pivô"], ["contra_lanca", "Contra lança"],
                   ["lanca", "Lança"], ["fora", "Fora do cálculo"]];
const COMP = { modelo: "", dados: null };

async function carregarComposicao() {
  const lista = envEl("cad-lista"), form = envEl("cad-form");
  form.hidden = true; lista.replaceChildren(); envEl("cad-total").textContent = "";
  if (!DB.opcoes) { const o = await romPost("dashboard_opcoes"); if (o.ok) DB.opcoes = o; }
  const sel = document.createElement("select"); sel.id = "comp-modelo";
  envOpcao(sel, "", "Escolha o modelo");
  (DB.opcoes?.modelos || []).forEach(m => envOpcao(sel, m.aba));
  sel.value = COMP.modelo;
  sel.addEventListener("change", () => { COMP.modelo = sel.value; renderComposicao(); });
  lista.append(eqEl("label", "campo-label", "Modelo"), sel, eqEl("div", "", null));
  lista.lastChild.id = "comp-corpo";
  if (COMP.modelo) renderComposicao();
}

async function renderComposicao() {
  const corpo = envEl("comp-corpo"); corpo.replaceChildren();
  if (!COMP.modelo) return;
  corpo.appendChild(eqEl("p", "secao-info", "Carregando…"));
  const j = await romPost("composicao_listar", { modelo: COMP.modelo });
  corpo.replaceChildren();
  if (!j.ok) { corpo.appendChild(eqEl("p", "eq-aviso", "Erro: " + j.error)); return; }
  COMP.dados = j;
  const ed = j.podeEditar;
  corpo.appendChild(eqEl("label", "campo-label", "Lança máxima (máquina completa)"));
  const lm = document.createElement("input"); lm.id = "comp-lanca-max"; lm.disabled = !ed;
  lm.value = j.lanca_max || ""; lm.placeholder = j.lanca_ref ? `${j.lanca_ref} (maior lança da RELAÇÃO)` : "ex.: 60m";
  lm.setAttribute("list", "comp-lancas");
  const dl = document.createElement("datalist"); dl.id = "comp-lancas"; (j.lancas || []).forEach(l => envOpcao(dl, l));
  corpo.append(lm, dl);
  corpo.appendChild(eqEl("p", "secao-info", "Quantidade em branco = a da coluna da lança máxima na RELAÇÃO. Peças em \"Fora do cálculo\" não entram no %."));
  const tab = eqEl("div", "comp-lista");
  j.itens.forEach(it => {
    const temCod = /[0-9A-Za-z]/.test(it.codigo_lbr || "");
    if (!temCod) { tab.appendChild(eqEl("h3", "eq-grupo", it.descricao || it.grupo || "")); return; }
    const lin = eqEl("div", "comp-item"); lin.dataset.linha = it.linha_planilha;
    const info = eqEl("div", "comp-info");
    info.appendChild(eqEl("div", "eq-item-titulo", it.descricao || ""));
    const naLanca = Number((it.qtd || {})[j.lanca_max || j.lanca_ref]) || 0;
    info.appendChild(eqEl("div", "eq-item-codigo", `${it.codigo_lbr}${it.gt ? " · " + it.gt : ""} · na lança: ${naLanca || "—"}`));
    const q = document.createElement("input"); q.type = "number"; q.min = "0"; q.step = "1"; q.className = "comp-qtd";
    q.value = it.qtd_maquina == null ? "" : it.qtd_maquina; q.placeholder = String(naLanca); q.disabled = !ed;
    q.setAttribute("aria-label", "Quantidade na máquina");
    const s = document.createElement("select"); s.className = "comp-sub"; s.disabled = !ed;
    COMP_SUBS.forEach(([v, t]) => envOpcao(s, v, t)); s.value = it.subdivisao || "fora";
    lin.append(info, q, s);
    tab.appendChild(lin);
  });
  corpo.appendChild(tab);
  if (ed) {
    const b = eqEl("button", "", "Salvar composição"); b.type = "button"; b.id = "comp-salvar";
    b.addEventListener("click", salvarComposicao);
    corpo.appendChild(b);
  } else corpo.appendChild(eqEl("p", "secao-info", "Somente leitura (precisa do papel cadastro)."));
  corpo.appendChild(eqEl("p", "secao-info", "")); corpo.lastChild.id = "comp-msg";
}

async function salvarComposicao() {
  const j = COMP.dados; if (!j) return;
  const itens = [];
  document.querySelectorAll("#comp-corpo .comp-item").forEach(lin => {
    const orig = j.itens.find(i => String(i.linha_planilha) === lin.dataset.linha);
    const q = lin.querySelector(".comp-qtd").value.trim(), s = lin.querySelector(".comp-sub").value;
    const d = { linha_planilha: Number(lin.dataset.linha) };
    if (q !== (orig.qtd_maquina == null ? "" : String(orig.qtd_maquina))) d.qtd_maquina = q;
    if (s !== (orig.subdivisao || "fora")) d.subdivisao = s;
    if (Object.keys(d).length > 1) itens.push(d);
  });
  const dados = { modelo: COMP.modelo, itens };
  const lm = envEl("comp-lanca-max").value.trim();
  if (lm !== (j.lanca_max || "")) dados.lanca_max = lm;
  const msg = envEl("comp-msg");
  if (!itens.length && !("lanca_max" in dados)) { msg.textContent = "Nada mudou."; return; }
  msg.textContent = "Salvando…";
  const r = await romPost("composicao_salvar", dados);
  if (!r.ok) { msg.textContent = "Erro: " + r.error; return; }
  DB.opcoes = null;   // lança máxima mudou: o dashboard recarrega a lista de modelos
  await renderComposicao();
  envEl("comp-msg").textContent = `Salvo (${r.alteradas} alteração(ões)).`;
}

/* =========================
   PROJETOS (v7.0.0): Comercial pede o dimensionamento da obra; a Engenharia monta revisões → cenários → máquinas no
   configurador de gruas e confirma; o Comercial é avisado (sino). Só Supabase, função "projetos" (projPost).
   O cálculo (encaixe, altura, resumo, lista de peças) é do servidor (_shared/grua.mjs): a tela só mostra o que volta.
========================= */
const PJ = { lista: null, quadro: null, arrasta: null, acao: null, dados: null, revId: null, maq: null, opc: null, mod: null, calc: null, timer: null, seq: 0 };
const PJ_STATUS = { dados_iniciais: "Ainda não pedido à Engenharia", solicitado: "Aguardando a Engenharia começar", em_engenharia: "Em dimensionamento",
                    pendencia: "Aguardando pendência comercial", configurado: "Dimensionado", cancelado: "Cancelado" };
const fmtM = v => (v == null ? "—" : `${String(Math.round(Number(v) * 1000) / 1000).replace(".", ",")} m`);
const pjEl = id => document.getElementById(id);
function pjStatus(m) { const e = pjEl("pj-status"); if (e) e.textContent = m || ""; }
function pjView(v) {
  pjEl("pj-lista-painel").hidden = v !== "lista";
  pjEl("pj-detalhe").hidden = v !== "detalhe";
  pjEl("pj-maquina").hidden = v !== "maquina";
  pjEl("pj-preco").hidden = v !== "preco";
  pjEl("pj-tpu").hidden = v !== "tpu";
  pjEl("pj-mapa").hidden = v !== "mapa";
  pjEl("pj-iss").hidden = v !== "iss";
  document.querySelector(".main")?.classList.toggle("pr-largo", v === "mapa");
  window.scrollTo(0, 0);
}

async function carregarProjetos() {
  pjView("lista"); pjStatus("Carregando…");
  const j = await projPost("projetos_listar");
  if (!j.ok) { pjStatus("Erro: " + j.error); return; }
  PJ.lista = j; pjStatus("");
  const sel = pjEl("pj-pedir-obra"); sel.replaceChildren();
  envOpcao(sel, "", j.obras.length ? "Escolha a obra" : "Nenhuma obra sem proposta em andamento");
  j.obras.forEach(o => envOpcao(sel, o.id, `${o.nome}${o.cliente ? " · " + o.cliente : ""}`));
  pjEl("pj-pedir").hidden = !j.podePedir;
  renderQuadro();
  prAcesso().then(a => { pjEl("pj-btn-tpu").hidden = !a.admin; pjEl("pj-btn-iss").hidden = !a.pode; });
}

// Kanban: colunas, cartões e ações vêm do servidor (_shared/kanban.mjs); a tela só desenha e pede o texto quando a ação exige
const fmtDia = d => (d ? String(d).slice(0, 10).split("-").reverse().join("/") : "—");   // data pura: sem fuso (new Date voltaria 1 dia)
const fmtBRL = v => Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const pjNomeObra = p => `${p.obra}${p.cliente ? " · " + p.cliente : ""}`;
function renderQuadro() {
  const j = PJ.lista; if (!j) return;
  const quadro = PJ.quadro && (PJ.quadro !== "indicadores" || j.podePedir) ? PJ.quadro : (j.podeEditar && !j.podePedir ? "engenharia" : "comercial");
  document.querySelectorAll("#pj-vistas button").forEach(b => {
    if (b.dataset.quadro === "indicadores") b.hidden = !j.podePedir;
    const a = b.dataset.quadro === quadro; b.classList.toggle("ativa", a); b.setAttribute("aria-selected", String(a));
  });
  const eng = quadro === "engenharia", box = pjEl("pj-quadro"), ind = quadro === "indicadores";
  box.hidden = ind; pjEl("pj-indicadores").hidden = !ind;
  if (ind) { carregarIndicadores(); return; }
  const rolagem = box.dataset.quadro === quadro ? box.scrollLeft : 0;   // outro quadro começa na 1ª coluna
  box.dataset.quadro = quadro;
  box.replaceChildren();
  (eng ? j.colunasEng : j.etapas).forEach(col => {
    const cartoes = j.projetos.filter(p => (eng ? p.colunaEng : p.etapa) === col.id);
    const c = eqEl("section", "kb-col kb-" + col.id); c.dataset.col = col.id;
    const h = eqEl("h3", "", col.rotulo); h.appendChild(eqEl("span", "", String(cartoes.length))); c.appendChild(h);
    if (!cartoes.length) c.appendChild(eqEl("p", "kb-vazia", "Nenhuma proposta."));
    // Atrasados primeiro; em espera ficam recolhidos no fim da coluna
    const atraso = p => !eng && (p.alertas || []).some(a => a.tipo === "vencida");
    cartoes.filter(p => !p.emEspera).sort((a, b) => atraso(b) - atraso(a)).forEach(p => c.appendChild(cartaoKanban(p, quadro)));
    const espera = cartoes.filter(p => p.emEspera);
    if (espera.length) {
      const d = eqEl("details", "kb-espera"); d.appendChild(eqEl("summary", "", `Em espera (${espera.length})`));
      espera.forEach(p => d.appendChild(cartaoKanban(p, quadro))); c.appendChild(d);
    }
    // Soltar aqui = a ação do cartão que leva a esta coluna
    const acao = () => PJ.arrasta?.acoes.find(a => a.quadro === quadro && a.para === col.id);
    c.addEventListener("dragover", e => { if (acao()) { e.preventDefault(); c.classList.add("kb-sobre"); } });
    c.addEventListener("dragleave", e => { if (!c.contains(e.relatedTarget)) c.classList.remove("kb-sobre"); });
    c.addEventListener("drop", e => { const a = acao(), p = PJ.arrasta; if (a) { e.preventDefault(); c.classList.remove("kb-sobre"); acaoCartao(p, a); } });
    box.appendChild(c);
  });
  box.scrollLeft = rolagem;
}

function cartaoKanban(p, quadro) {
  const card = eqEl("article", "kb-card"); card.dataset.id = p.id;
  const ab = eqEl("button", "kb-abrir", pjNomeObra(p)); ab.type = "button"; ab.addEventListener("click", () => abrirProjeto(p.id));
  card.appendChild(ab);
  const tag = (t, alerta) => card.appendChild(eqEl("span", "kb-tag" + (alerta ? " kb-alerta" : ""), t));
  tag(`Proposta ${p.proposta_numero}`);
  if (p.origem_numero) tag(`Fork da Proposta ${p.origem_numero}`);
  if (p.revisoes) tag(`R${p.revisoes}${p.revisao_status === "confirmada" ? " ✓" : ""} · ${p.maquinas} máquina(s)`);
  if (p.colunaEng === "recebido") tag(PJ_STATUS[p.status] || p.status);
  if (p.status === "pendencia") tag("Pendência do Comercial", true);
  if (quadro === "engenharia" && p.colunaEng === "recebido" && p.revisoes > 1) tag("Nova revisão", true);
  if (p.so_comercial && p.colunaEng === "recebido") tag("Só preço ou texto", true);
  if (p.emEspera) tag(`Em espera até ${fmtDia(p.espera_ate)}`, true);
  if (quadro === "comercial") {
    (p.irmaos || []).forEach(x => tag(`Mesmo empreendimento: ${x.cliente} · Proposta ${x.proposta_numero}`, true));
    (p.alertas || []).forEach(a => {
      card.appendChild(eqEl("div", a.tipo === "vencida" ? "kb-atraso" : "kb-hoje", a.texto));
      if (a.tipo === "vencida") card.classList.add("kb-vencido");
    });
    if (p.proxima_acao_em && !p.emEspera && !(p.alertas || []).some(a => /^(Ação atrasada|Hoje)/.test(a.texto))) card.appendChild(eqEl("div", "env-sub", `Próxima ação em ${fmtDia(p.proxima_acao_em)}: ${p.proxima_acao}`));
    const linha = [p.responsavel, p.valor_total != null ? fmtBRL(p.valor_total) : "", p.validade_em ? `vale até ${fmtDia(p.validade_em)}` : ""].filter(Boolean);
    if (linha.length) card.appendChild(eqEl("div", "env-sub", linha.join(" · ")));
  }
  if (p.pedido_obs) card.appendChild(eqEl("div", "env-sub", p.pedido_obs));
  if (p.motivo_perda) card.appendChild(eqEl("div", "kb-nota", "Motivo: " + p.motivo_perda));
  else if (p.nota) card.appendChild(eqEl("div", "kb-nota", p.nota));
  const dias = Math.max(0, Math.floor((Date.now() - new Date(p.etapa_em)) / 864e5));
  card.appendChild(eqEl("div", "env-sub", dias ? `Há ${dias} dia(s) nesta etapa` : "Chegou hoje a esta etapa"));
  // A resposta à pendência é do Comercial: aparece também no quadro dele
  const acoes = p.acoes.filter(a => a.quadro === quadro || a.id === "responder");
  if (acoes.length) card.appendChild(botoesCartao(p, acoes));
  if (acoes.some(a => a.quadro === quadro && a.para)) {
    card.draggable = true;
    card.addEventListener("dragstart", e => {
      PJ.arrasta = p; e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", String(p.id));
      document.querySelectorAll("#pj-quadro .kb-col").forEach(c => c.classList.toggle("kb-pode", acoes.some(a => a.quadro === quadro && a.para === c.dataset.col)));
    });
    card.addEventListener("dragend", () => { PJ.arrasta = null; document.querySelectorAll("#pj-quadro .kb-col").forEach(c => c.classList.remove("kb-pode", "kb-sobre")); });
  }
  return card;
}
function botoesCartao(p, acoes) {
  const ac = eqEl("div", "kb-acoes");
  acoes.forEach(a => {
    const b = eqEl("button", a.id === "perder" ? "kb-perder" : "", a.rotulo); b.type = "button"; b.dataset.acao = a.id;
    b.addEventListener("click", () => acaoCartao(p, a)); ac.appendChild(b);
  });
  return ac;
}
// Formulário montado de uma lista de campos: [{id, rotulo, tipo, obrigatorio, opcoes, sugestaoDias, exemplo, sugestoes}]
// tipo: texto | area | data | numero | lista | sim. Os da passagem do cartão vêm do servidor (_shared/kanban.mjs).
const pjHoje = () => PJ.dados?.hoje || PJ.lista?.hoje || new Date().toLocaleDateString("en-CA");
function camposForm(box, defs, valores = {}) {
  box.replaceChildren();
  defs.forEach(d => {
    const id = `${box.id}-${d.id}`;
    if (d.tipo === "sim") {
      const l = eqEl("label", "cad-check"), i = document.createElement("input"); i.type = "checkbox"; i.id = id; i.checked = !!valores[d.id];
      l.append(i, document.createTextNode(d.rotulo)); box.appendChild(l); return;
    }
    const l = eqEl("label", "campo-label", d.rotulo + (d.obrigatorio ? " *" : "")); l.htmlFor = id;
    const e = document.createElement(d.tipo === "lista" ? "select" : d.tipo === "area" ? "textarea" : "input"); e.id = id;
    if (d.tipo === "lista") { envOpcao(e, "", "Escolha"); d.opcoes.forEach(o => envOpcao(e, o.id, o.rotulo)); }
    if (d.tipo === "area") e.rows = 3;
    if (d.tipo === "data") e.type = "date";
    if (d.tipo === "numero") e.inputMode = "decimal";
    if (d.exemplo) e.placeholder = d.exemplo;
    if (d.obrigatorio) e.required = true;
    if (d.sugestoes?.length) {
      const dl = document.createElement("datalist"); dl.id = id + "-lista"; d.sugestoes.forEach(s => envOpcao(dl, s)); e.setAttribute("list", dl.id); box.appendChild(dl);
    }
    let v = valores[d.id];
    if (v == null && d.sugestaoDias != null) v = new Date(Date.parse(pjHoje()) + d.sugestaoDias * 864e5).toISOString().slice(0, 10);
    e.value = v == null ? "" : d.tipo === "numero" ? String(v).replace(".", ",") : v;
    box.append(l, e);
  });
}
// { dados } ou { erro }
function lerForm(box, defs) {
  const dados = {};
  for (const d of defs) {
    const e = pjEl(`${box.id}-${d.id}`);
    if (d.tipo === "sim") { dados[d.id] = e.checked; continue; }
    const v = e.value.trim();
    if (!v && d.obrigatorio) { e.focus(); return { erro: `Informe: ${d.rotulo}.` }; }
    if (d.tipo === "numero" && v) {
      const n = d.ponto ? prLerNum(v, true) : Number(v.replace(/[^\d,.-]/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", "."));
      if (isNaN(n)) { e.focus(); return { erro: `${d.rotulo}: número inválido.` }; }
      dados[d.id] = n;
    } else dados[d.id] = v || null;
  }
  return { dados };
}
// Caixa de formulário única do CRM. salvar(dados) devolve a resposta do servidor
function abrirForm({ titulo, sub = "", defs, valores, salvar, feito, depois }) {
  const box = pjEl("pj-form-campos");
  pjEl("pj-form-titulo").textContent = titulo; pjEl("pj-form-sub").textContent = sub;
  pjEl("pj-form-erro").hidden = true; camposForm(box, defs, valores);
  const b = pjEl("pj-form-ok");
  b.onclick = async () => {
    const erro = pjEl("pj-form-erro"), mostrar = t => { erro.textContent = t; erro.hidden = false; };
    const { dados, erro: falta } = lerForm(box, defs); if (falta) { mostrar(falta); return; }
    b.disabled = true; const j = await salvar(dados); b.disabled = false;
    if (!j.ok) { mostrar("Não salvo: " + j.error); return; }   // o que foi digitado fica na caixa
    pjEl("pj-dlg-form").close();
    if (depois) { await depois(j); pjStatus(feito); return; }
    await abrirProjeto(PJ.dados.projeto.id, PJ.revId); pjStatus(feito); atualizarNotificacoes();
  };
  pjEl("pj-dlg-form").showModal();
}

async function acaoCartao(p, a) {
  // Aprovar: quem vê preço confere antes os valores, os inflatores e a TPU usada
  const extra = pjEl("pj-acao-extra"); extra.replaceChildren();
  if (a.id === "aprovar" && (await prAcesso()).pode) {
    const j = await prPost("proposta", { projeto_id: p.id }); if (!j.ok) { pjStatus("Preço não carregado: " + j.error); return; }
    extra.appendChild(prResumoProposta(j));
  } else if (!a.texto && !a.campos?.length) { moverCartao(p, a, ""); return; }
  PJ.acao = { p, a };
  pjEl("pj-acao-titulo").textContent = a.rotulo;
  pjEl("pj-acao-cartao").textContent = `${pjNomeObra(p)} · Proposta ${p.proposta_numero}`;
  pjEl("pj-acao-pergunta").textContent = (a.pergunta || "") + (a.texto === "opcional" ? " (opcional)" : "");
  pjEl("pj-acao-texto").value = ""; pjEl("pj-acao-erro").hidden = true;
  pjEl("pj-acao-texto").hidden = pjEl("pj-acao-pergunta").hidden = !a.texto;
  camposForm(pjEl("pj-acao-campos"), a.campos || []);
  pjEl("pj-dlg-acao").showModal();
}
async function confirmarAcaoCartao() {
  const { p, a } = PJ.acao, t = pjEl("pj-acao-texto").value.trim(), erro = pjEl("pj-acao-erro");
  if (a.texto === "obrigatorio" && !t) { erro.textContent = "Escreva a resposta acima para continuar."; erro.hidden = false; return; }
  const { dados, erro: falta } = lerForm(pjEl("pj-acao-campos"), a.campos || []);
  if (falta) { erro.textContent = falta; erro.hidden = false; return; }
  const b = pjEl("pj-acao-ok"); b.disabled = true;
  const e = await moverCartao(p, a, t, dados);
  b.disabled = false;
  if (e) { erro.textContent = "Não foi feito: " + e; erro.hidden = false; return; }   // o texto digitado fica na caixa
  pjEl("pj-dlg-acao").close();
}
// Devolve o texto do erro (ou "")
async function moverCartao(p, a, texto, campos = {}) {
  const noDetalhe = !pjEl("pj-detalhe").hidden;
  const j = await projPost("cartao_mover", { id: p.id, acao: a.id, texto, campos });
  if (!j.ok) { pjStatus("Não foi feito: " + j.error); return j.error; }
  if (noDetalhe) await abrirProjeto(j.id);
  else {
    await carregarProjetos();
    // No celular cabe uma coluna: segue o cartão até a coluna nova
    const box = pjEl("pj-quadro"), col = box.querySelector(`.kb-card[data-id="${j.id}"]`)?.closest(".kb-col");
    if (col) box.scrollLeft = col.offsetLeft - box.firstElementChild.offsetLeft;
  }
  pjStatus(j.novo ? "Proposta nova criada em paralelo e enviada à Engenharia." : `${a.rotulo}: feito.`);
  atualizarNotificacoes();
  return "";
}

async function novaProposta(pedir) {
  const obra = pjEl("pj-pedir-obra").value;
  if (!obra) { pjStatus("Escolha a obra."); return; }
  const j = await projPost("pedido_criar", { obra_id: obra, obs: pjEl("pj-pedir-obs").value, pedir });
  if (!j.ok) { pjStatus("Não criada: " + j.error); return; }
  pjEl("pj-pedir-obs").value = "";
  await carregarProjetos();
  pjStatus(pedir ? "Pedido enviado à Engenharia." : "Proposta criada em Dados iniciais.");
}

async function abrirProjeto(id, revId) {
  pjStatus("Carregando…");
  const j = await projPost("projeto_abrir", { id });
  if (!j.ok) { pjStatus("Erro: " + j.error); return; }
  pjStatus("");
  PJ.dados = j;
  const revs = j.revisoes;
  PJ.revId = revId && revs.some(r => r.id === revId) ? revId : (revs.length ? revs[revs.length - 1].id : null);
  renderProjeto();
  pjView("detalhe");
  prNoProjeto();
}

function renderProjeto() {
  const { projeto: p, obra: o, revisoes, historico, podeRevisar, acoes, etapas } = PJ.dados;
  const cab = pjEl("pj-cabecalho"); cab.replaceChildren();
  cab.appendChild(eqEl("h3", "", `${o?.nome || "Obra"}${o?.cliente ? " · " + o.cliente : ""}`));
  cab.appendChild(eqEl("p", "secao-info", `Proposta ${p.proposta_numero} · ${etapas.find(e => e.id === p.etapa)?.rotulo || p.etapa} · ${PJ_STATUS[p.status] || p.status} · criada por ${p.criado_por} em ${fmtDataHora(p.criado_em)}` +
    (o?.cidade ? ` · ${o.cidade}${o.uf ? "/" + o.uf : ""}` : "")));
  if (p.pedido_obs) cab.appendChild(eqEl("p", "pj-obs", p.pedido_obs));
  if (p.nota && p.nota !== p.pedido_obs) cab.appendChild(eqEl("p", "pj-obs", p.nota));
  if (acoes.length) cab.appendChild(botoesCartao({ ...p, obra: o?.nome || "Obra", cliente: o?.cliente }, acoes));
  renderCrm();
  const abas = pjEl("pj-revisoes"); abas.replaceChildren();
  revisoes.forEach(r => {
    const b = eqEl("button", "pj-aba" + (r.id === PJ.revId ? " ativa" : ""), `R${r.numero}${r.status === "confirmada" ? " ✓" : ""}`);
    b.type = "button"; b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(r.id === PJ.revId));
    b.addEventListener("click", () => { PJ.revId = r.id; renderProjeto(); });
    abas.appendChild(b);
  });
  const ultima = revisoes[revisoes.length - 1];
  if (podeRevisar && p.status !== "pendencia" && (!ultima || ultima.status === "confirmada")) {
    const nova = (id, texto, copiar) => {
      const b = eqEl("button", "pj-aba pj-nova", texto); b.type = "button"; b.id = id;
      b.addEventListener("click", async () => {
        abas.querySelectorAll(".pj-nova").forEach(x => { x.disabled = true; });
        const j = await projPost("revisao_nova", { projeto_id: p.id, copiar });
        if (!j.ok) { renderProjeto(); pjStatus("Erro: " + j.error); return; }
        abrirProjeto(p.id, j.revisao.id);
      });
      abas.appendChild(b);
    };
    if (ultima) { nova("pj-btn-revisao-branco", "+ Nova revisão", false); nova("pj-btn-revisao", `+ Nova revisão copiando a R${ultima.numero}`, true); }
    else nova("pj-btn-revisao", "+ Começar revisão R1", false);
  }
  renderRevisao();
  const h = pjEl("pj-historico"); h.replaceChildren();
  historico.forEach(x => h.appendChild(eqEl("div", "env-sub", `${fmtDataHora(x.em)} · ${x.usuario} · ${String(x.acao).replace(/_/g, " ")}${x.detalhe?.obs ? ": " + x.detalhe.obs : ""}`)));
}

// Acompanhamento comercial da proposta (o servidor só manda para o Comercial e o admin)
function renderCrm() {
  const box = pjEl("pj-crm"), { crm, projeto: p } = PJ.dados; box.replaceChildren(); box.hidden = !crm;
  if (!crm) return;
  const botao = (t, id, f) => { const b = eqEl("button", "", t); b.type = "button"; b.id = id; b.addEventListener("click", f); return b; };
  const link = (t, f) => { const b = eqEl("button", "pj-link", t); b.type = "button"; b.addEventListener("click", f); return b; };
  box.appendChild(eqEl("h4", "", "Acompanhamento"));
  crm.alertas.forEach(a => box.appendChild(eqEl("div", a.tipo === "vencida" ? "kb-atraso" : "kb-hoje", a.texto)));
  const ac = crm.contatos.find(k => k.id === p.contato_id);
  const dl = eqEl("dl", "pj-resumo"), linha = (k, v) => { if (v) dl.append(eqEl("dt", "", k), eqEl("dd", "", v)); };
  linha("Responsável", p.responsavel || "não informado");
  linha("Próxima ação", p.proxima_acao ? `${fmtDia(p.proxima_acao_em)} · ${p.proxima_acao}` : "nenhuma");
  linha("A/C da proposta", ac?.nome || "não escolhido");
  linha("Valor da proposta", p.valor_total != null ? fmtBRL(p.valor_total) : "não informado");
  linha("Válida até", p.validade_em && fmtDia(p.validade_em));
  linha("Em espera até", p.espera_ate && `${fmtDia(p.espera_ate)}${p.espera_motivo ? " · " + p.espera_motivo : ""}`);
  linha("Empreendimento", crm.empreendimento);
  linha("Aceite do cliente", p.aceite_em && `${fmtDia(p.aceite_em)} · ${p.aceite_por}`);
  linha("Motivo da perda", p.motivo_perda); linha("Concorrente", p.concorrente);
  box.appendChild(dl);
  crm.irmaos.forEach(x => {
    const l = eqEl("p", "pj-obs", `Outro cliente no mesmo empreendimento: ${x.obra}${x.cliente ? " · " + x.cliente : ""}, Proposta ${x.proposta_numero} (${x.etapa}). `);
    l.appendChild(link("Abrir", () => abrirProjeto(x.id))); box.appendChild(l);
  });
  if (crm.podeEditar) {
    const b = eqEl("div", "env-acoes");
    b.append(botao("Editar acompanhamento", "pj-btn-crm", editarCrm), botao("+ Atividade", "pj-btn-atividade", novaAtividade), botao("+ Contato", "pj-btn-contato", () => editarContato(null)));
    box.appendChild(b);
  }
  const det = (titulo, n, aberto) => { const d = eqEl("details", "pj-hist"); d.open = aberto; d.appendChild(eqEl("summary", "", `${titulo} (${n})`)); box.appendChild(d); return d; };
  const dc = det("Contatos", crm.contatos.length, false); dc.id = "pj-contatos";
  crm.contatos.forEach(k => {
    const l = eqEl("div", "pj-contato"); l.append(eqEl("strong", "", k.nome), eqEl("span", "env-sub", [k.cargo, k.da_obra ? "da obra" : "do cliente"].filter(Boolean).join(" · ")));
    const vias = eqEl("div");
    if (k.telefone) { const a = eqEl("a", "", k.telefone); a.href = "tel:" + k.telefone.replace(/[^\d+]/g, ""); vias.appendChild(a); }
    if (k.email) { const a = eqEl("a", "", k.email); a.href = "mailto:" + k.email; vias.appendChild(a); }
    l.appendChild(vias);
    if (k.id === p.contato_id) l.appendChild(eqEl("span", "kb-tag", "A/C desta proposta"));
    if (crm.podeEditar) {
      if (k.id !== p.contato_id) l.appendChild(link("Usar como A/C", async () => {
        const j = await projPost("crm_salvar", { id: p.id, contato_id: k.id }); if (!j.ok) { pjStatus("Erro: " + j.error); return; }
        abrirProjeto(p.id, PJ.revId);
      }));
      l.append(link("Editar", () => editarContato(k)), link("Tirar", async () => {
        if (!confirm(`Tirar ${k.nome} da lista de contatos?`)) return;
        const j = await projPost("contato_salvar", { projeto_id: p.id, ...k, ativo: false }); if (!j.ok) { pjStatus("Erro: " + j.error); return; }
        abrirProjeto(p.id, PJ.revId);
      }));
    }
    dc.appendChild(l);
  });
  const da = det("Atividades", crm.atividades.length, !!crm.atividades.length); da.id = "pj-atividades";
  crm.atividades.forEach(x => {
    const l = eqEl("div", "pj-ativ"); l.append(eqEl("strong", "", `${fmtDia(x.quando)} · ${crm.tipos.find(t => t.id === x.tipo)?.rotulo || x.tipo}`), eqEl("p", "", x.texto), eqEl("span", "env-sub", x.usuario));
    da.appendChild(l);
  });
}
function editarCrm() {
  const { crm, projeto: p } = PJ.dados;
  abrirForm({
    titulo: "Acompanhamento", sub: "A próxima ação avisa no sino no dia marcado.", feito: "Acompanhamento salvo.",
    defs: [{ id: "responsavel", rotulo: "Responsável", tipo: "texto", sugestoes: crm.responsaveis },
           { id: "proxima_acao", rotulo: "Próxima ação", tipo: "texto", exemplo: "Ligar para saber se recebeu" }, { id: "proxima_acao_em", rotulo: "Data da próxima ação", tipo: "data" },
           { id: "valor_total", rotulo: "Valor total da proposta (R$)", tipo: "numero" }, { id: "validade_em", rotulo: "Proposta válida até", tipo: "data" },
           { id: "espera_ate", rotulo: "Em espera até (a proposta volta sozinha neste dia)", tipo: "data" }, { id: "espera_motivo", rotulo: "Motivo da espera", tipo: "texto" },
           { id: "empreendimento", rotulo: "Empreendimento (igual em todas as propostas da mesma obra, mesmo de outro cliente)", tipo: "texto", sugestoes: crm.empreendimentos }],
    valores: { ...p, empreendimento: crm.empreendimento },
    salvar: d => projPost("crm_salvar", { id: p.id, ...d }),
  });
}
function novaAtividade() {
  const { crm, projeto: p } = PJ.dados, segue = p.etapa === "followup";
  const acao = p.proxima_acao ? [{ id: "concluir_acao", rotulo: `Cumpre a próxima ação: ${p.proxima_acao}`, tipo: "sim" }] : [];
  abrirForm({
    titulo: "Nova atividade", feito: "Atividade registrada.",
    sub: acao.length ? "Se ela cumpre a próxima ação, marque e escreva a seguinte" + (segue ? " (obrigatória em Follow-up)." : ", se houver.") : "",
    defs: [{ id: "tipo", rotulo: "Tipo", tipo: "lista", obrigatorio: true, opcoes: crm.tipos }, { id: "quando", rotulo: "Data", tipo: "data", obrigatorio: true, sugestaoDias: 0 },
           { id: "texto", rotulo: "O que aconteceu", tipo: "area", obrigatorio: true }, ...acao,
           ...(acao.length ? [{ id: "proxima_acao", rotulo: "Ação seguinte", tipo: "texto" }, { id: "proxima_acao_em", rotulo: "Data da ação seguinte", tipo: "data" }] : [])],
    valores: {},
    salvar: d => (d.proxima_acao || d.proxima_acao_em) && !d.concluir_acao
      ? { ok: false, error: "marque que a atividade cumpre a próxima ação, ou deixe a ação seguinte em branco" }
      : projPost("atividade_salvar", { id: p.id, ...d }),
  });
}
function editarContato(k) {
  const p = PJ.dados.projeto;
  abrirForm({
    titulo: k ? "Editar contato" : "Novo contato", feito: "Contato salvo.",
    defs: [{ id: "nome", rotulo: "Nome", tipo: "texto", obrigatorio: true }, { id: "cargo", rotulo: "Cargo", tipo: "texto" },
           { id: "telefone", rotulo: "Telefone", tipo: "texto" }, { id: "email", rotulo: "E-mail", tipo: "texto" },
           ...(k ? [] : [{ id: "so_obra", rotulo: "Contato só desta obra (não do cliente todo)", tipo: "sim" }])],
    valores: k || {},
    salvar: ({ so_obra, ...d }) => projPost("contato_salvar", { projeto_id: p.id, ...(k ? { id: k.id } : { dono: so_obra ? "obra" : "cliente" }), ...d }),
  });
}

async function carregarIndicadores() {
  const box = pjEl("pj-indicadores"); box.replaceChildren(eqEl("p", "secao-info", "Carregando…"));
  const j = await projPost("crm_indicadores");
  if (!j.ok) { box.replaceChildren(eqEl("p", "env-aviso", "Erro: " + j.error)); return; }
  box.replaceChildren();
  const tab = (cab, linhas) => {
    const w = eqEl("div", "pj-tabela-wrap"), t = eqEl("table", "pj-tabela pj-ind"), h = eqEl("tr"); cab.forEach(c => h.appendChild(eqEl("th", "", c))); t.appendChild(h);
    linhas.forEach(l => { const r = eqEl("tr"); l.forEach(c => r.appendChild(eqEl("td", "", c))); t.appendChild(r); }); w.appendChild(t); return w;
  };
  const dias = v => (v == null ? "—" : v < 1 ? "menos de 1 dia" : `${Math.round(v * 10) / 10} dia(s)`.replace(".", ","));
  box.append(eqEl("h3", "pj-grupo", "Por etapa"),
    tab(["Etapa", "Propostas", "Valor", "Sem valor", "Tempo médio"], j.etapas.map(e => [e.rotulo, String(e.n), e.valor != null ? fmtBRL(e.valor) : "—", e.sem_valor ? String(e.sem_valor) : "—", dias(e.dias)])),
    eqEl("p", "secao-info", "Tempo médio: só das passagens que já terminaram, contadas a partir da v7.3.0."));
  const perd = j.perdidas.reduce((s, x) => s + x.n, 0);
  box.append(eqEl("h3", "pj-grupo", "Ganhas e perdidas"),
    eqEl("p", "", `${j.ganhas.n} com aceite do cliente${j.ganhas.valor != null ? ` (${fmtBRL(j.ganhas.valor)})` : ""} · ${perd} perdida(s)`));
  if (perd) box.appendChild(tab(["Motivo da perda", "Propostas", "Valor"], j.perdidas.map(x => [x.motivo, String(x.n), x.valor != null ? fmtBRL(x.valor) : "—"])));
  const aviso = j.avisoDias == null ? "só no dia em que vence" : `${j.avisoDias} dia(s) antes`;
  box.append(eqEl("h3", "pj-grupo", "Aviso de validade da proposta"), eqEl("p", "secao-info", `Hoje o aviso sai ${aviso}.`));
  if (j.podeConfigurar) {
    const l = eqEl("label", "campo-label", "Avisar quantos dias antes (vazio = no dia)"), i = document.createElement("input"), b = eqEl("button", "", "Salvar");
    i.id = "pj-aviso-dias"; l.htmlFor = i.id; i.inputMode = "numeric"; i.value = j.avisoDias ?? ""; b.type = "button"; b.id = "pj-btn-aviso";
    b.addEventListener("click", async () => { const r = await projPost("crm_config_salvar", { aviso_validade_dias: i.value.trim() }); pjStatus(r.ok ? "Aviso salvo." : "Erro: " + r.error); if (r.ok) carregarIndicadores(); });
    box.append(l, i, b);
  }
}

function renderRevisao() {
  const box = pjEl("pj-revisao"); box.replaceChildren();
  const { podeEditar } = PJ.dados;
  const rev = PJ.dados.revisoes.find(r => r.id === PJ.revId);
  if (!rev) {
    box.appendChild(eqEl("p", "secao-info", podeEditar ? "Comece a revisão R1 para dimensionar as máquinas." : "A Engenharia ainda não começou o dimensionamento."));
    return;
  }
  const edita = podeEditar && rev.status === "rascunho";
  box.appendChild(eqEl("p", "secao-info", rev.status === "confirmada"
    ? `Revisão R${rev.numero} confirmada por ${rev.confirmado_por} em ${fmtDataHora(rev.confirmado_em)}.`
    : `Revisão R${rev.numero} em rascunho (${rev.criado_por}, ${fmtDataHora(rev.criado_em)}).`));
  rev.cenarios.forEach(cen => {
    const sec = eqEl("section", "pj-cenario");
    const topo = eqEl("div", "pj-cenario-topo");
    topo.appendChild(eqEl("h4", "", cen.nome || `Cenário ${cen.numero}`));
    if (edita) {
      const ren = eqEl("button", "pj-link", "Renomear"); ren.type = "button";
      ren.addEventListener("click", async () => {
        const nome = prompt("Nome do cenário", cen.nome || ""); if (nome == null) return;
        const j = await projPost("cenario_salvar", { id: cen.id, nome, obs: cen.obs }); if (!j.ok) { pjStatus("Erro: " + j.error); return; }
        abrirProjeto(PJ.dados.projeto.id, rev.id);
      });
      const del = eqEl("button", "pj-link", "Excluir cenário"); del.type = "button";
      del.addEventListener("click", async () => {
        if (!confirm(`Excluir ${cen.nome || "o cenário"} e as máquinas dele?`)) return;
        const j = await projPost("cenario_salvar", { id: cen.id, excluir: true }); if (!j.ok) { pjStatus("Erro: " + j.error); return; }
        abrirProjeto(PJ.dados.projeto.id, rev.id);
      });
      topo.append(ren, del);
    }
    sec.appendChild(topo);
    sec.appendChild(blocoNotas("cenario", cen, cen.nome || `Cenário ${cen.numero}`));
    if (!cen.maquinas.length) sec.appendChild(eqEl("p", "secao-info", "Sem máquina."));
    cen.maquinas.forEach(m => sec.appendChild(cartaoMaquina(m, edita)));
    if (edita) {
      const add = eqEl("button", "pj-add-maq", "+ Máquina"); add.type = "button";
      add.addEventListener("click", () => abrirMaquina(null, cen, true));
      sec.appendChild(add);
    }
    box.appendChild(sec);
  });
  if (edita) {
    const ac = eqEl("div", "env-acoes");
    const cen = eqEl("button", "", "+ Cenário"); cen.type = "button"; cen.id = "pj-btn-cenario";
    cen.addEventListener("click", async () => {
      const j = await projPost("cenario_salvar", { revisao_id: rev.id }); if (!j.ok) { pjStatus("Erro: " + j.error); return; }
      abrirProjeto(PJ.dados.projeto.id, rev.id);
    });
    const conf = eqEl("button", "pj-confirmar", "Confirmar revisão e avisar o Comercial"); conf.type = "button"; conf.id = "pj-btn-confirmar";
    conf.addEventListener("click", () => confirmarRevisao(rev, false));
    // Só rascunho se apaga; depois de confirmada (enviada ao Comercial) não há este botão e o servidor recusa
    const del = eqEl("button", "pj-apagar", `Apagar a R${rev.numero}`); del.type = "button"; del.id = "pj-btn-apagar-rev";
    del.addEventListener("click", async () => {
      const n = rev.cenarios.reduce((t, x) => t + x.maquinas.length, 0);
      if (!confirm(`Apagar a revisão R${rev.numero}${n ? `, com ${n} ${n === 1 ? "máquina" : "máquinas"} e as anotações` : ""}? Não dá para desfazer.`)) return;
      del.disabled = true;
      const j = await projPost("revisao_excluir", { id: rev.id });
      if (!j.ok) { del.disabled = false; pjStatus("Erro: " + j.error); return; }
      await abrirProjeto(PJ.dados.projeto.id);
      pjStatus(`Revisão R${j.excluida} apagada.${j.volta ? " A proposta voltou à Elaboração." : ""}`);
    });
    ac.append(cen, conf, del);
    const msg = eqEl("div"); msg.id = "pj-conf-msg"; msg.setAttribute("role", "alert");
    box.append(ac, msg);
  }
}

// Linhas do resumo da máquina (modelo, lança, altura, ancorada, base, móvel/estacionária)
function dlResumo(r) {
  const linhas = [
    ["Modelo", r.modelo || "—"], ["Lança", r.lanca_m != null ? `${String(r.lanca_m).replace(".", ",")} m` : "—"],
    ["Altura do gancho", r.gancho_m != null ? fmtGancho(r.gancho_m) : r.altura_m != null ? "sem dado para este modelo" : "informe"],
    ...(r.automontavel ? [] : [["Altura até o topo da torre", r.altura_m != null ? fmtM(r.altura_m) : "informe"]]),
    ...(r.torres ? [["Torres intermediárias", textoTorres(r.torres)]] : []),
    ["Ancorada", r.ancorada ? "Sim" : "Não"], ["Base", r.automontavel ? r.base_rotulo : r.base ? (r.base_rotulo || r.base) + (r.base_variante ? ` (${r.base_variante})` : "") : "—"],
    ["Móvel ou estacionária", r.movel == null ? (r.base ? "informe" : "—") : r.movel ? "Móvel (sobre trilho)" : "Estacionária"],
    ["Telescopagem", r.telescopagem ? "Sim" : "Não"],
  ];
  const dl = eqEl("dl", "pj-resumo");
  linhas.forEach(([k, v]) => { dl.appendChild(eqEl("dt", "", k)); dl.appendChild(eqEl("dd", "", v)); });
  return dl;
}

// Limite de torres (resumo.torres, do servidor): quantidade em equivalentes ao múltiplo da tabela da grua + base + torre base
function textoTorres(t) {
  const br = v => String(v).replace(".", ",");
  if (t.situacao === "transicao") return "com transição, a tabela não vale";
  if (t.situacao === "sem_tabela") return "sem limite cadastrado";
  if (t.situacao === "incompleta") return "informe a altura útil das torres";
  const un = ` (em torres de ${br(t.multiplo_m)} m)`;
  if (t.situacao === "sem_maximo") return `${br(t.n)}${un}: informe o máximo`;
  if (t.situacao === "abaixo") return `${br(t.n)}, abaixo do mínimo de ${br(t.min)}${un}`;
  return `${br(t.n)} de ${br(t.max)}${un}: ` + (t.situacao === "ok" ? "dentro do limite"
    : "passou do limite, ancorada e telescopada" + (t.quadros ? `, ${t.quadros} ${t.quadros === 1 ? "quadro" : "quadros"}` : ""));
}

function cartaoMaquina(m, edita) {
  const r = m.resumo || {};
  const card = eqEl("div", "pj-maq" + (r.valida ? "" : " pj-pendente"));
  const cab = eqEl("div", "pj-maq-cab");
  cab.append(eqEl("strong", "", m.nome || `Grua ${m.numero}`), eqEl("span", "kb-tag", dicaTorres(m.config || {}, textoAltura(r))));
  card.append(cab, dlResumo(r));
  if (!r.valida) {
    card.appendChild(eqEl("p", "env-aviso", `${r.pendencias || "Há"} pendência(s)${r.pendencias_lista ? ":" : ": abra para ver."}`));
    if (r.pendencias_lista) { const ul = eqEl("ul", "pj-pend"); r.pendencias_lista.forEach(t => ul.appendChild(eqEl("li", "pj-erro", t))); card.appendChild(ul); }
  }
  card.appendChild(refProjeto(m.projeto_ref));
  card.appendChild(blocoNotas("maquina", m, m.nome || `Grua ${m.numero}`));
  const ds = eqEl("details", "pj-desenho-det"), corpo = eqEl("div", "pj-desenho");
  ds.append(eqEl("summary", "", "Desenho e gráfico de carga"), corpo);
  ds.addEventListener("toggle", async () => {
    if (!ds.open || corpo.childElementCount) return;
    corpo.replaceChildren(eqEl("p", "secao-info", "Carregando o desenho…"));
    const j = await projPost("maquina_desenho", { id: m.id });
    if (j.ok) renderDesenho(corpo, j, null); else { corpo.replaceChildren(); ds.open = false; pjStatus("Desenho não carregado: " + j.error); }
  });
  card.appendChild(ds);
  const b = eqEl("button", "", edita ? "Abrir e editar" : "Ver configuração"); b.type = "button";
  b.addEventListener("click", () => abrirMaquina(m, null, edita));
  card.appendChild(b);
  const pr = eqEl("button", "pr-abrir", "Preço"); pr.type = "button"; pr.hidden = !PR.acesso?.pode; pr.addEventListener("click", () => abrirPreco(m)); card.appendChild(pr);
  if (edita) {
    const x = eqEl("button", "env-perigo", "Excluir"); x.type = "button";
    x.addEventListener("click", async () => {
      if (!confirm(`Excluir ${m.nome || "a máquina"}?`)) return;
      const j = await projPost("maquina_salvar", { id: m.id, excluir: true }); if (!j.ok) { pjStatus("Erro: " + j.error); return; }
      abrirProjeto(PJ.dados.projeto.id, PJ.revId);
    });
    card.appendChild(x);
  }
  return card;
}

// Anotações do cenário/máquina: interna (só nós) × ao cliente (pode ir na proposta), sempre rotuladas
function blocoNotas(alvo, x, nome) {
  const box = eqEl("div", "pj-notas"); box.dataset.alvo = `${alvo}-${x.id}`;
  [["nota_cliente", "Ao cliente", "pj-nota-cli"], ["nota_interna", "Interna, não divulgar", "pj-nota-int"]].forEach(([k, t, cls]) => {
    if (!x[k]) return;
    const n = eqEl("div", "pj-nota " + cls); n.append(eqEl("strong", "", t), eqEl("p", "", x[k])); box.appendChild(n);
  });
  if (PJ.dados.podeAnotar) {
    const b = eqEl("button", "pj-link", x.nota_interna || x.nota_cliente ? "Editar anotações" : "+ Anotação"); b.type = "button";
    b.addEventListener("click", () => {
      PJ.nota = { alvo, x };
      pjEl("pj-nota-titulo").textContent = `Anotações: ${nome}`;
      pjEl("pj-nota-cliente").value = x.nota_cliente || ""; pjEl("pj-nota-interna").value = x.nota_interna || "";
      pjEl("pj-nota-erro").hidden = true; pjEl("pj-dlg-nota").showModal();
    });
    box.appendChild(b);
  }
  return box;
}
async function salvarNotas() {
  const { alvo, x } = PJ.nota, b = pjEl("pj-nota-ok"); b.disabled = true;
  const j = await projPost("anotacao_salvar", { alvo, id: x.id, nota_cliente: pjEl("pj-nota-cliente").value, nota_interna: pjEl("pj-nota-interna").value });
  b.disabled = false;
  if (!j.ok) { const e = pjEl("pj-nota-erro"); e.textContent = "Não salva: " + j.error; e.hidden = false; return; }   // o texto fica na caixa
  Object.assign(x, { nota_interna: j.nota_interna, nota_cliente: j.nota_cliente });
  pjEl("pj-dlg-nota").close(); renderRevisao(); pjStatus("Anotação salva.");
}

// Caminho de rede ou link: link só para http(s); caminho de rede vira texto com botão Copiar
function refProjeto(ref) {
  const p = eqEl("p", "pj-ref");
  if (!ref) { p.textContent = "Projeto de engenharia: não informado"; return p; }
  p.appendChild(document.createTextNode("Projeto de engenharia: "));
  if (/^https?:\/\//i.test(ref)) { const a = eqEl("a", "", ref); a.href = ref; a.target = "_blank"; a.rel = "noopener"; p.appendChild(a); }
  else {
    p.appendChild(eqEl("code", "", ref));
    const c = eqEl("button", "pj-link", "Copiar"); c.type = "button";
    c.addEventListener("click", () => navigator.clipboard?.writeText(ref).then(() => { c.textContent = "Copiado"; }));
    p.appendChild(c);
  }
  return p;
}

async function confirmarRevisao(rev, semProjeto) {
  const j = await projPost("revisao_confirmar", { revisao_id: rev.id, confirmar_sem_projeto: semProjeto });
  if (!j.ok && j.semProjeto) {
    if (confirm(`Sem projeto de engenharia: ${j.semProjeto.join(", ")}.\n\nConfirmar a revisão assim mesmo?`)) return confirmarRevisao(rev, true);
    return;
  }
  if (!j.ok) {
    pjStatus("Revisão não confirmada.");
    // Aviso junto do botão (no celular o topo fica fora da tela), com o que falta em cada máquina
    const m = pjEl("pj-conf-msg"); m.replaceChildren(eqEl("p", "env-aviso", j.invalidas ? "Revisão não confirmada. Falta resolver:" : "Revisão não confirmada: " + j.error));
    if (j.invalidas) { const ul = eqEl("ul", "pj-pend"); j.invalidas.forEach(t => ul.appendChild(eqEl("li", "pj-erro", t))); m.appendChild(ul); }
    m.scrollIntoView({ block: "nearest" });
    return;
  }
  await abrirProjeto(PJ.dados.projeto.id, rev.id);
  pjStatus(`Revisão R${rev.numero} confirmada. O Comercial foi avisado.`);
}

// ---------- Configurador ----------
async function abrirMaquina(m, cen, edita) {
  if (!PJ.opc) { const j = await projPost("configurador_opcoes"); if (!j.ok) { pjStatus("Erro: " + j.error); return; } PJ.opc = j; }
  PJ.maq = { id: m?.id || null, cenario_id: m ? m.cenario_id : cen.id, nome: m?.nome || "", projeto_ref: m?.projeto_ref || "",
             config: JSON.parse(JSON.stringify(m?.config || {})), edita };
  const c = PJ.maq.config;
  c.torres = c.torres || []; c.opcionais = c.opcionais || []; c.quadros = c.quadros || [];
  c.inicio = c.inicio || "cima";
  PJ.mod = null; PJ.calc = null; PJ.excede = false; PJ.aberto = {};
  pjEl("pj-desenho").replaceChildren(); pjEl("pj-desenho-det").open = false;
  pjEl("pj-resultado").replaceChildren(); pjEl("pj-etapas").replaceChildren();   // não mostrar as escolhas da máquina anterior enquanto carrega
  pjEl("pj-maq-titulo").textContent = m ? (m.nome || `Grua ${m.numero}`) : "Nova máquina";
  pjEl("pj-maq-sub").textContent = edita ? "Cada escolha confere o encaixe e recalcula a lista." : "Somente leitura.";
  pjEl("pj-maq-nome").value = PJ.maq.nome; pjEl("pj-maq-nome").disabled = !edita;
  document.querySelectorAll('input[name="pj-inicio"]').forEach(r => { r.checked = r.value === c.inicio; r.disabled = !edita; });
  pjEl("pj-btn-salvar-maq").hidden = !edita; pjEl("pj-btn-ref").hidden = !edita;
  mostrarRefAtual();
  pjView("maquina");
  if (c.modelo) await carregarModeloPj(c.modelo);
  renderEtapas(); recalcularPj(true);
}

function mostrarRefAtual() { pjEl("pj-ref-atual").replaceChildren(refProjeto(PJ.maq.projeto_ref)); }

async function carregarModeloPj(modelo) {
  const j = await projPost("configurador_opcoes", { modelo });
  PJ.mod = j.ok ? j : null;
  if (!j.ok) pjStatus("Erro: " + j.error);
}

const pjPeca = codigo => (PJ.mod?.pecas || []).find(p => p.codigo === codigo) || null;
const pjEncaixa = (sno, snu) => {
  const b = (sno || []).map(s => String(s).toUpperCase()), c = (snu || []).map(s => String(s).toUpperCase());
  return !b.length || !c.length ? null : c.some(f => b.includes(f));
};
const pjRotulo = p => `${p.codigo_exibicao || p.codigo} · ${p.descricao || ""}${p.heff_m != null ? ` (útil ${fmtM(p.heff_m)})` : ""}`;
const numLancaTxt = v => { const s = String(v ?? "").trim().replace(/m$/i, "").replace(",", "."); return s && !isNaN(Number(s)) ? Number(s) : null; };
const pjFamilias = (c, tb) => [...new Set([tb, ...c.torres.map(t => pjPeca(t.codigo))].filter(Boolean)
  .map(p => String(p.torre_tipo || "").toUpperCase()).filter(Boolean))];

// Select de peças: as que encaixam no vizinho já escolhido primeiro; as outras ficam separadas (o servidor recusa)
function selectPecas(id, pecas, valor, vizinho, lado) {
  const s = document.createElement("select"); s.id = id; s.disabled = !PJ.maq.edita;
  envOpcao(s, "", "Escolha");
  const temViz = vizinho && vizinho.length;
  const fit = p => !temViz ? null : lado === "acima" ? pjEncaixa(vizinho, p.snu) : pjEncaixa(p.sno, vizinho);
  const grupos = { true: [], null: [], false: [] };
  pecas.forEach(p => grupos[String(fit(p))].push(p));
  [["true", "Encaixam"], ["null", temViz ? "Sem dado de encaixe" : "Peças"], ["false", "Não encaixam"]].forEach(([k, t]) => {
    if (!grupos[k].length) return;
    const og = document.createElement("optgroup"); og.label = t;
    grupos[k].forEach(p => envOpcao(og, p.codigo, pjRotulo(p)));
    s.appendChild(og);
  });
  s.value = valor || "";
  return s;
}

function etapa(titulo, ...filhos) {
  const f = eqEl("fieldset", "pj-etapa"); f.appendChild(eqEl("legend", "", titulo));
  filhos.forEach(x => x && f.appendChild(x)); return f;
}
const pjLbl = (t, el) => { const w = eqEl("label", "pj-campo"); w.append(eqEl("span", "", t), el); return w; };
function pjMudou() {
  const foco = document.activeElement?.id;
  renderEtapas();
  if (foco) pjEl(foco)?.focus({ preventScroll: true });   // tocar em + várias vezes seguidas não perde o lugar
  recalcularPj();
}
function pjCheck(id, texto, marcado, aoMudar) {
  const i = document.createElement("input"); i.type = "checkbox"; i.id = id; i.checked = !!marcado; i.disabled = !PJ.maq.edita;
  i.addEventListener("change", () => aoMudar(i.checked));
  const l = eqEl("label", "cad-check"); l.append(i, document.createTextNode(" " + texto)); return l;
}
function pjQtd(valor, minimo, rotulo, aoMudar) {
  const n = document.createElement("input"); n.type = "number"; n.min = String(minimo); n.step = "1"; n.value = valor; n.className = "pj-qtd";
  n.disabled = !PJ.maq.edita; n.setAttribute("aria-label", rotulo);
  n.addEventListener("change", () => aoMudar(Math.max(minimo, parseInt(n.value, 10) || minimo)));
  return n;
}
function pjTirar(aoTirar) { const x = eqEl("button", "pj-link", "Tirar"); x.type = "button"; x.hidden = !PJ.maq.edita; x.addEventListener("click", aoTirar); return x; }

// ---------- Torres: lista com − / + (v7.2.0) ----------
// c.torres = pilha de baixo para cima [{codigo, qtd}]. Um vão = [sno de baixo, snu de cima].
const pjVaos = (torres, snoBase, snuTopo) => Array.from({ length: torres.length + 1 }, (_, i) =>
  [i > 0 ? pjPeca(torres[i - 1].codigo)?.sno : snoBase, i < torres.length ? pjPeca(torres[i].codigo)?.snu : snuTopo]);
// A peça cabe no vão? 2 = encaixa dos dois lados; 1 = serve (um lado confirmado: o outro sem dado, ou o vão ainda está
// aberto porque os vizinhos não encaixam entre si); 0 = não serve; null = não há dado para conferir
function pjCabe(p, [sno, snu]) {
  const b = pjEncaixa(sno, p.snu), t = pjEncaixa(p.sno, snu);
  if (b === null && t === null) return null;
  if (b && t) return 2;
  return (b === false || t === false) && pjEncaixa(sno, snu) !== false ? 0 : b || t ? 1 : 0;
}
// Melhor posição para a peça; empate = ponta em que se está montando (por cima: a de baixo; por baixo: a de cima)
function pjMelhorVao(p, c, snoBase, snuTopo) {
  let melhor = { nota: null, i: c.inicio === "cima" ? 0 : c.torres.length };
  const vs = pjVaos(c.torres, snoBase, snuTopo).map((v, i) => ({ nota: pjCabe(p, v), i }));
  if (c.inicio !== "cima") vs.reverse();
  vs.forEach(v => { if (v.nota != null && (melhor.nota == null || v.nota > melhor.nota)) melhor = v; });
  return melhor;
}
function listaTorres(c, tramos, snoBase, snuTopo, ed, preferida) {
  const pref = p => String(p.torre_tipo || "").toUpperCase() === String(preferida || "-").toUpperCase();
  c.torres = c.torres.filter(t => t.codigo && t.qtd > 0);
  const box = eqEl("div", "pj-torres"), grupos = { sim: [], semDado: [], nao: [] };
  const qtdDe = cod => c.torres.reduce((n, t) => n + (t.codigo === cod ? Number(t.qtd) : 0), 0);
  // Entrada que o − e o + mexem: a mais perto da ponta em que se está montando
  const entrada = cod => c.inicio === "cima" ? c.torres.findIndex(t => t.codigo === cod) : c.torres.map(t => t.codigo).lastIndexOf(cod);
  const muda = (p, n) => {
    const i = entrada(p.codigo), d = n - qtdDe(p.codigo);
    if (!d) return;
    if (i < 0) c.torres.splice(pjMelhorVao(p, c, snoBase, snuTopo).i, 0, { codigo: p.codigo, qtd: n });
    else if (n <= 0) c.torres = c.torres.filter(t => t.codigo !== p.codigo);
    else { c.torres[i].qtd = Number(c.torres[i].qtd) + d; if (c.torres[i].qtd <= 0) c.torres.splice(i, 1); }
    pjMudou();
  };
  [...tramos].sort((a, b) => (a.torre_subclasse === "adaptador") - (b.torre_subclasse === "adaptador") || pref(b) - pref(a)
    || String(a.torre_tipo || "").localeCompare(String(b.torre_tipo || ""), "pt-BR", { numeric: true }) || (b.heff_m || 0) - (a.heff_m || 0))
    .forEach(p => {
      const n = qtdDe(p.codigo), i = entrada(p.codigo);
      if (!ed && !n) return;
      // Já na pilha: confere com os vizinhos dela; fora: procura um vão
      const v = n ? pjCabe(p, [i > 0 ? pjPeca(c.torres[i - 1].codigo)?.sno : snoBase, i < c.torres.length - 1 ? pjPeca(c.torres[i + 1].codigo)?.snu : snuTopo])
                  : pjMelhorVao(p, c, snoBase, snuTopo).nota;
      const linha = eqEl("div", "pj-tl" + (n ? " tem" : "")); linha.dataset.codigo = p.codigo;
      const txt = eqEl("div", "pj-tl-txt");
      txt.append(eqEl("strong", "", String(p.descricao || p.codigo).replace(/\s*-\s*C[ÓO]D\..*$/i, "")),
        eqEl("span", "", `${p.codigo_exibicao || p.codigo} · útil ${p.heff_m != null ? fmtM(p.heff_m) : "informe"}${pref(p) ? " · torre preferida" : ""}`));
      const unica = pjEncaixa(p.sno, p.snu) === false;   // adaptador: não encaixa nele mesmo
      const bt = (t, id, rot, off, f) => { const b = eqEl("button", "pj-tl-bt", t); b.type = "button"; b.id = `${id}-${p.codigo}`;
        b.disabled = !ed || off; b.setAttribute("aria-label", `${rot} ${p.descricao || p.codigo}`); b.addEventListener("click", f); return b; };
      const q = document.createElement("input"); q.type = "number"; q.min = "0"; q.step = "1"; q.inputMode = "numeric"; q.value = n; q.id = `pj-tq-${p.codigo}`;
      q.disabled = !ed; q.setAttribute("aria-label", `Quantidade de ${p.descricao || p.codigo}`);
      q.addEventListener("focus", () => q.select());
      q.addEventListener("change", () => { const x = Math.max(0, parseInt(q.value, 10) || 0); muda(p, unica ? Math.min(1, x) : x); q.value = qtdDe(p.codigo); });
      linha.append(txt, bt("−", "pj-tm", "Tirar uma", !n, () => muda(p, n - 1)), q, bt("+", "pj-ta", "Acrescentar uma", unica && n >= 1, () => muda(p, n + 1)));
      grupos[v == null ? "semDado" : v ? "sim" : "nao"].push({ linha, n });
    });
  const poe = (k, titulo, recolhe) => {
    const g = grupos[k]; if (!g.length) return;
    const corpo = recolhe ? document.createElement("details") : eqEl("div");
    corpo.className = "pj-tl-grupo pj-tl-" + k;
    corpo.appendChild(eqEl(recolhe ? "summary" : "p", "pj-tl-tit", `${titulo} (${g.length})`));
    g.forEach(x => corpo.appendChild(x.linha));
    if (recolhe) {
      corpo.open = !!PJ.aberto?.[k] || g.some(x => x.n);
      corpo.addEventListener("toggle", () => { PJ.aberto = { ...PJ.aberto, [k]: corpo.open }; });
    }
    box.appendChild(corpo);
  };
  if (!tramos.length) box.appendChild(eqEl("p", "secao-info", "Escolha o modelo da grua para ver as torres."));
  const semVizinho = !grupos.sim.length && !grupos.nao.length;
  if (ed && tramos.length && semVizinho) box.appendChild(eqEl("p", "secao-info", "Escolha a grua ou a torre base para separar as torres que encaixam."));
  poe("sim", "Compatíveis", false);
  poe("semDado", semVizinho ? "Torres" : "Sem dado de encaixe", !semVizinho);
  poe("nao", "Não compatíveis", true);
  if (!ed && !c.torres.length) box.appendChild(eqEl("p", "secao-info", "Nenhuma torre."));
  // Ordem de montagem: só interessa com mais de um tipo
  if (c.torres.length > 1) {
    box.appendChild(eqEl("p", "pj-tl-tit", "Ordem (de cima para baixo)"));
    const ol = eqEl("ol", "pj-ordem");
    c.torres.map((t, i) => i).reverse().forEach(i => {
      const t = c.torres[i], p = pjPeca(t.codigo), li = eqEl("li");
      li.appendChild(eqEl("span", "", `${t.qtd} × ${String(p?.descricao || t.codigo).replace(/\s*-\s*C[ÓO]D\..*$/i, "")}`));
      const troca = (d, s, rot) => { const b = eqEl("button", "pj-tl-bt", s); b.type = "button"; b.disabled = !ed || !c.torres[i + d]; b.setAttribute("aria-label", rot);
        b.addEventListener("click", () => { [c.torres[i], c.torres[i + d]] = [c.torres[i + d], c.torres[i]]; pjMudou(); }); return b; };
      if (ed) li.append(troca(1, "↑", "Subir"), troca(-1, "↓", "Descer"));
      ol.appendChild(li);
    });
    box.appendChild(ol);
  }
  return box;
}
// "10 elementos de torre · 53,97 m": torre base + torres + adaptadores + asa; a altura é a do servidor (até o topo da torre)
// A altura que se usa no dia a dia é a do gancho; sem o dado do modelo, mostra a do topo da torre dizendo que é ela.
// O dado do gancho vem da planilha, arredondada a 0,1 m: mostrar mais casas seria falsa precisão.
const fmtGancho = v => `${(Math.round(v * 10) / 10).toFixed(1).replace(".", ",")} m`;
const textoAltura = r => r.gancho_m != null ? `gancho a ${fmtGancho(r.gancho_m)}` : r.altura_m == null ? "altura: informe os dados que faltam" : `topo da torre a ${fmtM(r.altura_m)}`;
function dicaTorres(c, altura) {
  if (pjAuto(c)) return `automontável · ${altura}`;
  const n = (c.torre_base ? 1 : 0) + (c.torre_base && c.torre_base_2 ? 1 : 0) + (c.torres || []).reduce((s, t) => s + (t.codigo ? Number(t.qtd) || 0 : 0), 0) + (c.asa ? 1 : 0);
  return `${n} ${n === 1 ? "elemento" : "elementos"} de torre · ${altura}`;
}

function renderEtapas() {
  const c = PJ.maq.config, box = pjEl("pj-etapas"); box.replaceChildren();
  const pecas = PJ.mod?.pecas || [];
  const modelo = PJ.opc.modelos.find(m => m.aba === c.modelo) || {};
  const aceitas = modelo.torres_aceitas || [], auto = !!modelo.automontavel;
  document.querySelector(".pj-inicio").hidden = auto;   // sem torre por elementos não há por onde começar
  const baseNome = (PJ.mod?.bases || []).find(b => b.nome === c.base) || null;
  // Base com versões (estacionária / sobre trilho): vale a escolhida; sem escolha, só o encaixe comum às versões
  const variantes = baseNome?.variantes || [];
  const varEsc = variantes.length > 1 ? variantes.find(v => v.variante === c.base_variante) || null : null;
  const base = baseNome && varEsc ? { ...baseNome, ...varEsc } : baseNome;
  const tb1 = pjPeca(c.torre_base), tb2 = tb1 && pjPeca(c.torre_base_2), tb = tb2 || tb1;   // tb = a de cima: é nela que a torre encaixa
  const ed = PJ.maq.edita;
  const excede = PJ.calc?.resumo?.torres?.situacao === "excede";   // passou do máximo de torres: ancorada e telescopada

  // Grua: modelo e lança
  const mod = document.createElement("select"); mod.id = "pj-modelo"; mod.disabled = !ed;
  envOpcao(mod, "", "Escolha o modelo"); PJ.opc.modelos.forEach(m => envOpcao(mod, m.aba, m.aba)); mod.value = c.modelo || "";
  mod.addEventListener("change", async () => {
    ["desenho_versao", "desenho_lanca", "curva", "curva_lanca"].forEach(k => { delete c[k]; });
    c.modelo = mod.value; c.lanca_m = null; c.base = ""; c.base_variante = ""; c.lastro_t = null;
    if (c.modelo) await carregarModeloPj(c.modelo); else PJ.mod = null;
    // Grua que leva a asa: já entra a da torre preferida, se houver uma só
    const m = PJ.opc.modelos.find(x => x.aba === c.modelo) || {};
    const asas = m.asa_padrao ? (PJ.mod?.pecas || []).filter(p => p.torre_subclasse === "telescopagem" && p.torre_tipo === m.torre_preferida) : [];
    c.asa = asas.length === 1 ? asas[0].codigo : ""; PJ.calc = null;
    delete c.gancho_digitado;
    pjMudou();
  });
  const lan = document.createElement("select"); lan.id = "pj-lanca"; lan.disabled = !ed || !c.modelo;
  envOpcao(lan, "", "Escolha a lança");
  (modelo.lancas || []).map(numLancaTxt).filter(x => x != null).sort((a, b) => a - b)
    .forEach(l => envOpcao(lan, l, `${String(l).replace(".", ",")} m`));
  lan.value = c.lanca_m ?? "";
  lan.addEventListener("change", () => { c.lanca_m = lan.value === "" ? null : Number(lan.value); ["desenho_lanca", "curva", "curva_lanca"].forEach(k => { delete c[k]; }); pjMudou(); });
  const grua = etapa("Grua", pjLbl("Modelo", mod), pjLbl("Lança", lan),
    auto ? eqEl("p", "secao-info", "Automontável: base e torre próprias, sem montagem por elementos.") : c.modelo ? eqEl("p", "secao-info", aceitas.length ? `Aceita torres: ${aceitas.join("; ")}` : "Famílias de torre da grua: informe") : null);

  // Telescopagem: asa (encaixa sob a grua) e gaiola (abraça a família das torres)
  const telLb = pjCheck("pj-telesc", modelo.asa_dispensada ? "Grua telescopável (gaiola)" : "Grua telescopável (asa e gaiola)", c.telescopagem, v => {
    c.telescopagem = v; if (!v) { if (!modelo.asa_padrao) c.asa = ""; c.gaiola = ""; } pjMudou();
  });
  if (excede || c.ancorada) telLb.querySelector("input").disabled = true;
  let asaSel = null, gaiSel = null;
  const comAdaptador = c.torres.some(t => pjPeca(t.codigo)?.torre_subclasse === "adaptador");
  if ((c.telescopagem || modelo.asa_padrao) && (!modelo.asa_dispensada || c.asa || comAdaptador)) {
    asaSel = selectPecas("pj-asa", pecas.filter(p => p.torre_subclasse === "telescopagem"), c.asa, aceitas, "abaixo");
    if (!c.telescopagem || modelo.asa_dispensada || comAdaptador) asaSel.options[0].text = "Sem asa";
    asaSel.addEventListener("change", () => { c.asa = asaSel.value; pjMudou(); });
  }
  if (c.telescopagem) {
    const fams = pjFamilias(c, tb);
    gaiSel = selectPecas("pj-gaiola", pecas.filter(p => p.torre_subclasse === "gaiola"), c.gaiola, fams.length ? fams : null, "acima");
    gaiSel.addEventListener("change", () => { c.gaiola = gaiSel.value; pjMudou(); });
  }
  const telesc = etapa("Telescopagem", telLb, asaSel && pjLbl("Elemento asa", asaSel), gaiSel && pjLbl("Gaiola de telescopagem", gaiSel),
    modelo.asa_padrao ? eqEl("p", "secao-info", "A configuração padrão desta grua leva a asa. Dá para tirar.")
      : modelo.asa_dispensada && c.telescopagem ? eqEl("p", "secao-info", "Esta grua não usa torre asa: a gaiola acopla na mesa de giro.") : null,
    excede ? eqEl("p", "secao-info", "Passou do máximo de torres: telescopada.") : c.ancorada ? eqEl("p", "secao-info", "Ancorada: a gaiola é obrigatória.") : null);

  // Torres e adaptadores: nos dados de baixo para cima; na tela, na ordem de montagem escolhida
  const tramos = pecas.filter(p => ["torre", "adaptador"].includes(p.torre_subclasse));
  const topoSnu = c.asa && pjPeca(c.asa) ? pjPeca(c.asa).snu : aceitas;
  // Torre base ainda não resolvida: não dá para conferir o encaixe por baixo
  const semTb = !tb && (c.sem_torre_base || base?.torre_base === "dispensada");
  const torres = etapa("Torres e adaptadores", listaTorres(c, tramos, tb ? tb.sno : semTb ? base?.sno : null, topoSnu, ed, modelo.torre_preferida));

  // Torre base
  const bases = pecas.filter(p => p.torre_subclasse === "base");
  const tbSel = c.inicio === "cima"
    ? selectPecas("pj-torre-base", bases, c.torre_base, tb2 ? tb2.snu : c.torres.length ? pjPeca(c.torres[0].codigo)?.snu : topoSnu, "abaixo")
    : selectPecas("pj-torre-base", bases, c.torre_base, base?.sno, "acima");
  // Regra do carro inferior: 500HC usa-se sem torre base; 630 EC-H exige; nos outros é escolha de quem configura
  const regraTb = base?.torre_base || null;
  if (regraTb !== "obrigatoria") tbSel.options[0].after(new Option("Sem torre base (a torre vai direto na base)", "sem"));
  if (!c.torre_base && (regraTb === "dispensada" || (c.sem_torre_base && regraTb !== "obrigatoria"))) tbSel.value = "sem";
  tbSel.addEventListener("change", () => { c.sem_torre_base = tbSel.value === "sem"; c.torre_base = c.sem_torre_base ? "" : tbSel.value; if (!c.torre_base) c.torre_base_2 = ""; pjMudou(); });
  // Duas torres base empilhadas (ex.: 140HC-S embaixo e 140HC em cima, no carro 140HC)
  let tb2Sel = null;
  if (tb1) {
    tb2Sel = selectPecas("pj-torre-base-2", bases, c.torre_base_2, tb1.sno, "acima"); tb2Sel.options[0].text = "Nenhuma";
    tb2Sel.addEventListener("change", () => { c.torre_base_2 = tb2Sel.value; pjMudou(); });
  }
  const torreBase = etapa("Torre base", tbSel, tb2Sel && pjLbl("Segunda torre base, em cima da primeira (opcional)", tb2Sel), regraTb ? eqEl("p", "secao-info", regraTb === "dispensada"
    ? "Este carro inferior se usa sem torre base." : "Este carro inferior exige torre base.") : null);

  // Base: carro inferior, chumbador ou cruciforme (Base de Dados Grua + dados de encaixe)
  const bs = document.createElement("select"); bs.id = "pj-base"; bs.disabled = !ed || !c.modelo;
  envOpcao(bs, "", c.modelo ? "Escolha a base" : "Escolha o modelo antes");
  // Encaixe com o que está em cima dela: a primeira torre base ou, sem torre base, a primeira torre. A que não encaixa não se escolhe
  const acima = tb1 || (c.sem_torre_base && c.torres.length ? pjPeca(c.torres[0].codigo) : null);
  const cabeBase = b => {
    if (!tb1 && c.sem_torre_base && b.torre_base === "obrigatoria") return "exige torre base";
    return acima && pjEncaixa(b.sno, acima.snu) === false ? "não encaixa" : "";
  };
  const gruposB = ["Encaixam", "Não encaixam"].map(t => { const g = document.createElement("optgroup"); g.label = acima || c.sem_torre_base ? t : "Bases"; return g; });
  (PJ.mod?.bases || []).forEach(b => {
    const nao = cabeBase(b), g = gruposB[nao ? 1 : 0];
    envOpcao(g, b.nome, (nao ? `${nao}: ` : "") + (b.rotulo || b.nome) + ((b.variantes || []).length > 1 ? ` (${b.variantes.map(v => v.variante).join(" ou ")})`
    : b.heff_m != null ? ` (útil ${fmtM(b.heff_m)})` : " (informe os dados)"));
    if (nao && b.nome !== c.base) g.lastElementChild.disabled = true;   // a já escolhida continua visível, com a pendência
  });
  gruposB.forEach(g => g.childElementCount && bs.appendChild(g));
  bs.value = c.base || "";
  bs.addEventListener("change", () => { c.base = bs.value; c.base_variante = ""; c.lastro_t = null; pjMudou(); });
  let versaoSel = null;
  if (variantes.length > 1) {
    versaoSel = document.createElement("select"); versaoSel.id = "pj-base-versao"; versaoSel.disabled = !ed;
    envOpcao(versaoSel, "", "Escolha a versão");
    variantes.forEach(v => envOpcao(versaoSel, v.variante, v.variante + (v.heff_m != null ? ` (útil ${fmtM(v.heff_m)})` : " (informe os dados)")));
    versaoSel.value = varEsc ? varEsc.variante : "";
    versaoSel.addEventListener("change", () => { c.base_variante = versaoSel.value; pjMudou(); });
  }
  const lastros = (PJ.mod?.lastros || []).filter(l => !l.base || eqNorm(l.base) === eqNorm(c.base));
  let lastroSel = null;
  if (c.base && lastros.length) {
    lastroSel = document.createElement("select"); lastroSel.id = "pj-lastro"; lastroSel.disabled = !ed;
    envOpcao(lastroSel, "", "Sem lastro");
    [...new Set(lastros.map(l => l.lastro_t))].sort((a, b) => a - b).forEach(t => envOpcao(lastroSel, t, `${String(t).replace(".", ",")} t`));
    lastroSel.value = c.lastro_t ?? "";
    lastroSel.addEventListener("change", () => { c.lastro_t = lastroSel.value === "" ? null : Number(lastroSel.value); pjMudou(); });
  }
  const baseEt = etapa("Carro inferior ou chumbador", bs, versaoSel && pjLbl("Versão", versaoSel), lastroSel && pjLbl("Lastro", lastroSel),
    base && cabeBase(base) ? eqEl("p", "env-aviso", `Esta base ${cabeBase(base)}${cabeBase(base) === "não encaixa" ? " na peça de cima" : ""}: troque a base ou a torre base.`) : null,
    base ? eqEl("p", "secao-info", variantes.length > 1 && !varEsc ? "Escolha a versão: estacionária ou sobre trilho (a altura útil muda)"
      : base.movel == null ? "Móvel ou estacionária: informe" : base.movel ? "Móvel (sobre trilho)" : "Estacionária") : null);

  // Opcionais: ancoragem (quadros pela família da torre) e peças avulsas (rádio, trilhos, vigas…)
  const ancLb = pjCheck("pj-ancorada", "Ancorada", c.ancorada, v => { c.ancorada = v; if (!v) c.quadros = []; pjMudou(); });
  if (excede) ancLb.querySelector("input").disabled = true;
  const fams = pjFamilias(c, tb);
  const quadrosBox = eqEl("div", "pj-opcionais");
  if (c.ancorada) {
    const qs = quadrosPj(fams);
    if (!qs.length) quadrosBox.appendChild(eqEl("p", "secao-info", fams.length ? `Nenhum quadro de ancoragem cadastrado para ${fams.join("; ")}.` : "Escolha as torres para ver os quadros."));
    qs.forEach(q => {
      const it = c.quadros.find(x => x.id === q.id);
      const l = eqEl("div", "pj-torre");
      const txt = eqEl("div", "pj-tl-txt"), base = q.pecas.filter(k => !k.opcional), ref = q.pecas.filter(k => k.opcional), n = it?.qtd || 0;
      const lista = ks => ks.map(k => `${k.qtd ?? "?"} × ${k.nome}${k.codigo_c ? ` ${k.codigo_c}` : " (informe o código)"}`).join(" + ");
      txt.append(eqEl("strong", "", `Quadro completo ${q.classe}`), eqEl("span", "", base.length ? `Cada quadro: ${lista(base)}` : "Informe as peças em Cadastros → Quadros de ancoragem"));
      const muda = v => { c.quadros = c.quadros.filter(x => x.id !== q.id); if (v) c.quadros.push({ id: q.id, classe: q.classe, qtd: v, ...(it?.reforco ? { reforco: true } : {}) }); pjMudou(); };
      l.append(txt, pjQtd(n, 0, `Quadros ${q.classe}`, muda));
      if (n && ref.length) txt.appendChild(pjCheck(`pj-reforco-${q.id}`, `Com reforços (opcional): ${lista(ref)} por quadro`, it.reforco, v => { it.reforco = v; pjMudou(); }));
      quadrosBox.appendChild(l);
    });
  }
  if (c.ancorada && ed) {   // lembrete: vigas/tirantes e sapatas não são obrigatórios, mas costumam faltar
    const add = (id, rotulo, ls) => {
      const s = document.createElement("select"); s.id = id; envOpcao(s, "", ls.length ? "Acrescentar…" : "Nenhuma no cadastro: use a busca abaixo"); ls.forEach(p => envOpcao(s, p.codigo, p.descricao)); s.disabled = !ls.length;
      s.addEventListener("change", () => {
        const p = ls.find(x => x.codigo === s.value), ja = c.opcionais.find(o => o.codigo === s.value); if (!p) return;
        if (ja) ja.qtd++; else c.opcionais.push({ codigo: p.codigo, codigoExib: p.codigo_exibicao, descricao: p.descricao, qtd: 1 }); pjMudou();
      });
      return pjLbl(rotulo, s);
    };
    const an = PJ.mod?.ancoragem || [];
    quadrosBox.append(add("pj-anc-viga", "Vigas ou tirantes (opcional)", an.filter(p => !p.sapata)), add("pj-anc-sapata", "Sapatas (opcional)", an.filter(p => p.sapata)));
  }
  const opcBox = eqEl("div", "pj-opcionais");
  c.opcionais.forEach((o, i) => {
    const l = eqEl("div", "pj-torre");
    l.append(eqEl("span", "", `${o.codigoExib || o.codigo} · ${o.descricao || ""}`),
      pjQtd(o.qtd, 1, "Quantidade", v => { o.qtd = v; recalcularPj(); }), pjTirar(() => { c.opcionais.splice(i, 1); pjMudou(); }));
    opcBox.appendChild(l);
  });
  let busca = null;
  if (ed) {
    busca = eqEl("div", "pj-busca");
    const inp = document.createElement("input"); inp.type = "search"; inp.id = "pj-opc-busca";
    inp.placeholder = "Buscar peça (rádio, trilho, viga…) por código ou descrição";
    const res = eqEl("div", "cad-sugestoes");
    let t = null;
    inp.addEventListener("input", () => {
      clearTimeout(t);
      t = setTimeout(async () => {
        res.replaceChildren(); if (inp.value.trim().length < 2) return;
        const j = await projPost("peca_buscar", { busca: inp.value, familias: pjFamilias(c, tb) });
        (j.pecas || []).forEach(p => {
          const b = eqEl("button", "cad-sugestao", `${p.codigo_exibicao || p.codigo} · ${p.descricao || ""}${p.motivo ? ` — ${p.motivo}` : ""}`); b.type = "button"; b.disabled = !!p.motivo;
          b.addEventListener("click", () => { c.opcionais.push({ codigo: p.codigo, codigoExib: p.codigo_exibicao, descricao: p.descricao, qtd: 1 }); pjMudou(); });
          res.appendChild(b);
        });
        if (j.ok && !j.pecas.length) res.appendChild(eqEl("div", "env-sub", "Nenhuma peça."));
      }, 350);
    });
    busca.append(inp, res);
  }
  const opcionais = etapa("Opcionais", ancLb, excede ? eqEl("p", "secao-info", "Passou do máximo de torres: ancorada.") : null, quadrosBox, eqEl("p", "pj-sub", "Outras peças"), opcBox, busca);

  let alturaAuto = null;
  if (auto) {   // a altura sai do catálogo: não há de onde calcular
    const h = document.createElement("input"); h.type = "number"; h.min = "0"; h.step = "0.1"; h.id = "pj-gancho"; h.disabled = !ed; h.value = c.gancho_digitado ?? "";
    h.addEventListener("change", () => { c.gancho_digitado = h.value === "" ? null : Number(h.value); recalcularPj(); });
    alturaAuto = etapa("Altura", pjLbl("Altura do gancho, em metros (catálogo da grua)", h));
  }
  const etapas = auto ? [grua, alturaAuto, etapa("Opcionais", opcBox, busca)] : c.inicio === "cima" ? [grua, telesc, torres, torreBase, baseEt, opcionais] : [baseEt, torreBase, torres, telesc, grua, opcionais];
  etapas.forEach(e => box.appendChild(e));
}

const pjAuto = c => !!(PJ.opc?.modelos || []).find(m => m.aba === c.modelo)?.automontavel;
function configLimpa() {
  const c = PJ.maq.config;
  if (pjAuto(c)) return { modelo: c.modelo, lanca_m: c.lanca_m ?? null, gancho_digitado: c.gancho_digitado ?? null, inicio: c.inicio, opcionais: c.opcionais.filter(o => o.codigo && o.qtd > 0) };
  return { ...c, torres: c.torres.filter(t => t.codigo), opcionais: c.opcionais.filter(o => o.codigo && o.qtd > 0), quadros: c.quadros.filter(q => q.qtd > 0) };
}

// Passou do máximo de torres: marca ancorada e telescopada. Voltou ao limite: desmarca só o que o app marcou (c.auto) e
// a telescopagem só se nada foi escolhido nela. Devolve true quando precisa calcular de novo.
function aplicarLimitePj(j) {
  const c = PJ.maq.config, ex = j.resumo.torres?.situacao === "excede", era = PJ.excede, a = { ...(c.auto || {}) }, antes = JSON.stringify(c);
  PJ.excede = ex;
  if (!PJ.maq.edita) return false;
  const modelo = PJ.opc.modelos.find(m => m.aba === c.modelo) || {};
  if (ex && !c.ancorada) { c.ancorada = true; a.ancorada = true; }
  if (!ex && a.ancorada) { c.ancorada = false; c.quadros = []; delete a.ancorada; }
  // Ancorada leva gaiola: telescopável junto; deixou de ser, desmarca se foi o app que marcou e nada foi escolhido à mão
  if (c.ancorada && !c.telescopagem) { c.telescopagem = true; a.telescopagem = true; }
  else if (!c.ancorada && a.telescopagem) {
    if ((!c.gaiola || c.gaiola === a.gaiola) && (!c.asa || modelo.asa_padrao || c.asa === a.asa)) { c.telescopagem = false; c.gaiola = ""; if (!modelo.asa_padrao) c.asa = ""; }
    delete a.telescopagem;
  }
  if (!c.telescopagem) { delete a.gaiola; delete a.asa; }
  const fams = pjFamilias(c, pjPeca(c.torre_base)), pecas = PJ.mod?.pecas || [], serve = p => (p.sno || []).some(f => fams.includes(String(f).toUpperCase()));
  if (c.telescopagem && fams.length) {
    // Gaiola: a que abraça a família das torres; mais de uma (63LC e 85LC), a que tem a família no nome
    let g = pecas.filter(p => p.torre_subclasse === "gaiola" && serve(p));
    if (g.length > 1) { const n = g.filter(p => fams.some(f => String(p.descricao).toUpperCase().includes(f))); if (n.length) g = n; }
    if (!c.gaiola && g.length === 1) { c.gaiola = g[0].codigo; a.gaiola = c.gaiola; }
    const asas = pecas.filter(p => p.torre_subclasse === "telescopagem" && fams.includes(String(p.torre_tipo || "").toUpperCase()));
    if (!c.asa && !modelo.asa_dispensada && asas.length === 1 && !c.torres.some(t => pjPeca(t.codigo)?.torre_subclasse === "adaptador")) { c.asa = asas[0].codigo; a.asa = c.asa; }
  }
  if (c.ancorada) {
    const precisa = j.resumo.torres?.quadros || 1, auto = c.quadros.find(q => q.auto);
    if (auto) auto.qtd = precisa;
    else if (!c.quadros.some(q => q.qtd > 0)) {
      const q = quadrosPj(fams)[0];
      if (q && fams.length) c.quadros = [{ id: q.id, classe: q.classe, qtd: precisa, auto: true }];
    }
  }
  if (Object.keys(a).length) c.auto = a; else delete c.auto;
  const mudou = JSON.stringify(c) !== antes;
  if (mudou || ex !== era) {
    const foco = document.activeElement?.id;
    renderEtapas();
    if (foco) pjEl(foco)?.focus({ preventScroll: true });
  }
  return mudou;
}
// Quadros que servem às famílias das torres; o da própria torre (não o da torre base) primeiro
function quadrosPj(fams) {
  const topo = String(pjPeca(PJ.maq.config.torres.at(-1)?.codigo)?.torre_tipo || "").toUpperCase(), tem = (q, f) => (q.torres || []).some(t => String(t).toUpperCase() === f);
  return (PJ.mod?.quadros || []).filter(q => !fams.length || fams.some(f => tem(q, f))).sort((a, b) => tem(b, topo) - tem(a, topo));
}

function recalcularPj(agora) {
  clearTimeout(PJ.timer);
  pjEl("pj-maq-dica").textContent = dicaTorres(PJ.maq.config, "calculando a altura…");
  PJ.timer = setTimeout(async () => {
    const seq = ++PJ.seq;
    const box = pjEl("pj-resultado");
    if (!box.childElementCount) box.appendChild(eqEl("p", "secao-info", "Calculando…"));
    const j = await projPost("configurador_calcular", { config: configLimpa() });
    if (seq !== PJ.seq) return;   // houve outra mudança no meio
    if (!j.ok) { box.replaceChildren(eqEl("p", "eq-aviso", "Erro: " + j.error)); pjEl("pj-maq-dica").textContent = dicaTorres(PJ.maq.config, "altura não calculada"); return; }
    PJ.calc = j;
    if (aplicarLimitePj(j)) { recalcularPj(true); return; }
    let est = null;
    if (j.pecas.length) { const e = await romPost("estoque_codigos", { codigos: j.pecas.map(p => p.codigo) }); if (e.ok) est = e; }
    if (seq !== PJ.seq) return;
    renderResultadoPj(j, est);
    carregarDesenhoPj();
  }, agora ? 0 : 400);
}

function renderResultadoPj(j, est) {
  const box = pjEl("pj-resultado"); box.replaceChildren();
  const v = j.validacao;
  const lim = j.resumo.torres;
  pjEl("pj-maq-dica").textContent = dicaTorres(PJ.maq.config, textoAltura(j.resumo)) + (["ok", "excede"].includes(lim?.situacao) ? ` · torres: ${textoTorres(lim)}` : "");
  box.appendChild(eqEl("p", v.valida ? "pj-ok" : "env-aviso", v.valida ? (j.resumo.automontavel ? "Configuração completa." : "Configuração completa: todas as peças encaixam.") : "Configuração com pendências:"));
  if (v.erros.length || v.informe.length) {
    const ul = eqEl("ul", "pj-pend");
    v.erros.forEach(e => ul.appendChild(eqEl("li", "pj-erro", e)));
    v.informe.forEach(e => ul.appendChild(eqEl("li", "pj-informe", e)));
    box.appendChild(ul);
  }
  box.appendChild(eqEl("h4", "", "Resumo"));
  box.appendChild(dlResumo(j.resumo));
  if (!j.resumo.automontavel) box.appendChild(eqEl("p", "secao-info", "Altura até o topo da torre = soma das alturas úteis (CAD-Planer). Altura do gancho = topo + a medida do modelo até o gancho, tirada do catálogo ou das planilhas (±0,1 m). Encaixar não quer dizer configuração aprovada pela estrutura."));
  if (j.pilha.length) {
    box.appendChild(eqEl("h4", "", "Pilha (de cima para baixo)"));
    const ol = eqEl("ol", "pj-pilha");
    let z = 0;
    const inicios = j.pilha.map(e => { const ini = z; z = e.heff_m == null || z == null ? null : z + e.heff_m * e.qtd; return ini; });
    j.pilha.map((e, i) => [e, inicios[i]]).reverse().forEach(([e, ini]) => {
      ol.appendChild(eqEl("li", "", `${e.qtd > 1 ? e.qtd + " × " : ""}${e.rotulo || e.papel}` +
        (e.heff_m != null ? ` · útil ${fmtM(e.heff_m)}` : " · altura útil: informe") + (ini != null ? ` · começa a ${fmtM(ini)}` : "")));
    });
    box.appendChild(ol);
  }
  box.appendChild(eqEl("h4", "", `Lista de peças (${j.pecas.length})`));
  if (est?.semSaldo) box.appendChild(eqEl("p", "env-aviso", "Estoque sem saldo lançado: a coluna Disponível fica vazia até a carga inicial do livro."));
  if (j.avisos.length) { const ul = eqEl("ul", "pj-pend"); j.avisos.forEach(a => ul.appendChild(eqEl("li", "pj-informe", a))); box.appendChild(ul); }
  const tab = eqEl("table", "pj-tabela"); tab.id = "pj-lista-pecas";
  const th = eqEl("tr"); ["Código", "Descrição", "Origem", "Qtd", "Disponível"].forEach(t => th.appendChild(eqEl("th", "", t)));
  tab.appendChild(th);
  j.pecas.forEach(p => {
    const tr = eqEl("tr");
    const s = est && !est.semSaldo ? est.status[p.codigo] : null;
    const disp = s ? s.disponivel : null;
    tr.append(eqEl("td", "", p.codigoExib), eqEl("td", "", p.descricao), eqEl("td", "", p.origens.join(", ")), eqEl("td", "", String(p.qtd)),
              eqEl("td", disp != null && disp < p.qtd ? "pj-falta" : "", disp == null ? "—" : String(disp)));
    tab.appendChild(tr);
  });
  const wrap = eqEl("div", "pj-tabela-wrap"); wrap.appendChild(tab); box.appendChild(wrap);
}

// ---------- Desenho da grua e gráfico de carga (maquina_desenho; o SVG vem pronto do servidor) ----------
// Entra como imagem de documento SVG lido à parte: só <svg>, sem script nem manipulador de evento
function svgSeguro(texto) {
  const d = new DOMParser().parseFromString(texto, "image/svg+xml"), s = d.documentElement;
  if (s.nodeName !== "svg" || d.querySelector("script, foreignObject, parsererror")) return null;
  [s, ...s.querySelectorAll("*")].forEach(e => [...e.attributes].forEach(a => { if (/^on/i.test(a.name) || (/href$/i.test(a.name) && !a.value.startsWith("#"))) e.removeAttribute(a.name); }));
  return document.importNode(s, true);
}
// c = configuração em edição (com as escolhas); null = só leitura (cartão da máquina)
function renderDesenho(box, j, c) {
  box.replaceChildren();
  const escolha = (id, rotulo, opcoes, valor, campo, num) => {
    const s = document.createElement("select"); s.id = id; envOpcao(s, "", "Escolha"); opcoes.forEach(o => envOpcao(s, o.v, o.t)); s.value = valor ?? "";
    s.addEventListener("change", () => { c[campo] = s.value === "" ? null : num ? Number(s.value) : s.value; carregarDesenhoPj(); });
    box.appendChild(pjLbl(rotulo, s));
  };
  const m = v => `${String(v).replace(".", ",")} m`, falta = l => l.length && box.appendChild(eqEl("p", "env-aviso", (c ? "" : "Pela Engenharia: ") + l.join("; ") + "."));
  const { desenho: d, grafico: g } = j;
  box.appendChild(eqEl("h4", "", "Desenho"));
  if (c && d.versoes.length) escolha("pj-des-versao", "Versão da grua no desenho", d.versoes.map(v => ({ v, t: v })), c.desenho_versao, "desenho_versao");
  if (c && d.lancas.length) escolha("pj-des-lanca", "Lança do desenho", d.lancas.map(v => ({ v, t: m(v) })), c.desenho_lanca, "desenho_lanca", true);
  falta(d.falta);
  if (d.svg) {
    const s = svgSeguro(d.svg), q = eqEl("div", "pj-svg"); if (s) q.appendChild(s); box.appendChild(q);
    const ab = eqEl("button", "pj-link", "Ampliar o desenho"); ab.type = "button";
    ab.addEventListener("click", () => { ab.textContent = q.classList.toggle("ampliado") ? "Reduzir o desenho" : "Ampliar o desenho"; }); box.appendChild(ab);
    if (d.sem.length) box.appendChild(eqEl("p", "secao-info", `Sem desenho no catálogo (caixa tracejada, na altura certa): ${d.sem.join("; ")}.`));
  }
  box.appendChild(eqEl("h4", "", "Gráfico de carga"));
  if (c && g.lancas.length) escolha("pj-curva-lanca", "Comprimento da curva", g.lancas.map(v => ({ v, t: m(v) })), c.curva_lanca, "curva_lanca", true);
  if (c && g.curvas.length) escolha("pj-curva", "Curva de carga", g.curvas.map(k => ({ v: k.id, t: k.rotulo })), c.curva, "curva", true);
  falta(g.falta);
  if (g.svg) {
    const s = svgSeguro(g.svg), q = eqEl("div", "pj-graf"), leitura = eqEl("p", "pj-graf-leitura", g.rotulo);
    box.append(leitura, q); if (!s) return; q.appendChild(s);
    // Passar o dedo ou o mouse: carga no raio, só nos pontos que existem na curva
    const { e, larg, rx, W } = g.escala, NS = "http://www.w3.org/2000/svg", mira = document.createElementNS(NS, "line");
    mira.setAttribute("stroke", "#7b8aa5"); mira.setAttribute("stroke-dasharray", "4 3"); mira.setAttribute("y1", "34"); mira.setAttribute("y2", "296"); mira.style.display = "none"; s.appendChild(mira);
    const fmtKg = v => v.toLocaleString("pt-BR");
    s.addEventListener("pointermove", ev => {
      const r = s.getBoundingClientRect(), raio = ((ev.clientX - r.left) * W / r.width - e) / larg * rx;
      const p = g.pontos.reduce((a, b) => Math.abs(b[0] - raio) < Math.abs(a[0] - raio) ? b : a);
      mira.setAttribute("x1", e + larg * p[0] / rx); mira.setAttribute("x2", e + larg * p[0] / rx); mira.style.display = "";
      leitura.textContent = `${m(p[0])}: ${fmtKg(p[1])} kg`;
    });
    s.addEventListener("pointerleave", () => { mira.style.display = "none"; leitura.textContent = g.rotulo; });
    const t = eqEl("table", "pj-tabela pj-carga"), l1 = eqEl("tr"); ["Raio", "Carga"].forEach(x => l1.appendChild(eqEl("th", "", x))); t.appendChild(l1);
    g.tabela.forEach(x => { const tr = eqEl("tr"); tr.append(eqEl("td", "", m(x.raio_m)), eqEl("td", "", `${fmtKg(x.carga_kg)} kg`)); t.appendChild(tr); });
    box.append(t, eqEl("p", "secao-info", "Curva do fabricante para a configuração padrão. Não substitui a verificação da Engenharia para a obra."));
  }
}
async function carregarDesenhoPj() {
  const box = pjEl("pj-desenho"), det = pjEl("pj-desenho-det"); if (!box || !det.open || !PJ.maq) return;
  const seq = PJ.seqDes = (PJ.seqDes || 0) + 1;
  if (!box.childElementCount) box.appendChild(eqEl("p", "secao-info", "Carregando o desenho…"));
  const j = await projPost("maquina_desenho", { config: configLimpa() });
  if (seq !== PJ.seqDes) return;
  if (!j.ok) { box.replaceChildren(eqEl("p", "eq-aviso", "Desenho não carregado: " + j.error)); return; }
  const foco = document.activeElement?.id;
  renderDesenho(box, j, PJ.maq.edita ? PJ.maq.config : null);
  if (foco && /^pj-(des|curva)/.test(foco)) pjEl(foco)?.focus({ preventScroll: true });
}

async function salvarMaquinaPj() {
  const m = PJ.maq;
  const j = await projPost("maquina_salvar", { id: m.id, cenario_id: m.cenario_id, nome: pjEl("pj-maq-nome").value, config: configLimpa(), projeto_ref: m.projeto_ref });
  if (!j.ok) { pjStatus("Não salva: " + j.error); return; }
  await abrirProjeto(PJ.dados.projeto.id, PJ.revId);
  pjStatus(`${j.maquina.nome} salva${j.resumo.valida ? "" : " com pendências"}.`);
}

// ---------- Sino: avisos por grupo ----------
const NOTIF = { lista: [], timer: null };
async function atualizarNotificacoes() {
  clearInterval(NOTIF.timer); NOTIF.timer = null;
  const sino = pjEl("btn-sino");
  if (!sino || sino.hidden || !AUTH.user) return;
  const j = await funcPost("projetos", "notificacoes_listar", {}, true);
  if (j.ok) {
    NOTIF.lista = j.notificacoes;
    const n = pjEl("sino-n"); n.hidden = !j.naoLidas; n.textContent = j.naoLidas > 9 ? "9+" : String(j.naoLidas);
    sino.setAttribute("aria-label", j.naoLidas ? `Avisos: ${j.naoLidas} não lido(s)` : "Avisos");
    if (!pjEl("sino-painel").hidden) renderNotificacoes();
  }
  NOTIF.timer = setInterval(atualizarNotificacoes, 120000);
}
function renderNotificacoes() {
  const box = pjEl("sino-lista"); box.replaceChildren();
  if (!NOTIF.lista.length) { box.appendChild(eqEl("p", "secao-info", "Nenhum aviso.")); return; }
  NOTIF.lista.forEach(n => {
    const b = eqEl("button", "sino-item" + (n.lida ? "" : " nao-lida")); b.type = "button";
    b.appendChild(eqEl("strong", "", n.titulo));
    b.appendChild(eqEl("span", "", `${n.texto || ""} · ${fmtDataHora(n.criado_em)}`));
    b.addEventListener("click", async () => {
      if (!n.lida) { await funcPost("projetos", "notificacoes_ler", { ids: [n.id] }, true); n.lida = true; }
      pjEl("sino-painel").hidden = true; pjEl("btn-sino").setAttribute("aria-expanded", "false");
      atualizarNotificacoes();
      if (n.projeto_id && nivelTela("projetos")) { showScreen("projetos"); abrirProjeto(n.projeto_id); }
    });
    box.appendChild(b);
  });
}

/* =========================
   PREÇO E TPU (v7.6.0) — função "precos"
   Repositório PÚBLICO: aqui só há desenho de tela. Campos, linhas, títulos e contas vêm prontos do banco; nada de fórmula,
   coeficiente ou valor neste arquivo. O que chega fica só na memória (PR): nunca em localStorage nem no Debug.
========================= */
const PR = { acesso: null, d: null, maq: null, extras: [], res: null, tpu: null, aba: "parametros", proposta: null };
const prPost = (modo, dados, semSinal) => funcPost("precos", modo, dados, semSinal);
function limparPrecos() { Object.assign(PR, { acesso: null, d: null, maq: null, extras: [], res: null, tpu: null, proposta: null }); Object.assign(MP, { pedido: null, d: null, defs: null, antes: null });
  ["mp-corpo", "pr-iss-corpo", "pr-corpo", "pr-tpu-corpo", "pj-preco-resumo", "pj-acao-extra"].forEach(i => pjEl(i)?.replaceChildren()); }
// Só pergunta a quem pode ter a permissão (Comercial e admin); a decisão é do banco
async function prAcesso() {
  if (PR.acesso) return PR.acesso;
  if (!ACESSO.papeis.some(p => p === "comercial" || p === "admin")) return (PR.acesso = { pode: false });
  const j = await prPost("me", {}, true);
  if (!j.ok) return { pode: false };   // falhou: pergunta de novo na próxima
  return (PR.acesso = { pode: !!j.pode, admin: !!j.admin });
}
const prBotao = (t, f, cls = "", id) => { const b = eqEl("button", cls, t); b.type = "button"; if (id) b.id = id; b.addEventListener("click", f); return b; };
const prNum = (v, casas = 4) => (v == null ? "—" : Number(v).toLocaleString("pt-BR", { maximumFractionDigits: casas }));
const prVersao = v => (v ? `${v.nome}${v.status === "rascunho" ? " (rascunho)" : v.vigente ? "" : " (anterior)"}` : "—");
// "1.500" é mil e quinhentos em R$, mas "1.125" num inflator ou percentual é decimal
const prLerNum = (v, ponto) => Number(ponto && !v.includes(",") ? v : v.replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", "."));
const prInfl = o => Object.values(o || {}).map(v => prNum(v)).join(" / ");
// Tabela simples: linhas = [[célula…]]; célula = texto ou elemento
function prTabela(cab, linhas, cls = "") {
  const w = eqEl("div", "pj-tabela-wrap"), t = eqEl("table", "pj-tabela pr-tab " + cls);
  if (cab) { const tr = eqEl("tr"); cab.forEach(c => tr.appendChild(eqEl("th", "", c))); const h = eqEl("thead"); h.appendChild(tr); t.appendChild(h); }
  const b = eqEl("tbody");
  linhas.forEach(l => { const tr = eqEl("tr", l.cls || ""); (l.cel || l).forEach(c => { const td = eqEl("td"); td.append(c instanceof Node ? c : String(c ?? "")); tr.appendChild(td); }); b.appendChild(tr); });
  t.appendChild(b); w.appendChild(t); return w;
}

// ---------- Resumo no projeto e na aprovação ----------
function prResumoProposta(j) {
  const box = eqEl("div", "pr-resumo");
  if (j.trava) box.appendChild(eqEl("p", "env-aviso", "A proposta não segue para a aprovação. " + j.trava + "."));
  const com = j.maquinas.filter(m => m.calculo), sem = j.maquinas.length - com.length;
  if (com.length) box.appendChild(prTabela(["Máquina", "Mensal", "Eventos", "Inflatores", "TPU"], com.map(m => [
    m.nome, m.calculo.total_mensal == null ? "pendente" : fmtBRL(m.calculo.total_mensal), m.calculo.total_eventos == null ? "pendente" : fmtBRL(m.calculo.total_eventos),
    prInfl(m.calculo.inflatores), `${prVersao(m.calculo.versao)} · ${m.calculo.criado_por}`]), "pr-prop"));
  j.maquinas.forEach(m => { if (m.iss_aviso) box.appendChild(eqEl("p", "env-aviso", `${m.nome}: ${m.iss_aviso}.`)); });
  if (sem) box.appendChild(eqEl("p", "secao-info", com.length ? `${sem} ${sem === 1 ? "máquina" : "máquinas"} ainda sem preço.` : "Nenhuma máquina com preço calculado."));
  return box;
}
async function prNoProjeto() {
  const box = pjEl("pj-preco-resumo"), id = PJ.dados?.projeto.id; box.hidden = true; box.replaceChildren(); PR.proposta = null;
  const a = await prAcesso(); if (!a.pode || PJ.dados?.projeto.id !== id) return;
  const j = await prPost("proposta", { projeto_id: id }, true); if (PJ.dados?.projeto.id !== id) return;
  box.hidden = false; box.appendChild(eqEl("h4", "", "Preço da última revisão"));
  if (!j.ok) { box.appendChild(eqEl("p", "env-aviso", "Não carregado: " + j.error)); return; }
  PR.proposta = j; box.appendChild(j.maquinas.length ? prResumoProposta(j) : eqEl("p", "secao-info", "Sem máquina nesta revisão."));
  document.querySelectorAll("#pj-revisao .pr-abrir").forEach(b => { b.hidden = false; });
}

// ---------- Tela de preço de uma máquina ----------
async function abrirPreco(m) {
  PR.maq = m; PR.res = null; PR.extras = []; pjStatus("Carregando o preço…");
  const j = await prPost("maquina", { maquina_id: m.id });
  if (!j.ok) { pjStatus("Preço não carregado: " + j.error); return; }
  PR.d = j; pjStatus(""); PR.extras = (j.digitado.extras || []).map(x => ({ ativo: x.ativo, qtd: x.qtd }));
  pjEl("pr-titulo").textContent = `Preço: ${m.nome || "Grua " + m.numero}`;
  pjEl("pr-sub").textContent = `${j.maquina.modelo || "Sem modelo"} · ${j.maquina.alvo.cenario_nome || "Cenário " + j.maquina.alvo.cenario} · R${j.maquina.alvo.revisao} · TPU: ${prVersao(j.versao)}`;
  renderPreco(); pjView("preco");
  if (j.atual) mostrarResultadoPr(j.atual.resultado, j.atual);
}
// Mensagem no topo e junto dos botões (no celular o topo fica fora da tela)
function prMsg(m) { pjStatus(m); const e = pjEl("pr-msg"); if (e) e.textContent = m || ""; }
const prCampo = id => pjEl("pr-c-" + id);
function lerPreco() {
  const e = {}; let erro = null;
  PR.d.campos.forEach(c => {
    if (c.auto) return;
    const el = prCampo(c.id), v = el.value.trim(); if (!v) return;
    if (c.tipo === "lista") { e[c.id] = v; return; }
    const n = prLerNum(v, c.un === "×" || c.un === "%");
    if (isNaN(n) || n < 0) { erro ||= { el, texto: `${c.rotulo}: número inválido` }; return; }
    e[c.id] = n;
  });
  return { e: { ...e, extras: PR.extras }, erro };
}
// Campo com condição ("se") só aparece quando vale; a mesma regra é conferida no banco
function visibilidadePr() {
  const { e } = lerPreco();
  PR.d.campos.forEach(c => {
    if (!c.se || c.auto) return;
    const ids = [].concat(c.se.campo), vale = "igual" in c.se ? e[ids[0]] === c.se.igual : ids.some(i => Number(e[i] || 0) > c.se.maior);
    prCampo(c.id).closest(".pj-campo").hidden = !vale;
  });
  if (pjEl("pr-iss")) pjEl("pr-iss").hidden = !PR.d.iss || e.regime === "RENTAL";   // RENTAL é sem serviço: sem ISS
}
function renderPreco() {
  const d = PR.d, m = d.maquina, box = pjEl("pr-corpo"); box.replaceChildren();
  const aviso = t => box.appendChild(eqEl("p", "env-aviso", t));
  if (d.versao.status === "rascunho") aviso("TPU em rascunho: dá para calcular e conferir, mas a proposta não segue para a aprovação até ela ser publicada.");
  if (d.mudou) aviso("A máquina mudou depois do último preço: calcule e salve de novo.");
  if (d.aproveitado) aviso("Campos preenchidos com o que foi usado na revisão anterior desta máquina: confira antes de salvar.");
  if (!m.valida) aviso("A configuração desta máquina ainda tem pendências na Engenharia.");
  const it = eqEl("details", "pr-itens"); it.open = !!m.sem_preco.length; it.appendChild(eqEl("summary", "", `Peças com preço: ${m.itens.length}` + (m.sem_preco.length ? ` · sem preço na TPU: ${m.sem_preco.length}` : "")));
  if (m.itens.length) it.appendChild(prTabela(["Qtd", "Item da TPU", "Vem de"], m.itens.map(i => [prNum(i.qtd), i.nome, i.de])));
  if (m.sem_preco.length) { it.appendChild(eqEl("p", "pj-sub", "Fora do preço, cotar à parte:")); const ul = eqEl("ul", "pj-pend"); m.sem_preco.forEach(x => ul.appendChild(eqEl("li", "pj-informe", `${prNum(x.qtd)} × ${x.nome}: ${x.nota}`))); it.appendChild(ul); }
  if (m.cobertos.length) { const ul = eqEl("ul", "pj-pend"); m.cobertos.forEach(x => ul.appendChild(eqEl("li", "", `${prNum(x.qtd)} × ${x.nome}: ${x.nota}`))); it.appendChild(ul); }
  // Itens da TPU que a máquina não traz sozinha
  const ex = eqEl("div", "pr-extras"), lista = eqEl("div"), sel = document.createElement("select"), qt = document.createElement("input"); sel.id = "pr-extra"; qt.id = "pr-extra-qtd"; qt.inputMode = "decimal"; qt.placeholder = "Qtd"; qt.className = "pj-qtd";
  sel.setAttribute("aria-label", "Item da TPU"); qt.setAttribute("aria-label", "Quantidade"); envOpcao(sel, "", "Acrescentar item da TPU"); d.extras.forEach(x => envOpcao(sel, x.id, x.nome));
  const desenha = () => { lista.replaceChildren(); PR.extras.forEach((x, i) => { const l = eqEl("p", "pr-extra", `${prNum(x.qtd)} × ${d.extras.find(k => k.id === x.ativo)?.nome || x.ativo} `); l.appendChild(prBotao("Tirar", () => { PR.extras.splice(i, 1); desenha(); prVelho(); }, "pj-link")); lista.appendChild(l); }); };
  const linha = eqEl("div", "pr-extra-linha"); linha.append(sel, qt, prBotao("Acrescentar", () => {
    const q = Number(qt.value.replace(",", ".")); if (!sel.value || !(q > 0)) { prMsg("Escolha o item e a quantidade."); return; }
    PR.extras.push({ ativo: sel.value, qtd: q }); sel.value = qt.value = ""; pjStatus(""); desenha(); prVelho(); }));
  ex.append(lista, linha); it.appendChild(ex); desenha(); box.appendChild(it);

  const form = eqEl("div", "pr-form"); form.id = "pr-form";
  [...new Set(d.campos.map(c => c.grupo))].forEach(g => {
    const cs = d.campos.filter(c => c.grupo === g), fs = eqEl("fieldset", "pj-etapa"); fs.appendChild(eqEl("legend", "", g));
    cs.forEach(c => {
      const l = eqEl("label", "pj-campo"); l.htmlFor = "pr-c-" + c.id; l.appendChild(eqEl("span", "", c.rotulo + (c.un ? ` (${c.un})` : "") + (c.obrig && !c.auto ? " *" : "")));
      const e = document.createElement(c.tipo === "lista" ? "select" : "input"); e.id = "pr-c-" + c.id;
      if (c.tipo === "lista") { envOpcao(e, "", "Escolha"); c.opcoes.forEach(o => envOpcao(e, o, o)); } else { e.inputMode = "decimal"; e.autocomplete = "off"; }
      const v = c.auto ? d.maquina[c.id] : d.digitado[c.id] ?? c.inicial;
      e.value = v == null ? "" : c.tipo === "lista" ? v : String(v).replace(".", ",");
      if (c.auto) { e.readOnly = true; e.tabIndex = -1; e.placeholder = "sem dado: peça à Engenharia"; } else e.addEventListener("input", () => { e.classList.remove("pr-falta"); visibilidadePr(); prVelho(); });
      l.appendChild(e); if (c.dica) l.appendChild(eqEl("small", "", c.dica)); fs.appendChild(l);
    });
    if (cs.some(c => c.obrig && !c.auto && c.tipo !== "lista" && c.inicial == null)) fs.appendChild(prBotao("Pôr 0 nos vazios deste bloco", () => {
      cs.forEach(c => { const e = prCampo(c.id); if (c.obrig && !c.auto && c.tipo !== "lista" && !e.value.trim() && !e.closest(".pj-campo").hidden) { e.value = "0"; e.classList.remove("pr-falta"); } }); visibilidadePr(); prVelho(); }, "pj-link"));
    form.appendChild(fs);
  });
  const caixaIss = eqEl("fieldset", "pj-etapa"); caixaIss.id = "pr-iss"; box.append(caixaIss, form); visibilidadePr(); desenhaIss(false);
  const ac = eqEl("div", "env-acoes pj-acoes"); ac.append(prBotao("Calcular", () => calcularPr(false), "", "pr-btn-calcular"), prBotao("Salvar preço", () => calcularPr(true), "pj-confirmar", "pr-btn-salvar")); const msg = eqEl("p", "pr-msg"); msg.id = "pr-msg"; msg.setAttribute("role", "status"); ac.appendChild(msg); box.appendChild(ac);
  const res = eqEl("div"); res.id = "pr-resultado"; box.appendChild(res);
  const h = eqEl("details", "pj-hist"); h.id = "pr-historico"; h.appendChild(eqEl("summary", "", `Preços salvos (${d.historico.length})`));
  d.historico.forEach(c => {
    const l = eqEl("div", "pr-hist"); l.appendChild(eqEl("div", "", `${fmtDataHora(c.criado_em)} · ${c.criado_por} · mensal ${c.total_mensal == null ? "pendente" : fmtBRL(c.total_mensal)} · ${prVersao(c.versao)}`));
    l.append(prBotao("Ver", async () => { const j = await prPost("calculo", { id: c.id }); if (j.ok) mostrarResultadoPr(j.calculo.resultado, j.calculo, true); else pjStatus("Erro: " + j.error); }, "pj-link"),
             ...(c.rascunho ? [] : [prBotao("Refazer com a versão original", () => refazerPr(c), "pj-link")]), prBotao("Atualizar para a TPU atual", () => atualizarPr(c), "pj-link"));
    h.appendChild(l);
  });
  if (d.historico.length) box.appendChild(h);
}
// ---------- ISS da obra (v7.8.0) ----------
// A regra (CNO → código de serviço → alíquota da cidade) é do banco, estoque.iss_da_obra. Aqui: perguntar o CNO, mostrar as alíquotas com a
// data-base, pôr o valor nos campos de ISS e deixar corrigir a cidade.
const ISS_CAMPOS = ["iss_locacao", "iss_montagem"];
const issPct = v => prNum(v) + "%", issVals = g => (g.valores.length ? g.valores.map(x => issPct(x.valor) + (g.valores.length > 1 ? ` (${x.codigo})` : "")).join(" ou ") : "sem alíquota");
function issUsar(v) { ISS_CAMPOS.map(prCampo).filter(Boolean).forEach(e => { e.value = String(v).replace(".", ","); e.dispatchEvent(new Event("input")); }); }
function issBase(b) {
  const p = eqEl("p", "secao-info pr-base", b?.tabela_de ? `Data-base: tabela do governo de ${fmtDia(b.tabela_de)}, carregada em ${fmtDia(new Date(b.carregada_em).toLocaleDateString("en-CA"))}. ` : "A tabela do governo ainda não foi carregada. ");
  if (/^https:\/\//.test(b?.link || "")) { const a = eqEl("a", "", "Ver se há tabela nova"); a.href = b.link; a.target = "_blank"; a.rel = "noopener"; p.appendChild(a); }
  return p;
}
function issTabela(grupos) {
  return prTabela(["Código", "Alíquota", "De onde vem"], grupos.map(g => {
    const o = eqEl("div", "", g.editada == null ? (g.oficial.length ? "Tabela do governo" : "Não está na tabela do governo") : `${g.por}, ${fmtDataHora(g.em)}: ${g.fonte}` + (g.oficial.length ? `. No governo: ${[...new Set(g.oficial.map(x => issPct(x.valor)))].join(" e ")}` : ""));
    if (g.oficial_mudou) o.appendChild(eqEl("p", "mp-aviso", "A alíquota do governo mudou depois desta edição: confira."));
    return [`${g.grupo}: ${g.nome}`, issVals(g), o];
  }), "pr-v2");
}
// Alíquotas de uma cidade: grava só o que mudou; campo vazio volta para a do governo
function issEditar(c, extra, depois) {
  const nova = !c.id, v = Object.fromEntries((c.grupos || []).map(g => ["g" + g.grupo.replace(".", ""), g.valores.length === 1 ? g.valores[0].valor : null]));
  abrirForm({ titulo: nova ? `ISS de ${c.nome ? `${c.nome}/${c.uf || "?"}` : "cidade nova"}` : `ISS de ${c.nome}/${c.uf}`, sub: "Vale para os próximos preços desta cidade; os já salvos não mudam. A alíquota do governo continua guardada: deixe vazio para voltar a ela.",
    defs: [...(nova ? [{ id: "cidade", rotulo: "Cidade", obrigatorio: true }, { id: "uf", rotulo: "UF", obrigatorio: true }] : []), { id: "g0702", rotulo: "07.02, obra com CNO (%)", tipo: "numero", ponto: true }, { id: "g1104", rotulo: "11.04, sem CNO (%)", tipo: "numero", ponto: true },
      { id: "g1414", rotulo: "14.14, guindaste e içamento (%)", tipo: "numero", ponto: true }, { id: "fonte", rotulo: "De onde veio (lei, site da prefeitura, contabilidade…)", obrigatorio: true }],
    valores: { ...v, cidade: c.nome, uf: c.uf },
    salvar: d => { const val = {}; [["g0702", "07.02"], ["g1104", "11.04"], ["g1414", "14.14"]].forEach(([k, g]) => { if (d[k] !== (v[k] ?? null)) val[g] = d[k]; }); return prPost("iss_editar", { id: c.id || null, cidade: d.cidade, uf: d.uf, valores: val, fonte: d.fonte, ...extra }); },
    feito: "Alíquotas salvas.", depois });
}
function desenhaIss(aplicar) {
  const i = PR.d.iss, box = pjEl("pr-iss"); if (!box) return; box.replaceChildren(eqEl("legend", "", "ISS da obra")); if (!i) { box.hidden = true; return; }
  const troca = novo => { PR.d.iss = novo; desenhaIss(true); prVelho(); };
  box.appendChild(eqEl("p", "pj-sub", "A obra tem CNO (Cadastro Nacional de Obras)?"));
  const ac = eqEl("div", "env-acoes pr-cno"); [["sim", "Sim"], ["nao", "Não"], ["nao_sei", "Não sei"]].forEach(([k, t]) => { const b = prBotao(t, async () => {
    ac.querySelectorAll("button").forEach(x => { x.disabled = true; }); const j = await prPost("obra_cno", { obra_id: i.obra_id, cno: k }); if (!j.ok) { ac.querySelectorAll("button").forEach(x => { x.disabled = false; }); prMsg("CNO não salvo: " + j.error); return; } troca(j.iss); }, "pj-aba" + (i.cno === k ? " ativa" : "")); b.setAttribute("aria-pressed", String(i.cno === k)); ac.appendChild(b); });
  box.appendChild(ac); if (i.cno_numero) box.appendChild(eqEl("p", "secao-info", `CNO ${i.cno_numero}`));
  box.appendChild(eqEl("p", i.confirmar || ["fora", "falta", "sem_cidade"].includes(i.situacao) ? "env-aviso" : "pr-iss-txt", (i.valor != null ? `ISS ${issPct(i.valor)}. ` : "") + i.texto));
  if (i.opcoes.length) { const s = document.createElement("select"); s.id = "pr-iss-op"; s.setAttribute("aria-label", "Código do serviço na nota"); envOpcao(s, "", "Qual código vai na nota?"); i.opcoes.forEach((o, k) => envOpcao(s, k, `${o.codigo}: ${issPct(o.valor)}`)); s.addEventListener("change", () => { if (s.value !== "") issUsar(i.opcoes[s.value].valor); }); box.appendChild(s); }
  if (i.grupos.length) box.appendChild(issTabela(i.grupos));
  if (i.lugar) box.appendChild(prBotao(i.municipio_id ? `Corrigir alíquotas de ${i.lugar}` : `Cadastrar alíquotas de ${i.lugar}`, () => issEditar({ id: i.municipio_id, nome: i.cidade, uf: i.uf, grupos: i.grupos }, { obra_id: i.obra_id }, j => troca(j.iss)), "pj-link", "pr-iss-editar"));
  box.appendChild(issBase(i.base));
  const { e } = lerPreco(), usado = e.iss_locacao; if (aplicar && i.valor != null) issUsar(i.valor); else if (aplicar) ISS_CAMPOS.map(prCampo).filter(Boolean).forEach(x => { x.value = ""; });
  else if (usado == null && i.valor != null) issUsar(i.valor);
  else if (usado != null && i.valor != null && usado !== Number(i.valor) && !i.opcoes.some(o => Number(o.valor) === usado)) { const p = eqEl("p", "env-aviso", `Este preço está com ISS de ${issPct(usado)}, e a regra indica ${issPct(i.valor)}. `); p.appendChild(prBotao(`Usar ${issPct(i.valor)}`, () => { issUsar(i.valor); p.remove(); }, "pj-link")); box.appendChild(p); }
  visibilidadePr();
}
// Tela "ISS por município": busca, alíquotas, edição e histórico
async function abrirIss(texto = "") {
  pjStatus("Carregando…"); const j = await prPost("iss_buscar", { texto }); if (!j.ok) { pjStatus("Erro: " + j.error); return; } pjStatus(""); pjView("iss");
  const box = pjEl("pr-iss-corpo"), res = eqEl("div"); res.id = "pr-iss-res"; box.replaceChildren(issBase(j.base));
  const b = document.createElement("input"); b.type = "search"; b.id = "pr-iss-busca"; b.placeholder = "Procurar cidade"; b.setAttribute("aria-label", "Procurar cidade"); b.value = texto; let t = null, seq = 0;
  const lista = async v => { const n = ++seq, r = await prPost("iss_buscar", { texto: v }, true); if (n !== seq) return; if (r.ok) mostra(r, v); else pjStatus("Erro: " + r.error); };
  b.addEventListener("input", () => { clearTimeout(t); t = setTimeout(() => lista(b.value.trim()), 350); });
  const de_novo = () => lista(b.value.trim()), mostra = (r, v) => {
    res.replaceChildren(eqEl("p", "pj-sub", v ? `${r.cidades.length === 30 ? "Primeiras 30 cidades" : r.cidades.length + (r.cidades.length === 1 ? " cidade" : " cidades")} com "${v}"` : "Cidades das nossas obras e as corrigidas"));
    r.fora.forEach(c => { const p = eqEl("p", "env-aviso", `${c.cidade}${c.uf ? "/" + c.uf : ""}: temos obra lá, e a cidade não está na tabela. `); p.appendChild(prBotao("Cadastrar alíquotas", () => issEditar({ nome: c.cidade, uf: c.uf }, {}, de_novo), "pj-link")); res.appendChild(p); });
    r.cidades.forEach(c => { const d = eqEl("section", "pr-cidade"); d.append(eqEl("h4", "", `${c.nome}/${c.uf}`), issTabela(c.grupos)); const ac = eqEl("div", "env-acoes"), h = eqEl("div");
      ac.append(prBotao("Corrigir alíquotas", () => issEditar(c, {}, de_novo), "pj-link"), prBotao("Histórico", async () => { if (h.childElementCount) { h.replaceChildren(); return; } const x = await prPost("iss_cidade", { id: c.id }); if (!x.ok) { pjStatus("Erro: " + x.error); return; }
        h.replaceChildren(...(x.cidade.historico.length ? x.cidade.historico.map(e => eqEl("p", "env-sub", `${fmtDataHora(e.em)} · ${e.usuario} · ${e.grupo}: ${e.aliquota == null ? "voltou para a do governo" : issPct(e.aliquota)} · ${e.fonte}`)) : [eqEl("p", "secao-info", "Nenhuma correção.")])); }, "pj-link")); d.append(ac, h); res.appendChild(d); });
  };
  box.append(b, prBotao("+ Cidade fora da tabela", () => issEditar({}, {}, de_novo), "", "pr-iss-nova"), res); mostra(j, texto);
}
// Mudou algum campo: o resultado na tela deixa de valer
function prVelho() { const r = pjEl("pr-resultado"); if (r?.childElementCount && !r.classList.contains("pr-velho")) { r.classList.add("pr-velho"); r.prepend(eqEl("p", "env-aviso pr-velho-txt", "Você mudou os dados: calcule de novo.")); } }
async function calcularPr(salvar) {
  const { e, erro } = lerPreco();
  if (erro) { prMsg(erro.texto); erro.el.classList.add("pr-falta"); erro.el.focus(); return; }
  const bs = ["pr-btn-calcular", "pr-btn-salvar"].map(pjEl); bs.forEach(b => { b.disabled = true; }); prMsg(salvar ? "Salvando…" : "Calculando…");
  const j = await prPost(salvar ? "salvar" : "simular", { maquina_id: PR.maq.id, entrada: e }); bs.forEach(b => { b.disabled = false; });
  if (!j.ok) { prMsg("Não feito: " + j.error); return; }
  if (salvar) { await abrirPreco(PR.maq); prMsg("Preço salvo."); pjEl("pr-resultado").scrollIntoView({ block: "start" }); return; }
  prMsg(""); mostrarResultadoPr(j.resultado, null, true);
}
function mostrarResultadoPr(r, calc, rolar) {
  const box = pjEl("pr-resultado"); box.replaceChildren(); box.classList.remove("pr-velho"); PR.res = r;
  document.querySelectorAll("#pr-form .pr-falta").forEach(x => x.classList.remove("pr-falta"));
  if (!r.completo) {
    box.appendChild(eqEl("p", "pj-sub", "Falta informar:")); const ul = eqEl("ul", "pj-pend"); (r.faltam || []).forEach(t => ul.appendChild(eqEl("li", "pj-informe", t))); box.appendChild(ul);
    PR.d.campos.forEach(c => { if (!c.auto && (r.faltam || []).includes(`${c.grupo}: ${c.rotulo}`)) prCampo(c.id).classList.add("pr-falta"); });
    if (rolar) (document.querySelector("#pr-form .pr-falta") || box).scrollIntoView({ block: "center" }); return;
  }
  box.appendChild(eqEl("h4", "", calc ? `Preço salvo por ${calc.criado_por} em ${fmtDataHora(calc.criado_em)}` : "Resultado (ainda não salvo)"));
  if (calc) box.appendChild(eqEl("p", "secao-info", `TPU: ${prVersao(calc.versao)}`));
  [...(r.pendentes || []), ...(r.avisos || [])].forEach(t => box.appendChild(eqEl("p", "env-aviso", t)));
  r.blocos.forEach(b => {
    box.appendChild(eqEl("p", "pj-sub", b.titulo));
    const qtd = b.linhas.some(l => l.qtd != null), ls = b.linhas.map(l => [l.rotulo, ...(qtd ? [prNum(l.qtd)] : []), l.un || "", l.valor == null ? eqEl("span", "pj-informe", l.informe || "informe") : fmtBRL(l.valor)]);
    if ("total" in b) ls.push({ cls: "pr-total", cel: ["Total", "", "", b.total == null ? "pendente" : fmtBRL(b.total)] });
    box.appendChild(prTabela(["", ...(qtd ? ["Qtd"] : []), "Un.", "Valor"], ls, qtd ? "pr-val4" : "pr-val3"));
  });
  if (r.formacao) box.append(eqEl("p", "pj-sub", "Formação do preço"), prTabela(r.formacao.colunas, r.formacao.linhas.map(l => l.map((v, i) => (i && v != null ? prNum(v, 2) : v ?? "—"))), "pr-num"));
  if (PR.acesso?.admin) box.appendChild(prBotao("Ver a conta aberta (mapa e itemizada)", () => abrirMapa(calc ? { id: calc.id } : { maquina_id: PR.maq.id, entrada: lerPreco().e }, "preco"), "", "pr-ver-conta"));
  const det = eqEl("details", "pr-comp"); det.appendChild(eqEl("summary", "", "Composição"));
  (r.composicao || []).forEach(c => { det.appendChild(eqEl("p", "pj-sub", `${c.titulo}: ${c.total == null ? "pendente" : fmtBRL(c.total)}`));
    det.appendChild(prTabela(["", "Qtd", "Un.", "Unitário", "Total"], c.linhas.map(l => [l.rotulo, l.qtd == null ? "" : prNum(l.qtd), l.un || "", l.unitario == null ? "" : prNum(l.unitario), fmtBRL(l.total)]), "pr-val5")); });
  box.appendChild(det); if (rolar) box.scrollIntoView({ block: "start" });
}
const prDif = ls => prTabela(["", "Antes", "Depois", "Diferença"], ls.map(l => [l.rotulo, l.antes == null ? "—" : fmtBRL(l.antes), l.depois == null ? "—" : fmtBRL(l.depois), l.dif == null ? "—" : fmtBRL(l.dif)]), "pr-num");
async function refazerPr(c) {
  const j = await prPost("refazer", { id: c.id }); if (!j.ok) { pjStatus("Erro: " + j.error); return; }
  mostrarResultadoPr(j.resultado, c, true); const box = pjEl("pr-resultado");
  box.prepend(eqEl("p", j.igual ? "pj-ok" : "pj-erro", j.igual ? `Refeito com a TPU original (${j.versao.nome}): resultado idêntico.` : "Atenção: refeito com a TPU original, o resultado saiu diferente."), ...(j.igual ? [] : [prDif(j.diferenca)]));
}
async function atualizarPr(c) {
  const j = await prPost("atualizar", { id: c.id }); if (!j.ok) { pjStatus("Erro: " + j.error); return; }
  mostrarResultadoPr(j.resultado, null, true); if (!j.resultado.completo) return;
  const box = pjEl("pr-resultado"), alto = eqEl("div", "pr-atual"); alto.appendChild(eqEl("p", "pj-sub", `De ${j.de.nome} para ${prVersao(j.versao)}`));
  alto.appendChild(j.diferenca.length ? prDif(j.diferenca) : eqEl("p", "secao-info", "Nenhum valor muda."));
  alto.appendChild(eqEl("p", "secao-info", "Usa a máquina e os dados daquele preço. O preço antigo continua guardado."));
  alto.appendChild(prBotao("Salvar como preço novo", async ev => { ev.target.disabled = true; const s = await prPost("atualizar", { id: c.id, salvar: true }); if (!s.ok) { ev.target.disabled = false; pjStatus("Não salvo: " + s.error); return; } await abrirPreco(PR.maq); pjStatus("Preço atualizado e salvo."); }));
  box.prepend(alto);
}

// ---------- TPU: versões, valores, ligações e permissões (só o administrador de preços) ----------
const PR_ABAS = [["parametros", "Valores"], ["ativos", "Máquinas e acessórios"], ["gruas", "Por grua"], ["ligacoes", "Peças ligadas"], ["comparar", "Comparar versões"], ["acesso", "Permissões"]];
const PR_FONTES = { base: "Base", movel: "Base sobre trilho", codigo: "Peça", quadro: "Quadro da torre", reforco: "Reforço do quadro" };
const prPct = un => /^fração/.test(un || "");
async function abrirTpu(id) {
  pjStatus("Carregando a TPU…"); const l = await prPost("tpu_listar"); if (!l.ok) { pjStatus("Erro: " + l.error); return; }
  const v = l.versoes.find(x => x.id === (id ?? PR.tpu?.v?.id)) || l.versoes[0]; if (!v) { pjStatus("Nenhuma TPU cadastrada."); return; }
  const j = await prPost("tpu_ver", { id: v.id }); if (!j.ok) { pjStatus("Erro: " + j.error); return; }
  PR.tpu = { versoes: l.versoes, v, d: j, busca: PR.tpu?.busca || "" }; pjStatus(""); renderTpu(); pjView("tpu");
}
function renderTpu() {
  const { versoes, v } = PR.tpu, box = pjEl("pr-tpu-corpo"), rasc = v.status === "rascunho"; box.replaceChildren();
  const l = eqEl("label", "campo-label", "Versão"), sel = document.createElement("select"); l.htmlFor = sel.id = "pr-tpu-versao"; versoes.forEach(x => envOpcao(sel, x.id, prVersao(x))); sel.value = v.id; sel.addEventListener("change", () => abrirTpu(Number(sel.value)));
  box.append(l, sel, eqEl("p", "secao-info", [v.origem, v.obs, `criada por ${v.criado_por} em ${fmtDataHora(v.criado_em)}`, v.publicado_em ? `publicada por ${v.publicado_por} em ${fmtDataHora(v.publicado_em)}` : "", `${v.calculos} preços calculados`].filter(Boolean).join(" · ")));
  if (!rasc) box.appendChild(eqEl("p", "secao-info", "Versão publicada não muda. Para corrigir um valor, crie uma versão nova a partir dela."));
  const ac = eqEl("div", "env-acoes"), faz = async (modo, dados, feito, vai) => { const j = await prPost(modo, dados); if (!j.ok) { pjStatus("Não feito: " + j.error); return; } if (!vai) PR.tpu.v = {}; await abrirTpu(vai ? j.versao.id : undefined); pjStatus(feito); };
  ac.appendChild(prBotao("Nova versão a partir desta", () => { const n = prompt("Nome da nova versão", ""); if (n?.trim()) faz("tpu_nova", { id: v.id, nome: n.trim() }, "Versão criada em rascunho.", true); }, "", "pr-tpu-nova"));
  if (rasc) ac.append(prBotao("Publicar", () => { if (confirm(`Publicar "${v.nome}"? Depois disso ela não muda nunca mais, e os próximos preços passam a usá-la.`)) faz("tpu_publicar", { id: v.id }, "Versão publicada e em uso. Baixe agora o pacote de recuperação e guarde na pasta privada.", true); }, "pj-confirmar", "pr-tpu-publicar"));
  if (rasc && !v.calculos && versoes.length > 1) ac.append(prBotao("Apagar rascunho", () => { if (confirm(`Apagar o rascunho "${v.nome}"? Não dá para desfazer.`)) faz("tpu_excluir", { id: v.id }, "Rascunho apagado."); }, "pj-apagar"));
  if (!rasc && !v.vigente) ac.append(prBotao("Voltar a usar esta", () => { if (confirm(`Usar "${v.nome}" nos próximos preços?`)) faz("tpu_vigente", { id: v.id }, "Esta versão voltou a ser a usada.", true); }));
  ac.append(prBotao("Ver a conta num exemplo", () => abrirMapa({ versao_id: v.id }, "tpu"), "", "pr-tpu-mapa"));
  ac.append(prBotao("Baixar pacote de recuperação", baixarPacote, "", "pr-tpu-pacote")); box.appendChild(ac);
  const abas = eqEl("div", "pj-abas"); abas.setAttribute("role", "tablist");
  PR_ABAS.forEach(([k, t]) => { const b = prBotao(t, () => { PR.aba = k; renderTpu(); }, "pj-aba" + (PR.aba === k ? " ativa" : "")); b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(PR.aba === k)); abas.appendChild(b); }); box.appendChild(abas);
  const corpo = eqEl("div"); corpo.id = "pr-tpu-aba";
  if (["parametros", "ativos", "ligacoes"].includes(PR.aba)) {
    const b = document.createElement("input"); b.type = "search"; b.id = "pr-tpu-busca"; b.placeholder = "Procurar"; b.setAttribute("aria-label", "Procurar"); b.value = PR.tpu.busca; b.addEventListener("input", () => { PR.tpu.busca = b.value; tabelaTpu(corpo, rasc); }); box.appendChild(b);
  }
  box.appendChild(corpo); tabelaTpu(corpo, rasc);
}
async function baixarPacote() {
  const j = await prPost("tpu_pacote", { id: PR.tpu.v.id }); if (!j.ok) { pjStatus("Não baixado: " + j.error); return; }
  const u = URL.createObjectURL(new Blob([JSON.stringify(j.pacote)], { type: "application/json" })), a = document.createElement("a"); a.href = u; a.download = `TPU ${PR.tpu.v.nome.replace(/[\\/:*?"<>|]/g, "-")}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000);
  pjStatus("Pacote baixado. Ele contém todos os valores: guarde na pasta privada e apague da pasta de downloads.");
}
// Salva uma linha da TPU e redesenha
function editarTpu(titulo, sub, defs, valores, tabela, chave, conv, depois) {
  abrirForm({ titulo, sub, defs, valores, salvar: async v => prPost("tpu_salvar", { versao_id: PR.tpu.v.id, tabela, chave, valores: conv ? conv(v) : v }), feito: "Alterado.", depois: depois || (() => abrirTpu(PR.tpu.v.id)) });
}
function formParametro(x, depois) {
  const pct = prPct(x.unidade), un = pct ? x.unidade.replace("fração", "%") : x.unidade || "";
  editarTpu(x.rotulo, [x.grupo, un].filter(Boolean).join(" · "), [{ id: "valor", rotulo: "Valor", tipo: "numero", ponto: pct || x.unidade === "×" }, { id: "obs", rotulo: "Observação" }], { valor: pct ? praPct(x.valor) : x.valor, obs: x.obs }, "parametros", x.chave, v => ({ ...v, valor: pct ? dePct(v.valor) : v.valor }), depois);
}
function formAtivo(x, depois) {
  editarTpu(x.nome, "Mudar o inflator exige o motivo.", [{ id: "usada", rotulo: "Valor da usada (R$)", tipo: "numero" }, { id: "nova", rotulo: "Valor de reposição, nova (R$)", tipo: "numero" }, { id: "nova_fonte", rotulo: "De onde veio o valor de nova (cotação e data)" },
    { id: "parte_nova", rotulo: "Parte nova (%)", tipo: "numero", ponto: true }, { id: "inflator", rotulo: "Inflator", tipo: "numero", ponto: true, obrigatorio: true }, { id: "motivo", rotulo: "Motivo do inflator" }], { ...x, parte_nova: praPct(x.parte_nova) }, "ativos", x.id, v => ({ ...v, parte_nova: dePct(v.parte_nova ?? 0) }), depois);
}
function formGrua(g, depois) { editarTpu(g.modelo, "", PR.tpu.d.colunas_gruas.map(([k, t]) => ({ id: k, rotulo: t, tipo: "numero" })), g, "gruas", g.modelo, null, depois); }
const dePct = v => (v == null ? null : Number((v / 100).toFixed(12))), praPct = v => (v == null ? null : Number((v * 100).toFixed(10)));
function tabelaTpu(box, rasc) {
  const d = PR.tpu.d, b = semAcentoPr(PR.tpu.busca), acha = (...t) => !b || semAcentoPr(t.join(" ")).includes(b); box.replaceChildren();
  // Editar fica junto do nome: a última coluna some no celular
  const ed = (n, f) => { if (!rasc) return n; const c = eqEl("div", "pr-nome", n + " "); c.appendChild(prBotao("Editar", f, "pj-link")); return c; }, quem = x => (x.atualizado_por && x.atualizado_por !== "carga" ? `${x.atualizado_por}, ${fmtDataHora(x.atualizado_em)}` : x.origem || "");
  if (PR.aba === "parametros") {
    [...new Set(d.parametros.map(x => x.grupo))].forEach(g => {
      const ls = d.parametros.filter(x => x.grupo === g && acha(g, x.rotulo)); if (!ls.length) return;
      box.append(eqEl("p", "pj-sub", g), prTabela(["", "Valor", "Unidade", "Origem"], ls.map(x => {
        const pct = prPct(x.unidade), un = pct ? x.unidade.replace("fração", "%") : x.unidade || "";
        return [ed(x.rotulo + (x.obs ? ` (${x.obs})` : ""), () => formParametro(x)),
          x.valor == null ? eqEl("span", "pj-informe", "informe") : prNum(pct ? praPct(x.valor) : x.valor, 6), un, quem(x)];
      }), "pr-v2"));
    });
  } else if (PR.aba === "ativos") {
    box.appendChild(eqEl("p", "secao-info", d.ajuda_ativos || ""));
    [["grua", "Partes giratórias"], ["item", "Acessórios"]].forEach(([tp, t]) => {
      const ls = d.ativos.filter(x => x.tipo === tp && acha(x.nome)); if (!ls.length) return;
      box.append(eqEl("p", "pj-sub", t), prTabela(["", "Usada", "Nova", "Parte nova", "Inflator", "Comercial", "Motivo e origem"], ls.map(x => [ed(x.nome, () => formAtivo(x)), x.usada == null ? "cotar" : fmtBRL(x.usada), x.nova == null ? "—" : fmtBRL(x.nova), prNum(praPct(x.parte_nova), 2) + "%", prNum(x.inflator, 6),
        x.comercial == null ? "—" : fmtBRL(x.comercial), [x.motivo, quem(x)].filter(Boolean).join(" · ")]), "pr-ativos"));
    });
  } else if (PR.aba === "gruas") {
    d.gruas.forEach(g => { const s = eqEl("details", "pr-grua"); s.appendChild(eqEl("summary", "", g.modelo + (g.abas?.length ? "" : " (só na TPU)")));
      s.appendChild(prTabela(null, d.colunas_gruas.map(([k, t]) => [t, g[k] == null ? "—" : prNum(g[k], 6)]), "pr-v2"));
      if (rasc) s.appendChild(prBotao("Editar", () => formGrua(g))); box.appendChild(s); });
  } else if (PR.aba === "ligacoes") {
    const nome = i => d.ativos.find(a => a.id === i)?.nome, itens = d.ativos.filter(a => a.tipo === "item").map(a => ({ id: a.id, rotulo: a.nome }));
    const form = (x, novo) => editarTpu(novo ? "Ligar uma peça" : `${PR_FONTES[x.fonte]}: ${x.chave}`, "Escolha o item de preço, ou deixe vazio e escreva por que não tem.", [...(novo ? [{ id: "chave", rotulo: "Código C da peça", obrigatorio: true }] : []), { id: "ativo_id", rotulo: "Item da TPU", tipo: "lista", opcoes: itens },
      { id: "por_item", rotulo: "Quantas peças formam 1 item", tipo: "numero", obrigatorio: true }, { id: "nota", rotulo: "Observação" }], novo ? { por_item: 1 } : x, "ligacoes", null, v => ({ ...v, fonte: x.fonte, chave: novo ? v.chave : x.chave, so_base: x.so_base || "", coberto: !!x.coberto }));
    if (rasc) box.appendChild(prBotao("+ Ligar uma peça", () => form({ fonte: "codigo" }, true)));
    box.appendChild(prTabela(["Na máquina", "Item da TPU", "Peças por item", "Observação"], d.ligacoes.filter(x => acha(x.chave, nome(x.ativo_id), x.nota)).map(x => [ed(`${PR_FONTES[x.fonte]}: ${x.chave}${x.so_base ? ` (com ${x.so_base})` : ""}`, () => form(x)),
      x.ativo_id ? nome(x.ativo_id) : eqEl("span", "pj-informe", "sem preço"), prNum(x.por_item), x.nota || ""])));
  } else if (PR.aba === "comparar") {
    const s = [0, 1].map(i => { const e = document.createElement("select"); e.id = "pr-cmp-" + i; e.setAttribute("aria-label", i ? "Versão nova" : "Versão antiga"); PR.tpu.versoes.forEach(x => envOpcao(e, x.id, prVersao(x))); return e; }), saida = eqEl("div"); s[1].value = PR.tpu.v.id; if (PR.tpu.v.baseada_em) s[0].value = PR.tpu.v.baseada_em;
    box.append(s[0], s[1], prBotao("Comparar", async () => { const j = await prPost("tpu_comparar", { a: Number(s[0].value), b: Number(s[1].value) }); if (!j.ok) { pjStatus("Erro: " + j.error); return; }
      const f = v => (v == null ? "—" : typeof v === "number" ? prNum(v, 6) : v);
      saida.replaceChildren(j.linhas.length ? prTabela(["", "", j.a.nome, j.b.nome], j.linhas.map(x => [x.tabela, x.rotulo, f(x.antes), f(x.depois)])) : eqEl("p", "secao-info", "As duas versões têm os mesmos valores.")); }, "", "pr-cmp-ok"), saida);
  } else prPost("acesso_listar").then(j => {
    if (PR.aba !== "acesso") return; if (!j.ok) { pjStatus("Erro: " + j.error); return; }
    const desenha = us => { box.replaceChildren(eqEl("p", "secao-info", "Só aparecem logins pessoais do Comercial e administradores. Login genérico (comercial, engenharia…) não recebe esta permissão."));
      const cx = (u, k) => { const c = document.createElement("input"); c.type = "checkbox"; c.checked = u[k]; c.disabled = u.usuario === ENV.usuario || (k === "admin" && !/admin/.test(u.grupos)); c.setAttribute("aria-label", `${u.usuario}: ${k === "preco" ? "vê preços" : "administra a TPU"}`);
        c.addEventListener("change", async () => { const n = { preco: u.preco, admin: u.admin, [k]: c.checked }; if (k === "admin" && c.checked) n.preco = true; if (!n.preco) n.admin = false; const r = await prPost("acesso_salvar", { usuario: u.usuario, ...n }); if (!r.ok) { c.checked = !c.checked; pjStatus("Não feito: " + r.error); return; } desenha(r.usuarios); pjStatus("Permissão alterada."); }); return c; };
      box.appendChild(prTabela(["Login", "Grupos", "Vê preços", "Administra a TPU"], us.map(u => [u.usuario, u.grupos, cx(u, "preco"), cx(u, "admin")]))); };
    desenha(j.usuarios); });
}
// ---------- Conta aberta: mapa (caixas que abrem) e conta detalhada (itemizada) ----------
// A árvore vem pronta do banco e É a própria conta: nó = { id, r: rótulo, op, un, v: valor, f: filhas, o: origem { t, k }, a: atenção }.
// op "ref" repete uma caixa que está aberta em outro lugar. Aqui não há conta nenhuma: só o desenho do que o servidor calculou.
const MP = { pedido: null, volta: "projeto", d: null, defs: null, vista: "mapa", raiz: null, abertos: new Set(), antes: null, busca: "", soAtencao: false };
const MP_ORIGEM = { tpu: ["TPU", "tpu"], grua: ["TPU, desta grua", "tpu"], ativo: ["TPU, valor do bem", "tpu"], digitado: ["Digitado na proposta", "dig"], maquina: ["Vem da máquina", "maq"], fixo: ["Número fixo", "fix"] };
const MP_SINAL = { soma: "+", menos: "−", mult: "×", div: "÷" };
function mpValor(n) {
  const u = n.un || "", v = n.v;
  if (/^R\$/.test(u)) return fmtBRL(v) + u.slice(2);
  if (/^fração/.test(u)) return prNum(v * 100, 4) + "%" + u.slice(6);
  return prNum(v, 4) + (!u || u === "×" ? "" : u === "%" ? u : " " + u);
}
// Sinal que liga a filha i à conta da caixa
const mpSinal = (n, i) => (n.op === "dentro" ? (i ? "÷ (1 − x)" : "") : i ? MP_SINAL[n.op] || "" : "");
// "Custo × Inflator": a conta em palavras
const mpConta = n => (n.f || []).map((f, i) => (n.op === "dentro" ? (i ? `÷ (1 − ${f.r})` : f.r) : `${i ? MP_SINAL[n.op] + " " : ""}${f.r}`)).join(" ");
const mpDef = n => (n.op === "ref" ? MP.defs.get(n.id) || n : n);
const mpAnda = (n, f, nivel = 0) => { f(n, nivel); (n.f || []).forEach(x => mpAnda(x, f, nivel + 1)); };
const mpAtencao = n => { const l = []; mpAnda(n, x => { if (x.a) l.push(x); }); return l; };

async function abrirMapa(pedido, volta) {
  Object.assign(MP, { pedido, volta: volta || MP.volta, abertos: new Set(), antes: null, busca: "", soAtencao: false, raiz: null });
  if (await carregarMapa()) pjView("mapa");
}
async function carregarMapa() {
  pjStatus("Abrindo a conta…"); const j = await prPost("mapa", MP.pedido);
  if (!j.ok) { pjStatus("Conta não aberta: " + j.error); return false; }
  if (!j.resultado.completo) { pjStatus("Falta informar: " + (j.resultado.faltam || []).join("; ")); return false; }
  pjStatus(""); MP.d = j; MP.defs = new Map(); j.resultado.mapa.forEach(b => b.nos.forEach(n => mpAnda(n, x => { if (x.op !== "ref" && (x.f || !MP.defs.has(x.id))) MP.defs.set(x.id, x); })));
  MP.raiz = MP.raiz && MP.defs.has(MP.raiz) ? MP.raiz : j.resultado.mapa[0].nos[0].id;
  renderMapa(); return true;
}
const mpPrecos = () => Object.fromEntries(MP.d.resultado.blocos.flatMap(b => b.linhas.filter(l => l.valor != null).map(l => [l.id, { r: l.rotulo, v: l.valor }])));
function renderMapa() {
  const { d } = MP, box = pjEl("mp-corpo"); box.replaceChildren();
  pjEl("mp-sub").textContent = [d.modelo, d.alvo?.nome, d.alvo ? `R${d.alvo.revisao}` : "", `TPU: ${prVersao(d.versao)}`].filter(Boolean).join(" · ");
  if (MP.antes) {   // efeito da última alteração, linha a linha
    const agora = mpPrecos(), ls = Object.entries(agora).filter(([k, x]) => MP.antes.p[k] && MP.antes.p[k].v !== x.v).map(([k, x]) => [x.r, fmtBRL(MP.antes.p[k].v), fmtBRL(x.v), fmtBRL(x.v - MP.antes.p[k].v)]);
    const e = eqEl("div", "pr-atual"); e.id = "mp-efeito"; e.append(eqEl("p", "pj-sub", `Efeito de mudar "${MP.antes.nome}"`), ls.length ? prTabela(["", "Antes", "Agora", "Diferença"], ls, "pr-num") : eqEl("p", "secao-info", "Nenhum preço deste exemplo mudou.")); box.appendChild(e);
  }
  if (!d.editavel) box.appendChild(eqEl("p", "secao-info", "Esta TPU já foi publicada: dá para ver, não para mudar. Para alterar, crie uma versão nova na tela da TPU."));
  const vistas = eqEl("div", "pj-abas"); [["mapa", "Mapa"], ["itens", "Conta detalhada"]].forEach(([k, t]) => { const b = prBotao(t, () => { MP.vista = k; renderMapa(); }, "pj-aba" + (MP.vista === k ? " ativa" : "")); b.setAttribute("aria-pressed", String(MP.vista === k)); vistas.appendChild(b); }); box.appendChild(vistas);
  const l = eqEl("label", "campo-label", "Preço"), sel = document.createElement("select"); l.htmlFor = sel.id = "mp-raiz";
  d.resultado.mapa.forEach(b => { const g = document.createElement("optgroup"); g.label = b.titulo; b.nos.forEach(n => envOpcao(g, n.id, `${n.r}: ${mpValor(n)}`)); sel.appendChild(g); }); sel.value = MP.raiz;
  sel.addEventListener("change", () => { MP.raiz = sel.value; MP.abertos.clear(); renderMapa(); }); box.append(l, sel);
  const raiz = MP.defs.get(MP.raiz), leg = eqEl("div", "mp-legenda"); [["calc", "Calculado"], ["tpu", "Índice da TPU"], ["dig", "Digitado na proposta"], ["maq", "Vem da máquina"], ["fix", "Número fixo"]].forEach(([c, t]) => { const s = eqEl("span", "", t); s.prepend(eqEl("i", "mp-cor mp-" + c)); leg.appendChild(s); });
  box.appendChild(leg);
  const at = mpAtencao(raiz); if (at.length) box.appendChild(eqEl("p", "env-aviso", `${at.length} ${at.length === 1 ? "ponto de atenção" : "pontos de atenção"} nesta conta, marcados com "Atenção".`));
  const corpo = eqEl("div"); corpo.id = "mp-area"; box.appendChild(corpo);
  if (MP.vista === "mapa") mapaVisual(corpo, raiz); else contaDetalhada(corpo, raiz);
}

// ---- Mapa: cada caixa mostra o valor e a conta em palavras; tocar abre as partes, ligadas pelo sinal
function mapaVisual(corpo, raiz) {
  const ac = eqEl("div", "env-acoes"), rola = eqEl("div", "mp-rola"), caminho = (n, pai) => (pai ? pai + ">" : "") + n.id;
  const redesenha = () => { const x = rola.scrollLeft; rola.replaceChildren(no(raiz, "", null, 0)); rola.scrollLeft = x; };
  const abreTudo = (n, cam, prof) => { const c = caminho(n, cam); if (n.f && prof > 0) { MP.abertos.add(c); n.f.forEach(f => abreTudo(f, c, prof - 1)); } };
  ac.append(prBotao("Abrir tudo", () => { abreTudo(raiz, "", 99); redesenha(); }), prBotao("Fechar tudo", () => { MP.abertos.clear(); abreTudo(raiz, "", 1); redesenha(); }),
            prBotao("Abrir só os pontos de atenção", () => { MP.abertos.clear(); const anda = (n, c) => { const k = caminho(n, c); let tem = !!n.a; (n.f || []).forEach(f => { if (anda(f, k)) tem = true; }); if (tem && n.f) MP.abertos.add(k); return tem; }; anda(raiz, ""); redesenha(); }));
  if (!MP.abertos.size) abreTudo(raiz, "", 2);
  function no(n0, pai, sinal, fatia) {
    const n = n0.op === "ref" ? { ...mpDef(n0), a: n0.a || mpDef(n0).a, ref: true } : n0, c = caminho(n, pai), filhos = n.f || [], aberto = filhos.length > 0 && MP.abertos.has(c), ciclo = pai.split(">").includes(n.id);
    // Na tela larga os 3 primeiros níveis ficam lado a lado; os mais fundos, empilhados (senão a conta foge pela direita)
    const w = eqEl("div", "mp-no" + (pai.split(">").filter(Boolean).length < 3 ? " mp-lado" : "")), tipo = n.o ? (MP_ORIGEM[n.o.t] || ["", "fix"])[1] : "calc", cx = eqEl("div", `mp-caixa mp-${tipo}` + (n.a ? " mp-atencao" : ""));
    if (sinal) w.appendChild(eqEl("span", "mp-sinal", sinal));
    const bt = eqEl(filhos.length ? "button" : "div", "mp-bt"); if (filhos.length) { bt.type = "button"; bt.setAttribute("aria-expanded", String(aberto)); }
    bt.append(eqEl("span", "mp-rot", n.r), eqEl("strong", "", mpValor(n))); if (filhos.length) bt.appendChild(eqEl("small", "", `= ${mpConta(n)}`)); else if (n.o) bt.appendChild(eqEl("small", "", MP_ORIGEM[n.o.t]?.[0] || ""));
    if (fatia > 0) { const b = eqEl("span", "mp-barra"), i = eqEl("i"); i.style.width = `${Math.min(100, fatia * 100)}%`; b.append(i); bt.append(b, eqEl("small", "", `${prNum(fatia * 100, 1)}% da soma`)); }
    if (filhos.length) bt.addEventListener("click", () => { if (aberto) MP.abertos.delete(c); else MP.abertos.add(c); redesenha(); rola.querySelector(`[data-c="${CSS.escape(c)}"] .mp-bt`)?.focus({ preventScroll: true }); });
    cx.dataset.c = c; cx.appendChild(bt); if (n.a) { const d = eqEl("details", "mp-nota"); d.append(eqEl("summary", "", "Atenção"), eqEl("p", "", n.a)); cx.appendChild(d); }
    if (MP.d.editavel && ["tpu", "grua", "ativo"].includes(n.o?.t) && n.o.k) cx.appendChild(prBotao("Editar", () => editarNo(n), "pj-link"));
    w.appendChild(cx);
    if (aberto && !ciclo) { const fs = eqEl("div", "mp-filhos"), soma = n.op === "soma" && n.v > 0 && filhos.length > 1; filhos.forEach((f, i) => fs.appendChild(no(f, c, mpSinal(n, i), soma ? f.v / n.v : 0))); w.appendChild(fs); }
    return w;
  }
  corpo.append(ac, rola); redesenha();
}

// ---- Conta detalhada: a mesma árvore em lista numerada, com origem e peso de cada parcela
function contaDetalhada(corpo, raiz) {
  const linhas = [], onde = new Map();
  const anda = (n0, num, nivel, sinal, parte) => { const n = n0, ja = n.op === "ref" ? onde.get(n.id) : null; if (n.op !== "ref" && n.f && !onde.has(n.id)) onde.set(n.id, num);
    const d = n.op === "ref" && !ja ? mpDef(n) : n; if (d !== n && d.f) onde.set(n.id, num);
    linhas.push({ n: { ...d, a: n.a || d.a }, num, nivel, sinal, parte, ver: ja }); if (!ja) (d.f || []).forEach((f, i) => anda(f, `${num}.${i + 1}`, nivel + 1, mpSinal(d, i), d.op === "soma" && d.v > 0 && d.f.length > 1 ? f.v / d.v : null)); };
  anda(raiz, "1", 0, "", null);
  const b = document.createElement("input"); b.type = "search"; b.id = "mp-busca"; b.placeholder = "Procurar"; b.setAttribute("aria-label", "Procurar na conta"); b.value = MP.busca;
  const cl = eqEl("label", "cad-check"), ck = document.createElement("input"); ck.type = "checkbox"; ck.id = "mp-so-atencao"; ck.checked = MP.soAtencao; cl.append(ck, document.createTextNode("Só pontos de atenção"));
  const area = eqEl("div"), desenha = () => {
    MP.busca = b.value; MP.soAtencao = ck.checked; const q = semAcentoPr(MP.busca), or = MP.d.origens || {};
    const ls = linhas.filter(x => (!MP.soAtencao || x.n.a) && (!q || semAcentoPr(`${x.num} ${x.n.r} ${x.n.a || ""}`).includes(q)));
    area.replaceChildren(ls.length ? prTabela(["Item", "Descrição", "Como se calcula", "Valor", "Peso na soma", "De onde vem"], ls.map(({ n, num, nivel, sinal, parte, ver }) => {
      const nome = eqEl("div", "mp-item"); nome.style.paddingLeft = `${Math.min(nivel, 8) * 12}px`; if (sinal) nome.appendChild(eqEl("span", "mp-sin", sinal + " ")); nome.appendChild(document.createTextNode(n.r)); if (n.a) nome.appendChild(eqEl("p", "mp-aviso", n.a));
      const o = n.o ? eqEl("div") : ""; if (n.o) { const inf = n.o.t === "tpu" ? or[n.o.k] : null; o.appendChild(document.createTextNode([MP_ORIGEM[n.o.t]?.[0], inf?.por ? `alterado por ${inf.por}` : inf?.origem, inf?.obs].filter(Boolean).join(" · ") + " "));
        if (MP.d.editavel && ["tpu", "grua", "ativo"].includes(n.o.t) && n.o.k) o.appendChild(prBotao("Editar", () => editarNo(n), "pj-link")); }
      return { cls: nivel === 0 ? "pr-total" : n.f && !ver ? "mp-pai" : "", cel: [num, nome, ver ? `igual ao item ${ver}` : n.f ? mpConta(n) : "", mpValor(n), parte == null ? "" : prNum(parte * 100, 1) + "%", o] };
    }), "mp-itens") : eqEl("p", "secao-info", "Nada encontrado."));
  };
  b.addEventListener("input", desenha); ck.addEventListener("change", desenha); corpo.append(b, cl, area); desenha();
}

// Editar o índice direto na caixa: grava no rascunho da TPU, refaz a conta e mostra o efeito
async function editarNo(n) {
  const id = MP.d.versao.id; if (PR.tpu?.v?.id !== id || !PR.tpu.d) { const j = await prPost("tpu_ver", { id }); if (!j.ok) { pjStatus("Erro: " + j.error); return; } PR.tpu = { versoes: PR.tpu?.versoes || [], v: j.versao, d: j, busca: "" }; }
  const antes = { nome: n.r, p: mpPrecos() }, depois = async () => { PR.tpu.d = null; MP.antes = antes; await carregarMapa(); pjEl("mp-efeito")?.scrollIntoView({ block: "center" }); };
  const t = PR.tpu.d; if (n.o.t === "tpu") formParametro(t.parametros.find(x => x.chave === n.o.k), depois); else if (n.o.t === "ativo") formAtivo(t.ativos.find(x => x.id === n.o.k), depois); else formGrua(t.gruas.find(x => x.modelo === n.o.k), depois);
}

const semAcentoPr = t => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

window.addEventListener("DOMContentLoaded", () => {
  pjEl("pj-btn-pedir")?.addEventListener("click", () => novaProposta(true));
  pjEl("pj-btn-iniciais")?.addEventListener("click", () => novaProposta(false));
  document.querySelectorAll("#pj-vistas button").forEach(b => b.addEventListener("click", () => { PJ.quadro = b.dataset.quadro; renderQuadro(); }));
  pjEl("pj-acao-ok")?.addEventListener("click", confirmarAcaoCartao);
  pjEl("pj-nota-ok")?.addEventListener("click", salvarNotas);
  // Enter num campo confirma (sem isto o navegador aciona o 1º botão, "Cancelar", e perde o que foi digitado)
  [["pj-dlg-acao", "pj-acao-ok"], ["pj-dlg-form", "pj-form-ok"]].forEach(([d, ok]) => pjEl(d)?.addEventListener("keydown", e => {
    if (e.key === "Enter" && e.target.tagName === "INPUT") { e.preventDefault(); pjEl(ok).click(); }
  }));
  pjEl("pj-voltar-lista")?.addEventListener("click", carregarProjetos);
  pjEl("pr-voltar")?.addEventListener("click", () => abrirProjeto(PJ.dados.projeto.id, PJ.revId));
  pjEl("pr-tpu-voltar")?.addEventListener("click", carregarProjetos);
  pjEl("pj-btn-tpu")?.addEventListener("click", () => abrirTpu());
  pjEl("pj-btn-iss")?.addEventListener("click", () => abrirIss());
  pjEl("pr-iss-voltar")?.addEventListener("click", carregarProjetos);
  pjEl("mp-voltar")?.addEventListener("click", () => { if (MP.volta === "tpu") abrirTpu(MP.d?.versao.id); else if (PR.maq) { if (MP.antes) abrirPreco(PR.maq); else pjView("preco"); } else carregarProjetos(); });
  pjEl("pj-voltar-projeto")?.addEventListener("click", () => abrirProjeto(PJ.dados.projeto.id, PJ.revId));
  pjEl("pj-btn-salvar-maq")?.addEventListener("click", salvarMaquinaPj);
  document.querySelectorAll('input[name="pj-inicio"]').forEach(r => r.addEventListener("change", () => {
    if (r.checked && PJ.maq) { PJ.maq.config.inicio = r.value; renderEtapas(); }
  }));
  pjEl("pj-desenho-det")?.addEventListener("toggle", carregarDesenhoPj);
  // Projeto de engenharia: abre a janela de arquivo do computador. O navegador só entrega o nome (nunca a pasta), então o
  // endereço = pasta lembrada + nome. "Copiar como caminho" do Windows traz aspas: são tiradas.
  const semAspas = v => v.trim().replace(/^"(.*)"$/, "$1").trim(), refArq = pjEl("pj-ref-arquivo");
  const juntarRef = () => {
    const nome = refArq.files[0]?.name; if (!nome) return;
    const p = semAspas(pjEl("pj-ref-pasta").value).replace(/[\\/]+$/, "");
    pjEl("pj-ref-texto").value = p ? p + (p.includes("\\") || !p.includes("/") ? "\\" : "/") + nome : nome;
    pjEl("pj-ref-erro").hidden = true;
    if (!p) pjEl("pj-ref-pasta").focus();
  };
  refArq?.addEventListener("change", juntarRef);
  pjEl("pj-ref-pasta")?.addEventListener("input", juntarRef);
  pjEl("pj-ref-escolher")?.addEventListener("click", () => refArq.click());
  pjEl("pj-btn-ref")?.addEventListener("click", () => {
    refArq.value = ""; pjEl("pj-ref-erro").hidden = true;
    pjEl("pj-ref-pasta").value = localStorage.getItem("ce_pasta_projeto") || "";
    pjEl("pj-ref-texto").value = PJ.maq.projeto_ref || ""; pjEl("pj-dlg-ref").returnValue = ""; pjEl("pj-dlg-ref").showModal();
    refArq.click();
  });
  pjEl("pj-ref-ok")?.addEventListener("click", e => {
    const v = semAspas(pjEl("pj-ref-texto").value); pjEl("pj-ref-texto").value = v;
    if (v && !/[\\/]/.test(v)) {   // só o nome não leva a lugar nenhum
      e.preventDefault(); const er = pjEl("pj-ref-erro"); er.textContent = "Falta a pasta: cole o caminho dela acima."; er.hidden = false; pjEl("pj-ref-pasta").focus(); return;
    }
    if (v && !/^https?:/i.test(v)) localStorage.setItem("ce_pasta_projeto", v.replace(/[\\/][^\\/]*$/, ""));
  });
  pjEl("pj-dlg-ref")?.addEventListener("close", () => {
    if (pjEl("pj-dlg-ref").returnValue !== "ok") return;
    PJ.maq.projeto_ref = pjEl("pj-ref-texto").value.trim(); mostrarRefAtual();
    pjStatus("Projeto de engenharia anotado: salve a máquina para gravar.");
  });
  pjEl("btn-sino")?.addEventListener("click", () => {
    const p = pjEl("sino-painel"); p.hidden = !p.hidden; pjEl("btn-sino").setAttribute("aria-expanded", String(!p.hidden));
    if (!p.hidden) renderNotificacoes();
  });
  pjEl("sino-ler-todas")?.addEventListener("click", async () => {
    const ids = NOTIF.lista.filter(n => !n.lida).map(n => n.id);
    if (ids.length) await funcPost("projetos", "notificacoes_ler", { ids }, true);
    NOTIF.lista.forEach(n => { n.lida = true; }); renderNotificacoes(); atualizarNotificacoes();
  });
});
