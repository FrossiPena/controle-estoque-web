// precos v1.2 - Informa ao banco quem está mudando (app.usuario), para a trilha única de auditoria (v7.11.0).
// precos v1.1 - Segurança: só vale conta do domínio do app (usuarioDoEmail em _shared/acesso.mjs).
// precos v1.0 - Porta do cálculo de preço (v7.6.0). ESTE REPOSITÓRIO É PÚBLICO: aqui não há fórmula, coeficiente, valor nem nome de
// linha de custo. Tudo isso fica em funções e tabelas de um schema fechado do banco, cujo SQL é guardado fora do Git (ver CLAUDE.md,
// "Precificação"). Esta função só confere o login no Supabase Auth, repassa o pedido e devolve a resposta; quem pode ver é decidido
// no banco (permissão própria, login pessoal). POST JSON { modo, ... } com Authorization: Bearer <token>; GET ?modo=diag sem login.
import postgres from "postgres";
import { createClient } from "@supabase/supabase-js";
import { usuarioDoEmail } from "../_shared/acesso.mjs";

const VERSION = "precos-v1.2";
const ORIGENS = [/^https:\/\/frossipena\.github\.io$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/];

const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 1 });
const chavePublica = (() => {
  try { return JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") || "{}").default; } catch { return ""; }
})() || Deno.env.get("SUPABASE_ANON_KEY") || "";
const auth = createClient(Deno.env.get("SUPABASE_URL")!, chavePublica, { auth: { persistSession: false } });

function cors(req: Request): Record<string, string> {
  const o = req.headers.get("Origin") || "";
  return ORIGENS.some(r => r.test(o)) ? {
    "Access-Control-Allow-Origin": o,
    "Access-Control-Allow-Headers": "authorization, content-type, apikey, x-client-info",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Vary": "Origin",
  } : {};
}
// no-store: preço não fica no cache do navegador nem de intermediários
const json = (req: Request, obj: unknown, status = 200) => new Response(JSON.stringify(obj), {
  status, headers: { ...cors(req), "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
});
const txt = (v: unknown) => String(v ?? "").trim();

// Recusas escritas para o usuário passam; qualquer outro erro do banco vira texto genérico (a mensagem original pode citar valores)
function mensagem(e: unknown): string {
  const x = e as { code?: string; message?: string; constraint_name?: string };
  if (x?.code === "P0200") return txt(x.message);
  if (x?.code === "P0100") return "versão publicada não muda";
  if (x?.code === "P0101") return "a TPU está sem um valor necessário para este cálculo";
  if (x?.code === "P0103") return "a forma de cálculo desta versão foi alterada depois de publicada: cálculo recusado";
  if (x?.code === "3F000" || x?.code === "42883") return "precificação ainda não instalada";
  return "erro no cálculo de preço";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(req) });
  if (req.method !== "POST") {
    return txt(new URL(req.url).searchParams.get("modo")) === "diag" ? json(req, { ok: true, version: VERSION, mode: "diag" })
      : json(req, { ok: false, version: VERSION, error: "use POST" }, 405);
  }
  let p: Record<string, unknown> = {};
  try { p = await req.json(); } catch { return json(req, { ok: false, version: VERSION, error: "JSON inválido" }, 400); }
  const modo = txt(p.modo);

  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  const { data, error } = token ? await auth.auth.getUser(token) : { data: null, error: true };
  if (error || !data?.user) return json(req, { ok: false, auth: false, version: VERSION, error: "acesso negado" });
  const usuario = usuarioDoEmail(data.user.email);
  if (!usuario) return json(req, { ok: false, auth: false, version: VERSION, error: "acesso negado" });   // conta de fora do domínio do app
  if (!/^[a-z0-9_]{1,40}$/.test(modo)) return json(req, { ok: false, version: VERSION, error: "modo inválido ou ausente" });
  try {
    const r = await sql.begin(async tx => {
      await tx`select set_config('app.usuario', ${usuario}, true), set_config('app.origem', ${"precos:" + modo}, true)`;
      return (await tx`select preco.api(${modo}, ${tx.json(p as postgres.JSONValue)}, ${usuario}) r`)[0].r;
    });
    return json(req, { ...r, ok: true, version: VERSION, modo });
  } catch (e) {
    console.error(modo, (e as { code?: string })?.code || "erro");   // sem a mensagem: ela pode citar valores
    return json(req, { ok: false, version: VERSION, modo, error: mensagem(e) });
  }
});
