/* Sugestão da direção Titânio. O sinal é o anel: dia da semana, presença, refeição e descanso.
   O que entra aqui some sozinho quando o app refaz a tela; nada troca os elementos que recebem toque. */
(function () {
  var NS = 'http://www.w3.org/2000/svg';
  function nova(palco, sel, f) { [].forEach.call(palco.querySelectorAll(sel), function (e) { if (!e.dataset.novo) { e.dataset.novo = '1'; f(e); } }); }
  function cria(tag, cls, txt) { var e = document.createElement(tag); e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }
  function num(v) { return String(v).replace('.', ','); }

  /* anéis concêntricos: lista de { p: 0 a 1, cls } de fora para dentro */
  function aneis(lista, lado, traco, vao, cls) {
    var s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 ' + lado + ' ' + lado); s.setAttribute('class', 'aneis ' + cls); s.setAttribute('aria-hidden', 'true');
    lista.forEach(function (a, i) {
      var r = (lado - traco) / 2 - i * (traco + vao), c = 2 * Math.PI * r;
      ['trilho', a.cls].forEach(function (k, j) {
        if (j && !(a.p > 0)) return;
        var o = document.createElementNS(NS, 'circle'); o.setAttribute('cx', lado / 2); o.setAttribute('cy', lado / 2); o.setAttribute('r', r); o.setAttribute('class', k); o.style.strokeWidth = traco;
        if (j) { o.style.strokeDasharray = c + ' ' + c; o.style.strokeDashoffset = c * (1 - Math.min(1, a.p)); }
        s.appendChild(o);
      });
    });
    return s;
  }

  /* ---------- semana: anel de cada dia ---------- */
  function semana(palco) {
    nova(palco, '#dias .dia', function (d) {
      var et = d.querySelector('.etq'), est = d.querySelector('.est'), t = est ? est.textContent : '', q = /(\d+) de (\d+)/.exec(t);
      if (et) d.style.setProperty('--cor', getComputedStyle(et).getPropertyValue('--cor'));
      if (d.classList.contains('folga')) return;
      var p = /Feito/.test(t) ? 1 : q ? q[1] / q[2] : 0, a = cria('span', 'd-anel' + (/Não fiz|Faltou/.test(t) ? ' faltou' : ''));
      a.appendChild(aneis([{ p: p, cls: 'cheio' }], 48, 3, 0, ''));
      d.appendChild(a);
    });
  }

  /* ---------- cumprimento e presença em anéis ---------- */
  var TOM = ['a90', 'a30', 'a7'];
  function cumprimento(palco) {
    nova(palco, '.cump .kpis.tres', function (k) {
      var l = [].map.call(k.querySelectorAll('.kpi'), function (x) { return parseInt(x.querySelector('.v').textContent, 10) / 100 || 0; });
      k.parentNode.insertBefore(aneis(l.slice().reverse().map(function (p, i) { return { p: p, cls: TOM[i] }; }), 104, 7, 4, 'tres-aneis'), k);
    });
    nova(palco, '.prog-kpis', function (k) {
      if (!window.__personal || !window.__personal.dados) return;
      var d = window.__personal.dados(); if (!d) return;
      var l = [90, 30, 7].map(function (n) { return window.Personal.cumprimento(d, n).pct; }); if (l[0] === null) return;
      var b = cria('div', 'prog-aneis'), c = cria('div', 'pa-anel'), g = cria('ul', 'pa-leg');
      c.appendChild(aneis(l.map(function (p, i) { return { p: (p || 0) / 100, cls: TOM[i] }; }), 120, 8, 5, ''));
      l.forEach(function (p, i) {
        var li = cria('li', TOM[i]); li.appendChild(cria('b', '', p === null ? '—' : p + '%')); li.appendChild(cria('span', '', [90, 30, 7][i] + ' dias')); g.appendChild(li);
      });
      b.appendChild(c); b.appendChild(g); k.parentNode.insertBefore(b, k); k.classList.add('dois');
    });
  }

  /* ---------- séries: a da vez aberta, com passo de carga e repetição ---------- */
  function linhaPasso(rot, un, val, muda) {
    var g = cria('div', 'sp'), v = cria('span', 'sp-v'), menos = cria('button', 'sp-b', '−'), mais = cria('button', 'sp-b', '+');
    menos.type = mais.type = 'button'; menos.setAttribute('aria-label', 'Menos ' + rot); mais.setAttribute('aria-label', 'Mais ' + rot);
    var b = cria('b', '', val), s = cria('span', '', un); v.appendChild(b); v.appendChild(s);
    v.setAttribute('aria-live', 'polite');
    menos.addEventListener('click', function () { b.textContent = muda(-1); }); mais.addEventListener('click', function () { b.textContent = muda(1); });
    g.appendChild(menos); g.appendChild(v); g.appendChild(mais); return g;
  }
  function series(palco) {
    nova(palco, '#series-ex', function (box) {
      var ls = [].slice.call(box.querySelectorAll('.serie')), at = window.__exAberto && window.__exAberto(); if (!ls.length || !at) return;
      ls.forEach(function (l) { l.classList.toggle('sem-kg', !/\d/.test(l.querySelector('.s-kg').textContent)); });
      var seg = cria('div', 'seg'); seg.setAttribute('aria-hidden', 'true');
      ls.forEach(function (l) { seg.appendChild(cria('i', l.classList.contains('feita') ? 'on' : '')); }); box.insertBefore(seg, box.firstChild);
      var a = ls.filter(function (l) { return !l.classList.contains('feita'); })[0];
      document.getElementById('vista-ex').classList.toggle('falta-serie', !!a); if (!a) return;
      var i = +a.querySelector('.s-abre').dataset.s, m0 = at.meta(i); a.classList.add('ativa');
      a.querySelector('.s-ok').dataset.txt = 'Marcar ' + (i + 1) + 'ª série';
      if (m0[0] === null) return;   /* sem carga conhecida: o app abre a folha e pergunta */
      function fixa(j, d) {
        var S = window.__G.S, m = (S.meta[at.id] = S.meta[at.id] || []), t = at.total(), q;
        for (q = 0; q < t; q++) if (!m[q]) m[q] = at.meta(q).slice();
        var v = m[i][j], p = j ? 1 : at.passo(v) || 1; m[i][j] = j ? Math.max(1, Math.min(99, v + d)) : Math.max(0, Math.round((v + d * p) * 100) / 100);
        window.__G.grava(); a.querySelector(j ? '.s-rep' : '.s-kg').textContent = num(m[i][j]); return num(m[i][j]);
      }
      var p = cria('div', 'sps' + (m0[0] === 0 ? ' so' : ''));
      if (m0[0] !== 0) p.appendChild(linhaPasso('carga', 'kg', num(m0[0]), function (d) { return fixa(0, d); }));
      p.appendChild(linhaPasso('repetições', 'rep', m0[1], function (d) { return fixa(1, d); }));
      a.insertBefore(p, a.querySelector('.s-ok'));
    });
  }

  /* ---------- gráfico: número grande em cima, linha embaixo ---------- */
  function grafico(palco) {
    nova(palco, '.evo', function (e) {
      var v = e.querySelectorAll('.evo-g > .evo-v'), r = e.querySelector('.evo-r'); if (!v.length || !r) return;
      var x = v[v.length - 1].textContent.split(' '), n = cria('p', 'evo-big'); n.appendChild(cria('b', '', x[0])); n.appendChild(cria('span', '', x.slice(1).join(' '))); r.parentNode.insertBefore(n, r);
    });
  }

  /* ---------- dieta: linha do tempo do dia ---------- */
  function dieta(palco) {
    nova(palco, '#aba-dieta .d-ref', function (r) {
      var h = r.previousElementSibling; if (h && h.classList.contains('gt')) h.classList.add('hora');
      var d = r.querySelector('.d-estado .dot'); if (d) r.classList.add(d.classList.contains('c-verde') ? 'sim' : 'nao');
    });
    nova(palco, '#aba-dieta .d-kcal', function (k) {
      var q = k.nextElementSibling; if (!q || !q.classList.contains('kpis')) return;
      var g = [].map.call(q.querySelectorAll('.v'), function (v, i) { return parseFloat(v.textContent.replace('.', '').replace(',', '.')) * [4, 4, 9][i]; });
      var b = cria('div', 'macro'); b.setAttribute('aria-hidden', 'true'); g.forEach(function (x) { var i = cria('i', ''); i.style.flexGrow = x; b.appendChild(i); });
      k.parentNode.insertBefore(b, q);
    });
  }

  Sugestao.aoDesenhar(function (palco) { semana(palco); cumprimento(palco); series(palco); grafico(palco); dieta(palco); });
  Sugestao.aoMudar(function (on) {
    if (on) return;
    /* há bloco que o app não refaz ao virar a chave (Cumprimento): o que entrou sai daqui */
    var palco = document.querySelector('.palco');
    [].forEach.call(palco.querySelectorAll('.aneis,.d-anel,.prog-aneis,.seg,.sps,.evo-big,.macro'), function (e) { e.remove(); });
    [].forEach.call(palco.querySelectorAll('[data-novo]'), function (e) { delete e.dataset.novo; e.classList.remove('dois', 'sim', 'nao'); });
    [].forEach.call(palco.querySelectorAll('.hora,.ativa,.sem-kg'), function (e) { e.classList.remove('hora', 'ativa', 'sem-kg'); });
    [].forEach.call(palco.querySelectorAll('.s-ok[data-txt]'), function (e) { delete e.dataset.txt; });
    document.getElementById('vista-ex').classList.remove('falta-serie');
  });
})();
