// google v1.0 - Intermediário entre o app e os Apps Scripts do inventário (login único, v7.9.0). Confere o login no Supabase Auth e,
// quando o modo grava, o grupo (estoque.usuario_papeis); repassa ao Google com a chave mestre (segredo MESTRE_GOOGLE, também na
// propriedade MESTRE dos dois scripts) e o nome de quem está logado. Regras em _shared/google.mjs.
// POST JSON { destino: "inventario" | "consolidado", mode, … } com Authorization: Bearer <token>.
// GET ?modo=diag sem login (com &google=1, testa se os dois scripts aceitam a chave).
import postgres from "postgres";
import { createClient } from "@supabase/supabase-js";
import { usuarioDoEmail } from "../_shared/acesso.mjs";
import { conferirScripts, lerPedido, MESTRE_MIN, podeGravar, repassar } from "../_shared/google.mjs";

const VERSION = "google-v1.0";
const ORIGENS = [/^https:\/\/frossipena\.github\.io$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/];

const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 1 });
const chavePublica = (() => {
  try { return JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") || "{}").default; } catch { return ""; }
})() || Deno.env.get("SUPABASE_ANON_KEY") || "";
const auth = createClient(Deno.env.get("SUPABASE_URL")!, chavePublica, { auth: { persistSession: false } });
const chave = () => (Deno.env.get("MESTRE_GOOGLE") || "").trim();

function cors(req: Request): Record<string, string> {
  const o = req.headers.get("Origin") || "";
  return ORIGENS.some(r => r.test(o)) ? {
    "Access-Control-Allow-Origin": o,
    "Access-Control-Allow-Headers": "authorization, content-type, apikey, x-client-info",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Vary": "Origin",
  } : {};
}
const texto = (req: Request, corpo: string, status = 200) => new Response(corpo, {
  status, headers: { ...cors(req), "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
});
const json = (req: Request, obj: Record<string, unknown>, status = 200) => texto(req, JSON.stringify({ version: VERSION, google: true, ...obj }), status);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(req) });
  if (req.method !== "POST") {
    const q = new URL(req.url).searchParams;
    if (q.get("modo") !== "diag") return json(req, { ok: false, error: "use POST" }, 405);
    return json(req, { ok: true, mode: "diag", mestre: chave().length >= MESTRE_MIN,
      ...(q.get("google") === "1" ? { scripts: await conferirScripts(chave()) } : {}) });
  }
  let p: Record<string, unknown> = {};
  try { p = await req.json(); } catch { return json(req, { ok: false, error: "JSON inválido" }, 400); }

  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) return json(req, { ok: false, auth: false, error: "acesso negado" });
  const { data, error } = await auth.auth.getUser(token);
  if (error || !data?.user) {
    // Só o login recusado desloga; Supabase Auth fora do ar é falha passageira
    const recusado = !error || (Number(error.status) >= 400 && Number(error.status) < 500 && Number(error.status) !== 429);
    return json(req, recusado ? { ok: false, auth: false, error: "acesso negado" } : { ok: false, error: "não consegui conferir o login agora; nada foi enviado ao Google" });
  }
  const usuario = usuarioDoEmail(data.user.email);
  if (!usuario) return json(req, { ok: false, auth: false, error: "acesso negado" });   // conta de fora do domínio do app

  const ped = lerPedido(p);
  if (ped.erro) return json(req, { ok: false, error: ped.erro });
  if (ped.grava) {
    let papeis: string[];
    try {
      papeis = usuario === "consulta" ? ["consulta"]
        : (await sql`select papel from estoque.usuario_papeis where usuario = ${usuario}`).map(r => r.papel);
    } catch (e) {
      console.error("papeis", (e as { code?: string })?.code || "erro");
      return json(req, { ok: false, error: "não consegui conferir o seu grupo agora; nada foi gravado" });
    }
    if (!podeGravar(papeis, ped.destino!, ped.modo!)) return json(req, { ok: false, semPermissao: true, error: "o seu grupo não pode gravar aqui" });
  }
  return texto(req, await repassar({ destino: ped.destino!, modo: ped.modo!, grava: ped.grava!, dados: p, usuario, chave: chave() }));
});
