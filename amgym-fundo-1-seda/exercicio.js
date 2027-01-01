/* Tela do exercício: séries com carga e repetições, folha de edição com média e histórico em gráfico,
   cronômetro de descanso com aviso sonoro, boneco da execução, ver no YouTube, trocar exercício e anotações.
   O que se edita fica no aparelho e sobe para a conta. */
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

  /* troca escolhida pela pessoa vale para os próximos treinos */
  window.__ORDEM = function (dow, p) {
    var o = S.ordem[dow]; if (!o || o.length !== p.ex.length) return p.ex.map(function (_, i) { return i; });
    return o.slice();
  };
  window.__TROCA = function (x) {
    var t = S.troca[x.id]; if (!t) return x;
    var c = cat(t); return { id: t, n: c ? c[1] : window.Cat.nome(t), p: x.p, trocado: true };
  };

  /* peso do corpo: carga 0. A carga dos outros vem da conta da pessoa; este arquivo é público e não traz carga de ninguém */
  var BASE = { barra_fixa: 0, elevacao_pernas: 0 };
  /* barra olímpica de 20 kg; rosca com barra W de 10 kg */
  var BARRA = { supino_reto_barra: 20, remada_curvada: 20, agachamento_livre: 20, levantamento_terra: 20, rosca_direta: 10 };
  var ANILHAS = [25, 20, 15, 10, 5, 2.5, 1.25];
  function anilhas(id, kg) {
    var b = BARRA[id]; if (!b || kg === null) return '';
    var lado = (kg - b) / 2; if (lado < 0) return 'Abaixo do peso da barra (' + b + ' kg).';
    if (lado === 0) return 'Só a barra de ' + b + ' kg.';
    var out = [], r = lado;
    ANILHAS.forEach(function (a) { var q = Math.floor(r / a + 1e-9); if (q) { out.push(q + ' × ' + String(a).replace('.', ',')); r = Math.round((r - q * a) * 100) / 100; } });
    return 'Barra de ' + b + ' kg + de cada lado: ' + out.join(' + ') + (r > 0 ? ' (sobra ' + n(r) + ' kg)' : '');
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

  window.__redesenhaEx = function () { if (at && at.f !== undefined && !V.hidden) abreEx(at.i, false); };
  function abreEx(i, rolarTopo) {
    var k = window.__diaAtual, d = new Date(k + 'T12:00:00'), p = T.planoDe(d.getDay()), x = p.ex[i], tr = window.__TROCA(x);
    var f = faixa(x.p), c = cat(tr.id);
    at = { k: k, i: i, p: p, x: x, tr: tr, f: f, hist: f ? historico(tr.id, x.p, k) : [] };
    var esc = window.Cat.esc;
    var musc = c ? c[2].map(function (m) { return NOME[m]; }).join(', ') : (NOME[tr.mu] || window.Cat.musculoTxt(tr.id));
    var h = '<button type="button" class="voltar" id="voltar-ex"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>' + esc(p.n) + '</button>' +
      '<h2 class="titulo-aba titulo-ex">' + esc(tr.n) + '</h2>' +
      '<div class="' + esc(p.c) + ' ex-cab"><span class="etq"><i class="dot" aria-hidden="true"></i>' + esc(musc) + '</span><span class="ex-faixa">' + esc(window.__padraoEx ? window.__padraoEx.plano(x, tr.id, k) : x.p) + '</span>' +
      (tr.trocado ? '<span class="ex-faixa">trocado por você</span>' : '') + '</div>' +
      (tr.q ? '<p class="ex-q motivo">' + esc(tr.q) + '</p>' : '');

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

    h += '<div class="gt">Execução</div><div class="demo"><img src="' + esc(window.Cat.imagem(tr.id)) + '" alt="Demonstração: ' + esc(tr.n) + '"></div>' +
      '<div class="duas"><a class="bt-sec" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=' + encodeURIComponent(tr.n + ' execução correta') + '">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>Ver execução</a>' +
      '<button type="button" class="bt-sec" id="trocar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/></svg>Trocar exercício</button></div>';

    var nk = tr.id + '|' + k;
    h += '<div class="gt">Anotações</div><div class="grp nota">' +
      '<div class="chips">' + ['Dormi mal', 'Comi mal', 'Pouca energia', 'Dor ou desconforto', 'Me senti forte'].map(function (t) {
        return '<button type="button" class="chip" data-t="' + t + '">' + t + '</button>'; }).join('') + '</div>' +
      '<textarea id="nota" rows="3" placeholder="Por exemplo: peguei menos peso porque dormi cinco horas">' + window.Cat.esc(notaDe(nk)) + '</textarea>' +
      '<p class="salvo" id="nota-salva" aria-live="polite"></p></div>';

    V.innerHTML = h;
    document.getElementById('vista-dia').hidden = true;
    V.hidden = false; V.classList.toggle('quieta', rolarTopo === false); /* marcar série refaz a tela sem repetir a entrada */
    if (rolarTopo !== false) { V.classList.remove('entra'); void V.offsetWidth; V.classList.add('entra'); }
    if (rolarTopo !== false) window.scrollTo(0, 0);
    ligaEx(); acorda();
  }

  /* aquecimento: no primeiro exercício do dia e nos de barra, 50% x 8 e 70% x 4 da meta da 1ª série */
  function aquecimento() {
    var ordem = window.__ORDEM(new Date(at.k + 'T12:00:00').getDay(), at.p);
    if (BASE[at.tr.id] === 0 || (ordem[0] !== at.i && !BARRA[at.tr.id])) return '';
    var m = meta(0)[0], pas = m === null ? 0 : passo(m), feitas = S.aq[at.tr.id + '|' + at.k] || [];
    var linhas = cab('Aq.') + [[0.5, 8], [0.7, 4]].map(function (q, j) {
      var kg = m === null ? ['metade da carga', '70% da carga'][j] : Math.max(pas, Math.round(m * q[0] / pas) * pas); /* sem carga conhecida: por extenso, sem número inventado */
      return linha(m === null ? ' aq livre' : ' aq', 'data-aq="' + j + '"', j + 1, Math.round(q[0] * 100) + '%', kg, q[1], feitas[j], 'Marcar o aquecimento ' + (j + 1) + ' como feito');
    }).join('');
    return '<div class="gt">Aquecimento</div><div class="grp series-ex" id="aquec">' + linhas + '</div>';
  }
  function nSeries() { var hoje = regDe(at.tr.id, at.k) || []; return Math.max(at.f.n, hoje.length, (S.meta[at.tr.id] || []).length); }
  function ultima() { for (var j = at.hist.length - 1; j >= 0; j--) if (!at.hist[j].hoje) return at.hist[j]; return null; }
  /* meta da série: a que a pessoa fixou ou, sem ela, a progressão dupla sobre a última vez
     (bateu o topo da faixa, sobe a carga e volta ao começo da faixa; senão, uma repetição a mais) */
  function meta(i) {
    var m = (S.meta[at.tr.id] || [])[i]; if (m && m[0] !== null) return m;
    var u = ultima();
    if (!u) { /* sem histórico: a carga que a pessoa já usou hoje ou, antes dela, vazia; nunca inventada */
      var hj = (regDe(at.tr.id, at.k) || []).filter(Boolean).pop();
      return [BASE[at.tr.id] === 0 ? 0 : hj ? hj[0] : null, at.f.lo];
    }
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
      '<span class="s-ant">' + ant + '</span><span class="s-kg">' + (kg === null ? '—' : kg === 0 ? 'corpo' : typeof kg === 'string' ? kg : n(kg)) + '</span><span class="s-rep">' + rep + '</span></button>' +
      '<button type="button" class="s-ok" ' + attr + ' data-ok="1" aria-pressed="' + !!feita + '" aria-label="' + rotOk + '">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button></div>';
  }
  /* prévia Titânio: o controle de passo da Sugestão lê e fixa a meta da série por aqui */
  window.__exAberto = function () { return at && at.f !== undefined ? { id: at.tr.id, meta: meta, total: nSeries, passo: passo } : null; };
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
  var ultimoToque = {};
  function marcaSerie(i) {
    var chave = at.tr.id + '|' + at.k + '|' + i, agora = Date.now();
    if (window.Nucleo && window.Nucleo.toqueDobrado(ultimoToque[chave], agora)) return; /* ignora toque dobrado de mão suada */
    ultimoToque[chave] = agora;
    if (!(regDe(at.tr.id, at.k) || [])[i] && cat(at.tr.id) && !ultima() && meta(i)[0] === null) { abreSerie(i, 'hoje'); return; } /* sem carga conhecida: pede, não grava */
    var r = (S.reg[at.tr.id] = S.reg[at.tr.id] || {}), dia = r[at.k] = (r[at.k] || regDe(at.tr.id, at.k) || []).slice();
    var feita = !!dia[i], antes = G.feitas(at.k);
    if (!feita) antesDeMarcar();
    if (feita) dia[i] = null; else { G.carimba(at.k, at.p); dia[i] = meta(i).slice(0, 2); recorde(dia[i]); }
    while (dia.length && !dia[dia.length - 1]) dia.pop();
    if (feita) desconclui();
    fechaConta(antes, false); grava(); toque();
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
    var rot = nx === null ? 'Concluir treino' : 'Concluir e ir para ' + window.Cat.esc(window.__TROCA(at.p.ex[nx]).n.toLowerCase());
    return '<button type="button" class="comecar concluir' + (feito ? ' ja' : '') + '" id="concluir">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' + rot + '</button>';
  }
  /* desmarcou a última série da posição: o exercício deixa de estar concluído, senão valeria as previstas como o concluído sem marcar */
  function desconclui() {
    var da = posicao();
    if (!S.carimbo[at.k] || da.marcadas) return;
    if ((S.semSeries || {})[da.chave]) { delete S.semSeries[da.chave]; return; }
    da.ids.forEach(function (i) { if (S.concluido) delete S.concluido[i + '|' + at.k]; });
  }
  /* concluído sem marcar série e depois tocado por engano: desmarcar devolve ao que era, mesmo com o app fechado no meio */
  function antesDeMarcar() {
    var da = posicao();
    if (!da.marcadas && da.ids.some(function (x) { return window.__concluido(x, at.k); })) (S.semSeries = S.semSeries || {})[da.chave] = 1;
  }
  /* substituto que não é outro exercício do dia ocupa a posição do original */
  function substitui() {
    var id = at.tr.id; return id !== at.x.id && !at.p.ex.some(function (x) { return x !== at.x && (x.id === id || window.__TROCA(x).id === id); });
  }
  function posicao() {
    var car = S.carimbo[at.k], da = window.Personal.posicaoDe(car, at.tr.id);
    if (da === at.tr.id && substitui()) da = at.x.id;
    var ids = [da].concat(Object.keys((car && car.posicao) || {}).filter(function (i) { return car.posicao[i] === da; }));
    if (ids.indexOf(at.tr.id) < 0) ids.push(at.tr.id);
    return { chave: da + '|' + at.k, ids: ids, marcadas: ids.some(function (i) { return ((S.reg[i] || {})[at.k] || []).some(Boolean); }) };
  }
  /* depois de marcar, desmarcar ou concluir: guarda as previstas do exercício concluído e do que passou delas (é o que a
     conta de personal.js lê) e fecha ou reabre o dia. Dia que já estava Feito com séries faltando, de antes da v17, fica.
     Dia Feito que reabriu volta a Feito quando a contagem volta ao total. */
  function fechaConta(antes, ultimo) {
    var car = S.carimbo[at.k]; if (!car) return;
    var id = at.tr.id, orig = at.x.id, n = window.Personal.series({ ex: [at.x] }), s = car.series || {}, pos = car.posicao || {};
    if (substitui()) pos[id] = orig;
    if (Object.keys(pos).length) car.posicao = pos;
    var da = window.Personal.posicaoDe(car, id), todosDa = [da].concat(Object.keys(pos).filter(function (i) { return pos[i] === da; })), marcadas = 0;
    todosDa.forEach(function (i) { delete s[i]; marcadas += ((S.reg[i] || {})[at.k] || []).filter(Boolean).length; });
    if (marcadas > n || todosDa.some(function (i) { return window.__concluido(i, at.k); })) s[id] = n;
    if (Object.keys(s).length) car.series = s; else delete car.series;
    var todos = at.p.ex.every(function (x) { return window.__concluido(window.__TROCA(x).id, at.k); }), feitas = G.feitas(at.k);
    if (window.Personal.encerra(todos, ultimo || car.reaberto, feitas, car.total)) { S.feitoEm[at.k] = 1; delete car.reaberto; }
    else if (antes >= car.total && feitas < car.total && S.feitoEm[at.k]) { delete S.feitoEm[at.k]; car.reaberto = 1; }
  }
  /* o segundo toque de um toque duplo em Concluir cairia no que acabou de abrir: o próximo exercício ou o resumo */
  var semToque = 0;
  document.addEventListener('click', function (ev) { if (ev.isTrusted !== false && Date.now() < semToque) { ev.stopPropagation(); ev.preventDefault(); } }, true);
  function concluir() {
    var antes = G.feitas(at.k);
    G.carimba(at.k, at.p);
    S.concluido = S.concluido || {}; S.concluido[at.tr.id + '|' + at.k] = 1;
    if (S.semSeries) delete S.semSeries[posicao().chave];
    var nx = proximo();
    if (S.carimbo[at.k]) fechaConta(antes, nx === null); else S.feitoEm[at.k] = 1;
    grava(); toque();
    if (nx === null) abreResumo(); else abreEx(nx);
    semToque = Date.now() + 600;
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
    if (window.Vendo) nota.readOnly = true;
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
  var sumindo = null;
  function abreFolha(html) {
    clearTimeout(sumindo);   /* folha aberta logo depois de outra fechar: o fim da primeira não esconde a segunda */
    F.innerHTML = '<div class="folha-alca" aria-hidden="true"></div><button type="button" class="folha-x" id="folha-x" aria-label="Fechar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' + html;
    F.hidden = false; FF.hidden = false;
    requestAnimationFrame(function () { F.classList.add('aberta'); FF.classList.add('aberta'); });
    document.body.style.overflow = 'hidden';
    document.getElementById('folha-x').addEventListener('click', fechaFolha);
  }
  function fechaFolha() {
    F.classList.remove('aberta'); FF.classList.remove('aberta'); document.body.style.overflow = '';
    sumindo = setTimeout(function () { F.hidden = true; FF.hidden = true; }, window.Movimento.ms('--dur-folha-sai') + 20);
  }
  FF.addEventListener('click', fechaFolha);
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && !F.hidden) fechaFolha(); });
  /* confirmação dentro do app (o WebView da casca pode não mostrar o confirm do navegador) */
  window.__confirma = function (titulo, texto, botao, fn) {
    abreFolha('<h3 class="folha-t" id="folha-t">' + titulo + '</h3><p class="folha-sub">' + texto + '</p>' +
      '<button type="button" class="comecar salvar perigo" id="cf-ok">' + botao + '</button><button type="button" class="bt-sec cf-nao" id="cf-nao">Cancelar</button>');
    document.getElementById('cf-ok').addEventListener('click', function () { fechaFolha(); fn(); });
    document.getElementById('cf-nao').addEventListener('click', fechaFolha);
  };
  /* outra aba gravou: refaz a tela do exercício; com janela aberta ou texto sendo digitado, só as linhas das séries */
  window.__redesenhaEx = function (digitando) {
    if (V.hidden || !at || !at.x) return;
    if (digitando || !F.hidden) {
      if (!at.f) return;
      at.hist = historico(at.tr.id, at.x.p, at.k);
      document.getElementById('series-ex').innerHTML = linhasSeries();
      return;
    }
    var p = T.planoDe(new Date(at.k + 'T12:00:00').getDay()), x = p && p.ex[at.i];
    if (x && x.id === at.x.id) abreEx(at.i, false); else fechaEx();
  };
  window.__folha = { abre: abreFolha, fecha: fechaFolha };
  window.__fechaTudo = function () { if (!F.hidden) fechaFolha(); if (!V.hidden) { V.hidden = true; pinta(); solta(); } };

  /* série: editar hoje ou a meta, média, recorde, gráfico e lista por data */
  function abreSerie(i, modo, rolaHist) {
    var hoje = regDe(at.tr.id, at.k) || [], u = ultima();
    var val = modo === 'meta' ? meta(i).slice() : (hoje[i] || (u && u.s[i]) || meta(i)).slice(); if (val[0] === null && (u || hoje[i])) val[0] = 0;
    var pts = at.hist.map(function (s) { return { d: s.d, v: s.s[i], hoje: s.hoje }; }).filter(function (p) { return p.v; });
    var ant = pts.filter(function (p) { return !p.hoje; }).slice(-8);
    var mKg = ant.reduce(function (a, p) { return a + p.v[0]; }, 0) / (ant.length || 1);
    var mRep = ant.reduce(function (a, p) { return a + p.v[1]; }, 0) / (ant.length || 1);
    var rec = pts.reduce(function (a, p) { return p.v[0] > a[0] || (p.v[0] === a[0] && p.v[1] > a[1]) ? p.v : a; }, [0, 0]);

    var abas = ''; for (var j = 0; j < nSeries(); j++) abas += '<button type="button" data-s="' + j + '" aria-pressed="' + (j === i) + '">' + (j + 1) + 'ª série<i class="flash" aria-hidden="true"></i></button>';
    var h = '<h3 class="folha-t" id="folha-t">' + window.Cat.esc(at.tr.n) + '</h3>' +
      '<div class="pilula folha-series" role="group" aria-label="Escolher a série">' + abas + '</div>' +
      '<div class="pilula modo" role="group" aria-label="O que editar">' +
      '<button type="button" data-m="hoje" aria-pressed="' + (modo === 'hoje') + '">Hoje<i class="flash" aria-hidden="true"></i></button>' +
      '<button type="button" data-m="meta" aria-pressed="' + (modo === 'meta') + '">Meta<i class="flash" aria-hidden="true"></i></button></div>' +
      '<div class="passos">' + passoHtml('kg', 'Carga', val[0]) + passoHtml('rep', 'Repetições', val[1]) + '</div>' +
      (BARRA[at.tr.id] ? '<p class="anilhas" id="anilhas">' + anilhas(at.tr.id, val[0]) + '</p>' : '') +
      (modo === 'hoje' ? '<div class="esforco"><span class="p-r">Quão pesada foi? <span class="esf-dica">1 leve, 10 no limite</span></span><div class="esf-l" role="group" aria-label="Esforço de 1 a 10">' +
        [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (e) { return '<button type="button" data-e="' + e + '" aria-pressed="' + (val[2] === e) + '">' + e + '</button>'; }).join('') + '</div></div>' : '') +
      '<p class="erro-serie" id="serie-erro" role="alert"></p>' +
      '<button type="button" class="comecar salvar" id="salvar-serie">' + (modo === 'meta' ? 'Salvar meta da ' + (i + 1) + 'ª série' : 'Salvar ' + (i + 1) + 'ª série') + '</button>' +
      '<div class="kpis tres resumo"><div class="kpi fixo"><span class="v">' + (BASE[at.tr.id] === 0 ? '—' : n(mKg)) + '</span><span class="r">kg, média</span></div>' +
      '<div class="kpi fixo"><span class="v">' + n(mRep) + '</span><span class="r">rep, média</span></div>' +
      '<div class="kpi fixo"><span class="v">' + (rec[0] === 0 ? rec[1] : n(rec[0])) + '</span><span class="r"><i class="dot f-losango" aria-hidden="true"></i>' + (rec[0] === 0 ? 'rep, recorde' : 'kg, recorde') + '</span></div></div>' +
      '<div class="gt" id="hist-t">Histórico da ' + (i + 1) + 'ª série</div><div class="' + at.p.c + '">' + grafico(pts, mKg, rec) + '</div>' +
      '<ol class="grp hist">' + pts.slice().reverse().map(function (p, q) {
        var r = p.v[0] === rec[0] && p.v[1] === rec[1], nt = notaDe(at.tr.id + '|' + p.d), a = pts[pts.length - 2 - q];
        var dk = a ? Math.round((p.v[0] - a.v[0]) * 10) / 10 : 0, dr = a ? p.v[1] - a.v[1] : 0, dir = dk || dr;
        var mud = !a ? '' : !dir ? 'igual' : '<i class="dot f-triangulo ' + (dir > 0 ? 'c-verde' : 'c-vermelho vira') + '" aria-hidden="true"></i>' + (dk ? (dk > 0 ? '+' : '') + n(dk) + ' kg' : (dr > 0 ? '+' : '') + dr + ' rep');
        return '<li class="h-lin' + (p.hoje ? ' hoje' : '') + '"><span class="h-d">' + (p.hoje ? 'Hoje' : dataTxt(p.d)) + '</span>' +
          '<span class="h-v"><b>' + kgTxt(p.v[0]) + '</b> × ' + p.v[1] + (p.v[2] ? '<span class="h-e">esforço ' + p.v[2] + '</span>' : '') + '</span>' +
          '<span class="h-m">' + (r ? '<i class="dot f-losango" aria-hidden="true"></i>Recorde' : mud) + '</span>' + (nt ? '<span class="h-nt">' + window.Cat.esc(nt) + '</span>' : '') + '</li>';
      }).join('') + '</ol>';
    abreFolha(h);
    ligaGrafico(pts);
    if (rolaHist) setTimeout(function () { document.getElementById('hist-t').scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 300);

    F.querySelectorAll('.folha-series button').forEach(function (b) { b.addEventListener('click', function () { troca(function () { abreSerie(+b.dataset.s, modo); }); }); });
    F.querySelectorAll('.modo button').forEach(function (b) { b.addEventListener('click', function () { troca(function () { abreSerie(i, b.dataset.m); }); }); });
    var ruim = { kg: val[0] === null }, campos = {}, erro = document.getElementById('serie-erro');
    function confere(campo, ok) { ruim[campo] = !ok; campos[campo].setAttribute('aria-invalid', !ok); if (ok) erro.textContent = ''; }
    F.querySelectorAll('.passo').forEach(function (bl) {
      var campo = bl.dataset.c, out = campos[campo] = bl.querySelector('.p-v');
      bl.querySelectorAll('button').forEach(function (b) {
        b.addEventListener('click', function () {
          var dir = +b.dataset.d;
          if (campo === 'kg') val[0] = Math.min(500, Math.max(0, Math.round((val[0] + dir * passo(val[0] || 10)) * 10) / 10));
          else val[1] = Math.min(100, Math.max(1, val[1] + dir));
          out.value = campo === 'kg' ? n(val[0]) : val[1]; confere(campo, true);
          var an = document.getElementById('anilhas'); if (an && campo === 'kg') an.textContent = anilhas(at.tr.id, val[0]);
          out.classList.remove('liga'); void out.offsetWidth; out.classList.add('liga');
        });
      });
      /* digitar: vírgula ou ponto; teto de 500 kg e 100 repetições, porque "625" no lugar de "62,5" viraria recorde falso. Fora disso não se salva */
      out.addEventListener('focus', function () { out.select(); });
      out.addEventListener('input', function () {
        var t = String(out.value).trim(), v = parseFloat(t.replace(',', '.'));
        var ok = campo === 'kg' ? /^\d+([.,]\d+)?$/.test(t) && v <= 500 : /^\d+$/.test(t) && v >= 1 && v <= 100;
        confere(campo, ok);
        var an = document.getElementById('anilhas'); if (an && campo === 'kg') an.textContent = ok ? anilhas(at.tr.id, Math.round(v * 100) / 100) : '';
        if (!ok) return;
        if (campo === 'kg') val[0] = Math.round(v * 100) / 100; else val[1] = v;
      });
      out.addEventListener('blur', function () { if (!ruim[campo]) out.value = campo === 'kg' ? n(val[0]) : val[1]; });
    });
    F.querySelectorAll('.esf-l button').forEach(function (b) {
      b.addEventListener('click', function () {
        val[2] = +b.dataset.e;
        F.querySelectorAll('.esf-l button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      });
    });
    document.getElementById('salvar-serie').addEventListener('click', function () {
      var mau = ruim.kg ? 'kg' : ruim.rep ? 'rep' : null;
      if (mau) { erro.textContent = mau === 'kg' ? 'A carga vai de 0 a 500 kg.' : 'As repetições são um número inteiro de 1 a 100.'; campos[mau].focus(); return; }
      if (modo === 'meta') {
        var m = (S.meta[at.tr.id] = S.meta[at.tr.id] || []); for (var j = 0; j < nSeries(); j++) if (!m[j]) m[j] = meta(j);
        m[i] = val.slice(0, 2);
      } else {
        var antes = G.feitas(at.k);
        antesDeMarcar(); recorde(val); G.carimba(at.k, at.p);
        var r = (S.reg[at.tr.id] = S.reg[at.tr.id] || {}), dia = (r[at.k] = (r[at.k] || regDe(at.tr.id, at.k) || []).slice()); dia[i] = val.slice();
        fechaConta(antes, false);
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
      '<input class="p-v p-in" type="text" inputmode="' + (c === 'kg' ? 'decimal' : 'numeric') + '" enterkeyhint="done" aria-label="' + rot + '" value="' + (v === null ? '' : c === 'kg' ? n(v) : v) + '">' +
      '<button type="button" data-d="1" aria-label="Aumentar ' + rot.toLowerCase() + '">+</button></div>' +
      '<span class="p-u">' + (c === 'kg' ? 'kg' : 'rep') + '</span></div>';
  }

  /* gráfico único: repetições em barras ao fundo e carga em linha por cima, com a média tracejada.
     As barras não têm eixo próprio: cada uma traz o número escrito, e tocar numa data mostra tudo daquele dia. */
  function grafico(pts, mKg, rec) {
    if (!pts.length) return '';
    var W = 330, L = 30, R = 10, T0 = 22, H = 172, B = H - 20, np = pts.length;
    var passoX = (W - L - R) / np, xs = function (j) { return L + passoX * (j + 0.5); };
    var kgs = pts.map(function (p) { return p.v[0]; }), mn = Math.min.apply(0, kgs), mx = Math.max.apply(0, kgs);
    if (mx === mn) { mx += 2.5; mn = Math.max(0, mn - 2.5); }
    var pad = (mx - mn) * 0.3; mn = Math.max(0, mn - pad); mx += pad * 0.6;
    var y1 = function (v) { return T0 + (1 - (v - mn) / (mx - mn)) * (B - T0 - 26); };
    var rmx = Math.max.apply(0, pts.map(function (p) { return p.v[1]; })) * 1.05;
    var y2 = function (v) { return B - v / rmx * (B - T0 - 30); };
    var bw = Math.max(4, Math.min(14, passoX * 0.62)), rotula = passoX >= 15;
    var g = '<svg class="graf hist-g" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Carga e repetições por treino">' +
      '<defs><linearGradient id="hist-d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".38"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>';
    [mn + (mx - mn) * 0.25, mn + (mx - mn) * 0.75].forEach(function (v) {
      var r = Math.round(v / 2.5) * 2.5; g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y1(r) + '" y2="' + y1(r) + '" class="g-grade evo-t"/><text x="' + (L - 5) + '" y="' + (y1(r) + 3.5) + '" class="g-eixo" text-anchor="end">' + n(r) + '</text>';
    });
    pts.forEach(function (p, j) {
      g += '<rect x="' + (xs(j) - bw / 2) + '" y="' + y2(p.v[1]) + '" width="' + bw + '" height="' + (B - y2(p.v[1])) + '" rx="2.5" class="g-barra' + (p.hoje ? ' hoje' : '') + '"/>';
      if (rotula) g += '<text x="' + xs(j) + '" y="' + (B - 4) + '" class="g-val" text-anchor="middle">' + p.v[1] + '</text>';
    });
    if (at && BASE[at.tr.id] !== 0) g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y1(mKg) + '" y2="' + y1(mKg) + '" class="g-media"/>';
    g += '<line x1="' + L + '" x2="' + L + '" y1="' + T0 + '" y2="' + B + '" class="evo-eixo"/><line x1="' + L + '" x2="' + (W - R) + '" y1="' + B + '" y2="' + B + '" class="evo-eixo"/>';
    var linhaPts = pts.map(function (p, j) { return xs(j) + ',' + y1(p.v[0]); }).join(' ');
    if (np > 1 && mx > 0) g += '<polygon class="evo-area" fill="url(#hist-d)" points="' + xs(0) + ',' + B + ' ' + linhaPts + ' ' + xs(np - 1) + ',' + B + '"/>';
    g += '<polyline class="g-linha" points="' + linhaPts + '"/>';
    (np > 1 ? [0, np - 1] : [0]).forEach(function (j) {
      g += '<text x="' + xs(j) + '" y="' + (y1(pts[j].v[0]) - 9) + '" class="evo-v" text-anchor="' + (np < 2 ? 'middle' : j ? 'end' : 'start') + '">' + kgTxt(pts[j].v[0]) + '</text>';
    });
    pts.forEach(function (p, j) {
      var r = p.v[0] === rec[0] && p.v[1] === rec[1];
      g += r ? '<rect x="' + (xs(j) - 4.5) + '" y="' + (y1(p.v[0]) - 4.5) + '" width="9" height="9" transform="rotate(45 ' + xs(j) + ' ' + y1(p.v[0]) + ')" class="g-rec"/>'
        : '<circle cx="' + xs(j) + '" cy="' + y1(p.v[0]) + '" r="' + (p.hoje ? 4.5 : 3) + '" class="g-pt' + (p.hoje ? ' hoje' : '') + '"/>';
    });
    var cada = Math.ceil(np / 5);
    pts.forEach(function (p, j) {
      if ((np - 1 - j) % cada === 0) { var d = new Date(p.d + 'T12:00:00'); g += '<line x1="' + xs(j) + '" x2="' + xs(j) + '" y1="' + T0 + '" y2="' + B + '" class="g-grade evo-t"/><text x="' + xs(j) + '" y="' + (H - 5) + '" class="g-eixo" text-anchor="middle">' + (p.hoje ? 'hoje' : d.getDate() + '/' + (d.getMonth() + 1)) + '</text>'; }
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

  /* resumo do treino de um dia: séries feitas, o que cada exercício fez série a série e a carga média contra a vez
     anterior. Entra tudo que foi feito no dia, também no exercício que depois foi trocado ou saiu do plano.
     Abre no fim do treino e pelo calendário do Progresso (origem 'progresso') */
  /* carga média das séries (0 = peso do corpo) e repetições somadas */
  function medida(ss) {
    var c = (ss || []).filter(Boolean); if (!c.length) return null;
    return { kg: window.Personal.mediaCarga(c) || 0, rep: c.reduce(function (a, z) { return a + z[1]; }, 0) };
  }
  /* sobe pela carga média; com a mesma carga, pelas repetições */
  function compara(cur, ant) {
    if (!cur) return { txt: '', est: 'sem registro', dir: null };
    var carga = cur.kg ? n(cur.kg) + ' kg' : 'Corpo';
    if (!ant) return { txt: 'Média ' + carga.toLowerCase(), est: 'primeira vez', dir: null };
    if (cur.kg !== ant.kg) return { txt: 'Média ' + (ant.kg ? n(ant.kg) : 'corpo') + ' → <b>' + carga.toLowerCase() + '</b>', est: cur.kg > ant.kg ? 'subiu' : 'caiu', dir: cur.kg > ant.kg ? 1 : -1 };
    var d = cur.rep - ant.rep;
    return { txt: (cur.kg ? 'Média ' + carga + ' · ' : '') + ant.rep + ' → <b>' + cur.rep + ' rep</b>', est: d > 0 ? 'subiu' : d < 0 ? 'caiu' : 'igual', dir: d > 0 ? 1 : d < 0 ? -1 : 0 };
  }
  function abreResumo(origem) {
    var d = new Date(at.k + 'T12:00:00'), p = at.p, ordem = window.__ORDEM(d.getDay(), p);
    var sF = 0, sT = 0, recs = 0, linhas = '', subiram = 0, comparaveis = 0, vistos = {};
    function linha(tr, f) {
      vistos[tr.id] = 1;
      var hist = historico(tr.id, '', at.k), hoje = (regDe(tr.id, at.k) || []).filter(Boolean), ant = hist.filter(function (s) { return !s.hoje; });
      var best = ant.reduce(function (a, s) { return Math.max(a, Math.max.apply(0, s.s.map(function (z) { return z[0]; }))); }, 0);
      if (ant.length >= 2 && hoje.some(function (z) { return z[0] > best; })) recs++;
      if (f) { sT += f.n; sF += hoje.length; }
      var c = compara(medida(hoje), ant.length ? medida(ant[ant.length - 1].s) : null);
      if (c.dir !== null) { comparaveis++; if (c.dir > 0) subiram++; }
      linhas += '<li class="h-lin res2"><span class="r-n">' + window.Cat.esc(tr.n) + '</span>' + (c.txt ? '<span class="r-m">' + c.txt + '</span>' : '') +
        '<span class="r-s">' + (window.__padraoEx.feitas(tr.id, at.k) || 'Sem série registrada') + '</span>' +
        '<span class="r-c">' + (c.dir === null || !c.dir ? '' : '<i class="dot f-triangulo ' + (c.dir > 0 ? 'c-verde' : 'c-vermelho vira') + '" aria-hidden="true"></i>') + c.est + '</span></li>';
    }
    var outro = !!T.registro(at.k, p);   /* o treino daquele dia não é mais o do plano: o que o plano novo trouxe fica fora */
    ordem.forEach(function (i) {
      var x = p.ex[i], f = faixa(x.p), tr = window.__TROCA(x);
      if (f && !(outro && !regDe(tr.id, at.k) && !window.__concluido(tr.id, at.k))) linha(tr, f);
    });
    Object.keys(S.reg).forEach(function (id) {
      if (vistos[id] || !regDe(id, at.k)) return;
      var x = p.ex.filter(function (y) { return y.id === id; })[0], c = cat(id);
      linha({ id: id, n: x ? x.n : c ? c[1] : window.Cat.nome(id) }, null);
    });
    var par = G.parcial(at.k);
    if (S.carimbo[at.k]) { sT = S.carimbo[at.k].total; sF = Math.min(G.feitas(at.k), sT); }
    var nome = G.nomeDo(at.k, p), h = '<h3 class="folha-t" id="folha-t">' + window.Cat.esc(/^treino\b/i.test(nome) ? nome : 'Treino de ' + nome.toLowerCase()) + '</h3>' +
      '<p class="folha-sub">' + dataTxt(at.k) + '</p>' +
      '<div class="kpis tres resumo"><div class="kpi fixo"><span class="v">' + sF + ' de ' + sT + '</span><span class="r">séries feitas</span></div>' +
      '<div class="kpi fixo"><span class="v">' + (comparaveis ? subiram + ' de ' + comparaveis : '—') + '</span><span class="r"><i class="dot f-triangulo c-verde" aria-hidden="true"></i>subiram</span></div>' +
      '<div class="kpi fixo"><span class="v">' + recs + '</span><span class="r"><i class="dot f-losango c-amarelo" aria-hidden="true"></i>recordes</span></div></div>' +
      (par ? '<p class="dica"><i class="dot f-meio c-amarelo" aria-hidden="true"></i><span>Treino não concluído: o dia fica como Parcial.</span></p>' : '') +
      '<div class="gt">Por exercício</div><ol class="grp hist">' + linhas + '</ol>' +
      '<p class="nota-media">Repetições e carga de cada série. Embaixo, a carga média contra a vez anterior.</p>' +
      '<button type="button" class="comecar salvar" id="res-ok">' + (origem === 'progresso' ? 'Abrir o dia' : 'Voltar ao dia') + '</button>';
    abreFolha(h);
    document.getElementById('res-ok').addEventListener('click', function () {
      fechaFolha();
      if (origem === 'progresso') window.__abreDia(at.k); else fechaEx();
    });
  }
  window.__abreResumo = function (k, origem) {
    var d = new Date(k + 'T12:00:00'), p = T.planoDe(d.getDay()); if (!p) return;
    at = { k: k, i: 0, p: p, tr: {} }; abreResumo(origem);   /* sem exercício aberto: o descanso que corre consulta at.tr */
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

  /* trocar exercício: relações do servidor (tipo, grau, o que perde, o que ganha), filtro por equipamento.
     A carga nunca é copiada sem aviso; o histórico guarda o exercício planejado e o executado. */
  function abreTroca() {
    window.TrocaUI.abrir({ at: at, abreFolha: abreFolha, fechaFolha: fechaFolha, aplicar: function (id, carga) {
      if (id === at.x.id) delete S.troca[at.x.id]; else S.troca[at.x.id] = id;
      if (carga != null) { var f = at.f || { n: 3, lo: 8 }, m = []; for (var j = 0; j < f.n; j++) m.push([carga, f.lo]); S.meta[id] = m; }
      grava(); fechaFolha();
      window.Cat.item(id).then(function () { abreEx(at.i); });
    } });
  }

  /* ---------- cronômetro de descanso ----------
     Um só para o app inteiro: continua contando ao sair do exercício (aparece numa pílula acima da barra)
     e guarda a hora do fim, então a conta não se perde se o celular dormir. Voltando ao app depois do fim,
     o aviso toca na hora. A tela fica acesa enquanto ele roda, se o ajuste estiver ligado. */
  var cr = S.sessao && S.sessao.cr && S.sessao.cr.fim > Date.now() ? S.sessao.cr : null, tic = null, C = 2 * Math.PI * 54;
  function mmss(s) { return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  function segDe(id, f) { var t = S.gym && S.gym.tempos; return S.desc[id] || S.cfg.desc || (at && at.x && at.x.id === id && at.x.descanso) || (window.Personal.temposValidos(t) ? t.descanso_seg : f && f.hi <= 8 ? 120 : 90); }
  function guardaCr() { S.sessao = S.sessao || {}; S.sessao.cr = cr; grava(); }
  function ligaCron() {
    var box = document.getElementById('cron');
    box.querySelectorAll('.cr-aj').forEach(function (b) {
      b.addEventListener('click', function () {
        var d = +b.dataset.d;
        if (cr && cr.id === at.tr.id) { ajusta(d); return; }
        var s2 = Math.max(15, Math.min(600, +box.dataset.seg + d));
        box.dataset.seg = s2; S.desc[at.tr.id] = s2; grava(); pinta();
      });
    });
    document.getElementById('cr-ini').addEventListener('click', function () { if (cr && cr.id === at.tr.id) paraCron(); else iniciaCron(); });
    pinta();
  }
  /* descanso que cresce: o que entra por cima da base, pelas séries já feitas */
  function somaDesc() {
    if (!S.cfg.descMais || !at) return 0;
    return (S.cfg.descPasso === undefined ? 30 : S.cfg.descPasso) * Math.max(0, (regDe(at.tr.id, at.k) || []).filter(Boolean).length - 1);
  }
  function iniciaCron() {
    somPreparo();
    var box = document.getElementById('cron'), seg = box ? +box.dataset.seg : segDe(at.tr.id, at.f);
    seg += somaDesc();
    cheio = true;
    cr = { fim: Date.now() + seg * 1000, tot: seg * 1000, id: at.tr.id, k: at.k, i: at.i, nome: at.tr.n };
    guardaCr(); acorda(); roda();
  }
  /* descanso em tela cheia por cima do exercício: minimizar devolve a tela e a conta segue no anel e na pílula */
  var CC = document.getElementById('cr-cheio'), cheio = false;
  function ajusta(d) { if (!cr) return; cr.fim += d * 1000; cr.tot = Math.max(15000, cr.tot + d * 1000); guardaCr(); pinta(); }
  if (CC) {
    document.getElementById('cc-min').addEventListener('click', function () { cheio = false; pinta(); });
    document.getElementById('cc-parar').addEventListener('click', function () { paraCron(); });
    document.getElementById('cc-menos').addEventListener('click', function () { ajusta(-15); });
    document.getElementById('cc-mais').addEventListener('click', function () { ajusta(15); });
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
      document.getElementById('cr-t').textContent = mmss(aqui ? resta : +box.dataset.seg + somaDesc());
      document.getElementById('cr-r').textContent = aqui ? 'Parar' : (cr ? 'Outro rodando' : 'Iniciar');
      var prog = document.getElementById('cr-prog');
      prog.style.strokeDasharray = C; prog.style.strokeDashoffset = aqui ? C * (1 - resta * 1000 / Math.max(cr.tot, resta * 1000)) : 0;
    }
    if (CC) {
      CC.hidden = !(cr && cheio);
      if (cr && cheio) {
        document.getElementById('cc-t').textContent = mmss(resta);
        document.getElementById('cc-n').textContent = cr.nome;
        var pc = document.getElementById('cc-prog');
        pc.style.strokeDasharray = C; pc.style.strokeDashoffset = C * (1 - resta * 1000 / Math.max(cr.tot, resta * 1000));
      }
    }
    if (flut) {
      flut.hidden = !cr || aqui || cheio;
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
  document.addEventListener('visibilitychange', function () { if (document.hidden) return; if (cr) passoCr(); if (cr || !V.hidden) acorda(); });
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
