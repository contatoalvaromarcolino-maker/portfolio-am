/* COCKPIT, modo Sugestão. Este arquivo só ACRESCENTA nós com a classe .sg; o que o app desenhou fica na tela e o CSS decide o que aparece.
   Desligar a chave remove todo .sg, então nada sobra em aba nenhuma. Tudo aqui é idempotente: aoDesenhar roda de novo a cada mudança. */
(function () {
  if (!window.Sugestao) return;
  var NS = 'http://www.w3.org/2000/svg', LETRA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'], MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  function el(tag, cls, txt) { var e = document.createElement(tag); e.className = 'sg ' + (cls || ''); if (txt !== undefined) e.textContent = txt; return e; }
  function sv(tag, a) { var e = document.createElementNS(NS, tag); Object.keys(a || {}).forEach(function (k) { e.setAttribute(k, a[k]); }); return e; }
  function num(t) { var m = /-?[\d.]+(?:,\d+)?/.exec(String(t).replace('−', '-')); return m ? parseFloat(m[0].replace(/\.(?=\d{3})/g, '').replace(',', '.')) : null; }
  function txt(v) { return String(Math.round(v * 10) / 10).replace('.', ','); }
  function data(k) { return new Date(k + 'T12:00:00'); }
  function chave(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  /* n segmentos, os primeiros `on` acesos */
  function barra(n, on, cls) {
    var b = el('span', 'sg-barra ' + (cls || '')); b.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < n; i++) { var s = document.createElement('i'); if (i < on) s.className = 'on' + (i === Math.ceil(on) - 1 ? ' fim' : ''); b.appendChild(s); }
    return b;
  }

  /* ---------- mostrador em arco de 240 graus, um traço por divisão ---------- */
  function arco(n, r1, r2) {
    var s = sv('svg', { viewBox: '0 0 200 172', 'class': 'sg sg-arco', 'aria-hidden': 'true' });
    for (var i = 0; i < n; i++) {
      var a = (150 + 240 * i / (n - 1)) * Math.PI / 180, g = i % 10 === 0 || i === n - 1, c = Math.cos(a), z = Math.sin(a);
      s.appendChild(sv('line', { x1: (100 + r1 * c).toFixed(2), y1: (104 + r1 * z).toFixed(2), x2: (100 + (g ? r2 + 5 : r2) * c).toFixed(2), y2: (104 + (g ? r2 + 5 : r2) * z).toFixed(2) }));
    }
    return s;
  }
  function acende(s, frac, corte) {
    var ls = s.querySelectorAll('line'), n = ls.length;
    ls.forEach(function (l, i) {
      var c = (i < Math.round(frac * n) ? 'on' : '') + (corte && i / n < corte ? ' fim' : '');
      if ((l.getAttribute('class') || '') !== c) l.setAttribute('class', c);
    });
  }
  function frac(prog) { return Math.max(0, Math.min(1, 1 - (parseFloat(prog.style.strokeDashoffset) || 0) / (2 * Math.PI * 54))); }
  function seg(t) { var p = String(t).split(':'); return p.length === 2 ? +p[0] * 60 + +p[1] : null; }
  function relogio(s) { return Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0'); }

  /* ---------- semana: faixa de telemetria, uma coluna por dia, um segmento por série ---------- */
  function semana(p) {
    var ol = p.querySelector('#dias'); if (!ol || ol.querySelector('.sg-tele') || !ol.querySelector('.dia')) return;
    var G = window.__G, li = el('li', 'sg-tele');
    ol.querySelectorAll('.dia').forEach(function (d) {
      var k = d.dataset.dia, m = d.querySelector('.m'), t = m && /(\d+) séries/.exec(m.textContent), tot = t ? +t[1] : 0, pa = G.parcial(k), on = G.feito(k) ? tot : pa ? pa.feitas : 0;
      if (pa && pa.total) tot = pa.total;
      var b = el('button', 'sg-col' + (d.classList.contains('hoje') ? ' hoje' : '') + (tot ? '' : ' livre') + (G.S.falta && G.S.falta[k] && !on ? ' falta' : '')); b.type = 'button'; b.dataset.dia = k;
      b.setAttribute('aria-label', d.querySelector('.sem').textContent + ' ' + d.querySelector('.num').textContent + (tot ? ', ' + on + ' de ' + tot + ' séries' : ', descanso'));
      b.appendChild(barra(Math.min(tot, 24), Math.min(on, 24)));
      b.appendChild(el('span', 'sg-l', LETRA[data(k).getDay()]));
      li.appendChild(b);
      if (pa && on < tot) { var es = d.querySelector('.est'); if (es && !es.querySelector('.sg')) es.insertBefore(el('span', 'sg-f', on + '/' + tot), es.firstChild); }
    });
    ol.insertBefore(li, ol.firstChild);
  }
  function cumprimento(p) {
    p.querySelectorAll('.cump .kpi').forEach(function (c) {
      if (c.querySelector('.sg')) return;
      var v = num(c.querySelector('.v').textContent); if (v === null) return;
      c.querySelector('.v').insertAdjacentElement('afterend', barra(10, v / 10));
    });
  }

  /* ---------- dia: cada exercício mostra as voltas ---------- */
  function voltas(p) {
    var v = p.querySelector('#vista-dia'); if (!v || v.hidden) return;
    var G = window.__G, k = window.__diaAtual, pl = window.__TREINO.planoDe(data(k).getDay()); pl = window.__TREINO.registro(k, pl) || pl;
    v.querySelectorAll('.tocavel-ex').forEach(function (li) {
      var t = li.querySelector('.ex-p'); if (!t || li.querySelector('.sg')) return;
      var its = t.textContent.match(/\d+ - (?:[\d,]+ kg|corpo)/g); if (!its) return;
      var x = pl && pl.ex && pl.ex[+li.dataset.ex], id = x && window.__TROCA(x).id, r = (id && G.reg(id, k)) || [], tudo = /^Concluído/.test(t.textContent);
      var g = el('span', 'sg-voltas'); g.setAttribute('aria-hidden', 'true');
      its.forEach(function (s, i) {
        var q = s.split(' - '), c = document.createElement('span'); c.className = tudo || r[i] ? 'on' : '';
        c.appendChild(document.createElement('i'));
        var b = document.createElement('b'); b.textContent = q[1].replace(' kg', ''); c.appendChild(b);
        var u = document.createElement('small'); u.textContent = '×' + q[0]; c.appendChild(u);
        g.appendChild(c);
      });
      t.insertAdjacentElement('afterend', g);
    });
  }

  /* ---------- séries: tabela de volta rápida, com a diferença para a vez anterior ---------- */
  function series(p) {
    var bx = p.querySelector('#series-ex'); if (!bx) return;
    var ls = bx.querySelectorAll('.serie'), cab = bx.querySelector('.s-cab'); if (!ls.length || !cab) return;
    if (!bx.querySelector('.sg-barra')) {
      var on = bx.querySelectorAll('.serie.feita').length, b = barra(ls.length, 0, 'sg-prog');
      ls.forEach(function (l, i) { if (l.classList.contains('feita')) b.children[i].className = 'on' + (l.classList.contains('marcou') ? ' novo' : ''); });
      b.title = on + ' de ' + ls.length; cab.insertAdjacentElement('beforebegin', b);
      cab.insertBefore(el('span', 'sg-d', 'dif.'), cab.children[2]);
    }
    ls.forEach(function (l) {
      var ab = l.querySelector('.s-abre'); if (!ab || ab.querySelector('.sg')) return;
      var an = /([\d,]+)\D+(\d+)/.exec(ab.querySelector('.s-ant').textContent), kg = num(ab.querySelector('.s-kg').textContent), rp = num(ab.querySelector('.s-rep').textContent), d = '', cl = '';
      if (an && kg !== null && rp !== null) {
        var dk = Math.round((kg - num(an[1])) * 10) / 10, dr = rp - +an[2], v = dk || dr;
        d = v ? (v > 0 ? '+' : '−') + txt(Math.abs(v)) + (dk ? ' kg' : ' rep') : 'igual'; cl = v > 0 ? ' mais' : v < 0 ? ' menos' : '';
      }
      ab.insertBefore(el('span', 'sg-d' + cl, d), ab.querySelector('.s-kg'));
    });
  }

  /* ---------- descanso: conta-giros ---------- */
  function mini(p) {
    var b = p.querySelector('#cr-ini'), pr = p.querySelector('#cr-prog'); if (!b || !pr) return;
    var s = b.querySelector('.sg-arco'); if (!s) { s = arco(41, 80, 94); b.insertBefore(s, b.firstChild); }
    acende(s, p.querySelector('#cron').classList.contains('rodando') ? frac(pr) : 1);
  }
  var total = 0;
  function cheio() {
    var c = document.getElementById('cr-cheio'); if (!window.Sugestao.ligada() || !c || c.hidden) return;
    var a = c.querySelector('.cc-anel'), s = a.querySelector('.sg-arco'), f = frac(c.querySelector('#cc-prog')), r = seg(c.querySelector('#cc-t').textContent);
    if (!s) {
      s = arco(61, 82, 95); a.appendChild(s);
      a.appendChild(el('span', 'sg-zero', '0')); a.appendChild(el('span', 'sg-tot', ''));
      a.insertAdjacentElement('afterend', el('div', 'sg-leit'));
      total = 0;
    }
    if (r !== null && f > .02) total = Math.round(r / f / 5) * 5;
    acende(s, f, total ? 10 / total : 0);
    c.classList.toggle('sg-fim', r !== null && r <= 10);
    var to = a.querySelector('.sg-tot'), tx = total ? relogio(total) : ''; if (to.textContent !== tx) to.textContent = tx;
    var lt = c.querySelector('.sg-leit'), t = document.querySelector('#vista-ex .titulo-ex'), igual = t && t.textContent.trim() === c.querySelector('#cc-n').textContent.trim();
    var ls = igual ? [].slice.call(document.querySelectorAll('#series-ex .serie')) : [], fe = ls.filter(function (l) { return l.classList.contains('feita'); }), pr = ls.filter(function (l) { return !l.classList.contains('feita'); })[0];
    function le(l) { return l.querySelector('.s-kg').textContent.trim() + ' kg × ' + l.querySelector('.s-rep').textContent.trim(); }
    var novo = (fe.length ? 'Feita|' + le(fe[fe.length - 1]) : '') + '#' + (pr ? 'Próxima|' + le(pr) : fe.length ? 'Próxima|nenhuma' : '');
    if (lt.dataset.t === novo) return;
    lt.dataset.t = novo; lt.textContent = '';
    novo.split('#').forEach(function (x) { if (!x) return; var q = x.split('|'), d = document.createElement('span'), b = document.createElement('b'); d.textContent = q[0]; b.textContent = q[1]; d.appendChild(b); lt.appendChild(d); });
  }

  /* ---------- progresso ---------- */
  function estado(k) {
    var G = window.__G; if (k > G.HOJE) return null;
    if (G.feito(k)) return 1; var p = G.parcial(k); if (p) return p.total ? p.feitas / p.total * .99 : .5;
    return G.S.falta && G.S.falta[k] ? 0 : null;
  }
  function calor() {
    var G = window.__G, s = 9, g = 2.7, sem = 26, W = 304, s0 = data(G.HOJE); s0.setDate(s0.getDate() - (s0.getDay() + 6) % 7 - 7 * (sem - 1));
    var v = sv('svg', { viewBox: '0 0 ' + W + ' 98', role: 'img' }), ult = -1, feitos = 0;
    for (var w = 0; w < sem; w++) for (var d = 0; d < 7; d++) {
      var dd = new Date(s0); dd.setDate(dd.getDate() + w * 7 + d); var k = chave(dd), e = estado(k), x = w * (s + g), y = 16 + d * (s + g);
      if (d === 0 && dd.getMonth() !== ult) { ult = dd.getMonth(); if (w < sem - 1) { var t = sv('text', { x: x, y: 8 }); t.textContent = MES[ult]; v.appendChild(t); } }
      if (k > G.HOJE) continue;
      if (e === 1) feitos++;
      v.appendChild(e === null ? sv('rect', { x: x + 3.5, y: y + 3.5, width: 2, height: 2, 'class': 'c-n' }) :
        e === 0 ? sv('path', { d: 'M' + (x + 1.5) + ' ' + (y + s - 1.5) + 'L' + (x + s - 1.5) + ' ' + (y + 1.5), 'class': 'c-f' }) :
          sv('rect', { x: x, y: y, width: s, height: s, 'class': e === 1 ? 'c-1' : e >= .5 ? 'c-2' : 'c-3' }));
      if (k === G.HOJE) v.appendChild(sv('rect', { x: x - 1.5, y: y - 1.5, width: s + 3, height: s + 3, 'class': 'c-h' }));
    }
    v.setAttribute('aria-label', feitos + ' treinos completos nas últimas 26 semanas');
    var c = el('div', 'sg-calor'), l = el('p', 'sg-cal-l', '26 semanas'); c.appendChild(v);
    var r = document.createElement('span'); r.innerHTML = 'menos<i class="c3"></i><i class="c2"></i><i class="c1"></i>completo'; l.appendChild(r); c.appendChild(l);
    return c;
  }
  function progresso(p) {
    var ks = p.querySelectorAll('.prog-kpis .kpi');
    if (ks.length === 3 && !ks[1].querySelector('.sg')) {
      var v = num(ks[1].querySelector('.v').textContent), a = arco(51, 84, 96); acende(a, (v || 0) / 100); ks[1].insertBefore(a, ks[1].firstChild);
    }
    var cal = p.querySelector('#prog-cal'); if (cal && !cal.querySelector('.sg-calor')) cal.insertBefore(calor(), cal.firstChild);
    p.querySelectorAll('.evo').forEach(function (e) {
      var g = e.querySelector('.evo-g'), vs = g && g.querySelectorAll('.evo-v'); if (!vs || !vs.length || e.querySelector('.sg-val')) return;
      e.querySelector('.evo-r').insertAdjacentElement('beforebegin', el('span', 'sg-val', vs[vs.length - 1].textContent));
      var h = g.querySelector('.g-pt.hoje'), W = g.viewBox.baseVal.width; if (!h) return;
      /* retícula no último ponto: horizontal até o eixo, vertical até a base */
      var x = +h.getAttribute('cx'), y = +h.getAttribute('cy'), H = g.viewBox.baseVal.height, r = sv('path', { 'class': 'sg sg-ret', d: 'M0 ' + y + 'H' + W + 'M' + x + ' 0V' + (H - 18) });
      g.insertBefore(r, g.firstChild);
    });
  }

  /* ---------- corpo: régua embaixo do valor, centrada no número digitado ---------- */
  function regua(inp) {
    var bx = inp.closest('.peso-passo'); if (!bx) return; var v = num(inp.value), s = bx.querySelector('.sg-regua');
    if (!s) { s = sv('svg', { viewBox: '0 0 280 34', 'class': 'sg sg-regua', 'aria-hidden': 'true' }); bx.appendChild(s); }
    if (v === null || s.dataset.v === String(v)) return; s.dataset.v = v; s.textContent = '';
    for (var i = Math.ceil((v - 2) * 10); i <= (v + 2) * 10; i++) {
      var x = 140 + (i / 10 - v) * 66, g = i % 10 === 0, m = i % 5 === 0;
      s.appendChild(sv('line', { x1: x.toFixed(1), x2: x.toFixed(1), y1: 0, y2: g ? 14 : m ? 10 : 6, 'class': g ? 'g' : '' }));
      if (g) { var t = sv('text', { x: x.toFixed(1), y: 28 }); t.textContent = i / 10; s.appendChild(t); }
    }
    s.appendChild(sv('path', { d: 'M140 0V19', 'class': 'p' }));
  }
  function corpo(p) { p.querySelectorAll('.medida-corpo .p-in').forEach(regua); }

  /* ---------- dieta: o dia numa barra, cada refeição com a largura das calorias ---------- */
  function dieta(p) {
    var ab = p.querySelector('#aba-dieta'), rs = ab && ab.querySelectorAll('.d-ref'); if (!rs || !rs.length || ab.querySelector('.sg-refs')) return;
    var b = el('div', 'sg-refs'), k = ab.querySelector('.kpis.tres'); b.setAttribute('role', 'group'); b.setAttribute('aria-label', 'Refeições do dia');
    rs.forEach(function (r) {
      var h = r.previousElementSibling; while (h && !h.classList.contains('gt')) h = h.previousElementSibling;
      var est = r.querySelector('.d-estado .dot'), c = num((r.querySelector('.d-cab .m') || {}).textContent || ''), hora = h ? (/\d+:\d+/.exec(h.textContent) || [''])[0] : '';
      var q = document.createElement('button'); q.type = 'button'; q.style.flexGrow = c || 300; q.className = est ? (est.classList.contains('f-circulo') ? 'on' : 'nao') : '';
      q.setAttribute('aria-label', 'Ir para ' + r.querySelector('.d-cab .t').textContent + (est ? ', ' + r.querySelector('.d-estado').textContent.trim() : ''));
      q.appendChild(document.createElement('i')); var s = document.createElement('span'); s.textContent = hora.replace(/^0/, '').replace(':00', 'h').replace(/:(\d\d)$/, 'h$1'); q.appendChild(s);
      q.addEventListener('click', function () { (h || r).scrollIntoView({ block: 'start', behavior: document.documentElement.classList.contains('calmo') ? 'auto' : 'smooth' }); });
      b.appendChild(q);
    });
    if (k) k.insertAdjacentElement('afterend', b); else rs[0].insertAdjacentElement('beforebegin', b);
  }

  window.Sugestao.aoDesenhar(function (p) {
    [semana, cumprimento, voltas, series, mini, progresso, corpo, dieta].forEach(function (f) { f(p); }); cheio();
  });
  window.Sugestao.aoMudar(function (on) {
    if (on) { cheio(); return; }
    document.querySelectorAll('.sg').forEach(function (e) { e.remove(); });
    document.getElementById('cr-cheio').classList.remove('sg-fim');
  });
  document.addEventListener('DOMContentLoaded', function () {
    new MutationObserver(cheio).observe(document.getElementById('cc-t'), { childList: true });
    ['input', 'click'].forEach(function (ev) {
      document.getElementById('aba-corpo').addEventListener(ev, function () { if (window.Sugestao.ligada()) requestAnimationFrame(function () { corpo(document); }); });
    });
  });
})();
