/* A lente do Vidro Líquido: um filtro SVG por tamanho de peça, que puxa para dentro o que passa sob a borda e deixa o miolo só levemente desfocado.
   Backdrop-filter com filtro SVG só desenha no Chromium (Chrome, Edge, WebView do Android). Nos outros a classe .lente não entra e vale o vidro
   sem curva de tema/proposta.css. Nada anima: o mapa é calculado uma vez por tamanho. */
(function () {
  if (!/Chrom(e|ium)\//.test(navigator.userAgent) || !window.ResizeObserver) return;
  var NS = 'http://www.w3.org/2000/svg', H = document.documentElement, feitos = {};
  var svg = document.createElementNS(NS, 'svg'); svg.setAttribute('width', 0); svg.setAttribute('height', 0); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('class', 'lente-svg');
  document.body.appendChild(svg);
  function no(pai, nome, at) { var n = document.createElementNS(NS, nome); for (var k in at) n.setAttribute(k, at[k]); pai.appendChild(n); return n; }

  /* o aro nítido fica só nos 12 px de fora: mais para dentro ele brigaria com o rótulo da aba.
     Distância até a borda do retângulo arredondado e a direção para dentro; vermelho leva x, verde leva y */
  function mapas(w, h, r, aba) {
    var a = document.createElement('canvas'), b = document.createElement('canvas'); a.width = b.width = w; a.height = b.height = h;
    var ca = a.getContext('2d'), cb = b.getContext('2d'), ia = ca.createImageData(w, h), ib = cb.createImageData(w, h);
    for (var y = 0, i = 0; y < h; y++) for (var x = 0; x < w; x++, i += 4) {
      var px = x + .5 - w / 2, py = y + .5 - h / 2, qx = Math.abs(px) - (w / 2 - r), qy = Math.abs(py) - (h / 2 - r), nx = 0, ny = 0, d;
      if (qx > 0 && qy > 0) { var l = Math.hypot(qx, qy); d = r - l; nx = qx / l; ny = qy / l; }
      else if (qx > qy) { d = r - qx; nx = 1; } else { d = r - qy; ny = 1; }
      var f = Math.pow(1 - Math.min(1, Math.max(0, d / aba)), 2);
      ia.data[i] = Math.round(127.5 - (px < 0 ? -nx : nx) * f * 127.5); ia.data[i + 1] = Math.round(127.5 - (py < 0 ? -ny : ny) * f * 127.5); ia.data[i + 2] = 128; ia.data[i + 3] = 255;
      ib.data[i] = ib.data[i + 1] = ib.data[i + 2] = 255; ib.data[i + 3] = Math.round(255 * Math.min(1, Math.max(0, 2 - 2 * d / (aba * .55))));
    }
    ca.putImageData(ia, 0, 0); cb.putImageData(ib, 0, 0);
    return [a.toDataURL(), b.toDataURL()];
  }
  function filtro(w, h, r) {
    var id = 'lente-' + w + '-' + h + '-' + r; if (feitos[id]) return id; feitos[id] = 1;
    var aba = Math.min(22, h * .4), m = mapas(w, h, r, aba), cx = { x: 0, y: 0, width: w, height: h };
    var f = no(svg, 'filter', { id: id, x: 0, y: 0, width: w, height: h, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' });
    function img(src, res) { no(f, 'feImage', { href: src, preserveAspectRatio: 'none', result: res, x: cx.x, y: cx.y, width: w, height: h }); }
    img(m[0], 'mapa'); img(m[1], 'aro');
    no(f, 'feGaussianBlur', { 'in': 'SourceGraphic', stdDeviation: 6, edgeMode: 'duplicate', result: 'miolo' });
    no(f, 'feGaussianBlur', { 'in': 'SourceGraphic', stdDeviation: .7, edgeMode: 'duplicate', result: 'nitido' });
    no(f, 'feDisplacementMap', { 'in': 'nitido', in2: 'mapa', scale: aba * .84, xChannelSelector: 'R', yChannelSelector: 'G', result: 'curvo' });
    no(f, 'feComposite', { 'in': 'curvo', in2: 'aro', operator: 'in', result: 'borda' });
    no(f, 'feComposite', { 'in': 'borda', in2: 'miolo', operator: 'over' });
    return id;
  }
  function mede(e) {
    var w = Math.round(e.offsetWidth), h = Math.round(e.offsetHeight); if (!w || !h) return;
    var r = Math.min(Math.round(parseFloat(getComputedStyle(e).borderTopLeftRadius) || 0), Math.floor(h / 2), Math.floor(w / 2));
    var v = 'url("#' + filtro(w, h, r) + '")'; if (e.style.getPropertyValue('--lente') !== v) e.style.setProperty('--lente', v);
  }
  var olho = new ResizeObserver(function (l) { l.forEach(function (x) { mede(x.target); }); });
  function acha() { [].forEach.call(document.querySelectorAll('.abas-lista,.cr-flut,.chave-sug span,.rodape-dia:not(.falta-rodape)'), function (e) { if (!e.__lente) { e.__lente = 1; olho.observe(e); mede(e); } }); }
  new MutationObserver(acha).observe(document.getElementById('vista-dia'), { childList: true, subtree: true });
  acha(); H.classList.add('lente');
})();
