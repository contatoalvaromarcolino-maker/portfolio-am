/* Leque: 13 fios de 1 px que nascem juntos de um ponto fora da tela, embaixo à direita, e se abrem como jatos de fonte ou talos ao vento.
   Cada um tem curva própria; eles andam em grupos de dois ou três, com vão entre os grupos. Dois vizinhos do meio levam a joia.
   A conta é em volta da origem: cada ponto do fio tem distância e ângulo, e o brilho sobe pela distância.
   Parente da Correnteza (previas/f5-correnteza): mesmas cores, tempos, pausas e resposta à rolagem. Canvas 2D comum.
   As cores são opacas, então o ponto mais claro da tela é a própria cor declarada em tema/fundo.css. */
(function () {
  var H = document.documentElement, D = document, W = window, T2 = Math.PI * 2;
  var tela = D.createElement('canvas'), x2 = tela.getContext('2d'); tela.className = 'correnteza'; tela.setAttribute('aria-hidden', 'true');
  /* cada fio: onde sai no leque (0 é a borda de cima, 1 a da esquerda), quanto verga, quanto leva da joia */
  var FIOS = [[0, -.5, 0], [.06, -.38, 0], [.21, -.2, 0], [.25, -.06, 0], [.3, -.02, 0], [.45, .12, 1], [.49, .2, 1], [.62, .2, 0], [.67, .34, 0], [.7, .42, 0], [.86, .36, 0], [.9, .5, 0], [1, .52, 0]], N = FIOS.length, P = 30;
  var PARADO = 21, t = PARADO, pressa = 0, larg = 0, alt = 0, quadro = 0, antes = 0, rolou = 0, cor = null, alvo = null;

  function hex(n) { var v = parseInt(getComputedStyle(H).getPropertyValue(n).trim().slice(1), 16); return [v >> 16, v >> 8 & 255, v & 255]; }
  function tom(c, k) { return 'rgb(' + Math.round(c[0] * k) + ',' + Math.round(c[1] * k) + ',' + Math.round(c[2] * k) + ')'; }
  /* o pedido de menos movimento vem pelo CSS, porque cabeca.js responde por matchMedia nesta prévia */
  function parado() { return H.classList.contains('calmo') || getComputedStyle(H).getPropertyValue('--corrente-parada').trim() === '1'; }
  function coberto() { var f = D.getElementById('folha'), c = D.getElementById('cr-cheio'); return D.hidden || (f && !f.hidden) || (c && !c.hidden); }

  /* o brilho: frente curta, cauda longa; d é a distância até a frente dele, 0 a 1 é quanto acende */
  function brilho(d) { return d > .07 || d < -.5 ? 0 : d > 0 ? 1 - d / .07 : d > -.04 ? 1 : d > -.14 ? 1 - (-.04 - d) * 3.8 : d > -.3 ? .62 - (-.14 - d) * 2.625 : .2 - (-.3 - d); }
  function desenha() {
    var ox = larg * .84, oy = alt * 1.1, R = Math.sqrt(ox * ox + oy * oy) * 1.06, i, k;
    var abre = .74 + .1 * Math.sin(T2 * t / 47), pende = -.12 + .07 * Math.sin(T2 * t / 60 + .8);  /* o leque abre e fecha, e pende */
    x2.clearRect(0, 0, larg, alt); x2.lineWidth = 1;
    for (i = 0; i < N; i++) {
      var w = FIOS[i], q = w[2], ax, ay; x2.beginPath();
      for (k = 1; k <= P; k++) {
        var u = k / P, r = u * R;
        var an = pende + w[0] * abre + w[1] * .62 * u * u                                 /* sai reto e verga para a ponta */
          + .1 * u * Math.sin(u * 3.4 + w[0] * 2.4 + i * .35 - T2 * t / 58);              /* o vento sobe pelo talo */
        var x = ox - Math.sin(an) * r, y = oy - Math.cos(an) * r;
        if (k === 1) x2.moveTo(x, y); else if (k === 2) x2.lineTo((ax + x) / 2, (ay + y) / 2); else x2.quadraticCurveTo(ax, ay, (ax + x) / 2, (ay + y) / 2);
        ax = x; ay = y;
      }
      x2.lineTo(ax, ay);
      /* o brilho: frente curta, cauda longa, sobe da origem para a ponta, um por fio, cada um no seu tempo */
      var c = [0, 1, 2].map(function (n) { return cor[0][n] + (cor[1][n] - cor[0][n]) * q; }), B = .46 + .16 * q;
      var p = ((t / (24 + i * 7 % 13) + i * .382) % 1) * 1.7 - .2, g = x2.createRadialGradient(ox, oy, 0, ox, oy, R);
      for (k = 0; k <= 28; k++) { var b = B * (.55 + .75 * k / 28); g.addColorStop(k / 28, tom(c, Math.min(1, b + (1 - b) * brilho(k / 28 - p)))); } /* a base também clareia para a ponta */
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
