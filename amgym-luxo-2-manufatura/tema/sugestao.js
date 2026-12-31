/* Manufatura, componentes redesenhados. Tudo que entra na tela leva a classe mf-novo e some ao desligar a chave.
   Os dados vêm da própria tela do app: aqui nada é calculado de novo. */
(function () {
  var MF = window.MF, SEL = null, ultFeitas = {};
  function novo(html) { var t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
  function txt(e) { return e ? e.textContent.trim() : ''; }
  function esc(t) { return window.Cat.esc(t); }
  function corDe(e) { var m = /\b(t-[a-z]+|registro-neutro)\b/.exec(e ? e.className : ''); return m ? m[1] : ''; }
  function polo(i, r) { var a = i * 2 * Math.PI / 7; return 'left:' + (50 + r * Math.sin(a)).toFixed(2) + '%;top:' + (50 - r * Math.cos(a)).toFixed(2) + '%'; }

  /* ---------- semana: sete índices, um ponteiro, o dia no centro ---------- */
  function semana(palco) {
    var ol = palco.querySelector('#dias'), ds = ol ? [].slice.call(ol.querySelectorAll('.dia')) : [];
    if (ds.length !== 7 || ol.querySelector('.mf-semana')) return;
    var dias = ds.map(function (b) {
      var d = b.querySelector('.est .dot'), f = d ? d.className : '', s = /(\d+) de (\d+)/.exec(txt(b.querySelector('.est small')));
      var est = txt(b.querySelector('.est')).replace(/\d+ de.*/, '').trim();
      return { k: b.dataset.dia, sem: txt(b.querySelector('.sem')), num: txt(b.querySelector('.num')), nome: txt(b.querySelector('.etq')) || txt(b.querySelector('.meio')), cor: corDe(b.querySelector('.etq')),
        folga: b.classList.contains('folga'), hoje: b.classList.contains('hoje'), est: est, det: s ? s[0] + ' séries' : txt(b.querySelector('.m')).replace(/^.*, /, ''),
        parte: f.indexOf('f-circulo') >= 0 ? 1 : s ? s[1] / s[2] : 0, falta: f.indexOf('f-quadrado') >= 0 };
    });
    var cur = dias.map(function (d) { return d.k; }).indexOf(SEL); if (cur < 0) cur = Math.max(0, dias.map(function (d) { return d.hoje; }).indexOf(true));
    var c = 160, h = '<circle class="mf-face" cx="160" cy="160" r="158"/><circle class="mf-aro" cx="160" cy="160" r="158"/>', min = '';
    for (var i = 0; i < 84; i++) if (i % 12) min += MF.traco(c, 147, 151, i * 360 / 84);
    h += '<path class="mf-min" d="' + min + '"/>';
    dias.forEach(function (d, j) {
      var g = j * 360 / 7, cls = d.folga ? 'folga' : d.parte === 1 ? 'feito' : d.falta ? 'falta' : d.parte ? 'parc' : 'vem';
      /* índice aplicado: bastão cheio, meio, vazado; descanso é só um ponto */
      h += '<g transform="rotate(' + g.toFixed(3) + ' 160 160)" class="mf-ind ' + cls + '">' + (d.folga ? '<circle cx="160" cy="22" r="2.4"/>'
        : '<rect class="corpo-i" x="156.5" y="12" width="7" height="17" rx="1.6"/>' + (d.parte && d.parte < 1 ? '<rect class="cheio-i" x="156.5" y="' + (12 + 17 * (1 - d.parte)).toFixed(1) + '" width="7" height="' + (17 * d.parte).toFixed(1) + '" rx="1.6"/>' : '')) + '</g>';
      /* arco da pedra: o treino daquele dia, só onde houve treino */
      if (d.parte) h += '<path class="mf-arco ' + d.cor + '" d="' + MF.arco(c, 154.6, 0, 40 * d.parte) + '" transform="rotate(' + (g - 20).toFixed(3) + ' 160 160)"/>';
    });
    h += '<circle class="mf-aro fino" cx="160" cy="160" r="70"/><g class="mf-pont"><path d="M160 78l6.5 12h-13z"/></g>';
    var li = novo('<li class="mf-semana mf-novo"><svg viewBox="0 0 320 320" aria-hidden="true">' + h + '</svg>' + dias.map(function (d, j) {
      return '<button type="button" class="mf-dia' + (d.hoje ? ' hoje' : '') + '" data-j="' + j + '" data-css="' + polo(j, 32.3) + '" aria-label="' + esc(d.sem + ' ' + d.num + ', ' + d.nome + (d.est ? ', ' + d.est : '')) + '"><span>' + d.sem + '</span><b>' + d.num + '</b></button>';
    }).join('') + '<button type="button" class="mf-centro"><span class="mf-c1"></span><span class="mf-c2"></span><span class="mf-c3"></span></button></li>');
    ol.insertBefore(li, ol.firstChild);
    var pont = li.querySelector('.mf-pont'), cen = li.querySelector('.mf-centro'), ang = cur * 360 / 7;
    function aponta(j) {
      var d = dias[j], alvo = j * 360 / 7, dif = ((alvo - ang) % 360 + 540) % 360 - 180;   /* pelo caminho mais curto */
      ang += dif; pont.style.transform = 'rotate(' + ang + 'deg)'; SEL = d.k; cen.dataset.dia = d.k;
      cen.querySelector('.mf-c1').textContent = d.est || d.sem + ' ' + d.num; cen.querySelector('.mf-c2').textContent = d.nome; cen.querySelector('.mf-c3').textContent = d.folga ? '' : d.det;
      cen.setAttribute('aria-label', 'Abrir ' + d.sem + ' ' + d.num + ', ' + d.nome);
      li.querySelectorAll('.mf-dia').forEach(function (b, q) { b.setAttribute('aria-pressed', q === j); });
    }
    aponta(cur);
    li.addEventListener('click', function (ev) {
      var b = ev.target.closest('.mf-dia'); if (!b) return;
      aponta(+b.dataset.j); cen.classList.remove('muda'); void cen.offsetWidth; cen.classList.add('muda');
    });
  }

  /* ---------- três números com proporção: submostradores de cronógrafo ---------- */
  function submostradores(raiz) {
    raiz.querySelectorAll('.prog-kpis:not([data-mf]),.cump .kpis:not([data-mf]),#aba-dieta>.kpis:not([data-mf]),.resumo:not([data-mf])').forEach(function (ks) {
      ks.dataset.mf = 1;
      var its = [].slice.call(ks.children), soma = 0, dieta = ks.parentNode.id === 'aba-dieta', cal = [4, 4, 9];
      if (dieta) its.forEach(function (k, i) { soma += parseFloat(txt(k.querySelector('.v'))) * cal[i]; });
      if (ks.classList.contains('resumo') && !/ de /.test(txt(its[0].querySelector('.v')))) { delete ks.dataset.mf; ks.dataset.mf = 'nao'; return; }
      ks.classList.add('mf-tri');
      its.forEach(function (k, i) {
        var v = k.querySelector('.v'), t = k.dataset.fim || txt(v), m = /^(\d+) de (\d+)/.exec(t), parte = null;
        if (k.dataset.parte) parte = +k.dataset.parte; else if (m) parte = m[1] / Math.max(1, m[2]); else if (/%$/.test(t)) parte = parseFloat(t.replace(',', '.')) / 100;
        else if (dieta) parte = parseFloat(t) * cal[i] / soma;
        k.dataset.mf = 1; k.classList.toggle('mf-longo', !!m); k.insertBefore(novo(MF.sub(parte)), k.firstChild);
        if (dieta) k.querySelector('.r').insertAdjacentHTML('beforeend', '<small class="mf-novo mf-pc">' + Math.round(parte * 100) + '% das kcal</small>');
      });
    });
  }

  /* ---------- exercício: arco de conclusão e a próxima série ---------- */
  function series(palco) {
    var g = palco.querySelector('#series-ex'); if (!g || g.querySelector('.mf-ser')) return;
    var ls = [].slice.call(g.querySelectorAll('.serie')), n = ls.length, f = ls.filter(function (l) { return l.classList.contains('feita'); }).length; if (!n) return;
    var chave = txt(document.querySelector('.titulo-ex')), antes = ultFeitas[chave]; ultFeitas[chave] = f;
    var h = '<circle class="mf-aro" cx="50" cy="50" r="49"/>', larg = 360 / n;
    ls.forEach(function (l, i) {
      var on = '', off = '', q = Math.round(60 / n);
      for (var j = 0; j < q; j++) { var t = MF.traco(50, 38, 46, i * larg + (j + .5) * (larg - 5) / q + 2.5); if (l.classList.contains('feita')) on += t; else off += t; }
      h += on ? '<path class="mf-on' + (antes !== undefined && f > antes ? ' agora' : '') + '" data-css="--g:' + i + '" d="' + on + '"/>' : '<path class="mf-off" d="' + off + '"/>';
    });
    var px = ls.filter(function (l) { return !l.classList.contains('feita'); })[0], kg = px && txt(px.querySelector('.s-kg')), rep = px && txt(px.querySelector('.s-rep'));
    g.insertBefore(novo('<div class="mf-ser mf-novo"><div class="mf-ser-d"><svg viewBox="0 0 100 100" aria-hidden="true">' + h + '</svg><span><b>' + f + '</b><small>de ' + n + '</small></span></div><div class="mf-ser-t">' +
      (px ? '<span class="mf-ro">Próxima, ' + txt(px.querySelector('.s-num')) + ' série</span><span class="mf-gr">' + (/^\d/.test(kg) ? '<b>' + kg + '</b> kg' : '<b class="pal">' + (kg === '—' ? 'Defina a carga' : 'Peso do corpo') + '</b>') + '</span><span class="mf-gr"><b>' + rep + '</b> repetições</span>'
        : '<span class="mf-ro">Séries</span><span class="mf-gr"><b class="pal">Todas feitas</b></span>') + '</div></div>'), g.firstChild);
  }

  /* anel do quanto já foi feito em volta da miniatura */
  function lista(palco) {
    palco.querySelectorAll('.tocavel-ex[data-parte]:not([data-mf])').forEach(function (li) {
      li.dataset.mf = 1; var p = Math.min(1, +li.dataset.parte), img = li.querySelector('img');
      if (window.__reordenando) return;
      li.insertBefore(novo('<svg class="mf-anel mf-novo" viewBox="0 0 100 100" aria-hidden="true">' + MF.escala({ c: 50, n: 48, r1: 44, r2: 49, acesos: Math.round(p * 48) }) + '</svg>'), img);
    });
  }

  /* ---------- presença: cada dia é um anel; o parcial fecha só o que foi feito ---------- */
  function presenca(palco) {
    palco.querySelectorAll('.cel.c-parc:not([data-mf])').forEach(function (c) { c.dataset.mf = 1; var p = window.__G.parcial(c.dataset.k); c.style.setProperty('--parte', (p ? p.parte : .5) * 360 + 'deg'); });
  }

  /* ---------- gráfico: régua gravada no eixo, um traço por registro ---------- */
  function graficos(raiz) {
    raiz.querySelectorAll('.evo-g:not([data-mf])').forEach(function (s) {
      s.dataset.mf = 1; var ps = s.querySelectorAll('.g-pt'), d = ''; ps.forEach(function (p) { d += 'M' + p.getAttribute('cx') + ' 134v-6'; });
      var x = document.createElementNS('http://www.w3.org/2000/svg', 'path'); x.setAttribute('d', d); x.setAttribute('class', 'mf-regua mf-novo'); s.insertBefore(x, s.querySelector('.evo-b'));
      if (ps.length) ps[0].classList.add('primeiro');
    });
  }

  /* ---------- Corpo: balança com ponteiro; os botões de menos e mais movem o ponteiro ---------- */
  function balanca(palco) {
    palco.querySelectorAll('.medida-corpo .peso-passo .passo:not([data-mf])').forEach(function (b) {
      var campo = b.querySelector('.p-in'), v0 = parseFloat(campo.value.replace(',', '.')); if (!v0) return;
      b.dataset.mf = 1;
      var meio = Math.round(v0), h = '<circle class="mf-face" cx="150" cy="150" r="148"/>', G = 24;
      h += '<circle class="mf-aro" cx="150" cy="150" r="148"/>';
      for (var i = -50; i <= 50; i++) { if (i % 2) continue; var kg = i % 10 === 0, g = i / 10 * G; h += '<path class="' + (kg ? 'mf-forte' : 'mf-min') + '" d="' + MF.traco(150, kg ? 126 : 134, 142, g) + '"/>'; if (kg) { var q = MF.pt(150, 107, g).split(' '); h += '<text class="mf-num" text-anchor="middle" x="' + q[0] + '" y="' + (+q[1] + 4) + '">' + (meio + i / 10) + '</text>'; } }
      h += '<g class="mf-pont"><path d="M148.4 4h3.2l.8 26-2.4 5-2.4-5z"/></g>';
      b.insertBefore(novo('<svg class="mf-bal mf-novo" viewBox="0 0 300 300" aria-hidden="true">' + h + '</svg>'), b.firstChild);
      var p = b.querySelector('.mf-pont');
      function move() { var v = parseFloat(campo.value.replace(',', '.')); if (v) p.style.transform = 'rotate(' + Math.max(-125, Math.min(125, (v - meio) * G)) + 'deg)'; }
      move(); b.addEventListener('click', move); campo.addEventListener('input', move);
    });
    /* gordura da região: do zero ao dobro do esperado, com o 100% marcado */
    palco.querySelectorAll('.leitura:not([hidden]) .reg-num:not([data-mf])').forEach(function (r) {
      r.dataset.mf = 1; var v = parseFloat(txt(r.querySelector('b')).replace(',', '.')), max = 200, barra = r.parentNode.querySelector('.reg-barra'), cor = /c-[a-z]+/.exec(barra.className)[0], h = '';
      for (var i = 0; i <= 60; i++) h += '<path class="' + (i / 60 * max <= v ? 'mf-cor' : 'mf-min') + '" d="' + MF.traco(150, i % 15 === 0 ? 116 : 122, 134, -90 + i * 3) + '"/>';
      h += '<path class="mf-aro" d="' + MF.arco(150, 141, -90, 90) + '"/><path class="mf-ideal" d="M150 17l-5-9h10z"/>';
      r.parentNode.insertBefore(novo('<div class="mf-reg mf-novo ' + cor + '"><svg viewBox="0 0 300 158" aria-hidden="true">' + h + '<text class="mf-num" x="150" y="50" text-anchor="middle">100%</text></svg><b>' + txt(r.querySelector('b')) + '</b><small>do esperado</small></div>'), r);
    });
  }

  /* ---------- Dieta: mostrador de 24 horas, um índice por refeição ---------- */
  function dieta() {
    var box = document.getElementById('aba-dieta'), kc = box.querySelector('.d-kcal'); if (!kc || box.querySelector('.mf-24')) return;
    var h = '<circle class="mf-face" cx="160" cy="160" r="158"/><circle class="mf-aro" cx="160" cy="160" r="158"/>', min = '', forte = '';
    for (var i = 0; i < 96; i++) { if (i % 4) min += MF.traco(160, 150, 154, i * 3.75); else forte += MF.traco(160, 146, 154, i * 3.75); }
    h += '<path class="mf-min" d="' + min + '"/><path class="mf-forte" d="' + forte + '"/>';
    var horas = [].map.call(box.querySelectorAll('.d-ref'), function (r) { var m = /(\d\d):(\d\d)/.exec(txt(r.previousElementSibling)); return m ? +m[1] + m[2] / 60 : 99; });
    [0, 6, 12, 18].forEach(function (x) { if (horas.some(function (q) { return Math.abs(q - x) < 2.1; })) return; var q = MF.pt(160, 134, x * 15).split(' '); h += '<text class="mf-num" text-anchor="middle" x="' + q[0] + '" y="' + (+q[1] + 4) + '">' + (x || 24) + '</text>'; });
    var bts = '';
    box.querySelectorAll('.d-ref').forEach(function (r) {
      var gt = r.previousElementSibling, hm = /(\d\d):(\d\d)/.exec(txt(gt)); if (!hm) return;
      var hora = +hm[1] + hm[2] / 60, g = hora * 15, e = r.querySelector('.d-estado .dot'), a = g * Math.PI / 180, nome = txt(r.querySelector('.d-cab .t'));
      h += '<g transform="rotate(' + g + ' 160 160)" class="mf-ind ' + (!e ? 'falta' : e.className.indexOf('c-verde') >= 0 ? 'feito' : 'nao') + '"><rect class="corpo-i" x="156.5" y="6" width="7" height="20" rx="1.6"/>' + (e && e.className.indexOf('c-verde') < 0 ? '<path class="risco" d="M155 26l10-20"/>' : '') + '</g>';
      bts += '<button type="button" class="mf-hora" data-vai="' + esc(r.dataset.ref) + '" data-css="left:' + (50 + 33 * Math.sin(a)).toFixed(2) + '%;top:' + (50 - 33 * Math.cos(a)).toFixed(2) + '%" aria-label="' + esc('Ir para ' + nome + ', ' + hm[0]) + '">' + hm[0].replace(/^0/, '') + '</button>';
    });
    var d = novo('<div class="mf-24 mf-novo"><svg viewBox="0 0 320 320" aria-hidden="true">' + h + '</svg>' + bts + '<p><b>' + txt(kc.querySelector('b')) + '</b><span>kcal no dia</span></p></div>');
    kc.parentNode.insertBefore(d, kc);
    d.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-vai]'); if (!b) return; ev.stopPropagation();
      var r = box.querySelector('[data-ref="' + b.dataset.vai + '"]'); if (r) window.scrollTo({ top: r.previousElementSibling.getBoundingClientRect().top + scrollY - 20, behavior: 'smooth' });
    });
  }

  /* ---------- Ajustes: o descanso escolhido num submostrador de 3 minutos ---------- */
  function ajustes() {
    var p = document.querySelector('#aba-ajustes .aj-desc:not([data-mf])'); if (!p) return; p.dataset.mf = 1;
    var on = p.querySelector('[aria-pressed="true"]'), t = on ? +on.dataset.t : 0, l = p.previousElementSibling;
    l.appendChild(novo('<span class="mf-aj mf-novo">' + MF.sub(t / 180) + '<b>' + Math.floor(t / 60) + ':' + ('0' + t % 60).slice(-2) + '</b></span>'));
  }

  Sugestao.aoDesenhar(function (palco) {
    semana(palco); submostradores(palco); series(palco); lista(palco); presenca(palco); graficos(palco); balanca(palco); dieta(); ajustes();
  });
  /* a folha mora fora do palco: o resumo do treino abre nela */
  var folha = document.getElementById('folha');
  new MutationObserver(function () { if (Sugestao.ligada()) submostradores(folha); }).observe(folha, { childList: true });
  Sugestao.aoMudar(function (ligada) {
    if (ligada) { submostradores(folha); return; }
    document.querySelectorAll('.mf-novo').forEach(function (e) { e.remove(); });
    document.querySelectorAll('[data-mf]').forEach(function (e) { e.removeAttribute('data-mf'); e.classList.remove('mf-tri', 'mf-longo'); });
    document.querySelectorAll('.primeiro').forEach(function (e) { e.classList.remove('primeiro'); });
    ultFeitas = {};
  });
})();
