// Grupos de acesso e matriz de telas (v7.0.0). Fonte única: as funções "romaneio" e "projetos" usam para travar as
// gravações e o modo "me" devolve ao app as telas e cadastros do usuário (o app só esconde o que não veio).
// Funções puras: Deno e Node (testes).
//
// Grupos: comercial, engenharia, ativo (controle de ativo / inventário), logistica (romaneios). admin vê e edita tudo;
// consulta (login genérico) e usuário sem grupo veem só as telas de consulta.

// Nome de quem está logado, só para contas do domínio do app. Sem conferir o domínio, "real@outro.com" passaria por "real".
export const DOMINIO_LOGIN = "estoque.realguindastes.com";   // igual ao SUPABASE_EMAIL_DOMINIO do app.js
export function usuarioDoEmail(email) {
  const partes = String(email || "").trim().toLowerCase().split("@");
  return partes.length === 2 && partes[1] === DOMINIO_LOGIN && /^[a-z0-9._-]+$/.test(partes[0]) ? partes[0] : "";
}

export const GRUPOS = ["comercial", "engenharia", "ativo", "logistica"];
export const PAPEIS = ["admin", ...GRUPOS, "consulta"];
export const ROTULO_GRUPO = {
  admin: "Administrador", comercial: "Comercial", engenharia: "Engenharia", ativo: "Controle de ativo",
  logistica: "Logística", consulta: "Consulta",
};

// Tela (data-screen do menu) → grupos que editam / que só veem. Telas fora daqui (ajuste…) não aparecem no menu.
export const TELAS = {
  consulta: { editar: ["ativo"], ver: ["comercial", "engenharia", "logistica"] },
  equipamento: { editar: ["ativo"], ver: ["comercial", "engenharia", "logistica"] },
  acessorios: { editar: ["ativo"], ver: ["comercial", "engenharia", "logistica"] },
  dashboard: { editar: ["ativo"], ver: ["comercial", "engenharia", "logistica"] },
  estoquelocal: { editar: ["ativo", "logistica"], ver: ["comercial", "engenharia"] },
  inventario: { editar: ["ativo"], ver: [] },
  cadastro: { editar: ["ativo"], ver: [] },
  cadacess: { editar: ["ativo"], ver: [] },
  projetos: { editar: ["engenharia"], ver: ["comercial"] },
  cadastros: { editar: ["comercial", "engenharia", "logistica", "ativo"], ver: [] },
  envio: { editar: ["logistica"], ver: [] },
  autorizacoes: { editar: [], ver: ["comercial", "engenharia", "logistica", "ativo"] },   // AS emitidas (só ver; quem emite é a aba AS, em Projetos)
  debug: { editar: [], ver: [] },
};
export const TELAS_CONSULTA = ["consulta", "equipamento", "acessorios"];

// Cadastros (opções da tela Cadastros) → grupos que editam / que só veem
export const CADASTROS_GRUPO = {
  clientes: { editar: ["comercial"], ver: ["logistica"] },
  pecas: { editar: ["engenharia"], ver: [] },
  composicao: { editar: ["engenharia"], ver: [] },
  quadros: { editar: ["engenharia"], ver: [] },
  veiculos: { editar: ["logistica"], ver: [] },
  transportadoras: { editar: ["logistica"], ver: [] },
  motoristas: { editar: ["logistica"], ver: [] },
  placas: { editar: ["logistica"], ver: [] },
  gruas: { editar: ["ativo"], ver: ["comercial", "engenharia", "logistica"] },   // frota (GT)
  usuario_papeis: { editar: [], ver: [] },
  auditoria: { editar: [], ver: [] },
};

export const ehAdmin = papeis => (papeis || []).includes("admin");
export const temGrupo = papeis => ehAdmin(papeis) || GRUPOS.some(g => (papeis || []).includes(g));
export const pode = (papeis, ...grupos) => ehAdmin(papeis) || grupos.some(g => (papeis || []).includes(g));

function nivel(def, papeis) {
  if (!def) return null;
  if (pode(papeis, ...def.editar)) return "editar";
  if (pode(papeis, ...def.ver)) return "ver";
  return null;
}

// { tela: "editar" | "ver" } do usuário. Sem grupo (ou consulta): só as telas de consulta, para ver.
export function telasDoUsuario(papeis) {
  if (!temGrupo(papeis)) return Object.fromEntries(TELAS_CONSULTA.map(t => [t, "ver"]));
  const out = {};
  for (const [t, def] of Object.entries(TELAS)) { const n = nivel(def, papeis); if (n) out[t] = n; }
  return out;
}

export function cadastrosDoUsuario(papeis) {
  const out = {};
  for (const [t, def] of Object.entries(CADASTROS_GRUPO)) { const n = nivel(def, papeis); if (n) out[t] = n; }
  return out;
}

export const nivelCadastro = (papeis, tabela) => nivel(CADASTROS_GRUPO[tabela], papeis);
export const nivelTela = (papeis, tela) => (temGrupo(papeis) ? nivel(TELAS[tela], papeis)
  : TELAS_CONSULTA.includes(tela) ? "ver" : null);
