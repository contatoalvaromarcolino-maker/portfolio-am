/* Titânio Escovado: o reflexo da placa. Canvas 2D comum, pintado uma vez e de novo só quando a joia muda.
   Parado em repouso. A faixa anda com a rolagem e dá uma volta inteira ao trocar de aba; só transform se move. */
(function () {
  var H = document.documentElement, N = 1024, M = 64, ANG = 32 * Math.PI / 180, PASSO = .34, REPOUSO = .04;
  function no(cls, pai) { var n = document.createElement('div'); n.className = cls; if (pai) pai.appendChild(n); return n; }
  var caixa = no('metal'), eixo = no('metal-eixo', caixa), varre = no('metal-varre', eixo), tela = document.createElement('canvas');
  caixa.setAttribute('aria-hidden', 'true'); tela.width = N * 4; tela.height = M; varre.appendChild(tela);
  var P = 1, usada = '', atual = 0, menos = false, marcado = 0, troca = 0, volta = null;
  function calmo() { return menos || H.classList.contains('calmo') || !tela.animate; }

  /* ---------- cor: conta em OKLab, para a claridade do fundo ser a que está escrita aqui ---------- */
  function lin(v) { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }
  function gam(v) { v = Math.min(1, Math.max(0, v)); return 255 * (v <= .0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - .055); }
  function paraLab(hex) {
    var n = parseInt(hex.slice(1), 16), r = lin(n >> 16), g = lin(n >> 8 & 255), b = lin(n & 255);
    var l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
    return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s];
  }
  function paraRgb(L, a, b) {
    var l = Math.pow(L + .3963377774 * a + .2158037573 * b, 3), m = Math.pow(L - .1055613458 * a - .0638541728 * b, 3), s = Math.pow(L - .0894841775 * a - 1.291485548 * b, 3);
    return [gam(4.0767416621 * l - 3.3077115913 * m + .2309699292 * s), gam(-1.2684380046 * l + 2.6097574011 * m - .3413193965 * s), gam(-.0041960863 * l - .7034186147 * m + 1.707614701 * s)];
  }

  /* faixa com uma borda curta e uma cauda longa, como luz comprida em metal escovado; u dá a volta em 1 */
  function faixa(u, c, curta, longa) { var q = u - c; q -= Math.round(q); return q > 0 ? Math.exp(-q * q / (2 * curta * curta)) : 1 / Math.cosh(q / longa); }
  function veste() {
    var hex = getComputedStyle(H).getPropertyValue('--joia-clara').trim(); if (hex === usada) return;
    var j = paraLab(hex), cr = Math.hypot(j[1], j[2]), k = cr ? Math.min(1, .13 / cr) : 0, x2 = tela.getContext('2d'), im = x2.createImageData(N, M), T = Math.PI * 2, i, y, o = 0;
    for (y = 0; y < M; y++) {
      /* ao longo da faixa: abre do alto para o pé, e o fio só acende onde a luz bate */
      var t = (y + .5) / M, abre = .7 + .75 * t, luz = Math.exp(-Math.pow((t - .36) / .24, 2));
      for (i = 0; i < N; i++) {
        var u = i / N, L = .158 + .022 * Math.sin(T * u * 2 + 1.2 + t) + .014 * Math.sin(T * u * 3 + 4 - t * 1.5);
        L += .235 * faixa(u, .5, .017 * abre, .095 * abre) + .17 * faixa(u, .84 + .05 * t, .07 * abre, .03) + .115 * faixa(u, .2 - .04 * t, .022, .07 * abre);
        var q = (u - .5 - .03 * abre) / .0013, fio = Math.exp(-q * q / 2) * luz;
        L += (.4 - L) * fio * .85;
        var c = paraRgb(L, j[1] * k * fio - .001, j[2] * k * fio - .006);
        im.data[o++] = c[0]; im.data[o++] = c[1]; im.data[o++] = c[2]; im.data[o++] = 255;
      }
    }
    for (i = 0; i < 4; i++) x2.putImageData(im, N * i, 0);
    usada = hex;
  }

  /* ---------- lugar da faixa ---------- */
  /* quem pede menos movimento fica com a faixa parada. Lido pelo CSS porque cabeca.js responde "não" a essa pergunta em matchMedia */
  function pede() { menos = getComputedStyle(caixa).getPropertyValue('--parado').trim() === '1'; }
  function mede() {
    pede();
    var w = caixa.offsetWidth, h = caixa.offsetHeight, v = w * Math.cos(ANG) + h * Math.sin(ANG), c = w * Math.sin(ANG) + h * Math.cos(ANG);
    P = Math.ceil(v * 1.1); caixa.style.setProperty('--p', P + 'px'); caixa.style.setProperty('--v', v + 'px'); caixa.style.setProperty('--c', Math.ceil(c) + 4 + 'px');
    poe();
  }
  function poe() {
    var x = (calmo() ? 0 : -window.scrollY * PASSO) + REPOUSO * P; x = x % P; if (x > 0) x -= P;
    atual = x; tela.style.transform = 'translate3d(' + x + 'px,0,0)';
  }
  function andado() { return volta ? new DOMMatrixReadOnly(getComputedStyle(varre).transform).m41 : 0; }
  /* a tela nova começa no topo: a faixa parte de onde estava, e na troca de aba passa por tudo uma vez antes de pousar */
  function desliza(antes, giro) {
    var d = antes + andado() - atual; d -= Math.round(d / P) * P;
    if (giro > 0 && d > 0) d -= P; if (giro < 0 && d < 0) d += P;
    if (volta) volta.cancel();
    if (!giro && Math.abs(d) < 1) { volta = null; return; }
    /* d e a chegada valem o mesmo lugar da placa quando diferem de um período inteiro */
    var fim = giro && Math.abs(d) < P * .5 ? giro * P : 0;
    var a = volta = varre.animate([{ transform: 'translate3d(' + d + 'px,0,0)' }, { transform: 'translate3d(' + fim + 'px,0,0)' }], { duration: giro ? 1300 : 700, easing: 'cubic-bezier(.3,.1,.1,1)' });
    a.onfinish = function () { if (volta === a) volta = null; };
  }
  function quadro() {
    marcado = 0; var antes = atual, t = troca; troca = 0; poe();
    if (t && !calmo() && !document.hidden) desliza(antes, t === 2 ? 1 : t === 3 ? -1 : 0);
  }
  function agenda() { if (!marcado) marcado = requestAnimationFrame(quadro); }

  veste(); document.body.insertBefore(caixa, document.body.firstChild); mede();
  window.addEventListener('scroll', agenda, { passive: true });
  window.addEventListener('resize', mede);
  document.addEventListener('marca', veste);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { pede(); poe(); } else if (volta) { volta.cancel(); volta = null; } });

  /* troca de aba: 2 para a direita, 3 para a esquerda. Abrir ou fechar dia e exercício: 1, só acompanha a volta ao topo */
  var abas = [].slice.call(document.querySelectorAll('.aba')), pos = -1;
  function ligada() { for (var i = 0; i < abas.length; i++) if (abas[i].getAttribute('aria-selected') === 'true') return i; return -1; }
  if (abas.length) {
    pos = ligada();
    var olho = new MutationObserver(function (l) {
      var n = ligada();
      if (n >= 0 && n !== pos) { troca = n > pos ? 2 : 3; pos = n; } else if (!troca && l.some(function (m) { return m.attributeName === 'hidden'; })) troca = 1;
      if (troca) agenda();
    });
    olho.observe(abas[0].parentNode, { attributes: true, attributeFilter: ['aria-selected'], subtree: true });
    ['vista-dia', 'vista-ex'].forEach(function (id) { var v = document.getElementById(id); if (v) olho.observe(v, { attributes: true, attributeFilter: ['hidden'] }); });
  }
})();
