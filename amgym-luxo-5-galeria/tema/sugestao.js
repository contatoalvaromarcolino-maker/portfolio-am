/* Galeria, modo Sugestão. Tudo que se acrescenta leva a classe g5, que some com a chave desligada (sugestao.css);
   o original fica no lugar, só escondido, e continua recebendo o toque. Os números são lidos do que o app já escreveu. */
(function () {
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function txt(e) { return e ? e.textContent.trim() : ''; }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function b(t) { return '<b>' + esc(t) + '</b>'; }
  function min(t) { return t.charAt(0).toLowerCase() + t.slice(1); }
  /* põe ou atualiza um bloco g5; onde = posição do insertAdjacentHTML em relação a ref */
  function poe(ref, onde, tag, cls, html) {
    var viz = onde === 'beforebegin' ? ref.previousElementSibling : onde === 'afterend' ? ref.nextElementSibling : onde === 'afterbegin' ? ref.firstElementChild : ref.lastElementChild;
    if (viz && viz.classList.contains('g5') && viz.classList.contains(cls)) { if (viz.dataset.h !== html) { viz.dataset.h = html; viz.innerHTML = html; } return viz; }
    var e = document.createElement(tag); e.className = 'g5 ' + cls; e.dataset.h = html; e.innerHTML = html; ref.insertAdjacentElement(onde, e); return e;
  }
  function num(t) { return parseFloat(String(t).replace(/\./g, '').replace(',', '.')); }

  /* ---------- semana: programa de exposição, o nome da obra e a legenda embaixo ---------- */
  var DIA = { Dom: 'Domingo', Seg: 'Segunda', Ter: 'Terça', Qua: 'Quarta', Qui: 'Quinta', Sex: 'Sexta', 'Sáb': 'Sábado' };
  function semana() {
    $$('#dias .dia').forEach(function (d) {
      var hoje = d.classList.contains('hoje'), nome = txt($('.etq', d)), est = $('.est', d), data = DIA[txt($('.sem', d))] + ' ' + txt($('.num', d)), peq = txt($('small', est));
      var dito = est ? [].filter.call(est.childNodes, function (n) { return n.nodeType === 3; }).map(function (n) { return n.data; }).join('').trim() : '';
      var ponto = $('.dot', est), leg = '<span class="' + (hoje ? 'placa-dia' : 'ob-d') + '">' + data + '</span>';
      if (nome) {
        if (!(hoje && peq)) leg += '<span>' + txt($('.m', d)).replace(/^.*, /, '') + '</span>';
        if (dito && dito !== 'Hoje') leg += '<span class="ob-e">' + (ponto ? '<i class="' + ponto.className + '" aria-hidden="true"></i>' : '') + esc(dito) + (peq ? ', ' + esc(peq) : '') + '</span>';
      }
      poe(d, 'beforeend', 'span', 'obra', '<span class="ob-n">' + esc(nome || txt($('.descanso,.sem-treino', d))) + '</span><span class="ob-l">' + leg + '</span>');
    });
  }
  /* cumprimento: o fio que cresce até a porcentagem */
  function cumprimento(raiz) {
    $$('.cump .kpis', raiz).forEach(function (k) {
      var h = $$('.kpi', k).map(function (c) {
        var v = txt($('.v', c));
        return '<div class="rg"><span class="rg-r">' + esc(txt($('.r', c))) + '</span><i class="rg-f"><u data-css="transform:scaleX(' + (num(v) / 100 || 0) + ')"></u></i><b>' + esc(v) + '</b><small>' +
          $$('.sub', c).map(txt).map(esc).join(', ') + '</small></div>';
      }).join('');
      poe(k, 'beforebegin', 'div', 'reguas', h);
    });
  }

  /* ---------- dia: a legenda no lugar dos três quadros; os exercícios viram parede de quadros ---------- */
  function dia() {
    var v = $('#vista-dia'); if (v.hidden) return;
    var k = $('.kpis', v); if (!k) return;
    var q = $$('.v', k).map(txt), est = /estimado/.test(txt(k));
    poe(k, 'beforebegin', 'p', 'legenda', q[0] + ' exercícios, ' + q[1] + ' séries, ' + (est ? 'cerca de ' : '') + q[2] + ' minutos');
  }

  /* ---------- exercício: a próxima série é a única com placa ---------- */
  var veio = null;   /* de onde a placa saiu, guardado no toque */
  document.addEventListener('click', function (ev) {
    var s = ev.target.closest && ev.target.closest('#series-ex .s-ok'); if (!s) return;
    var p = $('#series-ex .prox .s-ok'); veio = p && p.getBoundingClientRect();
  }, true);
  function series() {
    var v = $('#vista-ex'); if (v.hidden) return;
    var aberta = null;
    $$('.series-ex .serie', v).forEach(function (l) {
      var ab = $('.s-abre', l), kg = txt($('.s-kg', l)), rep = txt($('.s-rep', l)), ant = txt($('.s-ant', l)), feita = l.classList.contains('feita'), aq = l.classList.contains('aq');
      var carga = kg === 'corpo' ? 'Corpo' : kg === '—' ? 'Sem carga' : /[a-z]/.test(kg) ? kg : kg + '<small>kg</small>';
      poe(ab, 'beforeend', 'span', 'med', '<span class="md-v"><b>' + carga + '</b><b>' + rep + '<small>rep</small></b></span><span class="md-a">' + (aq ? 'aquecimento, ' + ant : ant === '—' ? 'primeira vez' : 'antes ' + ant.replace('×', ' × ')) + '</span>');
      if (!aq && !feita && !aberta) aberta = l;
    });
    $$('#series-ex .serie', v).forEach(function (l) { l.classList.toggle('prox', l === aberta); });
    if (aberta) {
      var ok = $('.s-ok', aberta); poe(ok, 'beforeend', 'span', 'marcar', 'Marcar');
      if (veio) window.Galeria.desliza(ok, veio);
    }
    veio = null;
    var c = $('#concluir'); if (c) c.classList.toggle('espera', !!aberta);
  }

  /* ---------- progresso e corpo: o texto de parede ---------- */
  function progresso() {
    var k = $('#aba-progresso .prog-kpis'); if (!k) return;
    var q = $$('.v', k).map(txt), p = txt($$('.r', k)[1]);
    poe(k, 'beforebegin', 'p', 'frase', b(q[0] + ' treinos') + ' feitos, ' + b(q[1]) + ' de ' + esc(p) + ' e ' + b(q[2] + ' recordes') + ' de carga.');
  }
  function corpo() {
    ['peso', 'cintura'].forEach(function (id) {
      var k = $('#' + id + ' .kpis'); if (!k) return;
      var v = $$('.v', k).map(txt), r = $$('.r', k).map(txt), un = r[0].split(',')[0], desde = (r[1].split('desde ')[1] || '');
      var dif = num(v[1]);
      poe(k, 'beforebegin', 'p', 'frase', v[0] === '—' ? 'Nenhum registro ainda.' : b(v[0] + ' ' + un) + (desde ? ', ' + b(v[1].replace(/^[-+−]/, '') + ' ' + un) + (dif < 0 ? ' a menos' : ' a mais') + ' que em ' + esc(desde) + ', em ' + v[2] + ' ' + esc(r[2]) + '.' : ' na primeira medida.'));
    });
    var g = $('#gordura .kpis'); if (!g || g.hidden) return;
    var w = $$('.v', g).map(txt), em = txt($('.ib-dm', g)).split(' em ')[1] || '';
    poe(g, 'beforebegin', 'p', 'frase', b(w[0]) + ' de gordura e nível visceral ' + b(w[2]) + ', com ' + b(w[1] + ' kg') + ' em ' + esc(em) + '.');
  }

  /* ---------- dieta e ajustes: eixo de leitura à esquerda ---------- */
  function dieta() {
    var a = $('#aba-dieta'), k = $('.kpis.tres', a); if (a.hidden || !k || k.closest('.cump')) return;
    var q = $$('.v', k).map(txt);
    poe(k, 'beforebegin', 'p', 'frase', b(txt($('.d-kcal b', a)) + ' kcal') + ' no dia: ' + q[0] + ' de proteína, ' + q[1] + ' de carbo e ' + q[2] + ' de gordura.');
    var primeira = true;
    $$('.d-ref', a).forEach(function (r) {
      var e = $('.d-estado .dot', r); r.classList.toggle('sim', !!e && e.classList.contains('c-verde')); r.classList.toggle('nao', !!e && !e.classList.contains('c-verde'));
      var falta = !!$('[data-marca="1"]', r); r.classList.toggle('vez', falta && primeira); if (falta) primeira = false;
    });
  }

  window.Sugestao.aoDesenhar(function (palco) {
    semana(); cumprimento(palco); dia(); series(); progresso(); corpo(); dieta();
  });

  /* ---------- folhas: resumo do treino em uma frase ---------- */
  var F = $('#folha');
  function folha() {
    if (!window.Sugestao.ligada() || !$('#res-ok', F)) return;
    var k = $('.kpis.resumo', F); if (!k) return;
    var q = $$('.v', k).map(txt), sub = q[1].split(' de ');
    poe(k, 'beforebegin', 'p', 'frase', b(q[0]) + ' séries feitas.<br>' + (sub.length < 2 ? '' : sub[0] === '0' ? 'Nenhum exercício subiu.<br>' : b(q[1]) + ' exercícios subiram.<br>') + (q[2] === '0' ? 'Nenhum recorde hoje.' : b(q[2]) + (q[2] === '1' ? ' recorde.' : ' recordes.')));
    var img = $('.colofao'); if (img && !$('.selo-fim', F)) { var c = img.cloneNode(); c.className = 'g5 selo-fim colofao'; F.appendChild(c); }
  }
  new MutationObserver(folha).observe(F, { childList: true });

  /* ---------- descanso: o número pendurado no fio de prumo ---------- */
  var CC = $('#cr-cheio'), t = $('#cc-t'), prog = $('#cc-prog');
  var fio = document.createElement('div'); fio.className = 'g5 prumo'; fio.setAttribute('aria-hidden', 'true'); fio.innerHTML = '<i></i>'; CC.insertBefore(fio, CC.firstChild);
  var rel = document.createElement('span'); rel.className = 'g5 rel'; rel.setAttribute('aria-hidden', 'true'); t.insertAdjacentElement('afterend', rel);
  var prox = document.createElement('p'); prox.className = 'g5 cc-p'; $('#cc-n').insertAdjacentElement('afterend', prox);
  function descanso() {
    if (CC.hidden) return;
    /* algarismo da serifa não é tabular: cada um na sua casa, para o número não tremer */
    var s = txt(t);
    if (rel.dataset.v !== s) { rel.dataset.v = s; rel.innerHTML = s.split('').map(function (c) { return '<i' + (c === ':' ? ' class="dp"' : '') + '>' + c + '</i>'; }).join(''); }
    fio.firstChild.style.transform = 'scaleY(' + Math.max(0, 1 - parseFloat(prog.style.strokeDashoffset || 0) / (2 * Math.PI * 54)) + ')';
    var l = $('#vista-ex:not([hidden]) #series-ex .serie:not(.feita)'), h = l ? 'Depois, ' + txt($('.s-num', l)) + ' série: ' + (txt($('.s-kg', l)) === 'corpo' ? '' : txt($('.s-kg', l)) + ' kg, ') + txt($('.s-rep', l)) + ' rep' : 'Todas as séries feitas';
    if (prox.textContent !== h) prox.textContent = h;
  }
  new MutationObserver(descanso).observe(t, { childList: true, characterData: true, subtree: true });
  new MutationObserver(descanso).observe(CC, { attributes: true, attributeFilter: ['hidden'] });
  descanso();
})();
