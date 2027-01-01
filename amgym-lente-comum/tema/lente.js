/* A lente do Vidro Líquido, igual no iPhone e no Android. O WebKit não aceita filtro SVG em backdrop-filter, mas aceita em filter comum.
   Então a borda é uma cópia do conteúdo que rola, recortada no tamanho da peça, alinhada à rolagem e curvada por filter:url(). O miolo segue com
   backdrop-filter: blur(). O mapa vem de um canvas dentro da peça filtrada, sem feImage e sem imagem data:, que o default-src 'self' do servidor recusa.
   A cópia mora em shadow root: não repete id, não aparece em querySelector e não recebe toque nem leitor de tela. */
(function () {
  if (!window.ResizeObserver || !Element.prototype.attachShadow || !('adoptedStyleSheets' in Document.prototype)) return;
  var NS = 'http://www.w3.org/2000/svg', H = document.documentElement, palco = document.querySelector('.palco'), feitos = {}, mapas = {}, pecas = [], folhaCss = null;
  var VIDROS = '.abas-lista,.cr-flut,.chave-sug span,.rodape-dia:not(.falta-rodape)';
  var svg = document.createElementNS(NS, 'svg'); svg.setAttribute('width', 0); svg.setAttribute('height', 0); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('class', 'lente-svg');
  document.body.appendChild(svg);
  function no(pai, nome, at) { var n = document.createElementNS(NS, nome); for (var k in at) n.setAttribute(k, at[k]); pai.appendChild(n); return n; }
  function div(c) { var d = document.createElement('div'); d.className = c; return d; }

  /* vermelho leva x, verde leva y, azul diz quanto do aro aparece (nítido só nos 12 px de fora) */
  function mapa(w, h, r, aba) {
    var d = new ImageData(w, h);
    for (var y = 0, i = 0; y < h; y++) for (var x = 0; x < w; x++, i += 4) {
      var px = x + .5 - w / 2, py = y + .5 - h / 2, qx = Math.abs(px) - (w / 2 - r), qy = Math.abs(py) - (h / 2 - r), nx = 0, ny = 0, p;
      if (qx > 0 && qy > 0) { var l = Math.hypot(qx, qy); p = r - l; nx = qx / l; ny = qy / l; }
      else if (qx > qy) { p = r - qx; nx = 1; } else { p = r - qy; ny = 1; }
      var f = Math.pow(1 - Math.min(1, Math.max(0, p / aba)), 2);
      d.data[i] = Math.round(127.5 - (px < 0 ? -nx : nx) * f * 127.5); d.data[i + 1] = Math.round(127.5 - (py < 0 ? -ny : ny) * f * 127.5);
      d.data[i + 2] = Math.round(255 * Math.min(1, Math.max(0, 2 - 2 * p / (aba * .55)))); d.data[i + 3] = 255;
    }
    return d;
  }
  function satura(s, b) {
    var l = [.213, .715, .072], m = []; for (var i = 0; i < 3; i++) { for (var j = 0; j < 3; j++) m.push((b * (l[j] * (1 - s) + (i === j ? s : 0))).toFixed(4)); m.push(0, 0); }
    return m.join(' ') + ' 0 0 0 1 0';
  }
  /* a peça filtrada tem o dobro da altura: conteúdo em cima, mapa embaixo; feOffset sobe o mapa para cima do conteúdo */
  function filtro(w, h, r) {
    var id = 'lente-' + w + '-' + h + '-' + r; if (feitos[id]) return id; feitos[id] = 1;
    var aba = Math.min(22, h * .4); mapas[id] = mapa(w, h, r, aba);
    var f = no(svg, 'filter', { id: id, x: 0, y: 0, width: 1, height: 1, primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' });
    /* sem x, y, width e height nos passos: com sub-região o WebKit 26 apaga a borda inteira. O desfoque de .7 tira o serrilhado do deslocamento */
    no(f, 'feOffset', { 'in': 'SourceGraphic', dx: 0, dy: -h, result: 'mapa' });
    no(f, 'feGaussianBlur', { 'in': 'SourceGraphic', stdDeviation: .7, result: 'nitido' });
    no(f, 'feDisplacementMap', { 'in': 'nitido', in2: 'mapa', scale: aba * .84, xChannelSelector: 'R', yChannelSelector: 'G', result: 'curvo' });
    /* o mesmo tom de --vidro-tom em duas matrizes: saturate(190%) com brightness(2.6), que estoura no branco, e brightness(.42) */
    no(f, 'feColorMatrix', { 'in': 'curvo', type: 'matrix', values: satura(1.9, 2.6), result: 'aceso' });
    no(f, 'feColorMatrix', { 'in': 'aceso', type: 'matrix', values: '.42 0 0 0 0  0 .42 0 0 0  0 0 .42 0 0  0 0 0 1 0', result: 'tom' });
    no(f, 'feColorMatrix', { 'in': 'mapa', type: 'matrix', values: '0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 1 0 0', result: 'aro' });
    no(f, 'feComposite', { 'in': 'tom', in2: 'aro', operator: 'in' });
    return id;
  }

  /* as regras da página, numa folha só para todas as cópias */
  function estilos() {
    if (folhaCss) return folhaCss;
    var t = ''; [].forEach.call(document.styleSheets, function (s) { [].forEach.call(s.cssRules, function (r) { if (r.type !== 5) t += r.cssText + '\n'; }); });
    t += '*,*::before,*::after{animation:none!important;transition:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}html,body{display:block!important;position:static!important;margin:0!important;padding:0!important;min-height:0!important;height:auto!important;background:none!important;overflow:visible!important}' +
      '.palco{position:absolute!important;left:0;top:0;margin:0!important;transform-origin:0 0}.rodape-dia{visibility:hidden!important}.lc-mapa{position:absolute;left:0;z-index:9}.lc-vista{position:absolute;left:0;top:0;overflow:hidden}';
    folhaCss = new CSSStyleSheet(); folhaCss.replaceSync(t); return folhaCss;
  }
  function monta(e) {
    var p = { e: e, janela: div('lc-janela'), fil: div('lc-fil'), luz: div('lc-luz'), vista: div('lc-vista'), mapa: document.createElement('canvas'), chave: '' };
    p.janela.setAttribute('aria-hidden', 'true'); p.janela.inert = true; p.mapa.className = 'lc-mapa';
    var s = p.fil.attachShadow({ mode: 'open' }); s.adoptedStyleSheets = [estilos()];
    p.html = document.createElement('html'); p.corpo = document.createElement('body'); p.html.appendChild(p.corpo); p.vista.appendChild(p.html);
    s.appendChild(p.vista); s.appendChild(p.mapa); p.janela.appendChild(p.fil); p.janela.appendChild(p.luz);
    e.__lente = p; pecas.push(p); olho.observe(e); mede(p);
  }
  function mede(p) {
    var e = p.e, w = Math.round(e.offsetWidth), h = Math.round(e.offsetHeight); if (!w || !h) { p.chave = ''; return; }
    var r = Math.min(Math.round(parseFloat(getComputedStyle(e).borderTopLeftRadius) || 0), Math.floor(h / 2), Math.floor(w / 2)), id = filtro(w, h, r);
    if (p.janela.parentNode !== e) e.insertBefore(p.janela, e.firstChild);
    if (p.chave === id) return; p.chave = id;
    p.janela.style.cssText = 'width:' + w + 'px;height:' + h + 'px;left:' + -e.clientLeft + 'px;top:' + -e.clientTop + 'px';
    p.luz.style.cssText = 'inset:' + e.clientTop + 'px ' + e.clientLeft + 'px';   /* a luz de dentro começa depois da borda, como no box-shadow da peça */
    p.fil.style.cssText = 'height:' + 2 * h + 'px;filter:url("#' + id + '")';
    p.vista.style.cssText = 'width:' + w + 'px;height:' + h + 'px'; p.mapa.width = w; p.mapa.height = h; p.mapa.style.cssText = 'top:' + h + 'px;width:' + w + 'px;height:' + h + 'px';
    p.mapa.getContext('2d').putImageData(mapas[id], 0, 0); p.velha = 1;
  }
  function aVista(p) { return p.chave && p.e.isConnected && p.janela.offsetWidth > 0; }

  /* a cópia: só a tela aberta, refeita quando algo muda nela */
  function copia(p) {
    p.velha = 0; var c = palco.cloneNode(false);
    [].forEach.call(palco.children, function (v) { if (!v.hidden) c.appendChild(v.cloneNode(true)); });
    [].forEach.call(c.querySelectorAll('.lc-janela'), function (n) { n.remove(); });
    c.style.width = palco.offsetWidth + 'px';
    [].forEach.call(H.attributes, function (a) { if (a.name !== 'style') p.html.setAttribute(a.name, a.value); });
    p.corpo.className = document.body.className; p.corpo.replaceChildren(c); p.copia = c; p.pos = '';
  }
  function alinha(p, o) {
    var b = p.janela.getBoundingClientRect(), t = 'translate(' + (o.left - b.left).toFixed(2) + 'px,' + (o.top - b.top).toFixed(2) + 'px)';
    if (t !== p.pos) { p.pos = t; p.copia.style.transform = t; }
  }

  var ate = 0, rodando = 0, ultima = 0;
  function passo(t) {
    var refaz = t - ultima > 120, falta = 0, o = palco.getBoundingClientRect();
    pecas = pecas.filter(function (p) { if (p.e.isConnected) return true; olho.unobserve(p.e); return false; });
    pecas.forEach(function (p) {
      if (p.janela.parentNode !== p.e) mede(p);
      if (!aVista(p)) return;
      if (p.velha) { if (refaz || !p.copia) { copia(p); ultima = t; } else falta = 1; }
      alinha(p, o);
    });
    if (t < ate || falta) requestAnimationFrame(passo); else rodando = 0;
  }
  function acorda(ms) { ate = Math.max(ate, performance.now() + ms); if (!rodando) { rodando = 1; requestAnimationFrame(passo); } }
  function suja() { pecas.forEach(function (p) { p.velha = 1; }); acorda(450); }

  var olho = new ResizeObserver(function (l) { l.forEach(function (x) { mede(x.target.__lente); }); acorda(200); });
  function acha() { [].forEach.call(document.querySelectorAll(VIDROS), function (e) { if (!e.__lente) monta(e); }); }
  function nossa(n) { return n.nodeType === 1 && (n.classList.contains('lc-janela') || n.closest('.lc-janela')); }
  new MutationObserver(function (l) {
    if (l.every(function (m) { return nossa(m.target) || m.type === 'childList' && m.addedNodes.length + m.removedNodes.length > 0 && [].every.call(m.addedNodes, nossa) && [].every.call(m.removedNodes, nossa); })) return;
    acha(); suja();
  }).observe(palco, { childList: true, subtree: true, attributes: true, characterData: true });
  new MutationObserver(suja).observe(H, { attributes: true });
  new MutationObserver(function () { acorda(450); }).observe(document.body, { attributes: true, subtree: false, childList: true });
  ['chave-sug', 'cr-flut', 'folha'].forEach(function (i) { new MutationObserver(function () { acorda(450); }).observe(document.getElementById(i), { attributes: true, childList: true, subtree: true, attributeFilter: ['hidden', 'class', 'aria-pressed'] }); });
  palco.addEventListener('load', function () { suja(); }, true);
  window.addEventListener('scroll', function () { acorda(160); }, { passive: true });
  window.addEventListener('resize', suja);
  acha(); H.classList.add('lente'); acorda(600);
})();
