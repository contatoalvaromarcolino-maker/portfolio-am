/* AMGYM, o que o personal publicou na aba Treino: fase e semana, avisos da semana e cumprimento.
   As contas ficam em personal.js; aqui só a tela. */
(function () {
  var G = window.__G, S = G.S, P = window.Personal, esc = window.Cat.esc;
  var SEM = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  function historico() { return S.gym && S.gym.historico; }
  function dados() {
    var faltas = Object.keys(S.falta).sort(), ini = G.inicio();
    return { historico: historico(), hoje: G.HOJE, inicio: faltas[0] && faltas[0] < ini ? faltas[0] : ini,
             feito: G.feito, parte: function (k) { var s = G.parcial(k); return s ? s.parte : 0; }, faltou: function (k) { return !!S.falta[k]; }, carimbado: function (k) { return !!(S.carimbo || {})[k]; } };
  }
  /* dia passado, previsto pelo plano daquela data e sem série: é nele que cabe o "não fiz" */
  function marcavel(k) { return !!S.gym && k < G.HOJE && !G.feito(k) && !G.parcial(k) && P.previsto(historico(), k); }
  function alternaFalta(k) {
    if (S.falta[k]) delete S.falta[k]; else S.falta[k] = 1;
    G.grava();
  }

  function aviso(texto, extra) {
    return '<p class="dica"><i class="dot f-losango c-amarelo" aria-hidden="true"></i><span>' + texto + '</span></p>' + (extra || '');
  }
  function topo() {
    var box = document.getElementById('personal-topo'), gym = S.gym || {}, h = '';
    var f = P.fase(gym.fase, G.HOJEF);
    if (f) h += '<p class="fase-linha">' + window.MF.inicio(esc(f.texto)) + '</p>';
    var avisos = '';
    var r = P.reavaliacao(gym.avaliacao && gym.avaliacao.proxima, G.HOJEF);
    if (r) avisos += aviso(esc(r.texto));
    var falta = [];
    if (P.venceSemana(S.peso, G.HOJE)) falta.push('peso');
    if (P.venceSemana(S.cintura, G.HOJE)) falta.push('cintura');
    if (falta.length) avisos += aviso('Falta registrar ' + falta.join(' e ') + ' desta semana.', '<button type="button" class="bt-sec" id="ir-corpo">Registrar agora</button>');
    if (S.gym && +G.HOJEF.slice(8) <= 7) avisos += aviso('Começo de mês: tire as fotos.');
    if (avisos) h += '<div class="grp bloco avisos-p">' + avisos + '</div>';
    box.innerHTML = h;
  }

  /* os três cartões de 7, 30 e 90 dias, os avisos de queda e a nota; vale para o treino e para a dieta */
  function janelas(o, feitas) {
    var semBase = [], quedas = '';
    var kpis = [7, 30, 90].map(function (n) {
      var c = P.cumprimento(o, n);
      if (!c.comparavel) semBase.push(n);
      if (c.aviso) quedas += aviso('Em ' + n + ' dias caiu de ' + c.anterior + '% para ' + c.pct + '%.');
      return '<div class="kpi fixo" data-j="' + n + '"><span class="v">' + (c.pct === null ? '—' : c.pct + '%') + '</span><span class="r">' + n + ' dias</span>' +
        '<span class="sub">' + c.feitos + ' de ' + (c.feitos + c.parciais + c.naoFeitos) + ' ' + feitas + '</span>' +
        (c.parciais ? '<span class="sub">' + c.parciais + (c.parciais === 1 ? ' parcial' : ' parciais') + '</span>' : '') + '<span class="sub">' + c.semRegistro + ' sem registro</span></div>';
    }).join('');
    var lista = semBase.length === 3 ? '' : semBase.join(' e ') + ' dias: ';
    return '<div class="kpis tres">' + kpis + '</div>' + quedas +
      (semBase.length ? '<p class="nota-media">' + lista + (lista ? 'ainda' : 'Ainda') + ' sem período anterior para comparar.</p>' : '');
  }

  function cumprimento() {
    var box = document.getElementById('cumprimento');
    if (!historico()) { box.innerHTML = ''; return; }
    var o = dados(), cartoes = janelas(o, 'feitos');
    var chips = '';
    for (var i = 14; i >= 1; i--) {
      var k = P.somaDias(G.HOJE, -i);
      if (!marcavel(k) || (!S.falta[k] && k < o.inicio)) continue;
      chips += '<button type="button" class="chip falta-dia" data-k="' + k + '" aria-pressed="' + !!S.falta[k] + '">' +
        SEM[P.diaDaSemana(k)] + ' ' + +k.slice(8) + (S.falta[k] ? ': não fiz' : '') + '</button>';
    }
    box.innerHTML = '<div class="gt">Cumprimento</div><div class="grp bloco cump">' + cartoes +
      (chips ? '<p class="nota-media">Não treinou num destes dias? Toque nele. Toque de novo para desfazer.</p><div class="chips faltas">' + chips + '</div>' : '') + '</div>';
  }

  function desenha() { topo(); cumprimento(); }
  document.getElementById('personal-topo').addEventListener('click', function (ev) {
    if (ev.target.closest('#ir-corpo')) window.__vaiAba('aba-corpo');
  });
  document.getElementById('cumprimento').addEventListener('click', function (ev) {
    var b = ev.target.closest('.falta-dia'); if (!b) return;
    alternaFalta(b.dataset.k);
    window.__redesenhaSemana();
  });
  window.__personal = { desenha: desenha, dados: dados, marcavel: marcavel, alternaFalta: alternaFalta, janelas: janelas };
  desenha();
})();
