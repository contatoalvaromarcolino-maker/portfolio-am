/* AMGYM, aba Progresso: presença em calendário e evolução de carga por grupo muscular.
   Refeita a cada abertura, a partir do registro real e, se ligado, dos dados de exemplo. */
(function () {
  var T = window.__TREINO, GG = window.__G, HOJE = GG.HOJE;
  var MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  var SEM = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  var NOMEEX = {}; (window.__EXCAT || []).forEach(function (c) { NOMEEX[c[0]] = c[1]; });
  function nomeCru(id) { return NOMEEX[id] || window.Cat.nome(id); }
  function nomeEx(id) { return window.Cat.esc(nomeCru(id)); }
  /* o que estava previsto em cada data: o plano publicado daquele dia; sem publicação, o que a pessoa montou */
  function previstoEm(d) { var g = GG.S.gym; return g ? window.Personal.previsto(g.historico, iso(d)) : !!T.planoDe(d.getDay()); }
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function dia(k) { return new Date(k + 'T12:00:00'); }
  function n(v) { return (Math.round(v * 10) / 10).toString().replace('.', ','); }
  function dataTxt(k) { var d = dia(k); return SEM[d.getDay()] + ', ' + d.getDate() + ' ' + MES[d.getMonth()]; }

  /* sessões de cada exercício (registro real e, se ligado, o exemplo) */
  function sessoes(id) { return GG.hist(id); }
  function topo(s) { return s.s.reduce(function (a, z) { return z && (z[0] > a[0] || (z[0] === a[0] && z[1] > a[1])) ? z : a; }, [0, 0]); }
  function ids() {
    var vistos = {};
    (window.__EXCAT || []).forEach(function (c) { vistos[c[0]] = 1; });
    Object.keys(GG.S.reg).forEach(function (id) { vistos[id] = 1; });
    return Object.keys(vistos).filter(function (id) { return sessoes(id).length; });
  }

  var recs, previstos, feitos, parciais, soma;
  function calcula() {
    var ini = dia(GG.inicio()), hojeD = dia(HOJE);
    ini.setDate(ini.getDate() - ((ini.getDay() + 6) % 7));
    var limite = new Date(hojeD); limite.setDate(hojeD.getDate() - ((hojeD.getDay() + 6) % 7) - 7 * 12);
    if (ini < limite) ini = limite;   /* no máximo as 13 últimas semanas */
    previstos = 0; feitos = 0; parciais = 0; soma = 0;
    for (var d = new Date(ini); d <= hojeD; d.setDate(d.getDate() + 1)) {
      var k = iso(d), par = GG.parcial(k);
      if (GG.feito(k)) feitos++;
      else if (par) { parciais++; soma += par.parte; }
      if (GG.feito(k) || par || (k < HOJE && previstoEm(d))) previstos++;   /* o treino de hoje conta dos dois lados */
    }
    /* recordes: maior carga, depois das duas primeiras vezes */
    recs = 0;
    ids().forEach(function (id) {
      var melhor = null;
      sessoes(id).forEach(function (s, j) {
        var t = topo(s);
        if (melhor && j >= 2 && t[0] > melhor[0]) recs++;
        if (!melhor || t[0] > melhor[0] || (t[0] === melhor[0] && t[1] > melhor[1])) melhor = t;
      });
    });
  }

  /* ---------- Presença: o mês em calendário, um dia por casa ---------- */
  var MESL = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var ESTADO = { 'c-feito': 'feito', 'c-parc': 'parcial', 'c-falta': 'não fiz', 'c-sem': 'sem registro', 'c-hoje': 'hoje, por fazer' };
  var mesVisto = HOJE.slice(0, 7);
  function estadoDe(k, dd) {
    if (k > HOJE) return 'c-fut';
    if (GG.feito(k)) return 'c-feito';
    if (GG.parcial(k)) return 'c-parc';
    if (k === HOJE) return T.planoDe(dd.getDay()) ? 'c-hoje' : 'c-livre';
    /* antes do primeiro registro o app nem era usado; com plano publicado, o começo é o mesmo da presença (personal.js) */
    if (!previstoEm(dd) || k < (GG.S.gym ? window.__personal.dados().inicio : GG.inicio())) return 'c-livre';
    return GG.S.gym && !GG.S.falta[k] ? 'c-sem' : 'c-falta';
  }
  function calendario() {
    var prim = dia(mesVisto + '-01'), m = prim.getMonth(), nd = new Date(prim.getFullYear(), m + 1, 0).getDate();
    var h = '<div class="cal-sem" aria-hidden="true">' + ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map(function (l) { return '<span>' + l + '</span>'; }).join('') + '</div><div class="cal-mes">';
    for (var v = (prim.getDay() + 6) % 7; v > 0; v--) h += '<span class="cal-vz" aria-hidden="true"></span>';
    for (var i = 1; i <= nd; i++) {
      var k = mesVisto + '-' + String(i).padStart(2, '0'), dd = dia(k), p = T.planoDe(dd.getDay()), cls = estadoDe(k, dd), abre = p ? !!ESTADO[cls] : GG.comecou(k);   /* treinou e o dia virou descanso: ainda abre */
      var t = T.registro(k, p) || p;   /* nome e cor do treino feito naquele dia, como na Semana */
      h += '<button type="button" class="cel ' + cls + (k === HOJE ? ' e-hoje' : '') + (t ? ' ' + window.Cat.esc(t.c) : '') + ' anima" data-css="--i:' + Math.floor((i - 1) / 7) + '" data-k="' + k + '"' + (abre ? '' : ' disabled') +
        ' aria-label="' + i + ' de ' + MESL[m] + (t && cls !== 'c-livre' && cls !== 'c-fut' ? ', ' + window.Cat.esc(t.n) : '') + (ESTADO[cls] ? ', ' + ESTADO[cls] : '') + '">' +
        '<span class="cel-n">' + i + '</span><i class="cel-m" aria-hidden="true"></i></button>';
    }
    return h + '</div>';
  }
  function legendas() {
    var vistos = {}, cores = '';
    [1, 2, 3, 4, 5, 6, 0].forEach(function (w) {
      var p = T.planoDe(w); if (!p || vistos[p.c + p.n]) return;
      vistos[p.c + p.n] = 1;
      cores += '<span class="' + window.Cat.esc(p.c) + '"><i class="lg-cor" aria-hidden="true"></i>' + window.Cat.esc(p.n) + '</span>';
    });
    return '<div class="g-leg cal-leg"><span><i class="lg-cel" aria-hidden="true"></i>Feito</span><span><i class="lg-parc" aria-hidden="true"></i>Parcial</span>' +
      '<span><i class="lg-falta" aria-hidden="true"></i>' + (GG.S.gym ? 'Não fiz</span><span><i class="lg-sem" aria-hidden="true"></i>Sem registro' : 'Faltou') + '</span>' +
      '<span><i class="lg-hoje" aria-hidden="true"></i>Hoje</span></div>' +
      (cores ? '<div class="g-leg cal-cores">' + cores + '</div>' : '');
  }
  function presencaBloco() {
    var primeiro = GG.inicio().slice(0, 7), atual = HOJE.slice(0, 7), d = dia(mesVisto + '-01');
    var seta = function (passo, rotulo, trava, caminho) {
      return '<button type="button" class="seta-sem" data-mes="' + passo + '" aria-label="' + rotulo + '"' + (trava ? ' disabled' : '') + '><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + caminho + '"/></svg></button>';
    };
    return '<div class="semana-nav cal-nav">' + seta(-1, 'Mês anterior', mesVisto <= primeiro, 'M15 6l-6 6 6 6') +
      '<p class="periodo"><em>' + MESL[d.getMonth()] + '</em> de ' + d.getFullYear() + '</p>' + seta(1, 'Próximo mês', mesVisto >= atual, 'M9 6l6 6-6 6') + '</div>' +
      calendario() + legendas();
  }

  /* ---------- Evolução de carga: um grupo muscular por vez, um gráfico por exercício ---------- */
  var NOMEMU = Object.assign({}, window.__NOMEMUSC, { outros: 'Outros' }), grupo = null, EVO = {};
  /* músculo do catálogo, como Cat.musculoTxt o escreve -> grupo da tela; o mesmo mapa do SLUG em especialistas/ferramentas/verificar.py */
  var DOCAT = { 'Peitoral': 'chest', 'Dorsais': 'upper-back', 'Costas superiores': 'upper-back', 'Deltoide anterior': 'deltoids', 'Deltoide lateral': 'deltoids',
    'Deltoide posterior': 'deltoids', 'Bíceps': 'biceps', 'Tríceps': 'triceps', 'Trapézio': 'trapezius', 'Abdominais': 'abs', 'Antebraço': 'forearm',
    'Quadríceps': 'quadriceps', 'Posterior de coxa': 'hamstring', 'Glúteos': 'gluteal', 'Abdutores': 'gluteal', 'Adutores': 'adductors', 'Panturrilha': 'calves',
    'Coluna': 'lower-back', 'Cardiovascular': 'cardio' };
  function musculoDe(id) {
    var cat = window.__EXCAT || [], mu = null;
    for (var i = 0; i < cat.length; i++) if (cat[i][0] === id) return cat[i][2][0];
    [GG.S.plano, GG.S.gym && GG.S.gym.planos].forEach(function (ps) { Object.keys(ps || {}).forEach(function (w) { ((ps[w] && ps[w].ex) || []).forEach(function (x) { if (x.id === id) mu = mu || x.mu; }); }); });
    mu = mu || DOCAT[window.Cat.musculoTxt(id)];
    return NOMEMU[mu] ? mu : 'outros';
  }
  function corDe(id) {
    var c = '';
    [1, 2, 3, 4, 5, 6, 0].forEach(function (w) { var p = T.planoDe(w); if (!c && p && p.ex.some(function (x) { return x.id === id; })) c = p.c; });
    return c;
  }
  function grupos() {
    var por = {};
    ids().forEach(function (id) { var mu = musculoDe(id); if (mu !== 'cardio') (por[mu] = por[mu] || []).push(id); });
    return por;
  }
  /* um ponto por treino: a carga média das séries; no peso do corpo, a média de repetições */
  function pontos(id) {
    var ss = sessoes(id), corpo = ss.every(function (s) { return s.s.every(function (z) { return !z || !z[0]; }); });
    return { corpo: corpo, pts: ss.map(function (s) {
      if (!corpo) return { d: s.d, v: window.Personal.mediaCarga(s.s) || 0 };
      var c = s.s.filter(Boolean);
      return { d: s.d, v: Math.round(c.reduce(function (a, z) { return a + z[1]; }, 0) / Math.max(1, c.length) * 10) / 10 };
    }) };
  }
  function dm(k) { var d = dia(k); return d.getDate() + ' ' + MES[d.getMonth()]; }
  /* o = { rotulo, casas }: o Corpo usa o mesmo desenho, com uma casa decimal fixa */
  function grafico(uid, pts, un, o) {
    o = o || {};
    var fmt = o.casas ? function (v) { return (Math.round(v * 10) / 10).toFixed(1).replace('.', ','); } : n;
    var W = 330, H = 158, L = 36, R = 16, TP = 24, B = H - 24, vs = pts.map(function (p) { return p.v; });
    var mn = Math.min.apply(0, vs), mx = Math.max.apply(0, vs), folga = (mx - mn) * 0.18 || Math.max(1, mx * 0.05); mn -= folga; mx += folga;
    var x = function (j) { return pts.length < 2 ? (L + W - R) / 2 : L + j * (W - L - R) / (pts.length - 1); }, y = function (v) { return TP + (1 - (v - mn) / (mx - mn)) * (B - TP); };
    var xs = pts.map(function (p, j) { return Math.round(x(j) * 10) / 10; }), ys = pts.map(function (p) { return Math.round(y(p.v) * 10) / 10; }), ult = pts.length - 1;
    EVO[uid] = { pts: pts, xs: xs, ys: ys, un: un, W: W, fmt: fmt };
    var g = '<svg class="graf evo-g" data-evo="' + uid + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + (o.rotulo || 'Carga média por treino') + ', de ' + fmt(pts[0].v) + ' a ' + fmt(pts[ult].v) + ' ' + un + '">' +
      '<defs><linearGradient id="evo-d-' + uid + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".42"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>';
    var lo = Math.min.apply(0, vs), hi = Math.max.apply(0, vs), marcas = lo === hi ? [lo] : [lo, o.casas ? (lo + hi) / 2 : Math.round((lo + hi)) / 2, hi];
    marcas.forEach(function (v) {
      var yy = Math.round(y(v) * 10) / 10;
      g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + yy + '" y2="' + yy + '" class="g-grade evo-t"/><text x="' + (L - 6) + '" y="' + (yy + 3.5) + '" class="g-eixo" text-anchor="end">' + fmt(v) + '</text>';
    });
    var salto = Math.ceil(pts.length / 7);
    pts.forEach(function (p, j) { if (j % salto === 0 || j === ult) g += '<line x1="' + xs[j] + '" x2="' + xs[j] + '" y1="' + TP + '" y2="' + B + '" class="g-grade evo-t"/>'; });
    g += '<line x1="' + L + '" x2="' + L + '" y1="' + TP + '" y2="' + B + '" class="evo-eixo"/><line x1="' + L + '" x2="' + (W - R) + '" y1="' + B + '" y2="' + B + '" class="evo-eixo"/>';
    if (pts.length > 1) {
      var linha = pts.map(function (p, j) { return xs[j] + ',' + ys[j]; }).join(' ');
      g += '<polygon class="evo-area" fill="url(#evo-d-' + uid + ')" points="' + xs[0] + ',' + B + ' ' + linha + ' ' + xs[ult] + ',' + B + '"/><polyline class="g-linha evo-l" points="' + linha + '"/>';
    }
    pts.forEach(function (p, j) { g += '<circle cx="' + xs[j] + '" cy="' + ys[j] + '" r="' + (j === ult ? 4.5 : 2.8) + '" class="g-pt' + (j === ult ? ' hoje' : '') + '"/>'; });
    (pts.length > 1 ? [0, ult] : [0]).forEach(function (j) {
      g += '<text x="' + xs[j] + '" y="' + (!j && pts.length > 1 && ys[1] < ys[0] && ys[0] + 16 < B ? ys[0] + 16 : ys[j] - 9) + '" class="evo-v" text-anchor="' + (pts.length < 2 ? 'middle' : j ? 'end' : 'start') + '">' + fmt(pts[j].v) + ' ' + un + '</text>' +
        '<text x="' + xs[j] + '" y="' + (H - 6) + '" class="g-eixo" text-anchor="' + (pts.length < 2 ? 'middle' : j ? 'end' : 'start') + '">' + dm(pts[j].d) + '</text>';
    });
    return g + '<g class="evo-b" hidden><line class="evo-guia" y1="' + TP + '" y2="' + B + '"/><circle r="5.5" class="evo-foco"/><rect class="evo-cx" width="92" height="38" rx="9"/>' +
      '<text class="evo-bv" text-anchor="middle"></text><text class="evo-bd" text-anchor="middle"></text></g>' +
      '<rect x="0" y="0" width="' + W + '" height="' + H + '" class="g-alvo"/></svg>';
  }
  function evolucao() {
    var por = grupos(), nomes = Object.keys(NOMEMU).filter(function (mu) { return por[mu]; });
    if (!nomes.length) return '';
    if (!por[grupo]) grupo = nomes[0];
    var h = '<div class="pilula evo-grupos" role="group" aria-label="Grupo muscular">' + nomes.map(function (mu) {
      return '<button type="button" data-grupo="' + mu + '" aria-pressed="' + (mu === grupo) + '">' + NOMEMU[mu] + '<i class="flash" aria-hidden="true"></i></button>';
    }).join('') + '</div>';
    return h + por[grupo].map(function (id, i) {
      var o = pontos(id), pts = o.pts.slice(-16), un = o.corpo ? 'rep' : 'kg', a = pts[0].v, b = pts[pts.length - 1].v, dif = Math.round((b - a) * 10) / 10;
      return '<div class="grp bloco evo ' + window.Cat.esc(corDe(id)) + ' anima" data-css="--i:' + i + '"><div class="evo-cab"><h3 class="evo-n">' + nomeEx(id) + '</h3>' +
        '<button type="button" class="evo-ver" data-ver="' + window.Cat.esc(id) + '" aria-label="Ver o exercício ' + nomeEx(id) + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>Ver</button></div>' +
        '<span class="evo-r">' + (pts.length < 2 ? '1 treino' : (dif ? '<i class="dot f-triangulo ' + (dif > 0 ? 'c-verde' : 'c-vermelho vira') + '" aria-hidden="true"></i>' : '') +
          (dif > 0 ? '+' : '') + n(dif) + ' ' + un + ' em ' + pts.length + ' treinos') + '</span>' + grafico('e' + i, pts, un) + '</div>';
    }).join('');
  }
  /* balão do treino mais perto do toque, com a guia tracejada */
  function mostraPonto(sv, clientX) {
    var e = EVO[sv.dataset.evo], cx = sv.getBoundingClientRect(); if (!e || !cx.width) return;
    var px = (clientX - cx.left) / cx.width * e.W, j = 0;
    e.xs.forEach(function (x, i) { if (Math.abs(x - px) < Math.abs(e.xs[j] - px)) j = i; });
    var b = sv.querySelector('.evo-b'), X = e.xs[j], Y = e.ys[j], bx = Math.max(4, Math.min(e.W - 96, X - 46)), by = Y - 52 < 2 ? Y + 14 : Y - 52;
    b.removeAttribute('hidden');
    var guia = b.querySelector('.evo-guia'); guia.setAttribute('x1', X); guia.setAttribute('x2', X);
    var foco = b.querySelector('.evo-foco'); foco.setAttribute('cx', X); foco.setAttribute('cy', Y);
    var caixa = b.querySelector('.evo-cx'); caixa.setAttribute('x', bx); caixa.setAttribute('y', by);
    var tv = b.querySelector('.evo-bv'), td = b.querySelector('.evo-bd');
    tv.setAttribute('x', bx + 46); tv.setAttribute('y', by + 16); tv.textContent = e.fmt(e.pts[j].v) + ' ' + e.un;
    td.setAttribute('x', bx + 46); td.setAttribute('y', by + 30); td.textContent = dataTxt(e.pts[j].d);
  }

  var P = document.getElementById('aba-progresso');
  /* com plano publicado, a presença é o mesmo número do "90 dias" do cumprimento (personal.js) */
  function presenca() {
    var g = !!GG.S.gym, pct = g ? window.Personal.cumprimento(window.__personal.dados(), 90).pct : Math.round((feitos + soma) / Math.max(1, previstos) * 100);
    return '<span class="v">' + (pct === null ? '—' : pct + '%') + '</span><span class="r">' + (g ? 'presença em 90 dias' : 'presença') + '</span>';
  }
  function monta() {
    calcula();
    if (!feitos && !parciais) {
      P.innerHTML = '<div class="vazio-prog"><i class="dot f-anel" aria-hidden="true"></i><p>Seu progresso aparece aqui depois do primeiro treino registrado.</p></div>';
      return;
    }
    var evo = evolucao();
    P.innerHTML =
      '<div class="kpis tres prog-kpis"><div class="kpi fixo" data-parte="' + feitos / Math.max(1, previstos) + '"><span class="v">' + feitos + '</span><span class="r">treinos</span></div>' +
      '<div class="kpi fixo">' + presenca() + '</div>' +
      '<div class="kpi fixo"><span class="v">' + recs + '</span><span class="r"><i class="dot f-losango" aria-hidden="true"></i>recordes</span></div></div>' +
      '<div class="gt">Presença</div><div class="grp bloco" id="prog-cal">' + presencaBloco() + '</div>' +
      (evo ? '<div class="gt">Evolução de carga</div><div id="prog-evo">' + evo + '</div>' : '');
  }
  /* o mesmo gráfico serve ao Corpo: o toque vale na página inteira, e tocar fora fecha o balão */
  window.__graf = grafico;
  document.addEventListener('click', function (ev) {
    var sv = ev.target.closest && ev.target.closest('.evo-g');
    document.querySelectorAll('.evo-b').forEach(function (x) { if (!sv || !sv.contains(x)) x.setAttribute('hidden', ''); });
    if (sv) mostraPonto(sv, ev.clientX);
  });
  document.addEventListener('pointermove', function (ev) {
    var sv = ev.pointerType === 'mouse' && ev.target.closest && ev.target.closest('.evo-g'); if (sv) mostraPonto(sv, ev.clientX);
  });
  P.addEventListener('click', function (ev) {
    var b = ev.target.closest('button');
    if (!b) return;
    if (b.dataset.ver) {
      window.Cat.folha(b.dataset.ver, nomeCru(b.dataset.ver));
      return;
    }
    if (b.dataset.mes) {
      var d = dia(mesVisto + '-01'); d.setMonth(d.getMonth() + +b.dataset.mes); mesVisto = iso(d).slice(0, 7);
      document.getElementById('prog-cal').innerHTML = presencaBloco();
      var s = P.querySelector('[data-mes="' + b.dataset.mes + '"]'); if (s && !s.disabled) s.focus({ preventScroll: true });
    } else if (b.dataset.k) {
      if (T.planoDe(dia(b.dataset.k).getDay())) window.__abreResumo(b.dataset.k, 'progresso'); else window.__abreDia(b.dataset.k);   /* o resumo exige treino no plano */
    }
    else if (b.dataset.grupo) {
      grupo = b.dataset.grupo; document.getElementById('prog-evo').innerHTML = evolucao();
      var g = P.querySelector('[data-grupo="' + grupo + '"]'); if (g) { g.focus({ preventScroll: true }); g.scrollIntoView({ inline: 'center', block: 'nearest' }); }   /* a fileira nova nasce no começo */
    }
  });

  /* barra de baixo do AMGYM: cada aba é uma tela; tocar numa aba fecha o dia ou o exercício abertos */
  var TITULO = { 'aba-semana': 'Treino', 'aba-dieta': 'Dieta', 'aba-progresso': 'Progresso', 'aba-exercicios': 'Exercícios', 'aba-corpo': 'Corpo', 'aba-ajustes': 'Ajustes' };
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
    if (id === 'aba-semana') window.__desenhaSemana(0);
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
