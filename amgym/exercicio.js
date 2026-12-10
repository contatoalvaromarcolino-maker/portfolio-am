/* Tela do exercício: séries com carga e repetições, folha de edição com média e histórico em gráfico,
   cronômetro de descanso com aviso sonoro, boneco da execução, ver no YouTube, trocar exercício e anotações.
   Protótipo visual: histórico de mentira gerado por exercício; o que se edita fica no localStorage do aparelho. */
(function () {
  var T = window.__TREINO, CAT = window.__EXCAT || [], NOME = window.__NOMEMUSC || {};
  var G = window.__G, S = G.S;
  function regDe(id, k) { return G.reg(id, k); }
  function notaDe(key) { return G.nota(key); }
  function grava() { G.grava(); }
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
  /* histórico do exercício até o dia aberto; o próprio dia entra marcado como sessão atual */
  function historico(id, p, k) {
    var out = G.hist(id).filter(function (x) { return x.d < k; }).map(function (x) { return { d: x.d, s: x.s }; });
    var cur = regDe(id, k); if (cur && cur.some(Boolean)) out.push({ d: k, s: cur.filter(Boolean), hoje: true });
    return out;
  }

  var V = document.getElementById('vista-ex'), F = document.getElementById('folha'), FF = document.getElementById('folha-fundo');
  var at = null; /* exercício aberto: { k, i, p, x, tr, f, hist } */

  function abreEx(i, rolarTopo) {
    var k = window.__diaAtual, d = new Date(k + 'T12:00:00'), p = T.planoDe(d.getDay()), x = p.ex[i], tr = window.__TROCA(x);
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
        '<button type="button" class="bt-sec" id="ver-hist">Ver histórico</button></div>' + botaoConcluir();
    } else {
      h += botaoConcluir();
    }
    if (!f) {
      h += '<div class="kpis tres solo"><div class="kpi fixo"><span class="v">' + x.p.replace(' min', '') + '</span><span class="r">minutos</span></div></div>';
    }

    var dsc = segDe(tr.id, f);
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
    ligaEx(); acorda();
  }

  /* aquecimento: no primeiro exercício do dia e nos de barra, 50% x 8 e 70% x 4 da meta da 1ª série */
  function aquecimento() {
    var ordem = window.__ORDEM(new Date(at.k + 'T12:00:00').getDay(), at.p);
    if (BASE[at.tr.id] === 0 || (ordem[0] !== at.i && !BARRA[at.tr.id])) return '';
    var m = meta(0)[0], pas = passo(m), feitas = S.aq[at.tr.id + '|' + at.k] || [];
    var linhas = cab('Aq.') + [[0.5, 8], [0.7, 4]].map(function (q, j) {
      var kg = Math.max(pas, Math.round(m * q[0] / pas) * pas);
      return linha(' aq', 'data-aq="' + j + '"', j + 1, Math.round(q[0] * 100) + '%', kg, q[1], feitas[j], 'Marcar o aquecimento ' + (j + 1) + ' como feito');
    }).join('');
    return '<div class="gt">Aquecimento</div><div class="grp series-ex" id="aquec">' + linhas + '</div>';
  }
  function nSeries() { var hoje = regDe(at.tr.id, at.k) || []; return Math.max(at.f.n, hoje.length, (S.meta[at.tr.id] || []).length); }
  function ultima() { for (var j = at.hist.length - 1; j >= 0; j--) if (!at.hist[j].hoje) return at.hist[j]; return null; }
  /* meta da série: a que a pessoa fixou ou, sem ela, a progressão dupla sobre a última vez
     (bateu o topo da faixa, sobe a carga e volta ao começo da faixa; senão, uma repetição a mais) */
  function meta(i) {
    var m = (S.meta[at.tr.id] || [])[i]; if (m) return m;
    var u = ultima(); if (!u) return [BASE[at.tr.id] === 0 ? 0 : 20, at.f.lo];
    var s = u.s[i] || u.s[u.s.length - 1];
    if (s[0] === 0) return [0, Math.min(s[1] + 1, at.f.hi + 5)];
    if (s[1] >= at.f.hi) return [s[0] + passo(s[0]), at.f.lo];
    return [s[0], Math.max(at.f.lo, s[1] + 1)];
  }
  /* linha da série: tocar no meio abre a folha (editar, meta, histórico); o visto à direita marca feita
     com o que está na tela, num toque só. Sem registro, a tela mostra a meta de hoje, apagada. */
  function cab(rot) { return '<div class="s-cab" aria-hidden="true"><span>' + rot + '</span><span>anterior</span><span>kg</span><span>rep</span><span></span></div>'; }
  function linha(cls, attr, num, ant, kg, rep, feita, rotOk) {
    return '<div class="serie' + cls + (feita ? ' feita' : '') + '"><button type="button" class="s-abre" ' + attr + '><span class="s-num">' + num + '</span>' +
      '<span class="s-ant">' + ant + '</span><span class="s-kg">' + (kg === 0 ? 'corpo' : n(kg)) + '</span><span class="s-rep">' + rep + '</span></button>' +
      '<button type="button" class="s-ok" ' + attr + ' data-ok="1" aria-pressed="' + !!feita + '" aria-label="' + rotOk + '">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button></div>';
  }
  function antTxt(v) { return v ? (v[0] === 0 ? '' : n(v[0]) + '×') + v[1] : '—'; }
  function linhasSeries() {
    var hoje = regDe(at.tr.id, at.k) || [], u = ultima(), h = cab('Série');
    for (var i = 0; i < nSeries(); i++) {
      var v = hoje[i], m = meta(i), mostra = v || m;
      h += linha('', 'data-s="' + i + '"', (i + 1) + 'ª', antTxt(u && u.s[i]), mostra[0], mostra[1], !!v, 'Marcar a ' + (i + 1) + 'ª série como feita');
    }
    return h;
  }
  /* um toque no visto: grava a série com os números da tela (ou desfaz) */
  function marcaSerie(i) {
    var r = (S.reg[at.tr.id] = S.reg[at.tr.id] || {}), dia = r[at.k] = (r[at.k] || regDe(at.tr.id, at.k) || []).slice();
    var feita = !!dia[i];
    if (feita) dia[i] = null; else { dia[i] = meta(i).slice(0, 2); recorde(dia[i]); }
    while (dia.length && !dia[dia.length - 1]) dia.pop();
    grava(); toque();
    abreEx(at.i, false);
    if (!feita && S.auto !== false) iniciaCron();
  }
  /* recorde: carga acima de tudo que já foi feito neste exercício (corpo livre conta repetição) */
  function recorde(v) {
    if (!v || !at.hist) return;
    var ant = at.hist.filter(function (x) { return !x.hoje; }); if (ant.length < 2) return;
    var corpo = v[0] === 0, best = 0;
    ant.forEach(function (x) { x.s.forEach(function (z) { if (z) best = Math.max(best, corpo ? z[1] : z[0]); }); });
    var hoje = regDe(at.tr.id, at.k) || [], jaHoje = hoje.some(function (z, j) { return z && (corpo ? z[1] : z[0]) >= (corpo ? v[1] : v[0]) && z !== v; });
    if ((corpo ? v[1] : v[0]) > best && !jaHoje) aviso('Recorde: ' + (corpo ? v[1] + ' repetições' : n(v[0]) + ' kg'));
  }
  function aviso(t) {
    var el = document.getElementById('aviso'); if (!el) return;
    el.querySelector('span').textContent = t; el.hidden = false; el.classList.remove('liga'); void el.offsetWidth; el.classList.add('liga');
    clearTimeout(aviso.t); aviso.t = setTimeout(function () { el.hidden = true; }, 2600);
  }
  function toque() { if (S.cfg.vibra && navigator.vibrate) navigator.vibrate(18); }
  /* sugestão de progressão: bateu o topo da faixa em todas as séries nas duas últimas vezes */
  function dica() {
    var ant = at.hist.filter(function (s) { return !s.hoje; }).slice(-2);
    if (ant.length < 2 || BASE[at.tr.id] === 0) return '';
    var ok = ant.every(function (s) { return s.s.every(function (x) { return x[1] >= at.f.hi - 1 && x[0] === ant[1].s[0][0]; }); });
    if (!ok) return '';
    var nova = ant[1].s[0][0] + passo(ant[1].s[0][0]);
    return '<p class="dica"><i class="dot f-losango c-amarelo" aria-hidden="true"></i>Nas duas últimas vezes você chegou perto de ' + at.f.hi + ' repetições com ' + kgTxt(ant[1].s[0][0]) + '. Dá para tentar ' + kgTxt(nova) + '.</p>';
  }

  /* concluir: marca o exercício e abre o próximo da ordem do dia; no último, fecha o treino com o resumo */
  function proximo() {
    var o = window.__ORDEM(new Date(at.k + 'T12:00:00').getDay(), at.p), pos = o.indexOf(at.i);
    return pos >= 0 && pos < o.length - 1 ? o[pos + 1] : null;
  }
  function botaoConcluir() {
    var nx = proximo(), feito = !!(S.concluido && S.concluido[at.tr.id + '|' + at.k]);
    var rot = nx === null ? 'Concluir treino' : 'Concluir e ir para ' + window.__TROCA(at.p.ex[nx]).n.toLowerCase();
    return '<button type="button" class="comecar concluir' + (feito ? ' ja' : '') + '" id="concluir">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' + rot + '</button>';
  }
  function concluir() {
    S.concluido = S.concluido || {}; S.concluido[at.tr.id + '|' + at.k] = 1; S.feitoEm[at.k] = 1; grava(); toque();
    var nx = proximo();
    if (nx === null) { abreResumo(); return; }
    abreEx(nx);
  }
  window.__concluido = function (id, k) { return !!(S.concluido && S.concluido[id + '|' + k]); };
  function ligaEx() {
    document.getElementById('concluir').addEventListener('click', concluir);
    document.getElementById('voltar-ex').addEventListener('click', fechaEx);
    var se = document.getElementById('series-ex');
    if (se) {
      se.addEventListener('click', function (ev) {
        var b = ev.target.closest('[data-s]'); if (!b) return;
        if (b.dataset.ok) marcaSerie(+b.dataset.s); else abreSerie(+b.dataset.s, 'hoje');
      });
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
    V.hidden = true; pinta(); solta();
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
  /* confirmação dentro do app (o WebView da casca pode não mostrar o confirm do navegador) */
  window.__confirma = function (titulo, texto, botao, fn) {
    abreFolha('<h3 class="folha-t" id="folha-t">' + titulo + '</h3><p class="folha-sub">' + texto + '</p>' +
      '<button type="button" class="comecar salvar perigo" id="cf-ok">' + botao + '</button><button type="button" class="bt-sec cf-nao" id="cf-nao">Cancelar</button>');
    document.getElementById('cf-ok').addEventListener('click', function () { fechaFolha(); fn(); });
    document.getElementById('cf-nao').addEventListener('click', fechaFolha);
  };
  window.__folha = { abre: abreFolha, fecha: fechaFolha };
  window.__fechaTudo = function () { if (!F.hidden) fechaFolha(); if (!V.hidden) { V.hidden = true; pinta(); solta(); } };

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
          out.value = campo === 'kg' ? n(val[0]) : val[1];
          var an = document.getElementById('anilhas'); if (an && campo === 'kg') an.textContent = anilhas(at.tr.id, val[0]);
          out.classList.remove('liga'); void out.offsetWidth; out.classList.add('liga');
        });
      });
      /* digitar: vírgula ou ponto; teto de 500 kg e 100 repetições, porque "625" no lugar de "62,5" viraria recorde falso */
      out.addEventListener('focus', function () { out.select(); });
      out.addEventListener('input', function () {
        var v = parseFloat(String(out.value).replace(',', '.'));
        if (isNaN(v)) return;
        if (campo === 'kg') { if (v >= 0 && v <= 500) val[0] = Math.round(v * 100) / 100; }
        else if (v >= 1 && v <= 100) val[1] = Math.round(v);
        var an = document.getElementById('anilhas'); if (an && campo === 'kg') an.textContent = anilhas(at.tr.id, val[0]);
      });
      out.addEventListener('blur', function () { out.value = campo === 'kg' ? n(val[0]) : val[1]; });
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
        recorde(val);
        var r = (S.reg[at.tr.id] = S.reg[at.tr.id] || {}), dia = (r[at.k] = (r[at.k] || regDe(at.tr.id, at.k) || []).slice()); dia[i] = val.slice();
      }
      grava(); fechaFolha(); abreEx(at.i, false);
      toque();
      if (modo === 'hoje' && S.auto !== false) iniciaCron();
    });
  }
  function troca(fn) { F.classList.add('sem-anima'); fn(); requestAnimationFrame(function () { F.classList.remove('sem-anima'); }); }
  function passoHtml(c, rot, v) {
    return '<div class="passo" data-c="' + c + '"><span class="p-r">' + rot + '</span><div class="p-l">' +
      '<button type="button" data-d="-1" aria-label="Diminuir ' + rot.toLowerCase() + '">−</button>' +
      '<input class="p-v p-in" type="text" inputmode="' + (c === 'kg' ? 'decimal' : 'numeric') + '" enterkeyhint="done" aria-label="' + rot + '" value="' + (c === 'kg' ? n(v) : v) + '">' +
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
    var d = new Date(k + 'T12:00:00'), p = T.planoDe(d.getDay()); if (!p) return;
    at = { k: k, i: 0, p: p }; abreResumo();
  };

  /* reordenar os exercícios do dia: setas sobem e descem, a ordem fica guardada por dia da semana */
  document.getElementById('vista-dia').addEventListener('click', function (ev) {
    var k = window.__diaAtual, d = new Date(k + 'T12:00:00'), p = T.planoDe(d.getDay());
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

  /* ---------- cronômetro de descanso ----------
     Um só para o app inteiro: continua contando ao sair do exercício (aparece numa pílula acima da barra)
     e guarda a hora do fim, então a conta não se perde se o celular dormir. Voltando ao app depois do fim,
     o aviso toca na hora. A tela fica acesa enquanto ele roda, se o ajuste estiver ligado. */
  var cr = S.sessao && S.sessao.cr && S.sessao.cr.fim > Date.now() ? S.sessao.cr : null, tic = null, C = 2 * Math.PI * 54;
  function mmss(s) { return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  function segDe(id, f) { return S.desc[id] || S.cfg.desc || (f && f.hi <= 8 ? 120 : 90); }
  function guardaCr() { S.sessao = S.sessao || {}; S.sessao.cr = cr; grava(); }
  function ligaCron() {
    var box = document.getElementById('cron');
    box.querySelectorAll('.cr-aj').forEach(function (b) {
      b.addEventListener('click', function () {
        var d = +b.dataset.d;
        if (cr && cr.id === at.tr.id) { cr.fim += d * 1000; cr.tot = Math.max(15000, cr.tot + d * 1000); guardaCr(); pinta(); return; }
        var s2 = Math.max(15, Math.min(600, +box.dataset.seg + d));
        box.dataset.seg = s2; S.desc[at.tr.id] = s2; grava(); pinta();
      });
    });
    document.getElementById('cr-ini').addEventListener('click', function () { if (cr && cr.id === at.tr.id) paraCron(); else iniciaCron(); });
    pinta();
  }
  function iniciaCron() {
    somPreparo();
    var box = document.getElementById('cron'), seg = box ? +box.dataset.seg : segDe(at.tr.id, at.f);
    cr = { fim: Date.now() + seg * 1000, tot: seg * 1000, id: at.tr.id, k: at.k, i: at.i, nome: at.tr.n };
    guardaCr(); acorda(); roda();
  }
  function paraCron() { cr = null; guardaCr(); clearInterval(tic); tic = null; pinta(); solta(); }
  function roda() { clearInterval(tic); tic = setInterval(passoCr, 250); passoCr(); }
  function passoCr() {
    if (!cr) return;
    if (cr.fim - Date.now() <= 0) { acabou(); return; }
    pinta();
  }
  /* desenha o anel do exercício aberto e a pílula flutuante */
  function pinta() {
    var box = document.getElementById('cron'), flut = document.getElementById('cr-flut');
    var resta = cr ? Math.max(0, Math.ceil((cr.fim - Date.now()) / 1000)) : 0;
    var aqui = box && !V.hidden && cr && at && cr.id === at.tr.id;
    if (box) {
      box.classList.toggle('rodando', !!aqui);
      document.getElementById('cr-t').textContent = mmss(aqui ? resta : +box.dataset.seg);
      document.getElementById('cr-r').textContent = aqui ? 'Parar' : (cr ? 'Outro rodando' : 'Iniciar');
      var prog = document.getElementById('cr-prog');
      prog.style.strokeDasharray = C; prog.style.strokeDashoffset = aqui ? C * (1 - resta * 1000 / Math.max(cr.tot, resta * 1000)) : 0;
    }
    if (flut) {
      flut.hidden = !cr || aqui;
      if (cr && !aqui) flut.querySelector('.fl-t').textContent = mmss(resta) + ', ' + cr.nome;
    }
  }
  function acabou() {
    var fim = cr; cr = null; guardaCr(); clearInterval(tic); tic = null; solta();
    pinta();
    var box = document.getElementById('cron');
    if (box && at && fim && fim.id === at.tr.id) { box.classList.remove('acabou'); void box.offsetWidth; box.classList.add('acabou'); document.getElementById('cr-r').textContent = 'Acabou'; }
    var flut = document.getElementById('cr-flut');
    if (flut && !(box && !V.hidden && at && fim && fim.id === at.tr.id)) { flut.hidden = false; flut.classList.add('acabou'); flut.querySelector('.fl-t').textContent = 'Descanso acabou, ' + (fim ? fim.nome : ''); setTimeout(function () { flut.classList.remove('acabou'); if (!cr) flut.hidden = true; }, 4000); }
    if (S.cfg.som) bipe();
    if (S.cfg.vibra && navigator.vibrate) navigator.vibrate([250, 120, 250, 120, 400]);
    setTimeout(function () { var r = document.getElementById('cr-r'); if (r && !cr) r.textContent = 'Iniciar'; }, 3000);
  }
  /* pílula: tocar volta ao exercício do descanso */
  document.getElementById('cr-flut').addEventListener('click', function () {
    var alvo = cr; if (!alvo) { this.hidden = true; return; }
    window.__abreDia(alvo.k); abreEx(alvo.i);
  });
  document.addEventListener('visibilitychange', function () { if (!document.hidden && cr) { passoCr(); acorda(); } });
  /* tela acesa */
  var trava = null;
  function acorda() {
    if (S.cfg.tela === false || trava || !navigator.wakeLock) return;
    navigator.wakeLock.request('screen').then(function (t) { trava = t; t.addEventListener('release', function () { trava = null; }); }).catch(function () {});
  }
  function solta() { if (trava && V.hidden) { trava.release(); trava = null; } }
  window.__acorda = acorda;
  if (cr) roda();
  var ctx = null;
  function somPreparo() { try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); } catch (e) {} }
  function bipe() {
    somPreparo(); if (!ctx) return;
    [0, 0.28, 0.56].forEach(function (t, j) {
      var o = ctx.createOscillator(), g = ctx.createGain(), t0 = ctx.currentTime + t;
      o.type = 'sine'; o.frequency.value = j === 2 ? 1320 : 880;
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.4, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
      o.connect(g); g.connect(ctx.destination); o.start(t0); o.stop(t0 + 0.25);
    });
  }
})();
