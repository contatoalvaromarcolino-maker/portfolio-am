/* AMGYM, aba Dieta: refeições do dia, trocas, "cumpri / não cumpri", suplementos, compras e cumprimento.
   O ajuste `dieta` é escrito só pela publicação do PC; o celular escreve só S.refeicao['AAAA-MM-DD:id'] = 1 ou 0. */
(function () {
  var G = window.__G, S = G.S, P = window.Personal, esc = window.Cat.esc;
  var box = document.getElementById('aba-dieta');
  var DIA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  var passo = 0, abertos = {}, compras = false;
  var SETA = '<svg class="seta" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';

  function num(v) { return esc(typeof v === 'number' ? v.toLocaleString('pt-BR') : v); }
  /* medida caseira primeiro; os gramas vêm depois e não se repetem quando a medida já é em gramas */
  function medida(i) { return i.m && i.m !== i.q + ' g' ? i.m : num(i.q) + ' g'; }
  function gramas(i) { return i.m && i.m !== i.q + ' g' ? num(i.q) + ' g' : ''; }
  function nome(i) { return '<b>' + (i.m && i.m !== i.q + ' g' ? esc(i.m) : medida(i)) + '</b> ' + esc(i.n); }
  function entra(anima, i) { return anima ? ' anima" data-css="--i:' + i : ''; }

  function refeicoesDoDia(d, data) {
    var doTipo = function (t) { return (d.tipos[t] && d.tipos[t].refeicoes) || []; };
    var fontes = doTipo(d.dias[P.diaDaSemana(data)]);
    Object.keys(d.tipos).forEach(function (t) { fontes = fontes.concat(doTipo(t)); });
    return P.doDia(d.historico, data).map(function (id) {
      return fontes.filter(function (r) { return r.id === id; })[0] || { id: id, n: id, h: '', itens: [] };
    }).sort(function (a, b) { return String(a.h).localeCompare(String(b.h)); });
  }

  function item(i, chave) {
    var g = gramas(i), t = i.t || [];
    if (!t.length) return '<div class="lin d-item"><span class="t">' + nome(i) + '</span>' + (g ? '<span class="m">' + g + '</span>' : '') + '</div>';
    var a = !!abertos[chave];
    return '<button type="button" class="lin d-item' + (a ? ' aberta' : '') + '" data-troca="' + esc(chave) + '" aria-expanded="' + a + '"><span class="t">' + nome(i) + '</span>' +
      '<span class="m">' + (g ? g + '<i class="sep">·</i>' : '') + (t.length === 1 ? '1 troca' : t.length + ' trocas') + SETA + '</span>' +
      '<span class="det"><span><span class="dr">Ou</span>' + t.map(function (x) {
        return '<span class="dt">' + nome(x) + (gramas(x) ? ', ' + gramas(x) : '') + '</span>';
      }).join('') + '</span></span></button>';
  }

  function marca(chave, id) {
    var v = (S.refeicao || {})[chave];
    if (v === 1 || v === 0) {
      return '<div class="d-marca"><span class="d-estado"><i class="dot ' + (v ? 'f-circulo c-verde' : 'f-quadrado c-vermelho') + '" aria-hidden="true"></i>' +
        (v ? 'Cumprida' : 'Não cumprida') + '</span><button type="button" class="bt-sec" data-marca="" data-id="' + id + '">Desfazer</button></div>';
    }
    return '<div class="d-marca duas"><button type="button" class="bt-sec" data-marca="1" data-id="' + id + '">Cumpri</button>' +
      '<button type="button" class="bt-sec" data-marca="0" data-id="' + id + '">Não cumpri</button></div>';
  }

  function macros(r) {
    return num(r.kcal) + ' kcal<i class="sep">·</i>' + num(r.p) + ' g proteína<i class="sep">·</i>' + num(r.c) + ' g carbo<i class="sep">·</i>' + num(r.g) + ' g gordura';
  }

  function doDia(d, data, anima) {
    var refs = refeicoesDoDia(d, data);
    if (!refs.length) return '<p class="nada d-nada">Nenhuma refeição prevista neste dia.</p>';
    var soma = { kcal: 0, p: 0, c: 0, g: 0 };
    refs.forEach(function (r) { Object.keys(soma).forEach(function (k) { soma[k] += r[k] || 0; }); });
    var faltam = refs.some(function (r) { return r.kcal === undefined; }); /* saiu da dieta: sem os números, o total sairia baixo */
    var h = faltam ? '' : '<p class="d-kcal"><b>' + num(soma.kcal) + '</b> kcal no dia</p><div class="kpis tres">' +
      [['p', 'proteína'], ['c', 'carbo'], ['g', 'gordura']].map(function (m) {
        return '<div class="kpi fixo"><span class="v">' + num(soma[m[0]]) + ' g</span><span class="r">' + m[1] + '</span></div>';
      }).join('') + '</div>';
    return h + refs.map(function (r, i) {
      return '<div class="gt">' + esc(r.h) + '</div><div class="grp d-ref' + entra(anima, i) + '" data-ref="' + esc(r.id) + '">' +
        '<div class="lin d-cab"><h3 class="t">' + esc(r.n) + '</h3><span class="m">' + (r.kcal === undefined ? 'sem os números desta refeição' : macros(r)) + '</span></div>' +
        (r.itens || []).map(function (it, j) { return item(it, r.id + '/' + j); }).join('') +
        (passo > 0 ? '' : marca(data + ':' + r.id, esc(r.id))) + '</div>';
    }).join('');
  }

  function suplementos(d, data) {
    var dow = P.diaDaSemana(data);
    var lista = (d.suplementos || []).filter(function (s) { return (s.dias || []).indexOf(dow) >= 0; });
    if (!lista.length) return '';
    return '<div class="gt">Suplementos</div><div class="grp">' + lista.map(function (s) {
      return '<div class="lin"><span class="t">' + esc(s.n) + '</span><span class="m">' + esc(s.d) + '<i class="sep">·</i>' + esc(s.h) + '<i class="sep">·</i>com ' + esc(s.com) + '</span></div>';
    }).join('') + '</div>';
  }

  function cumprimento(d) {
    var marcas = S.refeicao || {};
    var c = window.__personal.janelas({ historico: d.historico, hoje: G.HOJE, inicio: (d.historico[0] || {}).desde || G.HOJE,
      unidades: P.refeicoesDe(d.historico), feito: function (u) { return marcas[u] === 1; }, faltou: function (u) { return marcas[u] === 0; } }, 'cumpridas');
    return '<div class="gt">Cumprimento</div><div class="grp bloco cump">' + c + '</div>';
  }

  function listaDeCompras(d) {
    var h = '<div class="gt">Compras</div><button type="button" class="recolhe d-compras" aria-expanded="' + compras + '">Lista de compras da semana' + SETA + '</button>';
    if (!compras) return h;
    return h + (d.compras || []).map(function (g) {
      return '<div class="gt">' + esc(g.grupo) + '</div><div class="grp">' + g.itens.map(function (i) {
        return '<div class="lin"><span class="t">' + nome(i) + '</span>' + (gramas(i) ? '<span class="m">' + gramas(i) + '</span>' : '') + '</div>';
      }).join('') + '</div>';
    }).join('');
  }

  function desenha(anima) {
    var d = S.dieta;
    if (!d || !d.tipos || !d.dias || !d.historico) { box.innerHTML = '<div class="vazio"><p class="nada">Nenhuma dieta publicada ainda.</p></div>'; return; }
    var data = P.somaDias(G.HOJE, passo), fase = P.fase(d.fase, data);
    box.innerHTML = '<div class="pilula d-dias" role="group" aria-label="Escolher o dia">' + ['Ontem', 'Hoje', 'Amanhã'].map(function (t, i) {
      return '<button type="button" data-passo="' + (i - 1) + '" aria-pressed="' + (passo === i - 1) + '">' + t + '<i class="flash" aria-hidden="true"></i></button>';
    }).join('') + '</div><p class="periodo d-data">' + DIA[P.diaDaSemana(data)] + ', ' + data.slice(8) + '/' + data.slice(5, 7) + '</p>' +
      (fase ? '<p class="fase-linha">' + window.MF.inicio(esc(fase.texto)) + '</p>' : '') +
      doDia(d, data, anima) + suplementos(d, data) + cumprimento(d) + listaDeCompras(d);
  }

  box.addEventListener('click', function (ev) {
    var b = ev.target.closest('button'); if (!b) return;
    var foco;
    if (b.dataset.passo !== undefined) {
      passo = +b.dataset.passo; abertos = {}; desenha(true);
      foco = box.querySelector('[data-passo="' + passo + '"]');
    } else if (b.dataset.troca !== undefined) {
      var a = abertos[b.dataset.troca] = !abertos[b.dataset.troca];
      b.classList.toggle('aberta', a); b.setAttribute('aria-expanded', a); return;
    } else if (b.dataset.marca !== undefined) {
      if (passo > 0) return;
      var id = b.dataset.id, chave = P.somaDias(G.HOJE, passo) + ':' + id;
      S.refeicao = S.refeicao || {};
      if (b.dataset.marca === '') delete S.refeicao[chave]; else S.refeicao[chave] = +b.dataset.marca;
      G.grava(); desenha();
      foco = box.querySelector('[data-marca][data-id="' + id + '"]');
    } else if (b.classList.contains('d-compras')) {
      compras = !compras; desenha(); foco = box.querySelector('.d-compras');
    }
    if (foco) foco.focus({ preventScroll: true });
  });

  var antes = window.__aoAbrirAba;
  window.__aoAbrirAba = function (id) { if (antes) antes(id); if (id === 'aba-dieta') desenha(true); };
  window.__redesenhaDieta = desenha;
})();
