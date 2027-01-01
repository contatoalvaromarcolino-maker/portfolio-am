/* Aurora da Joia: pinta as três faixas uma vez, em resolução baixa, e o CSS as move (tema/fundo.css).
   Canvas 2D comum, igual em todo navegador. Só volta a pintar quando a pessoa troca a joia. */
(function () {
  var H = document.documentElement, L = 288, A = 360, caixa = document.createElement('div'), usada = '';
  caixa.className = 'aurora'; caixa.setAttribute('aria-hidden', 'true');
  /* base: altura da borda acesa; curva: quanto ela ondula; pe e cauda: quanto a luz desce e sobe a partir da borda */
  var FAIXAS = [
    { cor: '--aurora', base: .62, curva: .06, fase: .4, pe: .026, cauda: .125, dobra: 2.1 },
    { cor: '--aurora-2', base: .6, curva: .07, fase: 3.1, pe: .032, cauda: .15, dobra: 1.6 },
    { cor: '--aurora-prata', base: .6, curva: .045, fase: 4.4, pe: .022, cauda: .085, dobra: 2.6 }
  ];
  FAIXAS.forEach(function (f, i) { f.tela = document.createElement('canvas'); f.tela.width = L; f.tela.height = A; f.tela.className = 'a' + (i + 1); caixa.appendChild(f.tela); });

  function pinta(f, hex) {
    var n = parseInt(hex.slice(1), 16), x2 = f.tela.getContext('2d'), im = x2.createImageData(L, A), d = im.data, x, y, k;
    for (x = 0; x < L; x++) {
      var u = x / (L - 1), onda = Math.sin(u * 5.2 + f.fase) + .45 * Math.sin(u * 9.7 + f.fase * 2.3), borda = f.base + f.curva * onda;
      /* a luz corre pela faixa em trechos mais fortes e mais fracos e some antes das pontas */
      var ponta = Math.sin(Math.PI * u), forca = Math.pow(ponta, .7) * (.72 + .28 * Math.sin(u * Math.PI * 2 * f.dobra + f.fase));
      var cauda = f.cauda * (.8 + .35 * Math.sin(u * 7.3 + f.fase * 1.7));
      for (y = 0; y < A; y++) {
        var v = (y + .5) / A, q = v - borda, a = q > 0 ? Math.exp(-q * q / (2 * f.pe * f.pe)) : 1 / Math.pow(Math.cosh(q / cauda), 2);
        a *= Math.min(1, v / .12, (1 - v) / .12);
        k = (y * L + x) * 4; d[k] = n >> 16; d[k + 1] = n >> 8 & 255; d[k + 2] = n & 255; d[k + 3] = 255 * a * forca;
      }
    }
    x2.putImageData(im, 0, 0);
  }
  function veste() {
    var c = getComputedStyle(H), cores = FAIXAS.map(function (f) { return c.getPropertyValue(f.cor).trim(); });
    if (cores.join() === usada) return;
    FAIXAS.forEach(function (f, i) { pinta(f, cores[i]); });
    if (usada && caixa.animate && !H.classList.contains('calmo')) caixa.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, easing: 'cubic-bezier(.23,1,.32,1)' });
    usada = cores.join();
  }
  veste(); document.body.insertBefore(caixa, document.body.firstChild);
  document.addEventListener('marca', veste);
  document.addEventListener('visibilitychange', function () { caixa.classList.toggle('pausa', document.hidden); });
})();
