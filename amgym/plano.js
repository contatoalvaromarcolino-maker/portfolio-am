/* AMGYM: editar o treino de um dia da semana. Tirar e pôr exercício, mudar séries e faixa de repetições,
   virar dia de descanso ou voltar ao plano original. O histórico mora no exercício, não no plano:
   trocar o treino nunca apaga carga nem gráfico. */
(function () {
  var G = window.__G, S = G.S, T = window.__TREINO, CAT = window.__EXCAT || [], NOME = window.__NOMEMUSC || {};
  var FAIXAS = ['5-8', '6-10', '8-12', '10-14', '12-16', '15-20'], CORES = ['t-peito', 't-dorsal', 't-perna', 't-ombro', 't-costas'];
  var DIA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  function cat(id) { for (var i = 0; i < CAT.length; i++) if (CAT[i][0] === id) return CAT[i]; return null; }
  function copia(p) { return JSON.parse(JSON.stringify(p)); }
  var ed = null, dow = 0; /* rascunho em edição */

  function musculos(p) {
    var m = [], s = [];
    p.ex.forEach(function (x) {
      var c = cat(x.id); if (!c || c[2][0] === 'cardio') return;
      if (m.indexOf(c[2][0]) < 0) m.push(c[2][0]);
      c[2].slice(1).forEach(function (z) { if (s.indexOf(z) < 0) s.push(z); });
    });
    p.m = m; p.s = s.filter(function (z) { return m.indexOf(z) < 0; });
  }
  function nomeAuto(p) {
    var ms = p.m.slice(0, 3).map(function (z) { return (NOME[z] || z).toLowerCase(); });
    if (!ms.length) return 'Treino livre';
    var t = ms.length > 1 ? ms.slice(0, -1).join(', ') + ' e ' + ms[ms.length - 1] : ms[0];
    return t.charAt(0).toUpperCase() + t.slice(1);
  }

  window.__editaPlano = function (k) {
    dow = new Date(k + 'T12:00:00').getDay();
    var p = T.planoDe(dow);
    ed = p ? copia(p) : { c: CORES[(dow + 4) % 5], n: 'Treino livre', m: [], s: [], ex: [] };
    desenha();
  };
  function desenha() {
    var h = '<h3 class="folha-t" id="folha-t">Treino de ' + DIA[dow] + '</h3>' +
      '<p class="folha-sub">Toque em séries ou repetições para mudar. O histórico de cada exercício fica guardado.</p>' +
      '<ol class="grp pl-lista">' + ed.ex.map(function (x, i) {
        var f = /(\d+)\s*×\s*(\d+-\d+)/.exec(x.p), cardio = !f;
        return '<li class="pl-lin"><img src="demos/' + x.id + '.webp" alt="" loading="lazy"><span class="pl-n">' + x.n + '</span>' +
          (cardio ? '<button type="button" class="chip pl-min" data-i="' + i + '">' + x.p + '</button>'
            : '<button type="button" class="chip pl-ser" data-i="' + i + '" aria-label="Séries">' + f[1] + ' ×</button><button type="button" class="chip pl-fx" data-i="' + i + '" aria-label="Repetições">' + f[2] + '</button>') +
          '<button type="button" class="pl-x" data-i="' + i + '" aria-label="Tirar ' + x.n + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></li>';
      }).join('') + '</ol>' +
      (ed.ex.length ? '' : '<p class="folha-sub">Sem exercícios ainda.</p>') +
      '<button type="button" class="bt-sec pl-add" id="pl-add">Adicionar exercício</button>' +
      '<button type="button" class="comecar salvar" id="pl-ok">Salvar treino de ' + DIA[dow] + '</button>' +
      '<div class="duas pl-mais"><button type="button" class="bt-sec" id="pl-folga">Virar descanso</button>' +
      '<button type="button" class="bt-sec" id="pl-orig"' + (S.plano[dow] === undefined ? ' disabled' : '') + '>Plano original</button></div>';
    window.__folha.abre(h);
    var F = document.getElementById('folha');
    F.querySelectorAll('.pl-x').forEach(function (b) { b.addEventListener('click', function () { ed.ex.splice(+b.dataset.i, 1); desenha(); }); });
    F.querySelectorAll('.pl-ser').forEach(function (b) { b.addEventListener('click', function () {
      var x = ed.ex[+b.dataset.i], m = /(\d+)\s*×\s*(\d+-\d+)/.exec(x.p), nS = +m[1] % 5 + 1; x.p = nS + ' × ' + m[2]; desenha(); }); });
    F.querySelectorAll('.pl-fx').forEach(function (b) { b.addEventListener('click', function () {
      var x = ed.ex[+b.dataset.i], m = /(\d+)\s*×\s*(\d+-\d+)/.exec(x.p), j = FAIXAS.indexOf(m[2]); x.p = m[1] + ' × ' + FAIXAS[(j + 1) % FAIXAS.length]; desenha(); }); });
    F.querySelectorAll('.pl-min').forEach(function (b) { b.addEventListener('click', function () {
      var x = ed.ex[+b.dataset.i], v = parseInt(x.p, 10); x.p = (v >= 60 ? 10 : v + 10) + ' min'; desenha(); }); });
    document.getElementById('pl-add').addEventListener('click', function () { escolhe(null); });
    document.getElementById('pl-ok').addEventListener('click', function () {
      musculos(ed); if (!S.plano[dow] || ed.n === 'Treino livre') ed.n = nomeAuto(ed);
      S.plano[dow] = ed; delete S.ordem[dow]; G.grava(); window.__folha.fecha(); reabre();
    });
    document.getElementById('pl-folga').addEventListener('click', function () {
      window.__confirma('Virar dia de descanso?', 'O treino de ' + DIA[dow] + ' sai da semana. Dá para voltar em Plano original.', 'Virar descanso', function () {
        S.plano[dow] = null; delete S.ordem[dow]; G.grava(); reabre();
      });
    });
    document.getElementById('pl-orig').addEventListener('click', function () {
      delete S.plano[dow]; delete S.ordem[dow]; G.grava(); window.__folha.fecha(); reabre();
    });
  }
  /* catálogo por músculo para adicionar */
  function escolhe(mu) {
    var musc = []; CAT.forEach(function (c) { if (musc.indexOf(c[2][0]) < 0) musc.push(c[2][0]); });
    mu = mu || (ed.m && ed.m[0]) || musc[0];
    var h = '<h3 class="folha-t" id="folha-t">Adicionar exercício</h3><div class="pilula pl-musc" role="group" aria-label="Músculo">' +
      musc.map(function (z) { return '<button type="button" data-m="' + z + '" aria-pressed="' + (z === mu) + '">' + NOME[z] + '<i class="flash" aria-hidden="true"></i></button>'; }).join('') + '</div>' +
      '<ol class="grp exs troca">' + CAT.filter(function (c) { return c[2].indexOf(mu) >= 0; }).map(function (c) {
        var ja = ed.ex.some(function (x) { return x.id === c[0]; });
        return '<li><button type="button" class="ex tr-op' + (ja ? ' atual' : '') + '" data-id="' + c[0] + '"' + (ja ? ' disabled' : '') + '><img src="demos/' + c[0] + '.webp" alt="" loading="lazy">' +
          '<span class="ex-t"><span class="ex-n">' + c[1] + '</span><span class="ex-p">' + (ja ? 'Já está no treino' : c[2].map(function (z) { return NOME[z]; }).join(', ')) + '</span></span></button></li>';
      }).join('') + '</ol><button type="button" class="bt-sec cf-nao" id="pl-volta">Voltar</button>';
    window.__folha.abre(h);
    var F = document.getElementById('folha');
    F.querySelectorAll('.pl-musc button').forEach(function (b) { b.addEventListener('click', function () { escolhe(b.dataset.m); }); });
    F.querySelectorAll('.tr-op').forEach(function (b) { b.addEventListener('click', function () {
      var c = cat(b.dataset.id), cardio = /esteira|bike|eliptico|escada/.test(c[0]);
      ed.ex.push({ id: c[0], n: c[1], p: cardio ? '20 min' : '3 × 8-12' }); desenha();
    }); });
    document.getElementById('pl-volta').addEventListener('click', desenha);
  }
  function reabre() {
    var k = window.__diaAtual; window.__desenhaSemana(0); window.__seriesSemana();
    if (k) window.__abreDia(k);
  }
})();
