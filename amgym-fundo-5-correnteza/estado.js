/* AMGYM: o estado do app, num lugar só. Tudo fica no próprio aparelho (localStorage), sem servidor.
   - HOJE é a data real do celular; ?hoje=AAAA-MM-DD fixa uma data só para conferir telas.
   - S guarda o que a pessoa registra: séries (reg), metas, trocas, ordem, anotações, aquecimento, descanso,
     peso do corpo, ajustes e o treino em andamento.
   - Os dados de exemplo (dados.js) são uma camada por baixo: ligados, mostram três meses de uso inventado;
     desligados, só o que a pessoa registrou. O registro real sempre vence o de exemplo na mesma data. */
(function () {
  var CH = 'amgym', ANTIGA = 'treino-am-proto';
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  var q = /[?&]hoje=(\d{4}-\d{2}-\d{2})/.exec(location.search) || (window.__HOJE_FIXO ? [0, window.__HOJE_FIXO] : null); /* prévia: a data é fixa */
  var HOJE = q ? q[1] : iso(new Date());
  var HOJEF = q ? q[1] : window.Personal.hojeFortaleza(); /* fase e reavaliação contam a data de Fortaleza */

  /* de quem é este estado (e-mail da conta) vai dentro dele, em _dono: estado e dono nunca se separam. A versão anterior
     só tinha a marca amgym-dono; sem nenhum dos dois, fica vazio até a primeira sessão conferida em sync.js */
  function donoGravado() { try { return localStorage.getItem('amgym-dono'); } catch (e) { return null; } }
  /* o app antigo (protótipo) só é ponto de partida em aparelho que nunca teve conta: depois disso, sem estado é sem estado */
  function antigo() { return donoGravado() || localStorage.getItem('amgym-migrado') ? null : localStorage.getItem(ANTIGA); }
  var S = null, DONO = null, REV, DO_ANTIGO = null;
  try { S = JSON.parse(localStorage.getItem(CH) || (DO_ANTIGO = antigo())); } catch (e) { S = null; }
  var VAZIO = !S; /* não havia estado (ou estava cortado): sync.js o refaz com o que está no banco */
  if (S) { DONO = S._dono || donoGravado(); REV = S._rev; delete S._dono; delete S._rev; } else S = {};
  ['troca', 'reg', 'meta', 'nota', 'desc', 'aq', 'ordem', 'peso', 'cintura', 'falta', 'refeicao', 'cfg', 'plano', 'feitoEm', 'carimbo'].forEach(function (k) { S[k] = S[k] || {}; });
  S.cfg.demo = false; /* o app novo não tem camada de exemplo: nada de exemplo na tela nem no servidor */
  if (S.cfg.som === undefined) S.cfg.som = true;
  if (S.cfg.vibra === undefined) S.cfg.vibra = true;

  /* grava no aparelho e avisa a fila de saída: o que mudou vira evento para o servidor.
     _rev diz qual gravação é a mais nova, aqui ou no retrato do banco, que leva o mesmo número (refaz, em sync.js). Vem do
     relógio, para duas abas não darem o mesmo número a coisas diferentes, e nunca anda para trás. Só sobe depois que a
     abertura conferiu o estado (g.certo): antes disso ele pode estar velho, e número novo o faria valer. */
  function gravaLocal() {
    var g = window.__G || {}, d = donoGravado(), meu = g.dono;
    if (g.soMemoria || (d && meu && d !== meu)) return; /* outra pessoa entrou em outra aba: esta não escreve por cima */
    if (g.certo) g.rev = Math.max(Date.now(), (g.rev || 0) + 1);
    var tudo = { _dono: meu || undefined, _rev: g.rev };
    Object.keys(S).forEach(function (c) { tudo[c] = S[c]; });
    try { localStorage.setItem(CH, JSON.stringify(tudo)); }
    catch (e) { /* sem espaço: fica o estado anterior, com número menor que o do retrato no banco */ }
    resumo();
  }
  function grava() { if (window.Vendo) return; gravaLocal(); if (window.Sync) window.Sync.mudou(); }
  /* uma linha para o cartão do AMGYM no início do AM Operação */
  function resumo() {
    var G = window.__G, T = window.__TREINO; if (!G || !T) return;
    var p = T.planoDe(new Date(HOJE + 'T12:00:00').getDay());
    var linha = p ? 'Hoje: ' + nomeDo(HOJE, p).toLowerCase() + (G.feito(HOJE) ? ', feito' : '') : !T.semTreino(new Date(HOJE + 'T12:00:00').getDay()) ? 'Hoje é descanso' : T.semPlano() ? T.avisoSemPlano() : 'Hoje sem treino';
    try { localStorage.setItem('amgym-resumo', JSON.stringify({ linha: linha, em: HOJE })); } catch (e) { /* sem espaço */ }
  }

  /* séries registradas de um exercício num dia */
  function reg(id, k) {
    var r = (S.reg[id] || {})[k]; if (r) return r.some(Boolean) ? r : undefined;
  }
  /* histórico de um exercício por data, do mais antigo ao mais novo */
  function hist(id) {
    var por = {}, r = S.reg[id] || {};
    Object.keys(r).forEach(function (k) { if (r[k] && r[k].some(Boolean)) por[k] = r[k].filter(Boolean); });
    return Object.keys(por).sort().map(function (k) { return { d: k, s: por[k], hoje: k === HOJE }; });
  }
  /* Feito ou Parcial: a regra mora em personal.js, a mesma que o PC usa */
  function feitas(k) { return window.Personal.feitasEm(S.reg, k, S.carimbo[k]); }
  function situacao(k) { return window.Personal.situacao(S.carimbo[k], S.feitoEm[k], feitas(k)); }
  function feito(k) { return situacao(k).feito; }
  function parcial(k) { var s = situacao(k); return s.parcial ? s : null; }
  /* o dia já tem algum registro de treino */
  function comecou(k) {
    return !!S.feitoEm[k] || feitas(k) > 0 || Object.keys(S.concluido || {}).some(function (c) { return S.concluido[c] && c.split('|').pop() === k; });
  }
  /* chamar antes de gravar o registro: dia que já tinha algum fica no critério em que nasceu; o que ficou sem nenhum
     (série marcada por engano e desmarcada) ganha carimbo novo */
  function carimba(k, p) {
    if (p && k >= window.Personal.REGRA2_DESDE && !comecou(k)) S.carimbo[k] = window.Personal.carimbo(p);
  }
  /* o nome guardado no dia vence o do plano atual */
  function nomeDo(k, p) { return S.carimbo[k] && comecou(k) ? S.carimbo[k].nome : p.n; }
  function nota(key) { return key in S.nota ? S.nota[key] : ''; }
  function inicio() {
    var ks = [];
    Object.keys(S.reg).forEach(function (id) { ks = ks.concat(Object.keys(S.reg[id])); });
    ks.sort(); return ks[0] || HOJE;
  }

  window.__G = { dono: DONO, vazio: VAZIO, rev: REV, antigo: DO_ANTIGO, HOJE: HOJE, HOJEF: HOJEF, S: S, grava: grava, gravaLocal: gravaLocal, reg: reg, hist: hist, feito: feito, parcial: parcial, feitas: feitas, comecou: comecou, carimba: carimba, nomeDo: nomeDo, nota: nota, inicio: inicio, iso: iso, resumo: resumo };
})();
