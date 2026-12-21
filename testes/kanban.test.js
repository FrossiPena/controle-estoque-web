// Teste das regras do Kanban de propostas (supabase/functions/_shared/kanban.mjs):  node testes/kanban.test.js
const assert = require("assert");
(async () => {
  const k = await import("../supabase/functions/_shared/kanban.mjs");
  const COM = ["comercial"], ENG = ["engenharia"], ADM = ["admin"];
  const ids = (p, papeis) => k.acoesDoCartao(p, papeis).map(a => a.id);
  // Aplica uma ação e devolve o cartão novo
  const faz = (p, acao, papeis, texto = "x") => { const r = k.aplicarAcao(p, acao, texto, papeis); assert.ok(!r.erro, `${acao}: ${r.erro}`); return { ...p, ...r.mudancas }; };

  // Caminho inteiro até Emitir AS (a confirmação da Engenharia leva à Elaboração: função projetos)
  let p = faz({ etapa: "dados_iniciais", status: "dados_iniciais" }, "pedir", COM);
  assert.deepStrictEqual([p.etapa, p.status, k.colunaEngenharia(p)], ["aguardando_engenharia", "solicitado", "recebido"]);
  p = { ...p, etapa: "elaboracao", status: "configurado" };
  assert.strictEqual(k.colunaEngenharia(p), "devolvido");
  p = faz(p, "aprovacao", COM);
  // Só o admin aprova ou devolve
  assert.deepStrictEqual(ids(p, COM), ["perder"]);
  assert.ok(k.aplicarAcao(p, "aprovar", "", COM).semPermissao);
  assert.strictEqual(faz(p, "devolver", ADM).etapa, "elaboracao");
  p = faz(p, "aprovar", ADM); assert.strictEqual(p.etapa, "envio");
  p = faz(p, "enviada", COM); assert.strictEqual(p.etapa, "followup");
  assert.strictEqual(faz(faz(p, "preparar", COM), "emitir", COM).etapa, "emitir_as");

  // Perdido não chega a Emitir AS; motivo obrigatório; só o admin reabre, na etapa em que estava
  assert.match(k.aplicarAcao(p, "perder", " ", COM).erro, /Motivo da perda/);
  const perdido = faz(p, "perder", COM, "preço");
  assert.strictEqual(perdido.motivo_perda, "preço");
  assert.deepStrictEqual(ids(perdido, COM), []);
  assert.ok(k.aplicarAcao(perdido, "emitir", "", ADM).erro && k.aplicarAcao(perdido, "preparar", "", ADM).erro);
  assert.strictEqual(k.colunaEngenharia(perdido), null);
  assert.strictEqual(faz(perdido, "reabrir", ADM).etapa, "followup");
  assert.deepStrictEqual(ids({ etapa: "emitir_as" }, ADM), []);

  // Revisão: retorna sempre à Engenharia; no fork a proposta atual volta para onde estava
  const rev = faz(p, "revisar", COM);
  assert.deepStrictEqual(ids(rev, COM), ["retornar", "fork", "perder"]);
  const ret = faz(rev, "retornar", COM);
  assert.deepStrictEqual([ret.etapa, ret.status], ["aguardando_engenharia", "solicitado"]);
  assert.strictEqual(faz(rev, "fork", COM).etapa, "followup");
  assert.ok(faz(rev, "fork", COM).status === "configurado", "o fork não mexe na situação técnica da atual");

  // Engenharia: pendência comercial e resposta
  const pend = faz(ret, "pendencia", ENG);
  assert.strictEqual(k.colunaEngenharia(pend), "pendencia");
  assert.deepStrictEqual(ids(pend, ENG), ["retomar"]);
  assert.deepStrictEqual(ids(pend, COM), ["perder", "responder"]);
  assert.strictEqual(k.colunaEngenharia(faz(pend, "responder", COM)), "recebido");
  assert.ok(k.aplicarAcao(ret, "pendencia", "x", COM).semPermissao);

  // Toda ação leva a uma coluna que existe
  const cols = [...k.ETAPAS, ...k.COLUNAS_ENG].map(e => e.id);
  k.ETAPAS.forEach(e => k.acoesDoCartao({ etapa: e.id, status: "solicitado" }, ADM).forEach(a => assert.ok(a.para === null || cols.includes(a.para), a.id)));
  console.log("ok kanban: caminho até Emitir AS, aprovação só do admin, perdido, revisão, fork e pendência");
})().catch(e => { console.error(e); process.exit(1); });
