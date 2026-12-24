// Teste das regras do Kanban de propostas (supabase/functions/_shared/kanban.mjs):  node testes/kanban.test.js
const assert = require("assert");
(async () => {
  const k = await import("../supabase/functions/_shared/kanban.mjs");
  const COM = ["comercial"], ENG = ["engenharia"], ADM = ["admin"];
  const ids = (p, papeis) => k.acoesDoCartao(p, papeis).map(a => a.id);
  // Aplica uma ação e devolve o cartão novo
  const HOJE = "2026-12-21";
  const CAMPOS = { enviada: { validade_em: "2027-01-05", proxima_acao: "Ligar", proxima_acao_em: "2026-12-28" }, preparar: { aceite_em: HOJE, aceite_por: "Fulano", aceite_doc: "\\\\srv\\aceite.pdf" }, perder: { motivo_tipo: "preco" } };
  const faz = (p, acao, papeis, texto = "x", campos = CAMPOS[acao]) => { const r = k.aplicarAcao(p, acao, texto, papeis, campos, HOJE); assert.ok(!r.erro, `${acao}: ${r.erro}`); return { ...p, ...r.mudancas }; };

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
  // Enviada: próxima ação com data é obrigatória e não pode estar no passado; validade é opcional
  assert.match(k.aplicarAcao(p, "enviada", "", COM, {}, HOJE).erro, /informe: Próxima ação/);
  assert.match(k.aplicarAcao(p, "enviada", "", COM, { proxima_acao: "Ligar", proxima_acao_em: "2026-12-20" }, HOJE).erro, /20\/12\/2026 já passou/);
  assert.match(k.aplicarAcao(p, "enviada", "", COM, { proxima_acao: "Ligar", proxima_acao_em: "2026-02-30" }, HOJE).erro, /data inválida/);
  p = faz(p, "enviada", COM); assert.deepStrictEqual([p.etapa, p.validade_em, p.proxima_acao_em], ["followup", "2027-01-05", "2026-12-28"]);
  // Aceite: só com a proposta oficial emitida; quem, quando (nunca no futuro) e o documento; com mais de uma opção, qual delas; encerra a próxima ação
  assert.match(k.aplicarAcao(p, "preparar", "", COM, CAMPOS.preparar, HOJE).erro, /emita o PDF na aba Proposta/);
  const duas = { ...p, opcoes_proposta: [{ id: "7", rotulo: "Opção 1" }, { id: "8", rotulo: "Opção 2" }] };
  assert.strictEqual(k.acoesDoCartao(duas, COM).find(a => a.id === "preparar").campos[0].id, "opcao");
  assert.match(k.aplicarAcao(duas, "preparar", "", COM, CAMPOS.preparar, HOJE).erro, /Opção que o cliente aceitou/);
  const ac2 = k.aplicarAcao(duas, "preparar", "", COM, { ...CAMPOS.preparar, opcao: "8" }, HOJE); assert.ok(ac2.campos.opcao === "8" && !("opcao" in ac2.mudancas));
  p = { ...p, opcoes_proposta: [{ id: "7", rotulo: "Opção 1" }] }; assert.strictEqual(k.aplicarAcao(p, "preparar", "", COM, CAMPOS.preparar, HOJE).campos.opcao, "7", "uma opção só: não pergunta");
  assert.match(k.aplicarAcao(p, "preparar", "", COM, { ...CAMPOS.preparar, aceite_doc: "" }, HOJE).erro, /documento de aceite/);
  assert.match(k.aplicarAcao(p, "preparar", "", COM, { aceite_em: "2026-12-22", aceite_por: "X" }, HOJE).erro, /ainda não chegou/);
  assert.match(k.aplicarAcao(p, "preparar", "", COM, { aceite_em: HOJE }, HOJE).erro, /Quem aceitou/);
  assert.deepStrictEqual([faz(p, "preparar", COM).aceite_por, faz(p, "preparar", COM).proxima_acao_em], ["Fulano", null]);
  assert.strictEqual(faz(faz(p, "preparar", COM), "emitir", COM).etapa, "emitir_as");
  assert.strictEqual(k.acoesDoCartao(faz(p, "preparar", COM), COM).find(a => a.id === "emitir").tela, "as", "emitir é na aba AS");

  // Perdido não chega a Emitir AS; motivo da lista obrigatório ("outro" pede o texto); só o admin reabre, na etapa em que estava
  assert.match(k.aplicarAcao(p, "perder", " ", COM).erro, /Motivo da perda/);
  assert.match(k.aplicarAcao(p, "perder", " ", COM, { motivo_tipo: "chute" }).erro, /opção inválida/);
  assert.match(k.aplicarAcao(p, "perder", " ", COM, { motivo_tipo: "outro" }).erro, /escreva o motivo/);
  assert.strictEqual(faz(p, "perder", COM, "").motivo_perda, "Preço");
  const perdido = faz(p, "perder", COM, "10% acima", { motivo_tipo: "preco", concorrente: "Grua Y" });
  assert.deepStrictEqual([perdido.motivo_perda, perdido.concorrente], ["Preço: 10% acima", "Grua Y"]);
  assert.deepStrictEqual([faz(perdido, "reabrir", ADM).motivo_tipo, faz(perdido, "reabrir", ADM).concorrente], [null, null]);
  assert.deepStrictEqual(ids(perdido, COM), []);
  assert.ok(k.aplicarAcao(perdido, "emitir", "", ADM).erro && k.aplicarAcao(perdido, "preparar", "", ADM).erro);
  assert.strictEqual(k.colunaEngenharia(perdido), null);
  assert.strictEqual(faz(perdido, "reabrir", ADM).etapa, "followup");
  assert.deepStrictEqual(ids({ etapa: "emitir_as" }, ADM), ["revisar"]);   // mudou o escopo depois da AS: volta pela proposta
  assert.strictEqual(faz(faz({ etapa: "emitir_as" }, "revisar", COM), "fork", COM).etapa, "emitir_as");

  // Revisão: retorna sempre à Engenharia; no fork a proposta atual volta para onde estava
  const rev = faz(p, "revisar", COM);
  assert.deepStrictEqual(ids(rev, COM), ["retornar", "fork", "perder"]);
  const ret = faz(rev, "retornar", COM);
  assert.deepStrictEqual([ret.etapa, ret.status], ["aguardando_engenharia", "solicitado"]);
  assert.strictEqual(faz(rev, "fork", COM).etapa, "followup");
  assert.ok(faz(rev, "fork", COM).status === "configurado", "o fork não mexe na situação técnica da atual");

  // Revisão só de preço ou texto: a Engenharia ganha a devolução com 1 toque; nas outras, não
  assert.deepStrictEqual(ids(ret, ENG), ["pendencia"]);
  const soCom = faz(rev, "retornar", COM, "x", { so_comercial: true });
  assert.deepStrictEqual(ids(soCom, ENG), ["sem_mudanca", "pendencia"]);
  assert.ok(k.aplicarAcao(ret, "sem_mudanca", "", ENG).erro, "sem o pedido não vale");
  const frk = k.aplicarAcao(rev, "fork", "x", COM, { so_comercial: true }, HOJE);
  assert.ok(frk.campos.so_comercial && !("so_comercial" in frk.mudancas), "no fork vale para a proposta nova, não para a atual");

  // Alertas do cartão e espera
  const f = { etapa: "followup", proxima_acao: "Ligar", proxima_acao_em: "2026-12-19", validade_em: "2026-12-24" };
  assert.deepStrictEqual(k.alertasDoCartao(f, HOJE).map(a => a.texto), ["Ação atrasada 2 dia(s): Ligar"]);
  assert.deepStrictEqual(k.alertasDoCartao(f, HOJE, 3).map(a => a.tipo), ["vencida", "hoje"]);
  assert.match(k.alertasDoCartao({ ...f, proxima_acao_em: HOJE, validade_em: "2026-12-20" }, HOJE).map(a => a.texto).join("|"), /^Hoje: Ligar\|Validade da proposta venceu em 20\/12\/2026$/);
  assert.deepStrictEqual(k.alertasDoCartao({ etapa: "followup" }, HOJE).map(a => a.texto), ["Sem próxima ação"]);
  assert.deepStrictEqual(k.alertasDoCartao({ ...f, espera_ate: "2027-02-01" }, HOJE), [], "em espera não alerta");
  assert.ok(k.emEspera({ etapa: "followup", espera_ate: "2027-02-01" }, HOJE) && !k.emEspera({ etapa: "followup", espera_ate: HOJE }, HOJE), "volta no dia marcado");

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
  console.log("ok kanban: caminho até Emitir AS, aprovação só do admin, perdido, revisão, fork e pendência; próxima ação, aceite, motivo em lista, alertas e espera");
})().catch(e => { console.error(e); process.exit(1); });
