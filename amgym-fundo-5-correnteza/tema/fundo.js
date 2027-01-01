/* Correnteza: 14 fios de 1 px, como linhas de fluxo de túnel de vento. A corrente faz uma curva larga pela tela e se abre em volta
   de um corpo que não se vê; os fios do meio, que passam rente a ele, levam a cor da joia. Os fios nunca se cruzam.
   Canvas 2D comum, igual em todo navegador. Cada fio é um traço só com um degradê opaco ao longo dele: o brilho anda porque o degradê
   anda, e o ponto mais claro da tela é a própria cor declarada em tema/fundo.css.
   Desenha a cerca de 30 quadros por segundo, que basta para esta velocidade e poupa bateria. */
(function () {
  var H = document.documentElement, D = document, W = window, T2 = Math.PI * 2;
  var tela = D.createElement('canvas'), x2 = tela.getContext('2d'); tela.className = 'correnteza'; tela.setAttribute('aria-hidden', 'true');
  /* quanto cada fio leva da joia, do primeiro ao último */
  var JOIA = [0, 0, 0, 0, 0, .5, 1, 1, .5, 0, 0, 0, 0, 0], N = JOIA.length, P = 30, EIXO = .3;
  var PARADO = 21, t = PARADO, pressa = 0, larg = 0, alt = 0, quadro = 0, antes = 0, rolou = 0, cor = null, alvo = null;

  function hex(n) { var v = parseInt(getComputedStyle(H).getPropertyValue(n).trim().slice(1), 16); return [v >> 16, v >> 8 & 255, v & 255]; }
  function tom(c, k) { return 'rgb(' + Math.round(c[0] * k) + ',' + Math.round(c[1] * k) + ',' + Math.round(c[2] * k) + ')'; }
  /* o pedido de menos movimento vem pelo CSS, porque cabeca.js responde por matchMedia nesta prévia */
  function parado() { return H.classList.contains('calmo') || getComputedStyle(H).getPropertyValue('--corrente-parada').trim() === '1'; }
  function coberto() { var f = D.getElementById('folha'), c = D.getElementById('cr-cheio'); return D.hidden || (f && !f.hidden) || (c && !c.hidden); }

  function desenha() {
    var ex = -Math.sin(EIXO), ey = Math.cos(EIXO), L = (alt / 2 + larg * .45) / ey, cx = larg * .5, cy = alt * .5, i, k;
    var corpo = .42 * Math.sin(T2 * t / 60 - .5) * alt / 2; /* o corpo invisível sobe e desce pela corrente */
    x2.clearRect(0, 0, larg, alt); x2.lineWidth = 1;
    for (i = 0; i < N; i++) {
      var j = i / (N - 1) * 2 - 1, lado = j < 0 ? -1 : 1, ax, ay;
      x2.beginPath();
      for (k = 0; k <= P; k++) {
        var s = (k / P * 2 - 1) * L, a = s / alt * T2, r = (s - corpo) / (larg * .42);
        var o = .3 * Math.sin(a * .92 + .5 - T2 * t / 58 + j * .16)                        /* a curva larga */
          + j * (.34 + .15 * Math.cos(a * .8 + 1.1 + T2 * t / 47))                          /* aperta e folga */
          + lado * .2 * Math.exp(-Math.abs(j) * 1.5) * Math.exp(-r * r);                    /* contorna o corpo */
        var x = cx + ex * s + ey * o * larg, y = cy + ey * s - ex * o * larg;
        if (!k) x2.moveTo(x, y); else if (k === 1) x2.lineTo((ax + x) / 2, (ay + y) / 2); else x2.quadraticCurveTo(ax, ay, (ax + x) / 2, (ay + y) / 2);
        ax = x; ay = y;
      }
      x2.lineTo(ax, ay);
      /* o brilho: frente curta, cauda longa, um por fio, cada um no seu tempo */
      var q = JOIA[i], c = [0, 1, 2].map(function (n) { return cor[0][n] + (cor[1][n] - cor[0][n]) * q; }), B = .46 + .16 * q;
      var p = ((t / (24 + i * 7 % 13) + i * .382) % 1) * 1.7 - .2, g = x2.createLinearGradient(cx - ex * L, cy - ey * L, cx + ex * L, cy + ey * L);
      [[-.5, B], [-.3, B + (1 - B) * .2], [-.14, B + (1 - B) * .62], [-.04, 1], [0, 1], [.07, B]].forEach(function (m) { g.addColorStop(Math.max(0, Math.min(1, p + m[0])), tom(c, m[1])); });
      x2.strokeStyle = g; x2.stroke();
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
