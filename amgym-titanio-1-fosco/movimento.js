/* Movimento que o CSS sozinho não dá: número que conta ao entrar na tela e retorno da série marcada. Duração vem dos tokens.
   Nada roda em repouso: cada contagem termina e solta o quadro. ?calmo desliga. */
(function () {
  var H = document.documentElement;
  function calmo() { return H.classList.contains('calmo'); }
  /* lê um token de duração em milissegundos */
  function ms(t) { var v = getComputedStyle(H).getPropertyValue(t).trim(), n = parseFloat(v) || 0; return calmo() ? 0 : /ms$/.test(v) ? n : n * 1000; }
  window.Movimento = { ms: ms, conta: conta };

  /* o iPhone só aplica :active com um ouvinte de toque na página */
  document.addEventListener('touchstart', function () {}, { passive: true });

  /* ---------- números ---------- */
  var NUM = '.kpi .v, .d-kcal b, .reg-num b';
  function conta(raiz) {
    var dur = ms('--dur-numero'); if (!dur || !raiz) return;
    raiz.querySelectorAll(NUM).forEach(function (e) {
      if (e.children.length || !e.offsetParent) return;
      var fim = e.textContent, m = /\d[\d.]*(?:,\d+)?/.exec(fim); if (!m) return;
      var casas = (m[0].split(',')[1] || '').length, alvo = parseFloat(m[0].replace(/\./g, '').replace(',', '.')); if (!alvo) return;
      var milhar = m[0].indexOf('.') >= 0, t0 = null, ultimo = fim;
      function passo(t) {
        if (!e.isConnected || e.textContent !== ultimo) return;      /* a tela mudou o número no meio: vale o dela */
        if (t0 === null) t0 = t;
        var p = Math.min(1, (t - t0) / dur), q = 1 - Math.pow(1 - p, 4);
        ultimo = p === 1 ? fim : fim.slice(0, m.index) + (alvo * q).toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas, useGrouping: milhar }) + fim.slice(m.index + m[0].length);
        e.textContent = ultimo;
        if (p < 1) requestAnimationFrame(passo);
      }
      requestAnimationFrame(passo);
    });
  }
  function tela() {
    var v = ['vista-ex', 'vista-dia'].map(function (i) { return document.getElementById(i); }).filter(function (e) { return !e.hidden; })[0];
    return v || document.querySelector('#vista-semana > div:not([hidden])');
  }
  var vista = null;
  function mudou() { var t = tela(), c = t && t.id + (t.id === 'vista-dia' ? window.__diaAtual : ''); if (c !== vista) { vista = c; conta(t); } }
  document.addEventListener('click', function () { requestAnimationFrame(mudou); });
  window.addEventListener('popstate', function () { requestAnimationFrame(mudou); });

  /* ---------- série marcada ----------
     exercicio.js refaz a tela ao marcar; a captura guarda qual série era e a classe entra na linha nova */
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('.s-ok'); if (!b || b.getAttribute('aria-pressed') === 'true') return;
    var qual = b.dataset.aq === undefined ? '[data-s="' + b.dataset.s + '"]' : '[data-aq="' + b.dataset.aq + '"]';
    setTimeout(function () {
      var l = document.querySelector('.s-ok' + qual + '[aria-pressed="true"]');
      if (l) l.closest('.serie').classList.add('marcou');
    }, 0);
  }, true);
})();
