// Google e login simulados para os testes de tela (login único, v7.9.0).
// O app só pode falar com o Google pela função "google" do Supabase: qualquer pedido direto a script.google.com derruba o teste.
const GUARDADO = (user = "real") => ({ user, refresh: "r0" });                      // localStorage.ce_auth de quem já entrou
const TOKEN = (n = "") => ({ access_token: "tok" + n, refresh_token: "r" + n, expires_in: 3600 });
const CAB = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*" };

// responder(destino, params) → objeto da resposta do script; ou { status, corpo } cru se devolver __cru. Chamar DEPOIS das outras rotas do Supabase (a última rota vence).
async function rotaGoogle(ctx, responder = () => ({ ok: true, version: "mock", gts: [] })) {
  const diretos = [];
  await ctx.route("https://script.google.com/**", r => { diretos.push(r.request().url()); return r.abort(); });
  await ctx.route("https://*.supabase.co/functions/v1/google", async r => {
    const req = r.request();
    if (req.method() === "OPTIONS") return r.fulfill({ status: 204, headers: CAB });
    const { destino, ...p } = JSON.parse(req.postData());
    const o = await responder(destino, p, req);
    if (o && o.__cru) return o.__cru === "queda" ? r.abort() : r.fulfill({ status: o.status || 200, headers: CAB, body: o.__cru });
    return r.fulfill({ headers: CAB, contentType: "application/json", body: JSON.stringify(o) });
  });
  return diretos;
}

module.exports = { rotaGoogle, GUARDADO, TOKEN };
