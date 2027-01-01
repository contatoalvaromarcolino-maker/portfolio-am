/* SEDA DE PRATA: dobras largas de prata escura atrás do app inteiro, sempre em movimento e muito devagar.
   A fórmula das dobras é a do fundo do ACTA MAGNA (saas/atas-opr/plataforma/fundo.js), com três diferenças: a luz tem teto (--seda-alta),
   o enquadramento é de celular e o tempo vai e volta só no trecho em que o pano cai em dobras largas, porque no resto da volta a tela
   estreita ficava quase toda preta ou quase toda cinza. O ciclo fecha exato: não há emenda.
   1. WebGL em meia resolução, ampliado pelo navegador; 2. sem WebGL, ou se a placa largar o desenho, a mesma conta em canvas 2D pequeno.
   Para com a aba escondida, com a folha aberta e no descanso. Com "reduzir movimento" do aparelho ou ?calmo, um quadro parado. */
(function () {
  var H = document.documentElement, est = window.Fundo = { modo: '', quadros: 0, rodando: false };
  var cs = getComputedStyle(H);
  function num(n, r) { var v = parseFloat(cs.getPropertyValue(n)); return isNaN(v) ? r : v; }
  /* luz em L do OKLCH: vale, meio da dobra, crista */
  var L1 = num('--seda-funda', .07), L2 = num('--seda-meia', .25), L3 = num('--seda-alta', .4), CICLO = num('--seda-ciclo', 40);
  var LARG = .95, GIRO = -.685, FASE = 0, DOIS_PI = Math.PI * 2;
  /* f = fase do ciclo; devolve o tempo da fórmula e o passeio do pano, que impede a seda de parar quando o tempo inverte */
  function pose(f) { return [2.45 + .75 * Math.sin(f), .05 + .06 * Math.cos(f), .06 * Math.sin(f)]; }
  /* cabeca.js responde "não" à pergunta de reduzir movimento feita por matchMedia; a resposta verdadeira vem do CSS */
  function parado() { return H.classList.contains('calmo') || num('--seda-parada', 0) === 1; }

  var c = novo(), pintor = null, fase = FASE, ult = 0, raf = 0, W = 0, A = 0;
  function novo() { var n = document.createElement('canvas'); n.className = 'seda'; n.setAttribute('aria-hidden', 'true'); document.body.insertBefore(n, document.body.firstChild); return n; }

  function comGL() {
    var g = null, o = { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' };
    try { g = c.getContext('webgl', o); } catch (e) { g = null; }
    if (!g) return null;
    var VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
    var FS = 'precision highp float;uniform vec3 q;uniform vec2 res,vao;uniform vec3 luz;' +
      'float dobra(vec2 f){float t=q.x;vec2 p=(f/res-.5)*vao+q.yz;float s=sin(' + GIRO + '),k=cos(' + GIRO + ');vec2 u=vec2(k*p.x-s*p.y,s*p.x+k*p.y)+.5;' +
      'for(int n=1;n<=11;n++){float i=float(n);u.x+=.45/i*cos(t+i*1.5*u.y);u.y+=.45/i*cos(t+i*u.x);}' +
      'float m=.42+.5*sin(u.x*2.075)*cos(u.y*2.075);' +
      'return mix(mix(luz.x,luz.y,smoothstep(.15,.6,m)),luz.z,smoothstep(.5,.96,m));}' +
      /* quatro amostras por ponto: a quina da dobra é quase um degrau e, com uma só, vira serrilhado que anda */
      'void main(){vec2 f=gl_FragCoord.xy;float L=.25*(dobra(f+vec2(.13,.38))+dobra(f+vec2(-.38,.13))+dobra(f+vec2(-.13,-.38))+dobra(f+vec2(.38,-.13)));' +
      'vec3 v=L*L*L*vec3(.965,.995,1.06);v=mix(12.92*v,1.055*pow(max(v,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,v));' +
      /* meio degrau de 8 bits, invisível, só para o degradê escuro não virar faixa */
      'v+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;gl_FragColor=vec4(v,1.);}';
    function sh(tipo, txt) { var x = g.createShader(tipo); g.shaderSource(x, txt); g.compileShader(x); return x; }
    var p = g.createProgram(); g.attachShader(p, sh(g.VERTEX_SHADER, VS)); g.attachShader(p, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(p);
    if (!g.getProgramParameter(p, g.LINK_STATUS)) return null;
    g.useProgram(p); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    var a = g.getAttribLocation(p, 'a'); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0);
    function U(n) { return g.getUniformLocation(p, n); }
    var uq = U('q'), ur = U('res'), uv = U('vao'); g.uniform3f(U('luz'), L1, L2, L3);
    c.addEventListener('webglcontextlost', function () { if (pintor && pintor.modo === 'webgl') troca(); });
    return {
      modo: 'webgl', passo: 30,
      tam: function () { c.width = Math.round(W / 2); c.height = Math.round(A / 2); g.viewport(0, 0, c.width, c.height); g.uniform2f(ur, c.width, c.height); var v = vao(); g.uniform2f(uv, v[0], v[1]); },
      pinta: function (f) { var z = pose(f); g.uniform3f(uq, z[0], z[1], z[2]); g.drawArrays(g.TRIANGLES, 0, 3); }
    };
  }

  function com2D() {
    var x = null; try { x = c.getContext('2d', { alpha: false }); } catch (e) { x = null; }
    if (!x) return null;
    var img, w, h, tab = new Uint8Array(3 * 1024), q = [.965, .995, 1.06];
    for (var i = 0; i < 1024; i++) for (var n = 0; n < 3; n++) { var m = .42 - .5 + i / 1023, L = L1 + (L2 - L1) * ss(.15, .6, m); L += (L3 - L) * ss(.5, .96, m); var v = L * L * L * q[n]; tab[i * 3 + n] = Math.round(255 * (v <= .0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - .055)); }
    function ss(a, b, z) { z = Math.min(1, Math.max(0, (z - a) / (b - a))); return z * z * (3 - 2 * z); }
    return {
      modo: '2d', passo: 66,
      tam: function () { w = c.width = 64; h = c.height = Math.round(64 * A / W); img = x.createImageData(w, h); },
      pinta: function (f) {
        var z = pose(f), t = z[0], d = img.data, o = 0, v = vao(), s = Math.sin(GIRO), k = Math.cos(GIRO);
        for (var py = 0; py < h; py++) for (var px = 0; px < w; px++) {
          var a = ((px + .5) / w - .5) * v[0] + z[1], b = (.5 - (py + .5) / h) * v[1] + z[2], X = k * a - s * b + .5, Y = s * a + k * b + .5;
          for (var i = 1; i <= 11; i++) { X += .45 / i * Math.cos(t + i * 1.5 * Y); Y += .45 / i * Math.cos(t + i * X); }
          var j = 3 * Math.round(1023 * (.5 + .5 * Math.sin(X * 2.075) * Math.cos(Y * 2.075)));
          d[o++] = tab[j]; d[o++] = tab[j + 1]; d[o++] = tab[j + 2]; d[o++] = 255;
        }
        x.putImageData(img, 0, 0);
      }
    };
  }
  /* quanto do tecido cabe na tela: a largura é fixa até 560 px, e daí para cima cresce junto */
  function vao() { var l = LARG * Math.max(1, W / 560); return [l, l * A / W]; }
  /* canvas que já teve WebGL não aceita 2D: entra outro no lugar */
  function troca() { olho.disconnect(); c.remove(); c = novo(); c.classList.add('seda-2d'); pintor = com2D(); est.modo = pintor ? pintor.modo : ''; olho.observe(c); mede(); }

  function pinta() { if (!pintor || !W) return; pintor.pinta(fase); est.quadros++; }
  function mede() { var w = c.clientWidth, a = c.clientHeight; if (!pintor || !w || !a) return; W = w; A = a; pintor.tam(); pinta(); }
  function coberto() {
    var f = document.getElementById('folha'), d = document.getElementById('cr-cheio');
    return document.hidden || !!(f && f.classList.contains('aberta')) || !!(d && !d.hidden);
  }
  function laco(t) {
    raf = requestAnimationFrame(laco);
    var dt = t - ult; if (dt < pintor.passo) return;
    ult = t; fase = (fase + Math.min(dt, 100) / 1000 / CICLO * DOIS_PI) % DOIS_PI; pinta();
  }
  function ajusta() {
    var anda = !!pintor && !parado() && !coberto(); est.rodando = anda;
    if (anda && !raf) { ult = performance.now(); raf = requestAnimationFrame(laco); }
    if (!anda && raf) { cancelAnimationFrame(raf); raf = 0; }
  }

  pintor = comGL(); var olho = new ResizeObserver(mede);
  if (pintor) { est.modo = pintor.modo; olho.observe(c); mede(); } else troca();
  ajusta();
  document.addEventListener('visibilitychange', ajusta);
  ['folha', 'cr-cheio'].forEach(function (id) { var e = document.getElementById(id); if (e) new MutationObserver(ajusta).observe(e, { attributes: true, attributeFilter: ['class', 'hidden'] }); });
})();
