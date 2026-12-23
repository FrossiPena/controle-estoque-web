// Intermediário do Google (login único, v7.9.0): o app não fala mais com os Apps Scripts. A função "google" confere o login no
// Supabase, confere o grupo quando o modo grava, e repassa o pedido por POST com a chave mestre (segredo MESTRE_GOOGLE) e o nome
// verdadeiro de quem está logado. Regras aqui (funções puras: Deno e Node); a função só junta login, banco e segredo.
import { nivelTela } from "./acesso.mjs";

const SCRIPT = id => `https://script.google.com/a/macros/realguindastes.com/s/${id}/exec`;

// Modo que não estiver aqui é recusado: modo novo no script = acrescentar em "ler" ou em "gravar" (com as telas que dão direito).
export const DESTINOS = {
  inventario: {
    nome: "Inventário", url: SCRIPT("AKfycbxClcs2PLsAt7RjwMxV-ThLMVevpPesjnyH1rDrse6ORbPNgbP4-xAOSuq5O1xIWZ2j"),
    ler: ["get_lin", "ultimo_inv", "lista_inv", "linhas_inv", "inv_resumo", "ultimo_numinv"],
    gravar: { log_mov: ["cadastro"], upload_foto: ["cadastro", "inventario"], clear_lin: ["inventario"] },
  },
  consolidado: {
    nome: "Consolidado", url: SCRIPT("AKfycbxE5uwmWek7HDPlBh1cD52HPDsIREptl31j-BTt2wXWaoj2KxOYQiVXmHMAP0PiDjeT"),
    ler: ["gruas_lista", "gts_por_grua", "gts_todos", "lancas_grua", "h_por_l", "gruas", "exata", "patrimonio_por_h", "i_por_h", "desc_pt",
      "machinecards_por_gt", "compat_previa", "verificar_peca"],
    // ajuste: nasce do Inventário ítem ou da conferência do romaneio (peça não encontrada)
    gravar: { compat_inserir: ["equipamento"], gravar_ajuste: ["cadastro", "envio"] },
  },
};

export const MESTRE_MIN = 32;      // igual aos Apps Scripts
export const PRAZO_MS = 120000;    // abaixo do limite de 150 s da função; o app desiste antes (30 s no registro, 60 s na foto)

// { destino, modo, grava } ou { erro }
export function lerPedido(p) {
  const destino = String(p?.destino || ""), modo = String(p?.mode || "").trim();
  const d = Object.hasOwn(DESTINOS, destino) ? DESTINOS[destino] : null;
  if (!d) return { erro: "destino inválido" };
  if (Object.hasOwn(d.gravar, modo)) return { destino, modo, grava: true };
  return d.ler.includes(modo) ? { destino, modo, grava: false } : { erro: "modo inválido ou ausente" };
}

export const podeGravar = (papeis, destino, modo) => DESTINOS[destino].gravar[modo].some(t => nivelTela(papeis, t) === "editar");

// Devolve sempre o texto JSON para o app. Nunca repete sozinho (uma gravação poderia entrar duas vezes) nem devolve "auth: false":
// isso faria o app deslogar a pessoa por um problema que é da chave mestre.
export async function repassar({ destino, modo, grava, dados, usuario, chave, buscar = fetch, prazoMs = PRAZO_MS }) {
  // incerto = o pedido saiu e não se sabe se gravou: o app manda conferir antes de repetir
  const falha = (error, incerto) => JSON.stringify({ ok: false, google: true, ...(incerto ? { incerto: true } : {}), error: error + (incerto ? ". Confira na planilha se gravou antes de repetir" : "") });
  const nome = DESTINOS[destino].nome;
  if (String(chave || "").length < MESTRE_MIN) return falha("falta a chave MESTRE_GOOGLE no Supabase (Edge Functions → Secrets)");
  const corpo = { ...dados, mode: modo, mestre: chave, usuario };   // vencem o que o app mandar com esses nomes
  for (const k of ["destino", "user", "pass"]) delete corpo[k];
  let raw = "", status = 0;
  try {
    const resp = await buscar(DESTINOS[destino].url, { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(corpo), redirect: "follow", signal: AbortSignal.timeout(prazoMs) });
    status = resp.status; raw = await resp.text();
  } catch {
    return falha(`o Google não respondeu (${nome})`, grava);
  }
  let j = null; try { j = JSON.parse(raw); } catch { /* página de erro do Google */ }
  if (!j || typeof j !== "object") {
    return falha(`o Google respondeu fora do padrão (${nome}, HTTP ${status})`, grava);
  }
  if (j.auth === false) return falha(`o script do ${nome} recusou a chave mestre: confira a propriedade MESTRE dele`);
  return raw;
}

// Diagnóstico (?modo=diag&google=1): cada script aceita a chave? Só versão e sim/não
export async function conferirScripts(chave, buscar = fetch) {
  const out = {};
  await Promise.all(Object.keys(DESTINOS).map(async destino => {
    const j = JSON.parse(await repassar({ destino, modo: "login", grava: false, dados: {}, usuario: "diag", chave, buscar, prazoMs: 30000 }));
    out[destino] = j.ok ? { aceito: true, versao: j.version } : { aceito: false, erro: j.error };
  }));
  return out;
}
