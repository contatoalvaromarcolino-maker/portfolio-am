/* AMGYM, aba Progresso: presença, volume por semana, evolução de carga e recordes.
   Refeita a cada abertura, a partir do registro real e, se ligado, dos dados de exemplo. */
(function () {
  var T = window.__TREINO, GG = window.__G, PLANO = T.PLANO, HOJE = GG.HOJE;
  var MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  var SEM = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  var NOMEEX = {}; (window.__EXCAT || []).forEach(function (c) { NOMEEX[c[0]] = c[1]; });
  Object.keys(PLANO).forEach(function (k) { PLANO[k].ex.forEach(function (x) { NOMEEX[x.id] = NOMEEX[x.id] || x.n; }); });
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function dia(k) { return new Date(k + 'T12:00:00'); }
  function n(v) { return (Math.round(v * 10) / 10).toString().replace('.', ','); }
  function dataTxt(k) { var d = dia(k); return SEM[d.getDay()] + ', ' + d.getDate() + ' ' + MES[d.getMonth()]; }

  /* sessões de cada exercício (registro real e, se ligado, o exemplo) */
  function sessoes(id) { return GG.hist(id); }
  function topo(s) { return s.s.reduce(function (a, z) { return z[0] > a[0] || (z[0] === a[0] && z[1] > a[1]) ? z : a; }, [0, 0]); }
  function ids() {
    var vistos = {};
    (window.__EXCAT || []).forEach(function (c) { vistos[c[0]] = 1; });
    Object.keys(GG.S.reg).forEach(function (id) { vistos[id] = 1; });
    return Object.keys(vistos).filter(function (id) { return sessoes(id).length; });
  }

  var ini, hojeD, semanas, vol, treinos, recs, previstos, feitos;
  function calcula() {
    ini = dia(GG.inicio()); hojeD = dia(HOJE); semanas = [];
    ini.setDate(ini.getDate() - ((ini.getDay() + 6) % 7));
    var segAtual = new Date(hojeD); segAtual.setDate(hojeD.getDate() - ((hojeD.getDay() + 6) % 7));
    for (var w = new Date(ini); w <= segAtual; w.setDate(w.getDate() + 7)) semanas.push(new Date(w));
    if (semanas.length > 13) { semanas = semanas.slice(-13); ini = new Date(semanas[0]); }
    vol = semanas.map(function () { return 0; }); treinos = semanas.map(function () { return 0; });
    var lista = ids();
    lista.forEach(function (id) {
      sessoes(id).forEach(function (s) {
        var j = Math.floor((dia(s.d) - ini) / 6048e5); if (j < 0 || j >= vol.length) return;
        vol[j] += s.s.reduce(function (a, z) { return a + (z[0] || 0) * z[1]; }, 0) / 1000;
      });
    });
    previstos = 0; feitos = 0;
    for (var d = new Date(ini); d <= hojeD; d.setDate(d.getDate() + 1)) {
      var k = iso(d), j = Math.floor((d - ini) / 6048e5);
      if (GG.feito(k)) { feitos++; treinos[j]++; }
      if (T.planoDe(d.getDay()) && k < HOJE) previstos++;
    }
    /* recordes: maior carga, depois das duas primeiras vezes */
    recs = [];
    lista.forEach(function (id) {
      var melhor = null;
      sessoes(id).forEach(function (s, j) {
        var t = topo(s);
        if (melhor && j >= 2 && t[0] > melhor[0]) recs.push({ id: id, d: s.d, v: t });
        if (!melhor || t[0] > melhor[0] || (t[0] === melhor[0] && t[1] > melhor[1])) melhor = t;
      });
    });
    recs.sort(function (a, b) { return a.d < b.d ? 1 : -1; });
  }

  function calendario() {
    var C = 20, G = 4, L = 30, TOP = 16, W = L + semanas.length * (C + G), H = TOP + 5 * (C + G);
    var g = '<svg class="cal" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Treinos feitos e faltas por semana">', mesAnt = -1;
    ['Seg', 'Ter', 'Qua', 'Qui', 'Sex'].forEach(function (r, i) { g += '<text x="0" y="' + (TOP + i * (C + G) + 14) + '" class="g-eixo">' + r + '</text>'; });
    semanas.forEach(function (s, j) {
      var x = L + j * (C + G);
      if (s.getMonth() !== mesAnt) { mesAnt = s.getMonth(); g += '<text x="' + x + '" y="10" class="g-eixo">' + MES[mesAnt] + '</text>'; }
      for (var i = 0; i < 5; i++) {
        var dd = new Date(s); dd.setDate(s.getDate() + i);
        var k = iso(dd), p = T.planoDe(dd.getDay()), y = TOP + i * (C + G), cls;
        if (k > HOJE) cls = 'c-fut'; else if (GG.feito(k)) cls = 'c-feito'; else if (k === HOJE) cls = 'c-hoje'; else if (!p) cls = 'c-fut'; else cls = 'c-falta';
        g += '<g class="cel ' + (p ? p.c : '') + '" data-k="' + k + '">' +
          (cls === 'c-falta' ? '<circle cx="' + (x + C / 2) + '" cy="' + (y + C / 2) + '" r="5" class="' + cls + '"/>'
            : '<rect x="' + x + '" y="' + y + '" width="' + C + '" height="' + C + '" rx="5" class="' + cls + '"/>') +
          '<rect x="' + (x - G / 2) + '" y="' + (y - G / 2) + '" width="' + (C + G) + '" height="' + (C + G) + '" class="g-alvo"/></g>';
      }
    });
    return g + '</svg>';
  }

  function barrasVolume() {
    var W = 330, L = 6, R = 6, H = 128, B = H - 18, mx = Math.max(0.1, Math.max.apply(0, vol)) * 1.15, pw = (W - L - R) / vol.length, bw = pw * 0.62;
    var g = '<svg class="graf" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Toneladas levantadas por semana">';
    var iMax = vol.indexOf(Math.max.apply(0, vol));
    vol.forEach(function (v, j) {
      var x = L + j * pw + (pw - bw) / 2, y = B - v / mx * (B - 14), atual = j === vol.length - 1;
      g += '<rect x="' + x + '" y="' + y + '" width="' + bw + '" height="' + (B - y) + '" rx="3" class="g-vol' + (atual ? ' atual' : '') + '"/>';
      if (j === iMax || atual) g += '<text x="' + (x + bw / 2) + '" y="' + (y - 4) + '" class="g-val" text-anchor="middle">' + n(v) + '</text>';
      if (j % 3 === (vol.length - 1) % 3) g += '<text x="' + (x + bw / 2) + '" y="' + (H - 4) + '" class="g-eixo" text-anchor="middle">' + (atual ? 'agora' : semanas[j].getDate() + '/' + (semanas[j].getMonth() + 1)) + '</text>';
      g += '<rect x="' + (L + j * pw) + '" y="0" width="' + pw + '" height="' + B + '" class="g-alvo" data-j="' + j + '"/>';
    });
    return g + '</svg>';
  }

  function sparkline(pts) {
    var W = 96, H = 28, mn = Math.min.apply(0, pts), mx = Math.max.apply(0, pts); if (mx === mn) { mx += 1; mn -= 1; }
    var xs = function (j) { return 2 + j * (W - 4) / (pts.length - 1); }, ys = function (v) { return 3 + (1 - (v - mn) / (mx - mn)) * (H - 6); };
    return '<svg class="spark" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true"><polyline points="' + pts.map(function (v, j) { return xs(j) + ',' + ys(v); }).join(' ') + '"/>' +
      '<circle cx="' + xs(pts.length - 1) + '" cy="' + ys(pts[pts.length - 1]) + '" r="2.5"/></svg>';
  }

  function principais() {
    var lista = [[1, 'supino_inclinado_halter'], [2, 'barra_fixa'], [3, 'agachamento_livre'], [3, 'levantamento_terra'], [4, 'desenvolvimento_halter'], [5, 'puxada_frente']];
    return lista.map(function (par) {
      var id = par[1], ss = sessoes(id); if (ss.length < 2) return '';
      var corpo = ss[0].s[0][0] === 0, val = ss.map(function (s) { var t = topo(s); return corpo ? t[1] : t[0]; });
      var a = val[0], b = val[val.length - 1], pct = Math.round((b - a) / a * 100);
      return '<li class="pr-lin ' + (T.planoDe(par[0]) || PLANO[par[0]]).c + '"><span class="pr-n">' + NOMEEX[id] + '</span>' + sparkline(val) +
        '<span class="pr-v">' + n(a) + ' → <b>' + n(b) + '</b> ' + (corpo ? 'rep' : 'kg') + '</span>' +
        '<span class="pr-p">' + (pct > 0 ? '+' : '') + pct + '%</span></li>';
    }).join('');
  }

  var P = document.getElementById('aba-progresso');
  function monta() {
    calcula();
    if (!feitos) {
      P.innerHTML = '<div class="vazio-prog"><i class="dot f-anel" aria-hidden="true"></i><p>Seu progresso aparece aqui depois do primeiro treino registrado.</p></div>';
      return;
    }
    P.innerHTML =
      '<div class="kpis tres prog-kpis"><div class="kpi fixo"><span class="v">' + feitos + '</span><span class="r">treinos</span></div>' +
      '<div class="kpi fixo"><span class="v">' + Math.min(100, Math.round(feitos / Math.max(1, previstos) * 100)) + '%</span><span class="r">presença</span></div>' +
      '<div class="kpi fixo"><span class="v">' + recs.length + '</span><span class="r"><i class="dot f-losango" aria-hidden="true"></i>recordes</span></div></div>' +
      '<div class="gt">Presença</div><div class="grp bloco">' + calendario() +
      '<div class="g-leg cal-leg"><span><i class="lg-cel" aria-hidden="true"></i>Feito</span><span><i class="lg-falta" aria-hidden="true"></i>Faltou</span><span><i class="lg-hoje" aria-hidden="true"></i>Hoje</span></div></div>' +
      '<div class="gt">Volume por semana</div><div class="grp bloco"><p class="g-leitura" id="vol-leitura"></p>' + barrasVolume() + '</div>' +
      '<div class="gt">Evolução de carga</div><ol class="grp pr-lista">' + principais() + '</ol>' +
      '<div class="gt">Recordes recentes</div><ol class="grp hist">' + recs.slice(0, 5).map(function (r) {
        return '<li class="h-lin"><span class="h-d">' + dataTxt(r.d) + '</span><span class="r-n">' + NOMEEX[r.id] + '</span><span class="h-v"><i class="dot f-losango" aria-hidden="true"></i><b>' + n(r.v[0]) + ' kg</b> × ' + r.v[1] + '</span></li>';
      }).join('') + '</ol>';
    var out = document.getElementById('vol-leitura');
    function le(j) {
      out.innerHTML = '<b>Semana de ' + semanas[j].getDate() + ' ' + MES[semanas[j].getMonth()] + '</b> ' + n(vol[j]) + ' t em ' + treinos[j] + (treinos[j] === 1 ? ' treino' : ' treinos') + (j === vol.length - 1 ? ', em andamento' : '');
      P.querySelectorAll('.g-vol').forEach(function (b, i) { b.classList.toggle('sel', i === j); });
    }
    P.querySelector('.graf').addEventListener('click', function (ev) { var a = ev.target.closest('.g-alvo'); if (a) le(+a.dataset.j); });
    le(vol.length - 1);
    P.querySelector('.cal').addEventListener('click', function (ev) {
      var c = ev.target.closest('.cel'); if (!c || c.dataset.k > HOJE) return;
      window.__abreDia(c.dataset.k);
    });
  }

  /* barra de baixo do AMGYM: cada aba é uma tela; tocar numa aba fecha o dia ou o exercício abertos */
  var TITULO = { 'aba-semana': 'Treino', 'aba-progresso': 'Progresso', 'aba-exercicios': 'Exercícios', 'aba-corpo': 'Corpo', 'aba-ajustes': 'Ajustes' };
  document.getElementById('aba-exercicios').appendChild(document.getElementById('bloco-lib'));
  function encaixaCorpos(raiz) {
    raiz.querySelectorAll('.corpo-svg').forEach(function (sv) {
      var bb = sv.querySelector('g').getBBox(), m = 12; if (bb.width) sv.setAttribute('viewBox', (bb.x - m) + ' ' + (bb.y - m) + ' ' + (bb.width + 2 * m) + ' ' + (bb.height + 2 * m));
    });
  }
  window.__vaiAba = function (id) {
    if (window.__fechaTudo) window.__fechaTudo();
    document.getElementById('vista-dia').hidden = true; document.getElementById('vista-ex').hidden = true;
    var sem = document.getElementById('vista-semana'); sem.hidden = false;
    Object.keys(TITULO).forEach(function (k) { document.getElementById(k).hidden = k !== id; });
    document.getElementById('titulo-aba').textContent = TITULO[id];
    document.querySelectorAll('.abas .aba').forEach(function (b) {
      var on = b.dataset.alvo === id; b.setAttribute('aria-selected', on); if (on) b.removeAttribute('tabindex'); else b.setAttribute('tabindex', '-1');
    });
    if (id === 'aba-progresso') monta();
    if (id === 'aba-semana') { window.__desenhaSemana(0); window.__seriesSemana(); }
    if (window.__aoAbrirAba) window.__aoAbrirAba(id);
    var vis = document.getElementById(id); vis.classList.remove('entra'); void vis.offsetWidth; vis.classList.add('entra');
    window.scrollTo(0, 0);
    requestAnimationFrame(function () { encaixaCorpos(vis); });
  };
  document.querySelectorAll('.abas .aba').forEach(function (b) {
    b.addEventListener('click', function () {
      b.classList.remove('liga'); void b.offsetWidth; b.classList.add('liga');
      window.__vaiAba(b.dataset.alvo);
    });
  });
  window.__G.resumo();
})();
