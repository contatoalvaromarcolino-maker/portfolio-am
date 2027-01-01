/* Fita: 12 fios de 1 px que andam juntos como uma faixa de seda. Ela desce a tela em diagonal e torce sobre si mesma: de frente os
   fios se afastam, de lado se juntam num feixe e trocam de ordem. A torção caminha ao longo da fita. Os dois fios do centro levam a joia.
   A conta é de uma faixa no espaço vista de frente: cada fio tem posição na largura e profundidade, e o que está atrás fica mais escuro.
   Parente da Correnteza (previas/f5-correnteza): mesmas cores, tempos, pausas e resposta à rolagem. Canvas 2D comum.
   As cores são opacas, então o ponto mais claro da tela é a própria cor declarada em tema/fundo.css. */
(function () {
  var H = document.documentElement, D = document, W = window, T2 = Math.PI * 2;
  var tela = D.createElement('canvas'), x2 = tela.getContext('2d'); tela.className = 'correnteza'; tela.setAttribute('aria-hidden', 'true');
  /* quanto cada fio leva da joia, de uma borda da fita à outra */
  var JOIA = [0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0], N = JOIA.length, P = 56, EIXO = .5;
  var PARADO = 21, t = PARADO, pressa = 0, larg = 0, alt = 0, quadro = 0, antes = 0, rolou = 0, cor = null, alvo = null;

  function hex(n) { var v = parseInt(getComputedStyle(H).getPropertyValue(n).trim().slice(1), 16); return [v >> 16, v >> 8 & 255, v & 255]; }
  function tom(c, k) { return 'rgb(' + Math.round(c[0] * k) + ',' + Math.round(c[1] * k) + ',' + Math.round(c[2] * k) + ')'; }
  /* o pedido de menos movimento vem pelo CSS, porque cabeca.js responde por matchMedia nesta prévia */
  function parado() { return H.classList.contains('calmo') || getComputedStyle(H).getPropertyValue('--corrente-parada').trim() === '1'; }
  function coberto() { var f = D.getElementById('folha'), c = D.getElementById('cr-cheio'); return D.hidden || (f && !f.hidden) || (c && !c.hidden); }

  /* o brilho: frente curta, cauda longa; d é a distância até a frente dele, 0 a 1 é quanto acende */
  function brilho(d) { return d > .07 || d < -.5 ? 0 : d > 0 ? 1 - d / .07 : d > -.04 ? 1 : d > -.14 ? 1 - (-.04 - d) * 3.8 : d > -.3 ? .62 - (-.14 - d) * 2.625 : .2 - (-.3 - d); }
  function desenha() {
    var ex = -Math.sin(EIXO), ey = Math.cos(EIXO), L = (alt / 2 + larg * .5) / ey, cx = larg * .5, cy = alt * .5, i, k, eixo = [];
    for (k = 0; k <= P; k++) {
      var s = (k / P * 2 - 1) * L, a = s / alt * T2, g0 = a * .62 + .9 - Math.PI * t / 50; /* a fita se repete a cada meia volta: 50 s */
      var g = g0 - .3 * Math.sin(2 * g0);                                                  /* demora de frente, vira depressa */
      eixo.push([s, .15 * Math.sin(a * .8 + .6 - T2 * t / 58), Math.cos(g), Math.sin(g), .33 + .05 * Math.sin(a * .5 + T2 * t / 47)]);
    }
    x2.clearRect(0, 0, larg, alt); x2.lineWidth = 1;
    for (i = 0; i < N; i++) {
      var j = Math.sin((i / (N - 1) * 2 - 1) * 1.2) / Math.sin(1.2), v = .2 * (j * j - .4), ax, ay; /* fios mais juntos nas bordas; v: a seção da fita é levemente arqueada, como tecido */
      var q = JOIA[i], c = [0, 1, 2].map(function (n) { return cor[0][n] + (cor[1][n] - cor[0][n]) * q; }), B = .46 + .16 * q;
      var p = ((t / (24 + i * 7 % 13) + i * .382) % 1) * 1.7 - .2, gr = x2.createLinearGradient(cx - ex * L, cy - ey * L, cx + ex * L, cy + ey * L);
      x2.beginPath();
      for (k = 0; k <= P; k++) {
        var e = eixo[k], z = j * e[3] + v * e[2], o = e[1] + e[4] * (j * e[2] - v * e[3]) * (1 + .22 * z); /* z: profundidade, com perspectiva */
        var x = cx + ex * e[0] + ey * o * larg, y = cy + ey * e[0] - ex * o * larg, f = Math.max(0, Math.min(1, .5 + z * .6));
        if (!k) x2.moveTo(x, y); else if (k === 1) x2.lineTo((ax + x) / 2, (ay + y) / 2); else x2.quadraticCurveTo(ax, ay, (ax + x) / 2, (ay + y) / 2);
        ax = x; ay = y;
        if (k % 2) continue;                                      /* um ponto de cor a cada dois basta */
        var b = B * (.7 + .5 * f); gr.addColorStop(k / P, tom(c, Math.min(1, b + (1 - b) * brilho(k / P - p) * (.55 + .45 * f))));
      }
      x2.lineTo(ax, ay); x2.strokeStyle = gr; x2.stroke();
    }
  }
  function anda(agora) {
    quadro = requestAnimationFrame(anda);
    var d = agora - antes; if (d < 30) return; antes = agora; d = Math.min(d, 100) / 1000;
    var y = W.scrollY, v = Math.abs(y - rolou) / d; rolou = y;
    /* rolar apressa a corrente até 2,6 vezes num arremesso e cerca de 1,5 na rolagem comum, e ela volta ao passo normal em cerca de um segundo */
    var quer = Math.min(1.6, v / 900); pressa += (quer - pressa) * (1 - Math.exp(-d / (quer > pressa ? .18 : .5)));
    t += d * (1 + pressa);
    for (var i = 0; i < 2; i++) for (var k = 0; k < 3; k++) cor[i][k] += (alvo[i][k] - cor[i][k]) * (1 - Math.exp(-d / .2));
    desenha();
  }
  function decide() {
    cancelAnimationFrame(quadro); quadro = 0;
    if (parado()) { t = PARADO; cor = alvo.map(function (c) { return c.slice(); }); desenha(); }
    else if (!coberto()) { antes = performance.now(); rolou = W.scrollY; quadro = requestAnimationFrame(anda); }
  }
  function veste() { alvo = [hex('--fio-prata'), hex('--fio-joia')]; if (!cor || !quadro) { cor = alvo.map(function (c) { return c.slice(); }); if (larg) desenha(); } }
  function mede() {
    var l = tela.clientWidth, a = tela.clientHeight, r = Math.min(2, W.devicePixelRatio || 1); if (l === larg && a === alt) return;
    larg = l; alt = a; tela.width = Math.round(l * r); tela.height = Math.round(a * r); x2.setTransform(r, 0, 0, r, 0, 0); desenha();
  }
  D.body.insertBefore(tela, D.body.firstChild); veste(); mede(); decide();
  W.addEventListener('resize', mede, { passive: true });
  D.addEventListener('marca', veste); D.addEventListener('visibilitychange', decide);
  /* folha aberta ou descanso em tela cheia: para no quadro em que estava */
  var olho = new MutationObserver(decide);
  ['folha', 'cr-cheio'].forEach(function (i) { var e = D.getElementById(i); if (e) olho.observe(e, { attributes: true, attributeFilter: ['hidden'] }); });
  /* só para prova: põe o desenho num instante dado */
  W.__correnteza = { em: function (s) { cancelAnimationFrame(quadro); quadro = 0; t = s; cor = alvo.map(function (c) { return c.slice(); }); desenha(); }, segue: decide, estado: function () { return { t: t, anda: !!quadro, pressa: pressa }; } };
})();
