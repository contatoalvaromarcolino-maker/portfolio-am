/* Galeria, nos dois modos: a placa do item ativo desliza do antigo para o novo, e a tela entra do lado para onde se foi.
   Só transform, por Web Animations, na ::before do item. Nada roda em repouso; ?calmo desliga. */
(function () {
  var H = document.documentElement;
  var GRUPO = [['.abas-lista', '.aba[aria-selected="true"]'], ['.pilula', '[aria-pressed="true"]'], ['.esf-l', '[aria-pressed="true"]'], ['.arq-poses', '[aria-pressed="true"]']];
  function calmo() { return H.classList.contains('calmo') || matchMedia('(prefers-reduced-motion:reduce)').matches; }
  /* do = retângulo do item antigo */
  function desliza(novo, de) {
    if (!novo || !de || !de.width || calmo()) return;
    var para = novo.getBoundingClientRect(); if (!para.width) return;
    var dx = de.left + de.width / 2 - para.left - para.width / 2, dy = de.top + de.height / 2 - para.top - para.height / 2;
    if (Math.abs(dx) + Math.abs(dy) < 2) return;
    var o = { duration: window.Movimento.ms('--dur-placa'), easing: 'cubic-bezier(.2,.75,.15,1)' };
    novo.animate({ transform: ['translate(' + dx + 'px,' + dy + 'px) scaleX(' + de.width / para.width + ')', 'none'] }, Object.assign({ pseudoElement: '::before' }, o));
    novo.animate({ color: ['#FFFFFF', getComputedStyle(novo).color] }, { duration: o.duration * .3, easing: 'linear' });   /* a placa cobre quase todo o caminho no primeiro terço; a letra troca junto */
  }
  window.Galeria = { desliza: desliza };
  document.addEventListener('click', function (ev) {
    var t = ev.target; if (!t.closest) return;
    var aba = t.closest('.aba'), dir = null;
    if (aba) {
      var todas = [].slice.call(aba.parentNode.children), vai = todas.indexOf(aba), era = todas.findIndex(function (b) { return b.getAttribute('aria-selected') === 'true'; });
      dir = vai === era ? 0 : vai > era ? 8 : -8;
    } else if (t.closest('.voltar')) dir = -8;
    else if (t.closest('.dia,.tocavel-ex,.comecar')) dir = 8;
    if (dir !== null) { H.style.setProperty('--entra-x', dir + 'px'); H.style.setProperty('--entra-y', dir ? '0px' : '6px'); }
    GRUPO.forEach(function (g) {
      var c = t.closest(g[0]); if (!c) return;
      var velho = c.querySelector(g[1]), n = [].indexOf.call(document.querySelectorAll(g[0]), c), de = velho && velho.getBoundingClientRect();
      requestAnimationFrame(function () {
        var agora = c.isConnected ? c : document.querySelectorAll(g[0])[n], novo = agora && agora.querySelector(g[1]);
        if (novo && novo !== velho) desliza(novo, de);
      });
    });
  }, true);
})();
