/* AMGYM, aba Treino: a semana e o dia. O plano é de cada conta e vem do servidor depois do
   login (S.plano, por dia da semana, e S.gym.planos, o publicado). Este arquivo é público: nenhum plano mora aqui. */
(function () {
  var G = window.__G, HOJE = G.HOJE, P = window.Personal;
  /* padrão do app para um exercício: quantas séries e o peso médio do último treino; feito, as séries como foram */
  function num(v) { return (Math.round(v * 10) / 10).toString().replace('.', ','); }
  function pesoMedio(id, antesDe) {
    var h = G.hist(id).filter(function (x) { return !antesDe || x.d < antesDe; }), u = h[h.length - 1];
    return u ? P.mediaCarga(u.s) || 0 : null;
  }
  window.__padraoEx = {
    peso: pesoMedio,
    plano: function (x, id, antesDe) {
      var m = /(\d+)\s*×/.exec(x.p); if (!m) return x.p;
      var pm = pesoMedio(id, antesDe);
      return m[1] + (m[1] === '1' ? ' série' : ' séries') + (pm === null ? '' : pm === 0 ? ' · peso do corpo' : ' · ' + num(pm) + ' kg');
    },
    feitas: function (id, k) {
      return (G.reg(id, k) || []).filter(Boolean).map(function (z) { return z[1] + (z[0] ? ' - ' + num(z[0]) + ' kg' : ' rep'); }).join(', ');
    }
  };
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  /* plano em uso no dia: o que está na conta (S.plano, com o que a pessoa editou) ou, sem ele, o último publicado;
     null é dia de descanso ou conta sem plano */
  function planoDe(dow) {
    var ed = G.S.plano[dow], pub = G.S.gym && G.S.gym.planos;
    var p = (ed === undefined && pub ? pub[dow] : ed) || null;
    return p && p.ex && !p.ex.length ? null : p;   /* treino sem exercício não é treino */
  }
  /* conta sem nenhum treino: nem publicado, nem montado por ela */
  function semPlano() { return !G.S.gym && ![0, 1, 2, 3, 4, 5, 6].some(planoDe); }
  /* antes da primeira leitura do servidor não se sabe se há plano */
  function lido() { return !!(window.Sync && window.Sync.estado && window.Sync.estado().desde); }
  /* nada publicado pelo /gym: dia nunca montado é "sem treino"; descanso (null) só o que a pessoa escolheu em "Virar descanso" */
  function semTreino(dow) { return !G.S.gym && G.S.plano[dow] !== null; }
  function avisoSemPlano() { return lido() ? 'Seu treino ainda está sendo montado. Se quiser treinar hoje, toque no dia.' : 'Buscando seu plano.'; }
  window.__TREINO = { HOJE: HOJE, planoDe: planoDe, semPlano: semPlano, semTreino: semTreino, avisoSemPlano: avisoSemPlano, registro: registro };
  var SEM = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  var DIA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  var MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  var MESL = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  var series = P.series;
  /* descanso de cada exercício: o escolhido no app, o do exercício, o publicado ou o padrão */
  function tempos() { var t = G.S.gym && G.S.gym.tempos; return P.temposValidos(t) ? t : null; }
  function minutos(p) {
    var t = tempos();
    return P.minutos(p, function (x) { var m = /-(\d+)/.exec(x.p); return G.S.desc[x.id] || G.S.cfg.desc || x.descanso || (t ? t.descanso_seg : m && +m[1] <= 8 ? 120 : 90); }, t);
  }
  /* dia com registro de um treino que não é mais o do plano: nome, cor e total são os do registro. O registro não guarda a
     cor: vem do plano de mesmo nome e, se ele já não existe, fica neutra */
  function registro(k, p) {
    var c = (G.S.carimbo || {})[k]; if (!c || !G.comecou(k) || (p && p.n === c.nome && series(p) === c.total)) return null;
    var cor = 'registro-neutro';
    [G.S.plano, G.S.gym && G.S.gym.planos, { p: p }].forEach(function (ps) {
      Object.keys(ps || {}).forEach(function (d) { if (ps[d] && ps[d].n === c.nome) cor = ps[d].c; });
    });
    return { n: c.nome, c: cor, total: c.total };
  }
  /* dia passado: com plano publicado, vale o plano daquela data; "não fiz" é marcado, o resto é sem registro */
  function previstoEm(k, p) { return G.S.gym && k < HOJE ? P.previsto(G.S.gym.historico, k) : !!p; }
  function estado(k, p) {
    if (p || previstoEm(k, p) || registro(k, p)) {
      if (G.feito(k)) return ['f-circulo', 'Feito'];
      var par = G.parcial(k);
      if (par) return ['f-meio', 'Parcial', par.feitas + ' de ' + par.total + ' séries'];
    }
    if (G.S.gym && k < HOJE) {
      if (!previstoEm(k, p)) return p ? null : ['f-anel', 'Descanso'];
      if (G.S.falta[k]) return ['f-quadrado', 'Não fiz'];
      return k < G.inicio() ? null : ['f-anel', 'Sem registro'];
    }
    if (!p) return semTreino(new Date(k + 'T12:00:00').getDay()) ? null : ['f-anel', 'Descanso'];
    if (k < G.inicio()) return null;
    if (k < HOJE) return ['f-quadrado', 'Não feito'];
    if (k === HOJE) return ['f-triangulo', 'Hoje'];
    return null;
  }

  function desenhaSemana(desloc) {
    var base = new Date(HOJE + 'T12:00:00');
    base.setDate(base.getDate() - ((base.getDay() + 6) % 7) + desloc * 7);
    var fim = new Date(base); fim.setDate(base.getDate() + 6);
    document.getElementById('periodo').textContent = (desloc === 0 ? 'Esta semana, ' : '') + base.getDate() + ' ' + MES[base.getMonth()] + ' a ' + fim.getDate() + ' ' + MES[fim.getMonth()];
    var vazio = !G.S.gym, html = vazio ? '<li class="folga-dia"><p>' + avisoSemPlano() + '</p>' + (lido() ? '<p>Toque num dia para montar o treino.</p>' : '') + '</li>' : '';
    for (var i = 0; i < 7; i++) {
      var d = new Date(base); d.setDate(base.getDate() + i);
      var k = iso(d), p = planoDe(d.getDay()), cls = 'dia', est = estado(k, p), meio, rg = registro(k, p);
      if (rg) meio = '<span class="etq ' + esc(rg.c) + '"><i class="dot" aria-hidden="true"></i><span>' + esc(rg.n) + '</span></span><span class="m">' + rg.total + ' séries</span>';
      else if (!p) { cls += ' folga'; meio = !semTreino(d.getDay()) ? '<span class="descanso">Descanso</span>' : lido() ? '<span class="sem-treino">Sem treino</span>' : ''; }
      else meio = '<span class="etq ' + esc(p.c) + '"><i class="dot" aria-hidden="true"></i><span>' + esc(G.nomeDo(k, p)) + '</span></span>' +
                  '<span class="m">' + p.ex.length + (p.ex.length === 1 ? ' exercício, ' : ' exercícios, ') + series(p) + ' séries</span>';
      if (k === HOJE) cls += ' hoje';
      html += '<li class="anima" data-css="--i:' + i + '"><button type="button" class="' + cls + '" data-dia="' + k + '">' +
        '<span class="data"><span class="sem">' + SEM[d.getDay()] + '</span><span class="num">' + d.getDate() + '</span></span>' +
        '<span class="meio">' + meio + '</span><span class="est">' + (est ? '<i class="dot ' + est[0] + '" aria-hidden="true"></i>' + est[1] + (est[2] ? '<small>' + est[2] + '</small>' : '') : '') + '</span></button></li>';
    }
    document.getElementById('dias').innerHTML = html;
    seloSemana();
    if (window.__personal) window.__personal.desenha();
  }
  /* selo do cabeçalho: treinos feitos nesta semana contra os planejados */
  function seloSemana() {
    var seg = new Date(HOJE + 'T12:00:00'); seg.setDate(seg.getDate() - ((seg.getDay() + 6) % 7));
    var f = 0, t = 0;
    for (var i = 0; i < 7; i++) { var d = new Date(seg); d.setDate(seg.getDate() + i); var k = iso(d);
      if (previstoEm(k, planoDe(d.getDay())) || ((G.S.carimbo || {})[k] && G.comecou(k))) { t++; if (G.feito(k)) f++; } }
    var selo = document.querySelector('.selo'); if (selo) selo.textContent = f + ' de ' + t + ' treinos na semana';
  }

  /* o bonequinho: frente e costas, músculos do treino acesos na cor dele */
  function corpo(lado, p) {
    var g = '', cheios = P.principais(p, function (id) { return (window.__EXCAT || []).some(function (c) { return c[0] === id; }); });
    window.__CORPO[lado].forEach(function (f) {
      var cls = cheios.indexOf(f.slug) >= 0 ? 'mu on' : p.s.indexOf(f.slug) >= 0 ? 'mu apoio' : (f.slug === 'hair' ? 'mu cabelo' : 'mu');
      Object.keys(f.path).forEach(function (k) { f.path[k].forEach(function (d) { g += '<path class="' + cls + '" d="' + d + '"/>'; }); });
    });
    return '<figure class="corpo-lado"><svg class="corpo-svg" aria-hidden="true"><g>' + g + '</g></svg>' +
      '<figcaption>' + (lado === 'frente' ? 'Frente' : 'Costas') + '</figcaption></figure>';
  }
  function encaixa() {
    document.querySelectorAll('.corpo-svg').forEach(function (s) {
      var b = s.querySelector('g').getBBox(), m = 12;
      s.setAttribute('viewBox', (b.x - m) + ' ' + (b.y - m) + ' ' + (b.width + 2 * m) + ' ' + (b.height + 2 * m));
    });
  }

  /* dia com registro cujo plano virou descanso: o que foi feito nele */
  function feitoNoDia(k, rg, est) {
    var ids = Object.keys(G.S.reg).filter(function (id) { return (G.reg(id, k) || []).some(Boolean); });
    Object.keys(G.S.concluido || {}).forEach(function (c) { var q = c.split('|'); if (G.S.concluido[c] && q[1] === k && ids.indexOf(q[0]) < 0) ids.push(q[0]); });
    return (rg ? '<div class="' + esc(rg.c) + '"><span class="etq grande"><i class="dot" aria-hidden="true"></i>' + esc(rg.n) + '</span>' +
        '<span class="est-dia"><i class="dot ' + est[0] + '" aria-hidden="true"></i>' + est[1] + (est[2] ? ', ' + est[2] : '') + '</span></div>' : '') +
      '<div class="gt">Feito neste dia</div><ol class="exs grp">' + ids.map(function (id) {
        var c = (window.__EXCAT || []).filter(function (x) { return x[0] === id; })[0], n = (G.reg(id, k) || []).filter(Boolean).length;
        return '<li class="ex"><img src="' + esc(window.Cat.imagem(id)) + '" alt="" loading="lazy"><span class="ex-t"><span class="ex-n">' + esc(c ? c[1] : window.Cat.nome(id)) + '</span>' +
          '<span class="ex-p">' + (n ? n + (n === 1 ? ' série' : ' séries') : 'Concluído') + '</span></span></li>';
      }).join('') + '</ol>';
  }
  /* dia passado com registro, ou hoje já Feito: não há o que continuar */
  function verResumo(k) { return G.comecou(k) && (k !== HOJE || G.feito(k)); }
  window.__abreDia = function (k) { abreDia(k); };
  function abreDia(k) {
    var d = new Date(k + 'T12:00:00'), p = planoDe(d.getDay()), est = estado(k, p), rg = registro(k, p), ordem;
    seloSemana();
    var v = document.getElementById('vista-dia');
    var h = '<button type="button" class="voltar" id="voltar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>Semana</button>' +
      '<h2 class="titulo-aba">' + DIA[d.getDay()] + ', ' + d.getDate() + ' de <em>' + MESL[d.getMonth()] + '</em></h2>';
    if (window.__personal && window.__personal.marcavel(k))
      h += '<div class="rodape-dia falta-rodape"><button type="button" class="bt-sec" id="nao-fiz" aria-pressed="' + !!G.S.falta[k] + '">' +
        (G.S.falta[k] ? 'Marcado: não fiz. Toque para desfazer' : 'Não fiz este treino') + '</button></div>';
    if (P.difere(G.S, d.getDay()))
      h += '<div class="grp bloco dif-pub"><p class="dica"><i class="dot f-losango c-amarelo" aria-hidden="true"></i><span>Este dia está diferente do que o personal publicou.</span></p>' +
        '<button type="button" class="bt-sec" id="volta-pub">Voltar ao do personal</button></div>';
    if (!p) {
      h += (G.comecou(k) ? feitoNoDia(k, rg, est) : '<div class="folga-dia"><i class="dot f-anel" aria-hidden="true"></i><p>' + (semTreino(d.getDay()) ? avisoSemPlano() : 'Dia de descanso.') + '</p></div>') +
        '<div class="rodape-dia"><button type="button" class="bt-sec" id="editar-plano">Montar um treino para este dia</button></div>';
    } else {
      h += '<div class="' + esc(rg ? rg.c : p.c) + '"><span class="etq grande"><i class="dot" aria-hidden="true"></i>' + esc(G.nomeDo(k, p)) + '</span>' +
        (est ? '<span class="est-dia"><i class="dot ' + est[0] + '" aria-hidden="true"></i>' + est[1] + (est[2] ? ', ' + est[2] : '') + '</span>' : '') +
        '<div class="corpo">' + corpo('frente', p) + corpo('costas', p) + '</div>' +
        '<div class="kpis tres"><div class="kpi fixo"><span class="v">' + p.ex.length + '</span><span class="r">exercícios</span></div>' +
        '<div class="kpi fixo"><span class="v">' + series(p) + '</span><span class="r">séries</span></div>' +
        '<div class="kpi fixo"><span class="v">' + minutos(p) + '</span><span class="r">' + (tempos() ? 'minutos' : 'minutos, estimado') + '</span></div></div>' +
        P.preparoHtml(p, esc) +
        '<div class="gt gt-acao">Exercícios <span class="n">' + p.ex.length + '</span><span class="acoes-dia"><button type="button" class="reord" id="editar-plano">Editar</button><button type="button" class="reord" id="reordenar" aria-pressed="' + !!window.__reordenando + '">' + (window.__reordenando ? 'Pronto' : 'Reordenar') + '</button></span></div><ol class="exs grp' + (window.__reordenando ? ' reordenando' : '') + '">';
      ordem = window.__ORDEM ? window.__ORDEM(d.getDay(), p) : p.ex.map(function (_, j) { return j; });
      ordem.forEach(function (i, pos) { var x = p.ex[i];
        var tr = window.__TROCA ? window.__TROCA(x) : x;
        h += '<li class="ex anima tocavel-ex" data-css="--i:' + i + '" data-ex="' + i + '" data-parte="' + (window.__concluido && window.__concluido(tr.id, k) ? 1 : (G.reg(tr.id, k) || []).filter(Boolean).length / (parseInt(x.p, 10) || 1)) + '" role="button" tabindex="0"><img src="' + window.Cat.imagem(tr.id) + '" alt="" loading="lazy"><span class="ex-t"><span class="ex-n">' + esc(tr.n) + '</span><span class="ex-p">' + (window.__concluido && window.__concluido(tr.id, k) ? '<i class="dot f-circulo c-verde" aria-hidden="true"></i>Concluído, ' + esc(window.__padraoEx.feitas(tr.id, k) || window.__padraoEx.plano(x, tr.id, k)) : esc(window.__padraoEx.plano(x, tr.id, k))) + (tr.trocado ? ', trocado' : '') + '</span>' + (tr.q ? '<span class="ex-q">' + esc(tr.q) + '</span>' : '') + '</span>' + (window.__reordenando
          ? '<span class="mvs"><button type="button" class="mv" data-pos="' + pos + '" data-dir="-1" aria-label="Subir"' + (pos === 0 ? ' disabled' : '') + '><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg></button>' +
            '<button type="button" class="mv" data-pos="' + pos + '" data-dir="1" aria-label="Descer"' + (pos === ordem.length - 1 ? ' disabled' : '') + '><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button></span>'
          : '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>') + '</li>';
      });
      h += '</ol><div class="rodape-dia"><button type="button" class="comecar">' + (verResumo(k) ? 'Ver o resumo do treino' : G.comecou(k) ? 'Continuar treino' : 'Começar treino') + '</button></div></div>';
    }
    v.innerHTML = h;
    window.__diaAtual = k;
    document.getElementById('vista-semana').hidden = true;
    var jaAberto = !v.hidden; v.hidden = false; v.classList.toggle('quieta', jaAberto); /* redesenho não repete a entrada */ if (!jaAberto) { v.classList.remove('entra'); void v.offsetWidth; v.classList.add('entra'); }
    window.scrollTo(0, 0);
    if (p) encaixa();
    document.getElementById('voltar').addEventListener('click', function () { window.__reordenando = false; desenhaSemana(semAtual); fechaDia(); });
    var nf = document.getElementById('nao-fiz');
    if (nf) nf.addEventListener('click', function () { window.__personal.alternaFalta(k); desenhaSemana(semAtual); abreDia(k); });
    var vp = document.getElementById('volta-pub');
    if (vp) vp.addEventListener('click', function () {
      window.__voltarPublicado(d.getDay(), function () { desenhaSemana(semAtual); abreDia(k); });
    });
    var ep = document.getElementById('editar-plano');
    if (ep) ep.addEventListener('click', function () { window.__reordenando = false; window.__editaPlano(k); });
    var cm = v.querySelector('.comecar');
    if (cm) cm.addEventListener('click', function () {
      if (verResumo(k)) { window.__abreResumo(k); return; }
      /* o primeiro ainda não concluído, na ordem do dia; com todos concluídos, o primeiro */
      var falta = ordem.filter(function (i) { return !window.__concluido(window.__TROCA(p.ex[i]).id, k); });
      var alvo = v.querySelector('[data-ex="' + (falta.length ? falta[0] : ordem[0]) + '"]'); if (alvo) alvo.click();
    });
  }
  function fechaDia() {
    document.getElementById('vista-dia').hidden = true;
    var s = document.getElementById('vista-semana'); s.hidden = false;
    s.classList.remove('entra'); void s.offsetWidth; s.classList.add('entra');
  }

  document.getElementById('dias').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-dia]'); if (b) abreDia(b.dataset.dia);
  });
  /* cartão do preparo: abre a lista; tocar no movimento mostra como fazer. Nada é gravado. */
  document.getElementById('vista-dia').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-prep]'); if (!b) return;
    var abre = b.getAttribute('aria-expanded') !== 'true';
    b.setAttribute('aria-expanded', abre);
    if (b.dataset.prep === 'lista') b.nextElementSibling.hidden = !abre;
    else b.classList.toggle('aberta', abre);
  });
  var semAtual = 0;
  document.querySelectorAll('.seta-sem').forEach(function (b) {
    b.addEventListener('click', function () { semAtual += +b.dataset.passo; desenhaSemana(semAtual); });
  });
  window.__desenhaSemana = function (d) { semAtual = d; desenhaSemana(d); };
  window.__redesenhaSemana = function () { desenhaSemana(semAtual); };
  desenhaSemana(0);
})();
