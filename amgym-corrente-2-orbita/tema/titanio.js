/* Movimento da direção Titânio, nos dois modos: placa da aba que desliza, tela que cresce do ponto tocado, folha que se arrasta.
   Só transform e opacity; tudo termina sozinho e ?calmo desliga. */
(function () {
  var H = document.documentElement;
  function calmo() { return H.classList.contains('calmo') || !Element.prototype.animate; }
  function curva(t) { return getComputedStyle(H).getPropertyValue(t).trim() || 'ease-out'; }
  function el(id) { return document.getElementById(id); }

  /* ---------- a placa atrás da aba ligada ---------- */
  var lista = document.querySelector('.abas-lista'), abas = [].slice.call(lista.querySelectorAll('.aba')), placa = document.createElement('i');
  placa.className = 'aba-placa'; placa.setAttribute('aria-hidden', 'true'); lista.insertBefore(placa, lista.firstChild);
  var pos = -1;
  function assenta() {
    abas.forEach(function (a, i) {
      if (a.getAttribute('aria-selected') !== 'true' || i === pos) return;
      placa.style.setProperty('--aba', i);
      /* a gota estica no caminho e volta à forma ao chegar */
      if (pos >= 0 && !calmo()) placa.animate([{ scale: '1 1' }, { scale: '1.22 .88', offset: .35 }, { scale: '1 1' }], { duration: 360, easing: 'cubic-bezier(.23,1,.32,1)' });
      pos = i;
    });
  }
  new MutationObserver(assenta).observe(lista, { attributes: true, attributeFilter: ['aria-selected'], subtree: true });
  assenta();

  /* ---------- crescer do ponto tocado e voltar para ele ---------- */
  var origem = {};   /* tela aberta -> seletor do cartão de onde ela saiu */
  function visivel(id) { return !el(id).hidden; }
  function voa(r, abre) {
    var p = document.createElement('div'), W = window.innerWidth, A = window.innerHeight; p.className = 'placa-voo'; document.body.appendChild(p);
    var pequeno = 'translate(' + r.left + 'px,' + r.top + 'px) scale(' + r.width / W + ',' + r.height / A + ')', cheio = 'none';
    var a = p.animate(abre ? [{ transform: pequeno, opacity: 1 }, { opacity: 1, offset: .35 }, { transform: cheio, opacity: 0 }] : [{ transform: cheio, opacity: .9 }, { transform: pequeno, opacity: 0 }],
      { duration: abre ? 380 : 300, easing: curva('--mola') });
    a.onfinish = a.oncancel = function () { p.remove(); };
  }
  function surge(v, r) {
    v.classList.add('cresce');
    var c = v.getBoundingClientRect();
    v.style.transformOrigin = (r.left + r.width / 2 - c.left) + 'px ' + (r.top + r.height / 2 - c.top) + 'px';
    var a = v.animate([{ opacity: 0, transform: 'scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: curva('--mola') });
    a.onfinish = a.oncancel = function () { v.style.transformOrigin = ''; v.classList.remove('entra'); v.classList.remove('cresce'); };
  }
  document.addEventListener('click', function (ev) {
    if (calmo() || !ev.target.closest) return;
    var c = ev.target.closest('.dia,.tocavel-ex'), volta = ev.target.closest('#voltar-ex,#voltar');
    if (c && !window.__reordenando) {
      var id = c.classList.contains('dia') ? 'vista-dia' : 'vista-ex', antes = visivel(id), r = c.getBoundingClientRect();
      origem[id] = c.classList.contains('dia') ? '[data-dia="' + c.dataset.dia + '"]' : '[data-ex="' + c.dataset.ex + '"]';
      /* o Começar treino clica no cartão por código: se ele estiver fora da tela, cresce do botão */
      if (r.bottom < 0 || r.top > window.innerHeight) { var b = document.querySelector('#vista-dia .rodape-dia'); if (b) r = b.getBoundingClientRect(); }
      requestAnimationFrame(function () { if (!antes && visivel(id)) { voa(r, true); surge(el(id), r); } });
    } else if (volta) {
      var de = volta.id === 'voltar' ? 'vista-dia' : 'vista-ex';
      requestAnimationFrame(function () {
        var s = origem[de] && document.querySelector((de === 'vista-dia' ? '#dias ' : '#vista-dia ') + origem[de]);
        if (visivel(de) || !s) return;
        var q = s.getBoundingClientRect(); if (q.width && q.bottom > 0 && q.top < window.innerHeight) voa(q, false);
      });
    }
  }, true);

  /* ---------- folha: desce com o dedo, resiste para cima, solta com a velocidade ---------- */
  var F = el('folha'), pega = null;
  F.addEventListener('pointerdown', function (ev) {
    if (pega || F.scrollTop > 0 || !ev.target.closest('.folha-alca,.folha-t')) return;
    pega = { id: ev.pointerId, y: ev.clientY, d: 0, pts: [[ev.timeStamp, ev.clientY]] }; F.setPointerCapture(ev.pointerId);
  });
  F.addEventListener('pointermove', function (ev) {
    if (!pega || ev.pointerId !== pega.id) return;
    var d = ev.clientY - pega.y; if (!pega.on && Math.abs(d) < 6) return;
    pega.on = 1; F.classList.add('puxa');
    pega.d = d > 0 ? d : d * .55 * F.offsetHeight / (F.offsetHeight + .55 * Math.abs(d)) * .25;
    pega.pts.push([ev.timeStamp, ev.clientY]); if (pega.pts.length > 5) pega.pts.shift();
    F.style.transform = 'translate3d(0,' + pega.d + 'px,0)';
  });
  function larga(ev) {
    if (!pega || ev.pointerId !== pega.id) return;
    var a = pega.pts[0], z = pega.pts[pega.pts.length - 1], v = z[0] > a[0] ? (z[1] - a[1]) / (z[0] - a[0]) : 0, d = pega.d, on = pega.on; pega = null;
    if (!on) return;
    F.classList.remove('puxa'); void F.offsetWidth; F.style.transform = '';
    /* para onde o gesto iria: posição mais a velocidade projetada */
    if (v > -.1 && d + v * 180 > Math.min(160, F.offsetHeight * .3)) window.__folha.fecha();
  }
  F.addEventListener('pointerup', larga); F.addEventListener('pointercancel', larga);

  /* ---------- descanso: os três últimos segundos batem no número ---------- */
  var T = el('cc-t');
  new MutationObserver(function () {
    if (calmo() || el('cr-cheio').hidden || !/^0:0[123]$/.test(T.textContent)) return;
    T.animate([{ transform: 'scale(1.07)' }, { transform: 'none' }], { duration: 420, easing: curva('--mola') });
  }).observe(T, { childList: true, characterData: true, subtree: true });

  /* ---------- fim de treino: os números contam e a lista chega em cascata ---------- */
  new MutationObserver(function () {
    var fim = !!F.querySelector('#res-ok'); F.classList.toggle('fim', fim); if (!fim) return;
    [].forEach.call(F.querySelectorAll('.hist>.h-lin'), function (l, i) { l.style.setProperty('--i', Math.min(i, 6)); });
    requestAnimationFrame(function () { window.Movimento.conta(F); });
  }).observe(F, { childList: true });
})();
