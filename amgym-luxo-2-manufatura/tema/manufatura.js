/* Manufatura: o que a direção usa nos dois modos. Desenho de mostrador em SVG, a palavra em itálica e o índice que corre na barra de baixo.
   Toda cor sai do CSS (classes mf-*); aqui só há geometria. */
(function () {
  function n2(v) { return Math.round(v * 100) / 100; }
  /* ponto no mostrador: ângulo em graus, zero às 12 horas, sentido do relógio */
  function pt(c, r, g) { var a = g * Math.PI / 180; return n2(c + r * Math.sin(a)) + ' ' + n2(c - r * Math.cos(a)); }
  function traco(c, r1, r2, g) { return 'M' + pt(c, r1, g) + 'L' + pt(c, r2, g); }
  function arco(c, r, g1, g2) { return 'M' + pt(c, r, g1) + 'A' + r + ' ' + r + ' 0 ' + (g2 - g1 > 180 ? 1 : 0) + ' 1 ' + pt(c, r, g2); }
  /* escala de n traços; os primeiros "acesos" ficam na cor da pessoa. Doze grupos, para acenderem em sequência */
  function escala(o) {
    var c = o.c, n = o.n, ini = o.ini || 0, volta = o.volta || 360, porG = Math.ceil(n / 12), h = '';
    for (var g = 0; g < 12; g++) {
      var on = '', off = '';
      for (var i = g * porG; i < Math.min(n, (g + 1) * porG); i++) {
        var t = traco(c, o.maior && i % o.maior === 0 ? o.rm : o.r1, o.r2, ini + volta * i / n);
        if (i < o.acesos) on += t; else off += t;
      }
      h += (off ? '<path class="mf-off" d="' + off + '"/>' : '') + (on ? '<path class="mf-on" data-css="--g:' + g + '" d="' + on + '"/>' : '');
    }
    return h;
  }
  /* submostrador: aro, sessenta traços, índice às 12 horas; sem parte conhecida, só a escala */
  function sub(parte) {
    var ac = parte === null ? 0 : Math.round(Math.max(0, Math.min(1, parte)) * 60);
    return '<svg class="mf-sub mf-novo" viewBox="0 0 100 100" aria-hidden="true"><circle class="mf-aro" cx="50" cy="50" r="49"/>' +
      escala({ c: 50, n: 60, r1: 42, r2: 46, maior: 5, rm: 40, acesos: ac }) + (parte === null ? '' : '<path class="mf-idx" d="M50 7.5l-2.6-4.6h5.2z"/>') + '</svg>';
  }
  function em(t) { return '<em>' + t + '</em>'; }
  /* escala do descanso: a volta inteira é o tempo pedido, um traço por segundo (ou por 5 s nos longos) */
  var pronto = '';
  function crono(tot) {
    var p = tot > 180 ? 5 : 1, n = Math.round(tot / p), rot = tot <= 60 ? 10 : tot <= 180 ? 15 : 60, h = '<circle class="mf-face" cx="160" cy="160" r="158"/><circle class="mf-aro" cx="160" cy="160" r="158"/>';
    for (var i = 0; i < n; i++) {
      var s = i * p, g = 360 * s / tot, forte = s % rot === 0, meio = s % 5 === 0;
      h += '<path class="mf-seg' + (forte ? ' forte' : '') + '" data-s="' + s + '" d="' + traco(160, forte ? 132 : meio && p === 1 ? 139 : 144, 151, g) + '"/>';
      if (forte && tot - s > rot * .4) { var q = pt(160, 118, g).split(' '); h += '<text class="mf-num" x="' + q[0] + '" y="' + n2(+q[1] + 4) + '" text-anchor="middle">' + (tot > 180 ? s / 60 : s) + '</text>'; }
    }
    return '<svg class="mf-crono" viewBox="0 0 320 320" aria-hidden="true">' + h + '<circle class="mf-aro fino" cx="160" cy="160" r="98"/><g class="mf-pont"><path d="M160 10l3.2 70h-6.4z"/><circle cx="160" cy="80" r="4.5"/></g></svg>';
  }
  function descanso(cc, box, resta, tot, aqui) {
    if (box) box.style.setProperty('--ang', (aqui && tot ? 360 * resta / Math.max(tot, resta) : 0) + 'deg');
    if (!cc || cc.hidden || !tot) return;
    tot = Math.max(tot, resta);
    var anel = cc.querySelector('.cc-anel'), sv = anel.querySelector('.mf-crono');
    if (!sv || pronto !== String(tot)) { if (sv) sv.remove(); anel.insertAdjacentHTML('beforeend', crono(tot)); pronto = String(tot); sv = anel.querySelector('.mf-crono'); }
    sv.querySelector('.mf-pont').style.transform = 'rotate(' + 360 * resta / tot + 'deg)';
    sv.querySelectorAll('.mf-seg').forEach(function (t) { t.classList.toggle('vivo', +t.dataset.s <= resta); });
  }
  window.MF = {
    pt: pt, traco: traco, arco: arco, escala: escala, sub: sub, descanso: descanso,
    /* a segunda voz: uma palavra em itálica serifada, no fim do título ou no começo da frase. Recebe HTML já seguro */
    fim: function (t) { var i = t.lastIndexOf(' '); return i < 0 ? em(t) : t.slice(0, i + 1) + em(t.slice(i + 1)); },
    inicio: function (t) { var m = /^[^\s,]+/.exec(t); return m ? em(m[0]) + t.slice(m[0].length) : t; }
  };

  /* índice da barra de baixo: um só, corre de uma aba à outra */
  document.addEventListener('DOMContentLoaded', function () {
    var lista = document.querySelector('.abas-lista'), idx = document.createElement('i');
    idx.className = 'mf-corre'; idx.setAttribute('aria-hidden', 'true'); lista.appendChild(idx);
    function poe() {
      var a = lista.querySelector('.aba[aria-selected="true"]'); if (!a) return;
      idx.style.transform = 'translate3d(' + (a.offsetLeft + a.offsetWidth / 2) + 'px,0,0)';
    }
    poe(); window.addEventListener('resize', poe);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(poe);
    requestAnimationFrame(function () { requestAnimationFrame(function () { idx.classList.add('pronto'); }); });
    new MutationObserver(poe).observe(lista, { attributes: true, subtree: true, attributeFilter: ['aria-selected'] });
  });
})();
