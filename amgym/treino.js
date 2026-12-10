/* AMGYM, aba Treino: a semana e o dia. O plano padrão é o do Álvaro (1 a 5 = segunda a sexta);
   o que ele muda no plano fica em S.plano e vence o padrão. */
(function () {
  var G = window.__G, HOJE = G.HOJE;
  function e(id, n, p) { return { id: id, n: n, p: p }; }
  /* músculos: m = principais (cor cheia), s = de apoio (cor fraca); nomes do desenho do corpo */
  var PLANO = {
    1: { c: 't-peito', n: 'Peito e tríceps', m: ['chest', 'triceps'], s: ['deltoids'], ex: [
      e('supino_inclinado_halter', 'Supino inclinado com halteres', '3 × 6-10'),
      e('crucifixo_polia', 'Crucifixo na polia', '3 × 10-14'),
      e('supino_maquina', 'Supino na máquina', '3 × 8-12'),
      e('triceps_overhead', 'Tríceps acima da cabeça, na corda', '3 × 10-14'),
      e('triceps_testa', 'Tríceps testa', '3 × 8-12'),
      e('triceps_polia', 'Tríceps na polia', '3 × 10-15'),
      e('esteira', 'Esteira', '30 min')] },
    2: { c: 't-dorsal', n: 'Dorsal e bíceps', m: ['upper-back', 'biceps'], s: ['forearm', 'trapezius'], ex: [
      e('barra_fixa', 'Barra fixa', '3 × 5-10'),
      e('remada_curvada', 'Remada curvada com barra', '3 × 8-12'),
      e('pullover_polia', 'Pullover na polia alta', '3 × 10-14'),
      e('rosca_direta', 'Rosca direta com barra', '3 × 8-12'),
      e('rosca_alternada', 'Rosca alternada', '3 × 10-14'),
      e('rosca_martelo', 'Rosca martelo', '3 × 10-14')] },
    3: { c: 't-perna', n: 'Perna inteira', m: ['quadriceps', 'hamstring', 'gluteal', 'calves'], s: ['adductors', 'lower-back'], ex: [
      e('agachamento_livre', 'Agachamento livre', '3 × 5-8'),
      e('leg_press', 'Leg press', '3 × 10-14'),
      e('extensora', 'Extensora', '3 × 12-16'),
      e('flexora_sentado', 'Flexora sentado', '3 × 10-14'),
      e('levantamento_terra', 'Levantamento terra', '3 × 6-10'),
      e('panturrilha_pe', 'Panturrilha em pé', '3 × 12-18'),
      e('eliptico', 'Elíptico', '30 min')] },
    4: { c: 't-ombro', n: 'Ombro, peito inclinado e tríceps', m: ['deltoids'], s: ['chest', 'triceps', 'abs', 'trapezius'], ex: [
      e('desenvolvimento_halter', 'Desenvolvimento com halteres', '3 × 8-12'),
      e('elevacao_lateral_polia', 'Elevação lateral na polia', '3 × 12-18'),
      e('crucifixo_inverso', 'Crucifixo inverso', '3 × 12-18'),
      e('crossover', 'Cross-over', '3 × 12-16'),
      e('triceps_frances', 'Tríceps francês', '3 × 10-14'),
      e('elevacao_pernas', 'Elevação de pernas', '3 × 10-15')] },
    5: { c: 't-costas', n: 'Costas, bíceps e posterior', m: ['upper-back', 'hamstring'], s: ['biceps', 'calves', 'lower-back', 'forearm'], ex: [
      e('puxada_frente', 'Puxada frontal', '3 × 10-14'),
      e('remada_sentada', 'Remada sentada', '3 × 10-14'),
      e('remada_unilateral', 'Remada unilateral', '3 × 16-24'),
      e('biceps_maquina', 'Bíceps na máquina', '3 × 10-14'),
      e('flexora_deitado', 'Flexora deitado', '3 × 10-14'),
      e('panturrilha_pe', 'Panturrilha em pé', '3 × 12-18'),
      e('esteira', 'Esteira', '40 min')] }
  };
  /* plano em uso: o editado pela pessoa (S.plano[dia]) ou o padrão; null é dia de descanso */
  function planoDe(dow) {
    var ed = G.S.plano[dow];
    if (ed === null) return null;
    if (ed) return ed;
    return PLANO[dow] || null;
  }
  var CURTO0 = { 1: 'Peito e tríceps', 2: 'Dorsal e bíceps', 3: 'Perna', 4: 'Ombro', 5: 'Costas e posterior' };
  function curto(dow, p) { return G.S.plano[dow] ? p.n : CURTO0[dow] || p.n; }
  window.__TREINO = { PLANO: PLANO, HOJE: HOJE, planoDe: planoDe, curto: curto };
  var SEM = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  var DIA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  var MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  var MESL = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function series(p) { return p.ex.reduce(function (n, x) { return n + (/min/.test(x.p) ? 0 : 3); }, 0); }
  function estado(k, p) {
    if (!p) return ['f-anel', 'Descanso'];
    if (G.feito(k)) return ['f-circulo', 'Feito'];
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
    var html = '';
    for (var i = 0; i < 7; i++) {
      var d = new Date(base); d.setDate(base.getDate() + i);
      var k = iso(d), p = planoDe(d.getDay()), cls = 'dia', est = estado(k, p), meio;
      if (!p) { cls += ' folga'; meio = '<span class="descanso">Descanso</span>'; }
      else meio = '<span class="etq ' + p.c + '"><i class="dot" aria-hidden="true"></i><span>' + curto(d.getDay(), p) + '</span></span>' +
                  '<span class="m">' + p.ex.length + ' exercícios, ' + series(p) + ' séries</span>';
      if (k === HOJE) cls += ' hoje';
      html += '<li class="anima" data-css="--i:' + i + '"><button type="button" class="' + cls + '" data-dia="' + k + '">' +
        '<span class="data"><span class="sem">' + SEM[d.getDay()] + '</span><span class="num">' + d.getDate() + '</span></span>' +
        '<span class="meio">' + meio + '</span><span class="est">' + (est ? '<i class="dot ' + est[0] + '" aria-hidden="true"></i>' + est[1] : '') + '</span></button></li>';
    }
    document.getElementById('dias').innerHTML = html;
    seloSemana();
  }
  /* selo do cabeçalho: treinos feitos nesta semana contra os planejados */
  function seloSemana() {
    var seg = new Date(HOJE + 'T12:00:00'); seg.setDate(seg.getDate() - ((seg.getDay() + 6) % 7));
    var f = 0, t = 0;
    for (var i = 0; i < 7; i++) { var d = new Date(seg); d.setDate(seg.getDate() + i); if (planoDe(d.getDay())) { t++; if (G.feito(iso(d))) f++; } }
    var selo = document.querySelector('.selo'); if (selo) selo.textContent = f + ' de ' + t + ' treinos na semana';
  }

  /* o bonequinho: frente e costas, músculos do treino acesos na cor dele */
  function corpo(lado, p) {
    var g = '';
    window.__CORPO[lado].forEach(function (f) {
      var cls = p.m.indexOf(f.slug) >= 0 ? 'mu on' : p.s.indexOf(f.slug) >= 0 ? 'mu apoio' : (f.slug === 'hair' ? 'mu cabelo' : 'mu');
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

  window.__abreDia = function (k) { abreDia(k); };
  function abreDia(k) {
    var d = new Date(k + 'T12:00:00'), p = planoDe(d.getDay()), est = estado(k, p);
    var v = document.getElementById('vista-dia');
    var h = '<button type="button" class="voltar" id="voltar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>Semana</button>' +
      '<h2 class="titulo-aba">' + DIA[d.getDay()] + ', ' + d.getDate() + ' de ' + MESL[d.getMonth()] + '</h2>';
    if (!p) {
      h += '<div class="folga-dia"><i class="dot f-anel" aria-hidden="true"></i><p>Dia de descanso.</p></div>' +
        '<div class="rodape-dia"><button type="button" class="bt-sec" id="editar-plano">Montar um treino para este dia</button></div>';
    } else {
      h += '<div class="' + p.c + '"><span class="etq grande"><i class="dot" aria-hidden="true"></i>' + p.n + '</span>' +
        (est ? '<span class="est-dia"><i class="dot ' + est[0] + '" aria-hidden="true"></i>' + est[1] + '</span>' : '') +
        '<div class="corpo">' + corpo('frente', p) + corpo('costas', p) + '</div>' +
        '<div class="kpis tres"><div class="kpi fixo"><span class="v">' + p.ex.length + '</span><span class="r">exercícios</span></div>' +
        '<div class="kpi fixo"><span class="v">' + series(p) + '</span><span class="r">séries</span></div>' +
        '<div class="kpi fixo"><span class="v">60</span><span class="r">minutos</span></div></div>' +
        '<div class="gt gt-acao">Exercícios <span class="n">' + p.ex.length + '</span><span class="acoes-dia"><button type="button" class="reord" id="editar-plano">Editar</button><button type="button" class="reord" id="reordenar" aria-pressed="' + !!window.__reordenando + '">' + (window.__reordenando ? 'Pronto' : 'Reordenar') + '</button></span></div><ol class="exs grp' + (window.__reordenando ? ' reordenando' : '') + '">';
      var ordem = window.__ORDEM ? window.__ORDEM(d.getDay(), p) : p.ex.map(function (_, j) { return j; });
      ordem.forEach(function (i, pos) { var x = p.ex[i];
        var tr = window.__TROCA ? window.__TROCA(x) : x;
        h += '<li class="ex anima tocavel-ex" data-css="--i:' + i + '" data-ex="' + i + '" role="button" tabindex="0"><img src="demos/' + tr.id + '.webp" alt="" loading="lazy"><span class="ex-t"><span class="ex-n">' + tr.n + '</span><span class="ex-p">' + (window.__concluido && window.__concluido(tr.id, k) ? '<i class="dot f-circulo c-verde" aria-hidden="true"></i>Concluído, ' : '') + x.p + (tr.trocado ? ', trocado' : '') + '</span></span>' + (window.__reordenando
          ? '<span class="mvs"><button type="button" class="mv" data-pos="' + pos + '" data-dir="-1" aria-label="Subir"' + (pos === 0 ? ' disabled' : '') + '><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg></button>' +
            '<button type="button" class="mv" data-pos="' + pos + '" data-dir="1" aria-label="Descer"' + (pos === ordem.length - 1 ? ' disabled' : '') + '><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button></span>'
          : '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>') + '</li>';
      });
      h += '</ol><div class="rodape-dia"><button type="button" class="comecar">' + (G.feito(k) && k !== HOJE ? 'Ver o resumo do treino' : G.feito(k) ? 'Continuar treino' : 'Começar treino') + '</button></div></div>';
    }
    v.innerHTML = h;
    window.__diaAtual = k;
    document.getElementById('vista-semana').hidden = true;
    v.hidden = false; v.classList.remove('entra'); void v.offsetWidth; v.classList.add('entra');
    window.scrollTo(0, 0);
    if (p) encaixa();
    document.getElementById('voltar').addEventListener('click', function () { window.__reordenando = false; fechaDia(); });
    var ep = document.getElementById('editar-plano');
    if (ep) ep.addEventListener('click', function () { window.__reordenando = false; window.__editaPlano(k); });
    var cm = v.querySelector('.comecar');
    if (cm) cm.addEventListener('click', function () {
      if (G.feito(k) && k !== HOJE) { window.__abreResumo(k); return; }
      var primeiro = v.querySelector('.tocavel-ex'); if (primeiro) primeiro.click();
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
  var semAtual = 0;
  document.querySelectorAll('.seta-sem').forEach(function (b) {
    b.addEventListener('click', function () { semAtual += +b.dataset.passo; desenhaSemana(semAtual); });
  });
  window.__desenhaSemana = function (d) { semAtual = d; desenhaSemana(d); };
  desenhaSemana(0);
  if (location.hash.length > 1) abreDia(location.hash.slice(1));
})();
