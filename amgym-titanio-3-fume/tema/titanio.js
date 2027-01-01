/* Movimento do Cristal Fumê, nos dois modos: placa da aba que desliza, tela de baixo que recua atrás do vidro, folha que se arrasta.
   Só transform e opacity; tudo termina sozinho e ?calmo desliga. */
(function () {
  var H = document.documentElement;
  function calmo() { return H.classList.contains('calmo') || !Element.prototype.animate; }
  function curva(t) { return getComputedStyle(H).getPropertyValue(t).trim() || 'ease-out'; }
  function el(id) { return document.getElementById(id); }

  /* ---------- a placa atrás da aba ligada ---------- */
  var lista = document.querySelector('.abas-lista'), abas = [].slice.call(lista.querySelectorAll('.aba')), placa = document.createElement('i');
  placa.className = 'aba-placa'; placa.setAttribute('aria-hidden', 'true'); lista.insertBefore(placa, lista.firstChild);
  function assenta() { abas.forEach(function (a, i) { if (a.getAttribute('aria-selected') === 'true') placa.style.setProperty('--aba', i); }); }
  new MutationObserver(assenta).observe(lista, { attributes: true, attributeFilter: ['aria-selected'], subtree: true });
  assenta();

  /* ---------- camadas: a tela de baixo recua atrás do vidro e volta ----------
     O app esconde a tela anterior com hidden. Aqui ela continua desenhada (classe atras), presa na rolagem em que estava,
     e a tela nova entra sobre uma placa de vidro. Ao voltar, a que sai some por cima (classe saindo) e a de baixo cresce até 1. */
  var IDS = ['vista-semana', 'vista-dia', 'vista-ex'], PALCO = document.querySelector('.palco'), CORPO = document.body;
  var EXPO = 'cubic-bezier(.16,1,.3,1)', yDe = {}, viva = null, fundo = null, toque = null, voltando = false, fim = null;
  var vidro = document.createElement('div'); vidro.className = 'camada-vidro'; vidro.setAttribute('aria-hidden', 'true'); vidro.hidden = true; PALCO.insertBefore(vidro, PALCO.firstChild);
  var moldura = document.createElement('div'); moldura.className = 'moldura'; moldura.setAttribute('aria-hidden', 'true'); CORPO.appendChild(moldura);
  function aberta() { return !el(IDS[2]).hidden ? IDS[2] : !el(IDS[1]).hidden ? IDS[1] : IDS[0]; }
  function guarda() { if (viva) yDe[viva] = window.scrollY; }
  function recuo(t) { return t === IDS[0] ? 12 : 22; }   /* respiro em cima da tela quando ela é a da frente; igual ao --pt do CSS */
  /* prende a tela escondida na altura em que ela foi deixada */
  function prende(id, cls) {
    var v = el(id); v.classList.add(cls); v.inert = true;
    var topo = Math.max(0, v.getBoundingClientRect().top), cab = document.querySelector('.cab').offsetHeight, s = topo + (yDe[id] || 0) - cab;
    v.style.paddingTop = recuo(id) + Math.max(0, -s) + 'px'; v.scrollTop = Math.max(0, s);
  }
  function solta(id) { var v = el(id); v.classList.remove('atras', 'saindo'); v.inert = false; v.style.paddingTop = ''; }
  function limpa() { if (fim) { var f = fim; fim = null; f(); } }
  function troca() {
    var agora = aberta(); if (agora === viva) return;
    var antes = viva, abre = antes && IDS.indexOf(agora) > IDS.indexOf(antes), c = toque; toque = null; limpa();
    viva = agora; IDS.forEach(solta);
    var V = el(agora); V.classList.toggle('volta', !!antes && !abre);
    /* sem dia desenhado (exercício aberto direto), quem aparece atrás é a tela da aba */
    fundo = agora === IDS[0] ? null : agora === IDS[2] && el(IDS[1]).childElementCount ? IDS[1] : IDS[0];
    CORPO.classList.toggle('empilha', !!fundo); CORPO.classList.toggle('fundo2', agora === IDS[2]); vidro.hidden = !fundo;
    /* o app manda rolar enquanto a tela ainda está presa atrás, com a página curta: a altura se devolve aqui */
    if (antes && !abre && (voltando || agora === IDS[1])) window.scrollTo(0, yDe[agora] || 0);
    voltando = false;
    if (fundo) prende(fundo, 'atras');
    if (!antes || calmo()) return;
    var t = { duration: 360, easing: EXPO }, lista = [];
    V.classList.add('cresce'); V.classList.remove('entra');
    if (abre) {
      var q = V.getBoundingClientRect();
      if (c) V.style.transformOrigin = (c.left + c.width / 2 - q.left) + 'px ' + (c.top + c.height / 2 - q.top) + 'px';
      lista.push(V.animate([{ opacity: 0, transform: 'translate3d(0,28px,0) scale(.96)' }, { opacity: 1, transform: 'none' }], t));
      lista.push(vidro.animate([{ opacity: 0, transform: 'translate3d(0,64px,0)' }, { opacity: 1, transform: 'none' }], t));
      lista.push(el(fundo).animate([{ opacity: 1, transform: 'none' }, { opacity: .8, transform: 'scale(.94)' }], t));
    } else {
      if (!fundo) { vidro.hidden = false; vidro.classList.add('sai'); lista.push(vidro.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translate3d(0,64px,0)' }], t)); }
      prende(antes, 'saindo');
      V.style.transformOrigin = '50% ' + Math.max(0, -V.getBoundingClientRect().top) + 'px';
      lista.push(V.animate([{ opacity: .8, transform: 'scale(.94)' }, { opacity: 1, transform: 'none' }], t));
      lista.push(el(antes).animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translate3d(0,48px,0)' }], { duration: 300, easing: EXPO, fill: 'forwards' }));
    }
    fim = function () {
      lista.forEach(function (a) { a.onfinish = null; a.cancel(); });
      V.style.transformOrigin = ''; V.classList.remove('cresce');
      if (!abre) { solta(antes); vidro.classList.remove('sai'); vidro.hidden = !fundo; }
    };
    lista[0].onfinish = limpa;
  }
  window.addEventListener('click', function (ev) {
    guarda(); if (!ev.target.closest) return;
    var c = ev.target.closest('.dia,.tocavel-ex');
    if (c && !window.__reordenando) {
      toque = c.getBoundingClientRect();
      /* o Começar treino clica no cartão por código: fora da tela, a origem é o botão */
      if (toque.bottom < 0 || toque.top > window.innerHeight) { var b = document.querySelector('#vista-dia .rodape-dia'); if (b) toque = b.getBoundingClientRect(); }
    } else toque = null;
    voltando = !!ev.target.closest('#voltar');
    if (ev.target.closest('.aba')) el(IDS[0]).classList.remove('volta');
  }, true);
  window.addEventListener('keydown', guarda, true); window.addEventListener('popstate', guarda, true);
  var olho = new MutationObserver(troca); IDS.forEach(function (i) { olho.observe(el(i), { attributes: true, attributeFilter: ['hidden'] }); });
  /* o voltar do aparelho não pode trocar a rolagem que o app devolve */
  if (window.history && 'scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';
  troca();

  /* folha e descanso: a tela inteira recua, com o centro da janela como ponto fixo */
  function afasta() {
    var on = el('folha').classList.contains('aberta') || !el('cr-cheio').hidden; if (on === CORPO.classList.contains('recuo')) return;
    if (on) [PALCO, document.querySelector('.cab')].forEach(function (e) { e.style.transformOrigin = '50% ' + (window.scrollY + window.innerHeight / 2 - e.offsetTop) + 'px'; });
    CORPO.classList.toggle('recuo', on);
  }
  new MutationObserver(afasta).observe(el('folha'), { attributes: true, attributeFilter: ['class'] });
  new MutationObserver(afasta).observe(el('cr-cheio'), { attributes: true, attributeFilter: ['hidden'] });
  afasta();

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
