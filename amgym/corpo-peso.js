/* AMGYM, aba Corpo: peso do corpo registrado à mão (um valor por dia) com a linha das últimas pesagens.
   A gordura por região do InBody fica logo abaixo, no mesmo bloco de antes. */
(function () {
  var G = window.__G, S = G.S, HOJE = G.HOJE, box = document.getElementById('peso');
  var MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  function n(v) { return (Math.round(v * 10) / 10).toFixed(1).replace('.', ','); }
  function dm(k) { var d = new Date(k + 'T12:00:00'); return d.getDate() + ' ' + MES[d.getMonth()]; }
  /* exemplo: pesagens semanais do InBody de 73,6 kg descendo devagar, só com os dados de exemplo ligados */
  function exemplo() {
    var out = {}; if (!S.cfg.demo) return out;
    var h = 7; function r() { h = (h * 9301 + 49297) % 233280; return h / 233280; }
    for (var w = 12; w >= 1; w--) {
      var d = new Date(HOJE + 'T12:00:00'); d.setDate(d.getDate() - 7 * w);
      out[G.iso(d)] = Math.round((74.6 - (12 - w) * 0.12 + (r() - 0.5) * 0.6) * 10) / 10;
    }
    return out;
  }
  function serie() {
    var por = exemplo(); Object.keys(S.peso).forEach(function (k) { por[k] = S.peso[k]; });
    return Object.keys(por).sort().map(function (k) { return { d: k, v: por[k] }; });
  }
  function grafico(pts) {
    if (pts.length < 2) return '';
    var W = 330, H = 110, L = 30, R = 10, T = 10, B = H - 20;
    var vs = pts.map(function (p) { return p.v; }), mn = Math.min.apply(0, vs) - 0.4, mx = Math.max.apply(0, vs) + 0.4;
    var x = function (j) { return L + j * (W - L - R) / (pts.length - 1); }, y = function (v) { return T + (1 - (v - mn) / (mx - mn)) * (B - T); };
    var g = '<svg class="graf" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Peso por data">';
    [mn + (mx - mn) * 0.2, mn + (mx - mn) * 0.8].forEach(function (v) {
      g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '" class="g-grade"/><text x="' + (L - 5) + '" y="' + (y(v) + 3.5) + '" class="g-eixo" text-anchor="end">' + n(v) + '</text>';
    });
    g += '<polyline class="g-linha peso-l" points="' + pts.map(function (p, j) { return x(j) + ',' + y(p.v); }).join(' ') + '"/>';
    pts.forEach(function (p, j) {
      var ult = j === pts.length - 1;
      g += '<circle cx="' + x(j) + '" cy="' + y(p.v) + '" r="' + (ult ? 4.5 : 2.6) + '" class="g-pt' + (ult ? ' hoje' : '') + '"/>';
      if (j === 0 || ult) g += '<text x="' + x(j) + '" y="' + (H - 5) + '" class="g-eixo" text-anchor="' + (j ? 'end' : 'start') + '">' + dm(p.d) + '</text>';
    });
    return g + '</svg>';
  }
  var val = null;
  function desenha() {
    var pts = serie(), ult = pts[pts.length - 1], prim = pts[0];
    if (val === null) val = S.peso[HOJE] || (ult ? ult.v : 75);
    var dif = ult && prim && pts.length > 1 ? ult.v - prim.v : 0;
    box.innerHTML =
      '<div class="kpis tres"><div class="kpi fixo"><span class="v">' + (ult ? n(ult.v) : '—') + '</span><span class="r">kg, último</span></div>' +
      '<div class="kpi fixo"><span class="v">' + (pts.length > 1 ? (dif > 0 ? '+' : '') + n(dif) : '—') + '</span><span class="r">kg, desde ' + (prim ? dm(prim.d) : '') + '</span></div>' +
      '<div class="kpi fixo"><span class="v">' + pts.length + '</span><span class="r">pesagens</span></div></div>' +
      '<div class="t-ombro peso-graf">' + grafico(pts.slice(-16)) + '</div>' +
      '<div class="passos peso-passo"><div class="passo" data-c="kg"><span class="p-r">Peso de hoje</span><div class="p-l">' +
      '<button type="button" data-d="-1" aria-label="Diminuir peso">−</button><span class="p-v" id="peso-v" aria-live="polite">' + n(val) + '</span>' +
      '<button type="button" data-d="1" aria-label="Aumentar peso">+</button></div><span class="p-u">kg</span></div></div>' +
      '<button type="button" class="comecar salvar" id="peso-salvar">' + (S.peso[HOJE] ? 'Atualizar o peso de hoje' : 'Salvar o peso de hoje') + '</button>';
    box.querySelectorAll('.p-l button').forEach(function (b) {
      b.addEventListener('click', function () {
        val = Math.max(30, Math.min(250, Math.round((val + +b.dataset.d * 0.1) * 10) / 10));
        var o = document.getElementById('peso-v'); o.textContent = n(val); o.classList.remove('liga'); void o.offsetWidth; o.classList.add('liga');
      });
    });
    document.getElementById('peso-salvar').addEventListener('click', function () { S.peso[HOJE] = val; G.grava(); desenha(); });
  }
  var antes = window.__aoAbrirAba;
  window.__aoAbrirAba = function (id) { if (antes) antes(id); if (id === 'aba-corpo') desenha(); };
})();
