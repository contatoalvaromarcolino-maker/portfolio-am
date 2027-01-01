/* Órbita: 10 fios de 1 px, trechos de elipses grandes em volta de um centro que fica fora da tela, abaixo e à direita, como órbitas vistas
   de viés. Elas se juntam em dois feixes de inclinação própria, com preto largo entre eles, e cada feixe
   aperta de um lado e abre na ponta; as duas do meio do feixe interno levam a cor da joia.
   As elipses inclinam, achatam e folgam devagar. Parente da Correnteza: mesmos tempos, mesmo brilho, mesmas pausas.
   Canvas 2D comum, igual em todo navegador. Cada fio é um traço só com um degradê opaco ao longo dele: o brilho anda porque o degradê
   anda, e o ponto mais claro da tela é a própria cor declarada em tema/fundo.css.
   Desenha a cerca de 30 quadros por segundo, que basta para esta velocidade e poupa bateria. */
(function () {
  var H = document.documentElement, D = document, W = window, T2 = Math.PI * 2;
  var tela = D.createElement('canvas'), x2 = tela.getContext('2d'); tela.className = 'correnteza'; tela.setAttribute('aria-hidden', 'true');
  /* medidas em diagonais da tela: raio maior, raio menor, folga entre órbitas em cada raio; depois inclinação, quanto ela balança, ciclo em segundos, fase, joia */
  var FEIXES = [
    { maior: .6, menor: .27, abre: .024, lado: .008, inclina: -2.27, balanco: .13, ciclo: 58, fase: .4, joia: [0, 1, 1, 0] },
    { maior: .96, menor: .47, abre: .027, lado: .0095, inclina: -2.14, balanco: .1, ciclo: 52, fase: 2.3, joia: [0, 0, 0, 0, 0, 0] }
  ], P = 48;
  var PARADO = 21, t = PARADO, pressa = 0, larg = 0, alt = 0, quadro = 0, antes = 0, rolou = 0, cor = null, alvo = null;

  function hex(n) { var v = parseInt(getComputedStyle(H).getPropertyValue(n).trim().slice(1), 16); return [v >> 16, v >> 8 & 255, v & 255]; }
  function tom(c, k) { return 'rgb(' + Math.round(c[0] * k) + ',' + Math.round(c[1] * k) + ',' + Math.round(c[2] * k) + ')'; }
  /* o pedido de menos movimento vem pelo CSS, porque cabeca.js responde por matchMedia nesta prévia */
  function parado() { return H.classList.contains('calmo') || getComputedStyle(H).getPropertyValue('--corrente-parada').trim() === '1'; }
  function coberto() { var f = D.getElementById('folha'), c = D.getElementById('cr-cheio'); return D.hidden || (f && !f.hidden) || (c && !c.hidden); }

  function desenha() {
    var diag = Math.sqrt(larg * larg + alt * alt), cx = larg * 1.22, cy = alt * 1.06, i = 0, k;
    x2.clearRect(0, 0, larg, alt); x2.lineWidth = 1;
    FEIXES.forEach(function (F, n) { F.joia.forEach(function (q, m) {
      var j = m * (.55 + .16 * m) - 1.4, ax, ay;                                                          /* a folga cresce de dentro para fora */
      var giro = F.inclina + F.balanco * Math.sin(T2 * t / F.ciclo + F.fase) + j * .012 * Math.sin(T2 * t / 47 + n);                    /* a precessão */
      var A = diag * (F.maior + j * F.abre * (1 + .3 * Math.sin(T2 * t / 47 + F.fase)));
      var B2 = diag * (F.menor + .02 * Math.sin(T2 * t / 60 - 1 + n) + j * F.lado * (1 + .45 * Math.sin(T2 * t / 52 + F.fase + 2)));       /* achata e folga, como quem respira */
      var ux = Math.cos(giro), uy = Math.sin(giro);                                                        /* eixo maior; o menor é (-uy, ux) */
      x2.beginPath();
      for (k = 0; k <= P; k++) {
        var h = (k / P * 2 - 1) * 1.75, e = Math.cos(h) * A, f = Math.sin(h) * B2, x = cx + ux * e - uy * f, y = cy + uy * e + ux * f;
        if (!k) x2.moveTo(x, y); else if (k === 1) x2.lineTo((ax + x) / 2, (ay + y) / 2); else x2.quadraticCurveTo(ax, ay, (ax + x) / 2, (ay + y) / 2);
        ax = x; ay = y;
      }
      x2.lineTo(ax, ay);
      /* o brilho: frente curta, cauda longa, um por órbita, cada um no seu tempo. O degradê corre pelo eixo menor, e o seno converte o ângulo
         da órbita em posição nesse eixo, para o brilho dar a volta em passo igual */
      var c = [0, 1, 2].map(function (n) { return cor[0][n] + (cor[1][n] - cor[0][n]) * q; }), B = .46 + .16 * q;
      var p = ((t / (24 + i * 7 % 13) + i * .382) % 1) * 1.7 - .2, g = x2.createLinearGradient(cx + uy * B2, cy - ux * B2, cx - uy * B2, cy + ux * B2);
      [[-.5, B], [-.3, B + (1 - B) * .2], [-.14, B + (1 - B) * .62], [-.04, 1], [0, 1], [.07, B]].forEach(function (m) { g.addColorStop(.5 + .5 * Math.sin((Math.max(0, Math.min(1, p + m[0])) - .5) * Math.PI), tom(c, m[1])); });
      x2.strokeStyle = g; x2.stroke(); i++;
    }); });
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
