/* Luz que Responde. Nada roda com a tela parada: o quadro só é pedido pela rolagem e para sozinho quando a luz chega.
   Tudo é transform e opacity em camadas prontas; nenhum desenho por quadro, nenhum WebGL, então não há degrau a cair. */
(function () {
  var H = document.documentElement, D = document, W = window, F = D.createElement('div');
  F.className = 'ff'; F.setAttribute('aria-hidden', 'true');
  function no(pai, tag, c) { var e = D.createElement(tag); if (c) e.className = c; pai.appendChild(e); return e; }
  var arco = no(F, 'i', 'ff-arco'), luz = no(F, 'div', 'ff-luz'); no(luz, 'i'); no(F, 'i', 'ff-pe');
  var halos = [no(F, 'i', 'ff-halo'), no(F, 'i', 'ff-halo')], vez = 0;
  D.body.insertBefore(F, D.body.firstChild);

  function parado() { return H.classList.contains('calmo') || getComputedStyle(H).getPropertyValue('--ff-parado').trim() === '1'; }
  function coberto() {
    var f = D.getElementById('folha'), c = D.getElementById('cr-cheio');
    return D.hidden || (f && !f.hidden) || (c && !c.hidden);
  }

  /* ---------- a luz segue a rolagem, com atraso ---------- */
  var larg, alt, py = 0, ultimo = 0, quadro = 0;
  function alvo() { return 1 - Math.exp(-Math.max(0, W.scrollY) / 620); }
  function pinta() {
    luz.style.transform = 'translate3d(' + larg * (.34 + .36 * py) + 'px,' + alt * (.1 + .7 * py) + 'px,0)';
    arco.style.transform = 'translate3d(0,' + alt * (.4 - .34 * py) + 'px,0)';
  }
  function anda(t) {
    var dt = Math.min(64, t - (ultimo || t - 16)), d = alvo() - py; ultimo = t;
    if (Math.abs(d) * alt < .4) { py = alvo(); quadro = 0; ultimo = 0; pinta(); return; }
    py += d * (1 - Math.exp(-dt / 170)); pinta(); quadro = requestAnimationFrame(anda);
  }
  function rola() { if (!quadro && !parado() && !coberto()) quadro = requestAnimationFrame(anda); }
  function mede() { larg = W.innerWidth; alt = W.innerHeight; if (!parado()) py = alvo(); pinta(); }
  W.addEventListener('scroll', rola, { passive: true });
  W.addEventListener('resize', mede, { passive: true });

  /* ---------- o halo do toque ---------- */
  D.addEventListener('pointerdown', function (e) {
    if (parado() || coberto()) return;
    var h = halos[vez ^= 1], p = 'translate3d(' + e.clientX + 'px,' + e.clientY + 'px,0) scale(';
    if (h.animate) h.animate([{ opacity: 0, transform: p + '.4)', easing: 'cubic-bezier(.16,1,.3,1)' }, { opacity: 1, transform: p + '.88)', offset: .25, easing: 'cubic-bezier(.33,0,.4,1)' }, { opacity: 0, transform: p + '1.1)' }], { duration: 600 });
  }, { passive: true, capture: true });

  D.addEventListener('visibilitychange', function () {
    if (D.hidden) { cancelAnimationFrame(quadro); quadro = ultimo = 0; } else rola();
  });
  /* folha ou descanso fechou: a luz retoma de onde a rolagem estiver */
  var olho = new MutationObserver(rola);
  ['folha', 'cr-cheio'].forEach(function (i) { var e = D.getElementById(i); if (e) olho.observe(e, { attributes: true, attributeFilter: ['hidden'] }); });
  mede();
})();
