/* AMGYM: o estado do app, num lugar só. Tudo fica no próprio aparelho (localStorage), sem servidor.
   - HOJE é a data real do celular; ?hoje=AAAA-MM-DD fixa uma data só para conferir telas.
   - S guarda o que a pessoa registra: séries (reg), metas, trocas, ordem, anotações, aquecimento, descanso,
     peso do corpo, ajustes e o treino em andamento.
   - Os dados de exemplo (dados.js) são uma camada por baixo: ligados, mostram três meses de uso inventado;
     desligados, só o que a pessoa registrou. O registro real sempre vence o de exemplo na mesma data. */
(function () {
  var CH = 'amgym', ANTIGA = 'treino-am-proto';
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  var q = /[?&]hoje=(\d{4}-\d{2}-\d{2})/.exec(location.search);
  var HOJE = q ? q[1] : iso(new Date());

  var S = {};
  try { S = JSON.parse(localStorage.getItem(CH) || localStorage.getItem(ANTIGA) || '{}') || {}; } catch (e) { S = {}; }
  ['troca', 'reg', 'meta', 'nota', 'desc', 'aq', 'ordem', 'peso', 'cfg', 'plano', 'feitoEm'].forEach(function (k) { S[k] = S[k] || {}; });
  if (S.cfg.demo === undefined) S.cfg.demo = true;
  if (S.cfg.som === undefined) S.cfg.som = true;
  if (S.cfg.vibra === undefined) S.cfg.vibra = true;

  function grava() {
    try { localStorage.setItem(CH, JSON.stringify(S)); } catch (e) { /* aparelho sem espaço: segue na memória */ }
    resumo();
  }
  /* uma linha para o cartão do AMGYM no início do AM Operação */
  function resumo() {
    var G = window.__G, T = window.__TREINO; if (!G || !T) return;
    var p = T.planoDe(new Date(HOJE + 'T12:00:00').getDay());
    var linha = p ? 'Hoje: ' + p.n.toLowerCase() + (G.feito(HOJE) ? ', feito' : '') : 'Hoje é descanso';
    try { localStorage.setItem('amgym-resumo', JSON.stringify({ linha: linha, em: HOJE })); } catch (e) { /* sem espaço */ }
  }

  /* séries registradas de um exercício num dia: a da pessoa vence a do exemplo */
  function reg(id, k) {
    var r = (S.reg[id] || {})[k]; if (r) return r.some(Boolean) ? r : undefined; /* a pessoa mexeu: vale o dela, mesmo vazio */
    var SIM = window.__SIM;
    if (!S.cfg.demo || !SIM) return undefined;
    if (k === HOJE && SIM.hoje[id]) return SIM.hoje[id].map(function (z) { return z.slice(); });
    var x = (SIM.hist[id] || []).filter(function (z) { return z.d === k; })[0];
    return x ? x.s.map(function (z) { return z.slice(); }) : undefined;
  }
  /* histórico de um exercício por data, do mais antigo ao mais novo */
  function hist(id) {
    var por = {}, SIM = window.__SIM;
    if (S.cfg.demo && SIM && SIM.hist[id]) SIM.hist[id].forEach(function (x) { por[x.d] = x.s; });
    var r = S.reg[id] || {};
    if (S.cfg.demo && SIM && SIM.hoje[id]) por[HOJE] = SIM.hoje[id];
    Object.keys(r).forEach(function (k) { if (r[k] && r[k].some(Boolean)) por[k] = r[k].filter(Boolean); else delete por[k]; });
    return Object.keys(por).sort().map(function (k) { return { d: k, s: por[k], hoje: k === HOJE }; });
  }
  /* dia com pelo menos uma série registrada (ou feito no exemplo) */
  function feito(k) {
    var SIM = window.__SIM;
    if (S.cfg.demo && SIM && SIM.feitos[k]) return true;
    if (S.feitoEm[k]) return true;
    return Object.keys(S.reg).some(function (id) { var r = S.reg[id][k]; return r && r.some(Boolean); });
  }
  function nota(key) {
    if (key in S.nota) return S.nota[key];
    var SIM = window.__SIM; return S.cfg.demo && SIM ? (SIM.notas[key] || '') : '';
  }
  function inicio() {
    var ks = [];
    Object.keys(S.reg).forEach(function (id) { ks = ks.concat(Object.keys(S.reg[id])); });
    var SIM = window.__SIM; if (S.cfg.demo && SIM) ks.push(SIM.INICIO);
    ks.sort(); return ks[0] || HOJE;
  }

  /* dentro do AM Operação: o mesmo guardador de arquivos da Licitação deixa o AMGYM abrir sem internet */
  if ('serviceWorker' in navigator && location.pathname.indexOf('/am-operacao/') === 0) {
    navigator.serviceWorker.register('/am-operacao/web/sw.js', { scope: '/am-operacao/' }).catch(function () {});
  }
  window.__G = { HOJE: HOJE, S: S, grava: grava, reg: reg, hist: hist, feito: feito, nota: nota, inicio: inicio, iso: iso, resumo: resumo };
})();
