/* O que vem ao rolar a tela inicial do Treino, embaixo da semana:
   1. séries da semana por músculo (feito contra o planejado);
   2. gordura por região no bonequinho, pelo último InBody (faixa verde, âmbar ou vermelha, sempre com forma);
   3. exercícios por músculo: toca no músculo do bonequinho ou no filtro e aparece a lista.
   Fichas InBody: as duas reais transcritas no Treino AM (core/dominio/PlanoInicial.kt). Aqui vai a de 26/03/2026. */
(function () {
  var NOME = { chest: 'Peito', 'upper-back': 'Dorsal', 'lower-back': 'Lombar', biceps: 'Bíceps', triceps: 'Tríceps', deltoids: 'Ombro',
    trapezius: 'Trapézio', abs: 'Abdômen', forearm: 'Antebraço', quadriceps: 'Quadríceps', hamstring: 'Posterior de coxa',
    gluteal: 'Glúteo', calves: 'Panturrilha', adductors: 'Adutores', cardio: 'Cardio' };


  /* 2. gordura por região: percentual da referência do InBody (100% = o esperado para a altura e o peso) */
  var FICHA = { data: '26/03/2026', pgc: '19,5', peso: '73,6', visceral: 6,
    braco: { left: 110.7, right: 110.3 }, tronco: 169.3, perna: { left: 113.1, right: 114.2 },
    /* quilos de gordura em cada região, da mesma ficha */
    kg: { braco: { left: 0.7, right: 0.7 }, tronco: 7.6, perna: { left: 2.1, right: 2.1 } } };
  var REGIAO = { biceps: 'braco', triceps: 'braco', forearm: 'braco', hands: 'braco',
    chest: 'tronco', abs: 'tronco', obliques: 'tronco', 'upper-back': 'tronco', 'lower-back': 'tronco', trapezius: 'tronco', deltoids: 'tronco',
    quadriceps: 'perna', hamstring: 'perna', gluteal: 'perna', adductors: 'perna', calves: 'perna', tibialis: 'perna', knees: 'perna', ankles: 'perna', feet: 'perna' };
  var NOME_REG = { braco: 'Braço', tronco: 'Tronco', perna: 'Perna' };
  function faixa(v) { return v < 100 ? 'verde' : v < 160 ? 'ambar' : 'vermelho'; }
  function valor(reg, lado) { var v = FICHA[reg]; return typeof v === 'number' ? v : v[lado === 'left' ? 'left' : 'right']; }
  function n(v) { return String(v).replace('.', ','); }

  function svgCorpo(lado, pinta, extra) {
    var g = '';
    window.__CORPO[lado].forEach(function (f) {
      Object.keys(f.path).forEach(function (k) {
        var a = pinta(f.slug, k);
        f.path[k].forEach(function (d) { g += '<path class="' + a.cls + '" d="' + d + '"' + (a.attr || '') + '/>'; });
      });
    });
    return '<svg class="corpo-svg' + (extra || '') + '"><g>' + g + '</g></svg>';
  }
  function encaixa(raiz) {
    raiz.querySelectorAll('.corpo-svg').forEach(function (s) {
      var b = s.querySelector('g').getBBox(), m = 12;
      s.setAttribute('viewBox', (b.x - m) + ' ' + (b.y - m) + ' ' + (b.width + 2 * m) + ' ' + (b.height + 2 * m));
    });
  }

  var gord = document.getElementById('gordura');
  function pintaGordura(slug, k) {
    var reg = REGIAO[slug];
    if (!reg || slug === 'hands' || slug === 'feet' || slug === 'ankles' || slug === 'knees') return { cls: slug === 'hair' ? 'mu cabelo' : 'mu' };
    var v = valor(reg, k);
    return { cls: 'mu g-' + faixa(v), attr: ' data-reg="' + reg + '" data-lado="' + k + '"' };
  }
  gord.querySelector('.corpo').innerHTML =
    '<figure class="corpo-lado">' + svgCorpo('frente', pintaGordura, ' tocavel') + '<figcaption>Frente</figcaption></figure>' +
    '<figure class="corpo-lado">' + svgCorpo('costas', pintaGordura, ' tocavel') + '<figcaption>Costas</figcaption></figure>';
  var saida = gord.querySelector('.leitura');
  function kgDe(reg, lado) { var v = FICHA.kg[reg]; return typeof v === 'number' ? v : v[lado === 'left' ? 'left' : 'right']; }
  function n1(v) { return v.toFixed(1).replace('.', ','); }
  /* o ideal é 100% do esperado: o peso de gordura que a região teria nessa marca */
  function le(reg, lado) {
    var v = valor(reg, lado), kg = kgDe(reg, lado), ideal = kg / (v / 100), f = faixa(v);
    var txt = f === 'verde' ? 'Dentro do esperado' : f === 'ambar' ? 'Acima do esperado' : 'Bem acima do esperado';
    var forma = f === 'verde' ? 'f-circulo c-verde' : f === 'ambar' ? 'f-triangulo c-amarelo' : 'f-quadrado c-vermelho';
    var qual = reg === 'tronco' ? 'Tronco' : NOME_REG[reg] + (lado === 'left' ? ' esquerdo' : ' direito');
    var escala = Math.max(v, 100) * 1.15;
    var sobra = kg - ideal;
    saida.innerHTML = '<span class="reg-nome">' + qual + '</span>' +
      '<span class="reg-num"><span><b>' + n(v) + '%</b><small>do esperado</small></span><span><b>100%</b><small>ideal</small></span></span>' +
      '<span class="reg-barra c-' + (f === 'ambar' ? 'amarelo' : f) + '"><i data-css="width:' + (v / escala * 100) + '%"></i><em data-css="left:' + (100 / escala * 100) + '%"></em></span>' +
      '<span class="reg-kg"><i class="dot ' + forma + '" aria-hidden="true"></i>' + txt + '. ' + n1(kg) + ' kg de gordura aqui; o ideal seria até ' + n1(ideal) + ' kg' +
      (sobra > 0.05 ? ' (' + n1(sobra) + ' kg a mais)' : '') + '.</span>';
  }
  gord.addEventListener('click', function (ev) {
    var p = ev.target.closest('[data-reg]'); if (p) le(p.dataset.reg, p.dataset.lado);
  });
  le('tronco');

  /* 3. exercícios por músculo: o catálogo do Treino AM, 47 com demonstração */
  var EX = [
    ['esteira', 'Esteira', ['cardio']], ['eliptico', 'Elíptico', ['cardio']], ['bike_vertical', 'Bicicleta vertical', ['cardio']],
    ['bike_horizontal', 'Bicicleta horizontal', ['cardio']], ['escada', 'Escada', ['cardio']],
    ['supino_reto_barra', 'Supino reto com barra', ['chest']], ['supino_inclinado_halter', 'Supino inclinado com halteres', ['chest']],
    ['supino_maquina', 'Supino na máquina', ['chest']], ['crucifixo_polia', 'Crucifixo na polia', ['chest']], ['crossover', 'Cross-over', ['chest']],
    ['paralelas', 'Paralelas', ['triceps', 'chest']],
    ['puxada_frente', 'Puxada frontal', ['upper-back']], ['barra_fixa', 'Barra fixa', ['upper-back', 'biceps']], ['remada_curvada', 'Remada curvada com barra', ['upper-back']],
    ['remada_sentada', 'Remada sentada', ['upper-back']], ['remada_unilateral', 'Remada unilateral', ['upper-back']], ['pullover_polia', 'Pullover na polia alta', ['upper-back']],
    ['lombar_banco', 'Extensão lombar no banco', ['lower-back']], ['levantamento_terra', 'Levantamento terra', ['hamstring', 'gluteal', 'lower-back']],
    ['desenvolvimento_halter', 'Desenvolvimento com halteres', ['deltoids']], ['desenvolvimento_maquina', 'Desenvolvimento na máquina', ['deltoids']],
    ['elevacao_lateral', 'Elevação lateral', ['deltoids']], ['elevacao_lateral_polia', 'Elevação lateral na polia', ['deltoids']],
    ['crucifixo_inverso', 'Crucifixo inverso', ['deltoids', 'upper-back']], ['encolhimento', 'Encolhimento', ['trapezius']],
    ['rosca_direta', 'Rosca direta com barra', ['biceps']], ['rosca_alternada', 'Rosca alternada', ['biceps']], ['rosca_martelo', 'Rosca martelo', ['biceps', 'forearm']],
    ['biceps_maquina', 'Bíceps na máquina', ['biceps']],
    ['triceps_polia', 'Tríceps na polia', ['triceps']], ['triceps_overhead', 'Tríceps acima da cabeça, na corda', ['triceps']],
    ['triceps_testa', 'Tríceps testa', ['triceps']], ['triceps_frances', 'Tríceps francês', ['triceps']],
    ['agachamento_livre', 'Agachamento livre', ['quadriceps', 'gluteal']], ['agachamento_hack', 'Agachamento hack', ['quadriceps']],
    ['leg_press', 'Leg press', ['quadriceps', 'gluteal']], ['extensora', 'Extensora', ['quadriceps']], ['afundo_halter', 'Afundo com halteres', ['quadriceps', 'gluteal']],
    ['flexora_sentado', 'Flexora sentado', ['hamstring']], ['flexora_deitado', 'Flexora deitado', ['hamstring']],
    ['elevacao_pelvica', 'Elevação pélvica', ['gluteal']], ['abdutor', 'Abdutora', ['gluteal']], ['adutor', 'Adutora', ['adductors']],
    ['panturrilha_pe', 'Panturrilha em pé', ['calves']],
    ['abdominal_maquina', 'Abdominal na máquina', ['abs']], ['prancha', 'Prancha', ['abs']], ['elevacao_pernas', 'Elevação de pernas', ['abs']]
  ];
  window.__EXCAT = EX; window.__NOMEMUSC = NOME;
  var MUSC = ['chest', 'upper-back', 'deltoids', 'biceps', 'triceps', 'abs', 'quadriceps', 'hamstring', 'gluteal', 'calves', 'lower-back', 'trapezius', 'forearm', 'adductors', 'cardio'];
  /* 1. séries da semana por músculo: feitas contra as planejadas.
     Conta só o músculo principal de cada exercício, o primeiro da lista do catálogo. */
  window.__seriesSemana = function () {
    var T = window.__TREINO, G = window.__G, hoje = new Date(G.HOJE + 'T12:00:00'), seg = new Date(hoje);
    seg.setDate(hoje.getDate() - ((hoje.getDay() + 6) % 7));
    var plan = {}, feito = {}, ordem = [];
    function principal(id) { for (var i = 0; i < EX.length; i++) if (EX[i][0] === id) return EX[i][2][0]; return null; }
    for (var i = 0; i < 5; i++) {
      var d = new Date(seg); d.setDate(seg.getDate() + i);
      var k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      (T.planoDe(d.getDay()) || { ex: [] }).ex.forEach(function (x0) {
        var x = window.__TROCA ? window.__TROCA(x0) : x0;
        var m = /(\d+)\s*×/.exec(x0.p), mu = principal(x.id); if (!m || !mu) return;
        if (ordem.indexOf(mu) < 0) ordem.push(mu);
        plan[mu] = (plan[mu] || 0) + +m[1];
        var reg = G.reg(x.id, k);
        if (reg) feito[mu] = (feito[mu] || 0) + reg.filter(Boolean).length;
      });
    }
    var hs = '';
    ordem.forEach(function (mu, i) {
      var f = feito[mu] || 0, t = plan[mu], pct = Math.min(100, Math.round(f / t * 100));
      hs += '<li class="ser anima" data-css="--i:' + i + '"><span class="ser-n">' + NOME[mu] + '</span>' +
        '<span class="ser-barra" role="img" aria-label="' + f + ' de ' + t + ' séries"><i data-css="width:' + pct + '%"></i></span>' +
        '<span class="ser-v"><b>' + f + '</b> de ' + t + '</span></li>';
    });
    document.getElementById('series-semana').innerHTML = hs || '<li class="ser vazio">Nenhum treino planejado nesta semana.</li>';
  };
  window.__seriesSemana();

  var bib = document.getElementById('biblioteca'), sel = 'chest';
  function pintaSel(slug) {
    if (MUSC.indexOf(slug) < 0) return { cls: slug === 'hair' ? 'mu cabelo' : 'mu' };
    return { cls: 'mu esc' + (slug === sel ? ' sel' : ''), attr: ' data-m="' + slug + '"' };
  }
  function filtro() {
    var h = '';
    MUSC.forEach(function (m) {
      var qtd = EX.filter(function (x) { return x[2].indexOf(m) >= 0; }).length;
      h += '<button type="button" data-m="' + m + '" aria-pressed="' + (m === sel) + '">' + NOME[m] + ' <span class="q">' + qtd + '</span><i class="flash" aria-hidden="true"></i></button>';
    });
    return h;
  }
  function desenhaBib(rolaFiltro) {
    bib.querySelector('.corpo').innerHTML =
      '<figure class="corpo-lado">' + svgCorpo('frente', pintaSel, ' tocavel') + '<figcaption>Frente</figcaption></figure>' +
      '<figure class="corpo-lado">' + svgCorpo('costas', pintaSel, ' tocavel') + '<figcaption>Costas</figcaption></figure>';
    encaixa(bib);
    var pil = bib.querySelector('.filtro-musc');
    pil.innerHTML = filtro();
    var on = pil.querySelector('[aria-pressed="true"]');
    if (on && rolaFiltro) on.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
    var lista = EX.filter(function (x) { return x[2].indexOf(sel) >= 0; }), h = '';
    lista.forEach(function (x, i) {
      h += '<li class="ex anima" data-css="--i:' + i + '"><img src="demos/' + x[0] + '.webp" alt="" loading="lazy"><span class="ex-t"><span class="ex-n">' + x[1] + '</span>' +
        '<span class="ex-p">' + x[2].map(function (m) { return NOME[m]; }).join(', ') + '</span></span></li>';
    });
    bib.querySelector('.titulo-musc').innerHTML = NOME[sel] + ' <span class="n">' + lista.length + '</span>';
    bib.querySelector('.exs').innerHTML = h;
  }
  bib.addEventListener('click', function (ev) {
    var a = ev.target.closest('[data-m]'); if (!a) return;
    sel = a.dataset.m; desenhaBib(true);
  });
  desenhaBib(false);

  /* o bonequinho só tem medida quando está visível */
  requestAnimationFrame(function () { encaixa(gord); encaixa(bib); });
  document.addEventListener('click', function (ev) {
    if (ev.target.closest('#voltar')) requestAnimationFrame(function () { encaixa(gord); encaixa(bib); });
  });
})();
