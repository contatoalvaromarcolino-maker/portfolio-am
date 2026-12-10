/* Tela do exercício: séries com carga e repetições, folha de edição com média e histórico em gráfico,
   cronômetro de descanso com aviso sonoro, boneco da execução, ver no YouTube, trocar exercício e anotações.
   Protótipo visual: histórico de mentira gerado por exercício; o que se edita fica no localStorage do aparelho. */
(function () {
  var T = window.__TREINO, CAT = window.__EXCAT || [], NOME = window.__NOMEMUSC || {};
  var CH = 'treino-am-proto';
  var S = {}; try { S = JSON.parse(localStorage.getItem(CH) || '{}'); } catch (e) { S = {}; }
  ['troca', 'reg', 'meta', 'nota', 'desc', 'aq', 'ordem'].forEach(function (k) { S[k] = S[k] || {}; });
  var SIM = window.__SIM || { hist: {}, notas: {}, hoje: {} };
  function regDe(id, k) { var r = (S.reg[id] || {})[k]; if (r) return r; return k === T.HOJE && SIM.hoje[id] ? SIM.hoje[id].map(function (z) { return z.slice(); }) : undefined; }
  function notaDe(key) { return key in S.nota ? S.nota[key] : (SIM.notas[key] || ''); }
  function grava() { localStorage.setItem(CH, JSON.stringify(S)); }
  function cat(id) { for (var i = 0; i < CAT.length; i++) if (CAT[i][0] === id) return CAT[i]; return null; }
  function n(v) { return (Math.round(v * 10) / 10).toString().replace('.', ','); }
  function kgTxt(v) { return v === 0 ? 'Corpo' : n(v) + ' kg'; }
  var MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  var SEM = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  function dataTxt(k) { var d = new Date(k + 'T12:00:00'); return SEM[d.getDay()] + ', ' + d.getDate() + ' ' + MES[d.getMonth()]; }
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

  /* troca escolhida pelo Álvaro vale para os próximos treinos */
  window.__ORDEM = function (dow, p) {
    var o = S.ordem[dow]; if (!o || o.length !== p.ex.length) return p.ex.map(function (_, i) { return i; });
    return o.slice();
  };
  window.__TROCA = function (x) {
    var t = S.troca[x.id]; if (!t) return x;
    var c = cat(t); return { id: t, n: c ? c[1] : t, p: x.p, trocado: true };
  };

  /* histórico de mentira: 10 semanas no mesmo dia da semana, carga subindo devagar e dias bons e ruins */
  var BASE = { supino_inclinado_halter: 20, crucifixo_polia: 12.5, supino_maquina: 40, supino_reto_barra: 50, triceps_overhead: 20, triceps_testa: 25,
    triceps_polia: 25, barra_fixa: 0, remada_curvada: 40, pullover_polia: 25, rosca_direta: 25, rosca_alternada: 12, rosca_martelo: 12,
    agachamento_livre: 60, leg_press: 160, extensora: 45, flexora_sentado: 40, levantamento_terra: 80, panturrilha_pe: 60,
    desenvolvimento_halter: 18, elevacao_lateral_polia: 7.5, crucifixo_inverso: 8, crossover: 15, triceps_frances: 20, elevacao_pernas: 0,
    puxada_frente: 50, remada_sentada: 50, remada_unilateral: 22, biceps_maquina: 30, flexora_deitado: 35 };
  /* barra olímpica de 20 kg; rosca com barra W de 10 kg */
  var BARRA = { supino_reto_barra: 20, remada_curvada: 20, agachamento_livre: 20, levantamento_terra: 20, rosca_direta: 10 };
  var ANILHAS = [25, 20, 15, 10, 5, 2.5, 1.25];
  function anilhas(id, kg) {
    var b = BARRA[id]; if (!b) return '';
    var lado = (kg - b) / 2; if (lado < 0) return 'Abaixo do peso da barra (' + b + ' kg).';
    if (lado === 0) return 'Só a barra de ' + b + ' kg.';
    var out = [], r = lado;
    ANILHAS.forEach(function (a) { var q = Math.floor(r / a + 1e-9); if (q) { out.push(q + ' × ' + String(a).replace('.', ',')); r = Math.round((r - q * a) * 100) / 100; } });
    return 'Barra de ' + b + ' kg + de cada lado: ' + out.join(' + ') + (r > 0 ? ' (sobra ' + n(r) + ' kg)' : '');
  }
  function sorte(id) {
    var h = 2166136261; for (var i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 16777619); }
    return function () { h += 0x6D2B79F5; var t = h; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function faixa(p) { var m = /(\d+)\s*×\s*(\d+)-(\d+)/.exec(p); return m ? { n: +m[1], lo: +m[2], hi: +m[3] } : null; }
  function passo(kg) { return kg >= 10 ? 2.5 : 1; }
  function historico(id, p, k) {
    if (SIM.hist[id]) {
      var out2 = SIM.hist[id].filter(function (x) { return x.d < k; }).map(function (x) { return { d: x.d, s: x.s }; });
      var h2 = regDe(id, k); if (h2) out2.push({ d: k, s: h2, hoje: true });
      return out2;
    }
    var f = faixa(p), r = sorte(id), base = BASE[id] != null ? BASE[id] : 20, d = new Date(k + 'T12:00:00'), out = [];
    for (var w = 10; w >= 1; w--) {
      var dd = new Date(d); dd.setDate(d.getDate() - 7 * w);
      var kg = base === 0 ? 0 : Math.round(base * (0.86 + 0.14 * (10 - w) / 9) / passo(base)) * passo(base);
      var ruim = r() < 0.22, s = [];
      if (ruim && kg) kg -= passo(base);
      for (var i = 0; i < f.n; i++) {
        var reps = f.hi - Math.floor(r() * 3) - i - (ruim ? 2 : 0);
        s.push([kg, Math.max(f.lo - 2, reps), Math.min(10, (ruim ? 8 : 6) + Math.floor(r() * 3) + i)]);
      }
      out.push({ d: iso(dd), s: s });
    }
    var hoje = regDe(id, k);
    if (hoje) out.push({ d: k, s: hoje, hoje: true });
    return out;
  }

  var V = document.getElementById('vista-ex'), F = document.getElementById('folha'), FF = document.getElementById('folha-fundo');
  var at = null; /* exercício aberto: { k, i, p, x, tr, f, hist } */

  function abreEx(i, rolarTopo) {
    var k = window.__diaAtual, d = new Date(k + 'T12:00:00'), p = T.PLANO[d.getDay()], x = p.ex[i], tr = window.__TROCA(x);
    var f = faixa(x.p), c = cat(tr.id);
    at = { k: k, i: i, p: p, x: x, tr: tr, f: f, hist: f ? historico(tr.id, x.p, k) : [] };
    var musc = c ? c[2].map(function (m) { return NOME[m]; }).join(', ') : 'Cardio';
    var h = '<button type="button" class="voltar" id="voltar-ex"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>' + p.n + '</button>' +
      '<h2 class="titulo-aba titulo-ex">' + tr.n + '</h2>' +
      '<div class="' + p.c + ' ex-cab"><span class="etq"><i class="dot" aria-hidden="true"></i>' + musc + '</span><span class="ex-faixa">' + x.p + '</span>' +
      (tr.trocado ? '<span class="ex-faixa">trocado por você</span>' : '') + '</div>';

    if (f) {
      h += aquecimento();
      h += '<div class="gt">Séries</div><div class="grp series-ex" id="series-ex">' + linhasSeries() + '</div>' + dica() +
        '<div class="duas"><button type="button" class="bt-sec" id="mais-serie"' + (nSeries() >= 4 ? ' hidden' : '') + '>Adicionar série</button>' +
        '<button type="button" class="bt-sec" id="ver-hist">Ver histórico</button></div>';
    } else {
      h += '<div class="kpis tres solo"><div class="kpi fixo"><span class="v">' + x.p.replace(' min', '') + '</span><span class="r">minutos</span></div></div>';
    }

    var dsc = S.desc[tr.id] || (f && f.hi <= 8 ? 120 : 90);
    h += '<div class="gt">Descanso</div><div class="grp cron" id="cron" data-seg="' + dsc + '">' +
      '<button type="button" class="cr-aj" data-d="-15" aria-label="Menos 15 segundos">−15s</button>' +
      '<button type="button" class="cr-ini" id="cr-ini"><svg class="cr-anel" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="54" class="cr-trilho"/><circle cx="60" cy="60" r="54" class="cr-prog" id="cr-prog"/></svg>' +
      '<span class="cr-t" id="cr-t">' + mmss(dsc) + '</span><span class="cr-r" id="cr-r">Iniciar</span></button>' +
      '<button type="button" class="cr-aj" data-d="15" aria-label="Mais 15 segundos">+15s</button>' +
      '<button type="button" class="auto" id="cr-auto" aria-pressed="' + (S.auto !== false) + '"><i class="dot ' + (S.auto !== false ? 'f-circulo' : 'f-anel') + '" aria-hidden="true"></i>Começar sozinho ao salvar uma série</button></div>';

    h += '<div class="gt">Execução</div><div class="demo"><img src="demos/' + tr.id + '.webp" alt="Demonstração: ' + tr.n + '"></div>' +
      '<div class="duas"><a class="bt-sec" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=' + encodeURIComponent(tr.n + ' execução correta') + '">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>Ver execução</a>' +
      '<button type="button" class="bt-sec" id="trocar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/></svg>Trocar exercício</button></div>';

    var nk = tr.id + '|' + k;
    h += '<div class="gt">Anotações</div><div class="grp nota">' +
      '<div class="chips">' + ['Dormi mal', 'Comi mal', 'Pouca energia', 'Dor ou desconforto', 'Me senti forte'].map(function (t) {
        return '<button type="button" class="chip" data-t="' + t + '">' + t + '</button>'; }).join('') + '</div>' +
      '<textarea id="nota" rows="3" placeholder="Por exemplo: peguei menos peso porque dormi cinco horas">' + notaDe(nk) + '</textarea>' +
      '<p class="salvo" id="nota-salva" aria-live="polite"></p></div>';

    V.innerHTML = h;
    document.getElementById('vista-dia').hidden = true;
    V.hidden = false; V.classList.remove('entra'); void V.offsetWidth; V.classList.add('entra');
    if (rolarTopo !== false) window.scrollTo(0, 0);
    ligaEx();
  }

  /* aquecimento: no primeiro exercício do dia e nos de barra, 50% x 8 e 70% x 4 da meta da 1ª série */
  function aquecimento() {
    var ordem = window.__ORDEM(new Date(at.k + 'T12:00:00').getDay(), at.p);
    if (BASE[at.tr.id] === 0 || (ordem[0] !== at.i && !BARRA[at.tr.id])) return '';
    var m = meta(0)[0], pas = passo(m), feitas = S.aq[at.tr.id + '|' + at.k] || [];
    var linhas = cab('Aq.') + [[0.5, 8], [0.7, 4]].map(function (q, j) {
      var kg = Math.max(pas, Math.round(m * q[0] / pas) * pas);
      return linha(' aq', 'data-aq="' + j + '" aria-pressed="' + !!feitas[j] + '"', j + 1, kg, q[1], Math.round(q[0] * 100) + '%', feitas[j]);
    }).join('');
    return '<div class="gt">Aquecimento</div><div class="grp series-ex" id="aquec">' + linhas + '</div>';
  }
  function nSeries() { var hoje = regDe(at.tr.id, at.k) || []; return Math.max(at.f.n, hoje.length, (S.meta[at.tr.id] || []).length); }
  function ultima() { for (var j = at.hist.length - 1; j >= 0; j--) if (!at.hist[j].hoje) return at.hist[j]; return null; }
  function meta(i) {
    var m = (S.meta[at.tr.id] || [])[i]; if (m) return m;
    var u = ultima(), s = u ? (u.s[i] || u.s[u.s.length - 1]) : [20, at.f.hi];
    return [s[0], at.f.hi];
  }
  function cab(rot) { return '<div class="s-cab" aria-hidden="true"><span>' + rot + '</span><span>kg</span><span>rep</span><span>meta</span><span></span></div>'; }
  function linha(cls, attr, num, kg, rep, meta, feita) {
    return '<button type="button" class="serie' + cls + (feita ? ' feita' : '') + '" ' + attr + '><span class="s-num">' + num + '</span>' +
      '<span class="s-kg">' + (kg === 0 ? 'corpo' : n(kg)) + '</span><span class="s-rep">' + rep + '</span><span class="s-meta">' + meta + '</span>' +
      '<span class="s-est"><i class="dot ' + (feita ? 'f-circulo' : 'f-anel') + '" aria-hidden="true"></i></span></button>';
  }
  function linhasSeries() {
    var hoje = regDe(at.tr.id, at.k) || [], u = ultima(), h = cab('Série');
    for (var i = 0; i < nSeries(); i++) {
      var v = hoje[i], ul = u && u.s[i], m = meta(i), mostra = v || ul || m;
      h += linha('', 'data-s="' + i + '"', (i + 1) + 'ª', mostra[0], mostra[1], (m[0] === 0 ? '' : n(m[0])) + '×' + m[1], !!v);
    }
    return h;
  }
  /* sugestão de progressão: bateu o topo da faixa em todas as séries nas duas últimas vezes */
  function dica() {
    var ant = at.hist.filter(function (s) { return !s.hoje; }).slice(-2);
    if (ant.length < 2 || BASE[at.tr.id] === 0) return '';
    var ok = ant.every(function (s) { return s.s.every(function (x) { return x[1] >= at.f.hi - 1 && x[0] === ant[1].s[0][0]; }); });
    if (!ok) return '';
    var nova = ant[1].s[0][0] + passo(ant[1].s[0][0]);
    return '<p class="dica"><i class="dot f-losango c-amarelo" aria-hidden="true"></i>Nas duas últimas vezes você chegou perto de ' + at.f.hi + ' repetições com ' + kgTxt(ant[1].s[0][0]) + '. Dá para tentar ' + kgTxt(nova) + '.</p>';
  }

  function ligaEx() {
    document.getElementById('voltar-ex').addEventListener('click', fechaEx);
    var se = document.getElementById('series-ex');
    if (se) {
      se.addEventListener('click', function (ev) { var b = ev.target.closest('.serie'); if (b) abreSerie(+b.dataset.s, 'hoje'); });
      document.getElementById('mais-serie').addEventListener('click', function () {
        var m = (S.meta[at.tr.id] = S.meta[at.tr.id] || []), qtd = nSeries();
        for (var i = 0; i < qtd; i++) if (!m[i]) m[i] = meta(i);
        if (qtd < 4) m[qtd] = meta(qtd - 1).slice();
        grava(); abreEx(at.i, false);
      });
      document.getElementById('ver-hist').addEventListener('click', function () { abreSerie(0, 'hoje', true); });
    }
    ligaCron();
    document.getElementById('cr-auto').addEventListener('click', function () { S.auto = S.auto === false; grava(); abreEx(at.i, false); });
    var aq = document.getElementById('aquec');
    if (aq) aq.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-aq]'); if (!b) return;
      var key = at.tr.id + '|' + at.k, f = (S.aq[key] = S.aq[key] || []); f[+b.dataset.aq] = !f[+b.dataset.aq]; grava(); abreEx(at.i, false);
    });
    document.getElementById('trocar').addEventListener('click', abreTroca);
    var nota = document.getElementById('nota'), salvo = document.getElementById('nota-salva'), nk = at.tr.id + '|' + at.k, tm;
    function salvaNota() { S.nota[nk] = nota.value; grava(); salvo.textContent = 'Salvo'; clearTimeout(tm); tm = setTimeout(function () { salvo.textContent = ''; }, 1600); }
    nota.addEventListener('input', salvaNota);
    document.querySelectorAll('.nota .chip').forEach(function (b) {
      b.addEventListener('click', function () {
        var t = b.dataset.t; nota.value = nota.value ? nota.value.replace(/\s*$/, '') + (/[.!?]$/.test(nota.value.trim()) ? ' ' : '. ') + t + '.' : t + '.';
        b.classList.remove('liga'); void b.offsetWidth; b.classList.add('liga'); salvaNota();
      });
    });
  }
  var rolagemDia = 0;
  function fechaEx() {
    paraCron();
    V.hidden = true;
    window.__abreDia(at.k);
    window.scrollTo(0, rolagemDia);
  }
  document.getElementById('vista-dia').addEventListener('click', function (ev) {
    var li = ev.target.closest('.tocavel-ex'); if (!li || window.__reordenando) return;
    rolagemDia = window.scrollY; abreEx(+li.dataset.ex);
  });

  /* ---------- folha (pop-up de baixo para cima) ---------- */
  function abreFolha(html) {
    F.innerHTML = '<div class="folha-alca" aria-hidden="true"></div><button type="button" class="folha-x" id="folha-x" aria-label="Fechar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' + html;
    F.hidden = false; FF.hidden = false;
    requestAnimationFrame(function () { F.classList.add('aberta'); FF.classList.add('aberta'); });
    document.body.style.overflow = 'hidden';
    document.getElementById('folha-x').addEventListener('click', fechaFolha);
  }
  function fechaFolha() {
    F.classList.remove('aberta'); FF.classList.remove('aberta'); document.body.style.overflow = '';
    setTimeout(function () { F.hidden = true; FF.hidden = true; }, 260);
  }
  FF.addEventListener('click', fechaFolha);

  /* série: editar hoje ou a meta, média, recorde, gráfico e lista por data */
  function abreSerie(i, modo, rolaHist) {
    var hoje = regDe(at.tr.id, at.k) || [], u = ultima();
    var val = modo === 'meta' ? meta(i).slice() : (hoje[i] || (u && u.s[i]) || meta(i)).slice();
    var pts = at.hist.map(function (s) { return { d: s.d, v: s.s[i], hoje: s.hoje }; }).filter(function (p) { return p.v; });
    var ant = pts.filter(function (p) { return !p.hoje; }).slice(-8);
    var mKg = ant.reduce(function (a, p) { return a + p.v[0]; }, 0) / (ant.length || 1);
    var mRep = ant.reduce(function (a, p) { return a + p.v[1]; }, 0) / (ant.length || 1);
    var rec = pts.reduce(function (a, p) { return p.v[0] > a[0] || (p.v[0] === a[0] && p.v[1] > a[1]) ? p.v : a; }, [0, 0]);

    var abas = ''; for (var j = 0; j < nSeries(); j++) abas += '<button type="button" data-s="' + j + '" aria-pressed="' + (j === i) + '">' + (j + 1) + 'ª série<i class="flash" aria-hidden="true"></i></button>';
    var h = '<h3 class="folha-t" id="folha-t">' + at.tr.n + '</h3>' +
      '<div class="pilula folha-series" role="group" aria-label="Escolher a série">' + abas + '</div>' +
      '<div class="pilula modo" role="group" aria-label="O que editar">' +
      '<button type="button" data-m="hoje" aria-pressed="' + (modo === 'hoje') + '">Hoje<i class="flash" aria-hidden="true"></i></button>' +
      '<button type="button" data-m="meta" aria-pressed="' + (modo === 'meta') + '">Meta<i class="flash" aria-hidden="true"></i></button></div>' +
      '<div class="passos">' + passoHtml('kg', 'Carga', val[0]) + passoHtml('rep', 'Repetições', val[1]) + '</div>' +
      (BARRA[at.tr.id] ? '<p class="anilhas" id="anilhas">' + anilhas(at.tr.id, val[0]) + '</p>' : '') +
      (modo === 'hoje' ? '<div class="esforco"><span class="p-r">Quão pesada foi? <span class="esf-dica">1 leve, 10 no limite</span></span><div class="esf-l" role="group" aria-label="Esforço de 1 a 10">' +
        [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (e) { return '<button type="button" data-e="' + e + '" aria-pressed="' + (val[2] === e) + '">' + e + '</button>'; }).join('') + '</div></div>' : '') +
      '<button type="button" class="comecar salvar" id="salvar-serie">' + (modo === 'meta' ? 'Salvar meta da ' + (i + 1) + 'ª série' : 'Salvar ' + (i + 1) + 'ª série') + '</button>' +
      '<div class="kpis tres resumo"><div class="kpi fixo"><span class="v">' + (BASE[at.tr.id] === 0 ? '—' : n(mKg)) + '</span><span class="r">kg, média</span></div>' +
      '<div class="kpi fixo"><span class="v">' + n(mRep) + '</span><span class="r">rep, média</span></div>' +
      '<div class="kpi fixo"><span class="v">' + (rec[0] === 0 ? rec[1] : n(rec[0])) + '</span><span class="r"><i class="dot f-losango" aria-hidden="true"></i>' + (rec[0] === 0 ? 'rep, recorde' : 'kg, recorde') + '</span></div></div>' +
      '<div class="gt" id="hist-t">Histórico da ' + (i + 1) + 'ª série</div><div class="' + at.p.c + '">' + grafico(pts, mKg, rec) + '</div>' +
      '<ol class="grp hist">' + pts.slice().reverse().map(function (p) {
        var r = p.v[0] === rec[0] && p.v[1] === rec[1], nt = notaDe(at.tr.id + '|' + p.d);
        return '<li class="h-lin' + (p.hoje ? ' hoje' : '') + '"><span class="h-d">' + (p.hoje ? 'Hoje' : dataTxt(p.d)) + '</span>' +
          '<span class="h-v"><b>' + kgTxt(p.v[0]) + '</b> × ' + p.v[1] + (p.v[2] ? '<span class="h-e">esforço ' + p.v[2] + '</span>' : '') + '</span>' +
          '<span class="h-m">' + (r ? '<i class="dot f-losango" aria-hidden="true"></i>Recorde' : '') + '</span>' + (nt ? '<span class="h-nt">' + nt + '</span>' : '') + '</li>';
      }).join('') + '</ol>';
    abreFolha(h);
    ligaGrafico(pts);
    if (rolaHist) setTimeout(function () { document.getElementById('hist-t').scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 300);

    F.querySelectorAll('.folha-series button').forEach(function (b) { b.addEventListener('click', function () { troca(function () { abreSerie(+b.dataset.s, modo); }); }); });
    F.querySelectorAll('.modo button').forEach(function (b) { b.addEventListener('click', function () { troca(function () { abreSerie(i, b.dataset.m); }); }); });
    F.querySelectorAll('.passo').forEach(function (bl) {
      var campo = bl.dataset.c, out = bl.querySelector('.p-v');
      bl.querySelectorAll('button').forEach(function (b) {
        b.addEventListener('click', function () {
          var dir = +b.dataset.d;
          if (campo === 'kg') val[0] = Math.max(0, Math.round((val[0] + dir * passo(val[0] || 10)) * 10) / 10);
          else val[1] = Math.max(1, val[1] + dir);
          out.textContent = campo === 'kg' ? (val[0] === 0 ? 'Corpo' : n(val[0])) : val[1];
          var an = document.getElementById('anilhas'); if (an && campo === 'kg') an.textContent = anilhas(at.tr.id, val[0]);
          out.classList.remove('liga'); void out.offsetWidth; out.classList.add('liga');
        });
      });
    });
    F.querySelectorAll('.esf-l button').forEach(function (b) {
      b.addEventListener('click', function () {
        val[2] = +b.dataset.e;
        F.querySelectorAll('.esf-l button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      });
    });
    document.getElementById('salvar-serie').addEventListener('click', function () {
      if (modo === 'meta') {
        var m = (S.meta[at.tr.id] = S.meta[at.tr.id] || []); for (var j = 0; j < nSeries(); j++) if (!m[j]) m[j] = meta(j);
        m[i] = val.slice(0, 2);
      } else {
        var r = (S.reg[at.tr.id] = S.reg[at.tr.id] || {}), dia = (r[at.k] = r[at.k] || regDe(at.tr.id, at.k) || []); dia[i] = val.slice();
      }
      grava(); fechaFolha(); abreEx(at.i, false);
      if (modo === 'hoje' && S.auto !== false) {
        var bt = document.getElementById('cr-ini'); bt.click();
        setTimeout(function () { document.getElementById('cron').scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 300);
      }
    });
  }
  function troca(fn) { F.classList.add('sem-anima'); fn(); requestAnimationFrame(function () { F.classList.remove('sem-anima'); }); }
  function passoHtml(c, rot, v) {
    return '<div class="passo" data-c="' + c + '"><span class="p-r">' + rot + '</span><div class="p-l">' +
      '<button type="button" data-d="-1" aria-label="Diminuir ' + rot.toLowerCase() + '">−</button>' +
      '<span class="p-v" aria-live="polite">' + (c === 'kg' ? (v === 0 ? 'Corpo' : n(v)) : v) + '</span>' +
      '<button type="button" data-d="1" aria-label="Aumentar ' + rot.toLowerCase() + '">+</button></div>' +
      '<span class="p-u">' + (c === 'kg' ? 'kg' : 'rep') + '</span></div>';
  }

  /* gráfico único: repetições em barras ao fundo e carga em linha por cima, com a média tracejada.
     As barras não têm eixo próprio: cada uma traz o número escrito, e tocar numa data mostra tudo daquele dia. */
  function grafico(pts, mKg, rec) {
    if (!pts.length) return '';
    var W = 330, L = 28, R = 8, T0 = 8, H = 150, B = H - 20, np = pts.length;
    var passoX = (W - L - R) / np, xs = function (j) { return L + passoX * (j + 0.5); };
    var kgs = pts.map(function (p) { return p.v[0]; }), mn = Math.min.apply(0, kgs), mx = Math.max.apply(0, kgs);
    if (mx === mn) { mx += 2.5; mn = Math.max(0, mn - 2.5); }
    var pad = (mx - mn) * 0.3; mn = Math.max(0, mn - pad); mx += pad * 0.6;
    var y1 = function (v) { return T0 + (1 - (v - mn) / (mx - mn)) * (B - T0 - 26); };
    var rmx = Math.max.apply(0, pts.map(function (p) { return p.v[1]; })) * 1.05;
    var y2 = function (v) { return B - v / rmx * (B - T0 - 30); };
    var bw = Math.max(4, Math.min(14, passoX * 0.62)), rotula = passoX >= 15;
    var g = '<svg class="graf" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Carga e repetições por treino">';
    [mn + (mx - mn) * 0.25, mn + (mx - mn) * 0.75].forEach(function (v) {
      var r = Math.round(v / 2.5) * 2.5; g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y1(r) + '" y2="' + y1(r) + '" class="g-grade"/><text x="' + (L - 5) + '" y="' + (y1(r) + 3.5) + '" class="g-eixo" text-anchor="end">' + n(r) + '</text>';
    });
    pts.forEach(function (p, j) {
      g += '<rect x="' + (xs(j) - bw / 2) + '" y="' + y2(p.v[1]) + '" width="' + bw + '" height="' + (B - y2(p.v[1])) + '" rx="2.5" class="g-barra' + (p.hoje ? ' hoje' : '') + '"/>';
      if (rotula) g += '<text x="' + xs(j) + '" y="' + (B - 4) + '" class="g-val" text-anchor="middle">' + p.v[1] + '</text>';
    });
    if (at && BASE[at.tr.id] !== 0) g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y1(mKg) + '" y2="' + y1(mKg) + '" class="g-media"/>';
    g += '<polyline class="g-linha" points="' + pts.map(function (p, j) { return xs(j) + ',' + y1(p.v[0]); }).join(' ') + '"/>';
    pts.forEach(function (p, j) {
      var r = p.v[0] === rec[0] && p.v[1] === rec[1];
      g += r ? '<rect x="' + (xs(j) - 4.5) + '" y="' + (y1(p.v[0]) - 4.5) + '" width="9" height="9" transform="rotate(45 ' + xs(j) + ' ' + y1(p.v[0]) + ')" class="g-rec"/>'
        : '<circle cx="' + xs(j) + '" cy="' + y1(p.v[0]) + '" r="' + (p.hoje ? 4.5 : 3) + '" class="g-pt' + (p.hoje ? ' hoje' : '') + '"/>';
    });
    var cada = Math.ceil(np / 5);
    pts.forEach(function (p, j) {
      if ((np - 1 - j) % cada === 0) { var d = new Date(p.d + 'T12:00:00'); g += '<text x="' + xs(j) + '" y="' + (H - 5) + '" class="g-eixo" text-anchor="middle">' + (p.hoje ? 'hoje' : d.getDate() + '/' + (d.getMonth() + 1)) + '</text>'; }
      g += '<rect x="' + (xs(j) - passoX / 2) + '" y="0" width="' + passoX + '" height="' + B + '" class="g-alvo" data-j="' + j + '"/>';
    });
    g += '<line class="g-guia" id="g-guia" x1="0" x2="0" y1="' + T0 + '" y2="' + B + '" visibility="hidden"/>';
    return '<div class="graf-wrap"><div class="g-leg"><span><i class="lg-linha" aria-hidden="true"></i>Carga</span><span><i class="lg-barra" aria-hidden="true"></i>Repetições</span><span><i class="lg-media" aria-hidden="true"></i>Média</span></div>' +
      '<p class="g-leitura" id="g-leitura" aria-live="polite"></p>' + g + '</svg></div>';
  }
  function ligaGrafico(pts) {
    var svg = F.querySelector('.graf'); if (!svg) return;
    var guia = document.getElementById('g-guia'), out = document.getElementById('g-leitura');
    function mostra(j) {
      var p = pts[j], a = svg.querySelector('.g-alvo[data-j="' + j + '"]'), x = +a.getAttribute('x') + +a.getAttribute('width') / 2;
      guia.setAttribute('x1', x); guia.setAttribute('x2', x); guia.setAttribute('visibility', 'visible');
      out.innerHTML = '<b>' + (p.hoje ? 'Hoje' : dataTxt(p.d)) + '</b> ' + kgTxt(p.v[0]) + ' × ' + p.v[1] + (p.v[2] ? ', esforço ' + p.v[2] : '');
    }
    svg.addEventListener('click', function (ev) { var a = ev.target.closest('.g-alvo'); if (a) mostra(+a.dataset.j); });
    svg.addEventListener('pointermove', function (ev) { var a = ev.target.closest('.g-alvo'); if (a) mostra(+a.dataset.j); });
    mostra(pts.length - 1);
  }

  /* resumo do fim do treino: volume, séries, recordes e comparação com a semana passada */
  function volume(ss) { return (ss || []).reduce(function (a, x) { return a + (x ? (x[0] || 0) * x[1] : 0); }, 0); }
  function abreResumo() {
    var d = new Date(at.k + 'T12:00:00'), p = at.p, ordem = window.__ORDEM(d.getDay(), p);
    var tHoje = 0, tAnt = 0, sF = 0, sT = 0, recs = 0, linhas = '';
    ordem.forEach(function (i) {
      var x = p.ex[i], tr = window.__TROCA(x), f = faixa(x.p); if (!f) return;
      var hist = historico(tr.id, x.p, at.k), hoje = regDe(tr.id, at.k) || [], ant = hist.filter(function (s) { return !s.hoje; });
      var vH = volume(hoje), vA = volume(ant.length ? ant[ant.length - 1].s : []);
      var best = ant.reduce(function (a, s) { return Math.max(a, Math.max.apply(0, s.s.map(function (z) { return z[0]; }))); }, 0);
      if (hoje.some(function (z) { return z && z[0] > best; })) recs++;
      tHoje += vH; tAnt += vA; sT += f.n; sF += hoje.filter(Boolean).length;
      var dif = vA ? Math.round((vH - vA) / vA * 100) : 0, sobe = vH >= vA;
      linhas += '<li class="h-lin res"><span class="r-n">' + tr.n + '</span><span class="h-v"><b>' + (vH ? vH.toLocaleString('pt-BR') + ' kg' : '—') + '</b></span>' +
        '<span class="h-m r-c">' + (vH ? '<i class="dot ' + (sobe ? 'f-triangulo c-verde' : 'f-triangulo c-vermelho vira') + '" aria-hidden="true"></i>' + (dif > 0 ? '+' : '') + dif + '%' : 'sem registro') + '</span></li>';
    });
    var dT = tAnt ? Math.round((tHoje - tAnt) / tAnt * 100) : 0;
    var h = '<h3 class="folha-t" id="folha-t">Treino de ' + p.n.toLowerCase() + '</h3>' +
      '<div class="kpis tres resumo"><div class="kpi fixo"><span class="v">' + n(Math.round(tHoje / 100) / 10) + ' t</span><span class="r">levantadas</span></div>' +
      '<div class="kpi fixo"><span class="v">' + sF + ' de ' + sT + '</span><span class="r">séries feitas</span></div>' +
      '<div class="kpi fixo"><span class="v">' + recs + '</span><span class="r"><i class="dot f-losango c-amarelo" aria-hidden="true"></i>recordes</span></div></div>' +
      '<p class="nota-media">' + (tHoje ? 'Contra a semana passada: ' + (dT > 0 ? '+' : '') + dT + '% de volume (' + n(Math.round(tAnt / 100) / 10) + ' t na semana passada).' : 'Nenhuma série registrada hoje. Volume da semana passada: ' + n(Math.round(tAnt / 100) / 10) + ' t.') + '</p>' +
      '<div class="gt">Por exercício</div><ol class="grp hist">' + linhas + '</ol>' +
      '<p class="nota-media">Volume é carga vezes repetições, somando as séries.</p>' +
      '<button type="button" class="comecar salvar" id="res-ok">Voltar ao dia</button>';
    abreFolha(h);
    document.getElementById('res-ok').addEventListener('click', function () { fechaFolha(); fechaEx(); });
  }
  window.__abreResumo = function (k) {
    var d = new Date(k + 'T12:00:00'), p = T.PLANO[d.getDay()]; if (!p) return;
    at = { k: k, i: 0, p: p }; abreResumo();
  };

  /* reordenar os exercícios do dia: setas sobem e descem, a ordem fica guardada por dia da semana */
  document.getElementById('vista-dia').addEventListener('click', function (ev) {
    var k = window.__diaAtual, d = new Date(k + 'T12:00:00'), p = T.PLANO[d.getDay()];
    if (ev.target.closest('#reordenar')) { window.__reordenando = !window.__reordenando; var y = window.scrollY; window.__abreDia(k); window.scrollTo(0, y); return; }
    var mv = ev.target.closest('.mv'); if (!mv) return;
    ev.stopPropagation();
    var o = window.__ORDEM(d.getDay(), p), pos = +mv.dataset.pos, alvo = pos + +mv.dataset.dir;
    if (alvo < 0 || alvo >= o.length) return;
    var t = o[pos]; o[pos] = o[alvo]; o[alvo] = t; S.ordem[d.getDay()] = o; grava();
    var y2 = window.scrollY; window.__abreDia(k); window.scrollTo(0, y2);
  }, true);

  /* trocar exercício: só os que trabalham o mesmo músculo principal */
  function abreTroca() {
    var orig = cat(at.x.id), atual = cat(at.tr.id), m = (orig || atual)[2][0];
    var lista = CAT.filter(function (c) { return c[2].indexOf(m) >= 0; });
    var h = '<h3 class="folha-t" id="folha-t">Trocar por outro de ' + NOME[m].toLowerCase() + '</h3>' +
      '<p class="folha-sub">A troca fica valendo nos próximos treinos, até você voltar ao original.</p><ol class="grp exs troca">';
    lista.forEach(function (c) {
      var e = c[0] === at.tr.id, o = c[0] === at.x.id;
      h += '<li><button type="button" class="ex tr-op' + (e ? ' atual' : '') + '" data-id="' + c[0] + '"' + (e ? ' aria-current="true"' : '') + '><img src="demos/' + c[0] + '.webp" alt="" loading="lazy">' +
        '<span class="ex-t"><span class="ex-n">' + c[1] + '</span><span class="ex-p">' + c[2].map(function (z) { return NOME[z]; }).join(', ') + (o ? ' · original do plano' : '') + '</span></span>' +
        (e ? '<span class="tr-at"><i class="dot f-circulo" aria-hidden="true"></i>Atual</span>' : '') + '</button></li>';
    });
    abreFolha(h + '</ol>');
    F.querySelectorAll('.tr-op').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.dataset.id;
        if (id === at.x.id) delete S.troca[at.x.id]; else S.troca[at.x.id] = id;
        grava(); fechaFolha(); abreEx(at.i);
      });
    });
  }

  /* ---------- cronômetro de descanso ---------- */
  var cr = null;
  function mmss(s) { return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  function ligaCron() {
    var box = document.getElementById('cron'), prog = document.getElementById('cr-prog'), C = 2 * Math.PI * 54;
    prog.style.strokeDasharray = C; prog.style.strokeDashoffset = 0;
    box.querySelectorAll('.cr-aj').forEach(function (b) {
      b.addEventListener('click', function () {
        var s = Math.max(15, Math.min(600, +box.dataset.seg + +b.dataset.d));
        box.dataset.seg = s; S.desc[at.tr.id] = s; grava();
        if (cr) cr.fim += +b.dataset.d * 1000; else document.getElementById('cr-t').textContent = mmss(s);
      });
    });
    document.getElementById('cr-ini').addEventListener('click', function () {
      if (cr) { paraCron(); return; }
      somPreparo();
      var tot = +box.dataset.seg * 1000; cr = { fim: Date.now() + tot, tot: tot };
      box.classList.add('rodando'); box.classList.remove('acabou');
      document.getElementById('cr-r').textContent = 'Parar';
      cr.id = setInterval(function () {
        var resta = cr.fim - Date.now();
        if (resta <= 0) { acabou(); return; }
        document.getElementById('cr-t').textContent = mmss(Math.ceil(resta / 1000));
        prog.style.strokeDashoffset = C * (1 - resta / Math.max(cr.tot, resta));
      }, 200);
    });
  }
  function paraCron() {
    if (!cr) return; clearInterval(cr.id); cr = null;
    var box = document.getElementById('cron'); if (!box) return;
    box.classList.remove('rodando');
    document.getElementById('cr-t').textContent = mmss(+box.dataset.seg);
    document.getElementById('cr-r').textContent = 'Iniciar';
    document.getElementById('cr-prog').style.strokeDashoffset = 0;
  }
  function acabou() {
    paraCron();
    var box = document.getElementById('cron'); box.classList.remove('acabou'); void box.offsetWidth; box.classList.add('acabou');
    document.getElementById('cr-r').textContent = 'Acabou';
    bipe(); if (navigator.vibrate) navigator.vibrate([250, 120, 250, 120, 400]);
    setTimeout(function () { var r = document.getElementById('cr-r'); if (r && !cr) r.textContent = 'Iniciar'; }, 3000);
  }
  var ctx = null;
  function somPreparo() { try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); } catch (e) {} }
  function bipe() {
    if (!ctx) return;
    [0, 0.28, 0.56].forEach(function (t, j) {
      var o = ctx.createOscillator(), g = ctx.createGain(), t0 = ctx.currentTime + t;
      o.type = 'sine'; o.frequency.value = j === 2 ? 1320 : 880;
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.4, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
      o.connect(g); g.connect(ctx.destination); o.start(t0); o.stop(t0 + 0.25);
    });
  }
})();
