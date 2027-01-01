/* AMGYM, aba Corpo: peso e cintura registrados à mão (um valor por dia) com a linha dos últimos registros.
   A gordura por região do InBody fica logo abaixo, no mesmo bloco de antes. */
(function () {
  var G = window.__G, S = G.S, HOJE = G.HOJE;
  var MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  function n(v) { return (Math.round(v * 10) / 10).toFixed(1).replace('.', ','); }
  function dm(k) { var d = new Date(k + 'T12:00:00'); return d.getDate() + ' ' + MES[d.getMonth()]; }
  /* o mesmo gráfico da Evolução de carga: grade tracejada, degradê embaixo da linha e balão com valor e data ao tocar */
  function grafico(id, pts, rotulo, un) { return pts.length < 2 || !window.__graf ? '' : window.__graf(id, pts, un, { rotulo: rotulo + ' por data', casas: 1 }); }

  /* o = { id, campo (em S), nome, artigo, unidade, plural, partida, min, max } */
  function medida(o) {
    var box = document.getElementById(o.id), val = null, pendente = false; /* digitado e não salvo */
    function mostra() { var el = document.getElementById(o.id + '-v'); el.value = val === null ? '' : n(val); }
    function desenha() {
      var reg = S[o.campo];
      var pts = Object.keys(reg).sort().map(function (k) { return { d: k, v: reg[k] }; }), ult = pts[pts.length - 1], prim = pts[0];
      if (val === null) val = reg[HOJE] || (ult ? ult.v : null);
      var dif = pts.length > 1 ? ult.v - prim.v : 0;
      box.innerHTML =
        '<div class="kpis tres"><div class="kpi fixo"><span class="v">' + (ult ? n(ult.v) : '—') + '</span><span class="r">' + o.unidade + ', último</span></div>' +
        '<div class="kpi fixo"><span class="v">' + (pts.length > 1 ? (dif > 0 ? '+' : '') + n(dif) : '—') + '</span><span class="r">' + o.unidade + (pts.length > 1 ? ', desde ' + dm(prim.d) : ', variação') + '</span></div>' +
        '<div class="kpi fixo"><span class="v">' + pts.length + '</span><span class="r">' + o.plural + '</span></div></div>' +
        (window.Personal.venceSemana(reg, HOJE) ? '<p class="dica"><i class="dot f-losango c-amarelo" aria-hidden="true"></i><span>Falta registrar ' + o.artigo + ' desta semana.</span></p>' : '') +
        '<div class="t-ombro peso-graf">' + grafico(o.id, pts.slice(-16), o.nome, o.unidade) + '</div>' +
        '<div class="passos peso-passo"><div class="passo" data-c="' + o.campo + '"><label class="p-r" for="' + o.id + '-v">' + o.nome + ' de hoje</label><div class="p-l">' +
        '<button type="button" data-d="-1" aria-label="Diminuir ' + o.nome.toLowerCase() + '">−</button>' +
        '<input class="p-v p-in" type="text" inputmode="decimal" enterkeyhint="done" id="' + o.id + '-v" placeholder="—">' +
        '<button type="button" data-d="1" aria-label="Aumentar ' + o.nome.toLowerCase() + '">+</button></div><span class="p-u">' + o.unidade + '</span></div></div>' +
        '<button type="button" class="comecar salvar" id="' + o.id + '-salvar">' + (reg[HOJE] ? 'Atualizar ' : 'Salvar ') + o.artigo + ' de hoje</button>' +
        '<p class="salvo" id="' + o.id + '-msg" aria-live="polite"></p>';
      mostra();
      var campo = document.getElementById(o.id + '-v');
      campo.addEventListener('focus', function () { campo.select(); });
      campo.addEventListener('input', function () {
        pendente = true;
        var v = parseFloat(campo.value.replace(',', '.'));
        val = v >= o.min && v <= o.max ? Math.round(v * 10) / 10 : null;
      });
      box.querySelectorAll('.p-l button').forEach(function (b) {
        b.addEventListener('click', function () {
          pendente = true;
          val = val === null ? o.partida : Math.max(o.min, Math.min(o.max, Math.round((val + +b.dataset.d * 0.1) * 10) / 10));
          mostra(); campo.classList.remove('liga'); void campo.offsetWidth; campo.classList.add('liga');
        });
      });
      document.getElementById(o.id + '-salvar').addEventListener('click', function () {
        if (val === null) { document.getElementById(o.id + '-msg').textContent = 'Digite um valor entre ' + o.min + ' e ' + o.max + ' ' + o.unidade + '.'; return; }
        S[o.campo][HOJE] = val; pendente = false; G.grava(); desenha(); window.__personal.desenha();
      });
    }
    /* redesenho pela sincronização: com digitação pendente ou cursor no campo, deixa a caixa como está */
    return function () {
      var campo = document.getElementById(o.id + '-v');
      if (pendente || (campo && document.activeElement === campo)) return;
      val = null; desenha();
    };
  }
  var telas = [
    medida({ id: 'peso', campo: 'peso', nome: 'Peso', artigo: 'o peso', unidade: 'kg', plural: 'pesagens', partida: 75, min: 30, max: 250 }),
    medida({ id: 'cintura', campo: 'cintura', nome: 'Cintura', artigo: 'a cintura', unidade: 'cm', plural: 'medidas', partida: 80, min: 40, max: 200 })
  ];
  var antes = window.__aoAbrirAba;
  window.__aoAbrirAba = function (id) { if (antes) antes(id); if (id === 'aba-corpo') telas.forEach(function (d) { d(); }); };
})();
