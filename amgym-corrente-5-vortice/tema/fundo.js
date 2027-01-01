/* Vórtice: 14 fios de 1 px em braços de espiral larga, como água girando devagar num ralo ou uma galáxia vista de viés. Cada fio entra
   pela borda, dá menos de uma volta e some perto do centro, que fica preto. São três feixes desiguais com preto entre eles; os dois fios
   que chegam mais perto do centro levam a cor da joia. Os fios nunca se cruzam, porque a torção só depende da distância ao centro.
   Canvas 2D comum, igual em todo navegador. Cada fio é um traço só; como a distância ao centro só diminui ao longo dele, um degradê
   radial opaco serve de degradê ao longo do fio, e o brilho corre de fora para dentro. O ponto mais claro é a cor de tema/fundo.css.
   Desenha a cerca de 30 quadros por segundo, que basta para esta velocidade e poupa bateria. */
(function () {
  var H = document.documentElement, D = document, W = window, T2 = Math.PI * 2;
  var tela = D.createElement('canvas'), x2 = tela.getContext('2d'); tela.className = 'correnteza'; tela.setAttribute('aria-hidden', 'true');
  /* cada fio: ângulo do feixe, afastamento dentro dele, onde termina (fração do raio) e se leva a joia */
  var FIOS = [[0, 0, .062, 1], [0, .08, .085, 0], [0, .18, .115, 0], [0, .31, .155, 0], [0, .47, .21, 0],
    [2.45, 0, .07, 1], [2.45, .09, .1, 0], [2.45, .2, .135, 0], [2.45, .34, .18, 0], [2.45, .51, .24, 0],
    [4.3, 0, .13, 0], [4.3, .1, .165, 0], [4.3, .23, .21, 0], [4.3, .39, .27, 0]], N = FIOS.length, P = 44, VOLTA = 1.9, EIXO = .36, VIES = .74;
  var PARADO = 21, t = PARADO, pressa = 0, larg = 0, alt = 0, quadro = 0, antes = 0, rolou = 0, cor = null, alvo = null;

  function hex(n) { var v = parseInt(getComputedStyle(H).getPropertyValue(n).trim().slice(1), 16); return [v >> 16, v >> 8 & 255, v & 255]; }
  function tom(c, k) { return 'rgb(' + Math.round(c[0] * k) + ',' + Math.round(c[1] * k) + ',' + Math.round(c[2] * k) + ')'; }
  /* o pedido de menos movimento vem pelo CSS, porque cabeca.js responde por matchMedia nesta prévia */
  function parado() { return H.classList.contains('calmo') || getComputedStyle(H).getPropertyValue('--corrente-parada').trim() === '1'; }
  function coberto() { var f = D.getElementById('folha'), c = D.getElementById('cr-cheio'); return D.hidden || (f && !f.hidden) || (c && !c.hidden); }

  /* o brilho ao longo do fio: frente curta, cauda longa; d é a distância até a frente dele */
  var BRILHO = [[-.5, 0], [-.3, .2], [-.14, .62], [-.04, 1], [0, 1], [.07, 0]];
  function brilho(d) {
    for (var n = 1; n < BRILHO.length; n++) if (d < BRILHO[n][0]) { var a = BRILHO[n - 1], b = BRILHO[n]; return d < a[0] ? 0 : a[1] + (b[1] - a[1]) * (d - a[0]) / (b[0] - a[0]); }
    return 0;
  }
  function desenha() {
    /* o centro passeia pouco, no terço de cima e à direita */
    var cx = larg * (.63 + .05 * Math.sin(T2 * t / 58)), cy = alt * (.33 + .025 * Math.cos(T2 * t / 47)), ce = Math.cos(EIXO), se = Math.sin(EIXO), R = 0, i, k;
    /* o plano da espiral está de viés: encolhido em VIES na horizontal dele. R alcança o canto mais longe da tela */
    [[0, 0], [larg, 0], [0, alt], [larg, alt]].forEach(function (c) { var x = c[0] - cx, y = c[1] - cy; R = Math.max(R, Math.hypot((x * ce + y * se) / VIES, y * ce - x * se) * 1.03); });
    x2.clearRect(0, 0, larg, alt); x2.lineWidth = 1;
    for (i = 0; i < N; i++) {
      var f = FIOS[i], fim = f[2], abre = 1 + .28 * Math.sin(T2 * t / 47 + f[0]), c = cor[f[3]], B = .46 + .16 * f[3];
      var p = ((t / (24 + i * 7 % 13) + i * .382) % 1) * 1.7 - .2, g = x2.createRadialGradient(cx, cy, 0, cx, cy, R), ax, ay;
      x2.beginPath();
      for (k = 0; k <= P; k++) {
        var l = Math.log(fim) * k / P, r = Math.exp(l);                                              /* de 1, na borda, até o fim do fio */
        var a = f[0] + f[1] * abre + T2 * t / 72 - VOLTA * l + .13 * Math.sin(1.9 * l + T2 * t / 60); /* gira, torce e respira */
        var u = Math.cos(a) * r * R * VIES, v = Math.sin(a) * r * R, x = cx + u * ce - v * se, y = cy + u * se + v * ce;
        if (!k) x2.moveTo(x, y); else if (k === 1) x2.lineTo((ax + x) / 2, (ay + y) / 2); else x2.quadraticCurveTo(ax, ay, (ax + x) / 2, (ay + y) / 2);
        ax = x; ay = y;
        var some = Math.min(1, Math.log(r / fim) / .7); some = some * some * (3 - 2 * some);            /* apaga antes de chegar ao centro */
        g.addColorStop(Math.min(1, Math.hypot(u, v) / R), tom(c, (B + (1 - B) * brilho((1 - r) / (1 - fim) - p)) * some));
      }
      x2.lineTo(ax, ay); x2.strokeStyle = g; x2.stroke();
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
