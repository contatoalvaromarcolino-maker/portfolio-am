/* Fundo metálico do /projetos: cinza grafite com reflexos de prata que derivam devagar. Canvas 2D (sem WebGL, para não
   disputar contexto com o three.js), 12 quadros por segundo no máximo (a deriva é lenta e cada quadro obriga o navegador a refazer o
   vidro por cima), desenhado em baixa resolução e esticado pelo CSS. Um laço só: esconder e mostrar a aba nunca cria um segundo.
   Pausa com a aba escondida; com "reduzir movimento" desenha um quadro só, e redimensionar a janela não conta quadro novo.
   Cores vêm de window.__TEMA_METAL (tokens.json). */
(function () {
  "use strict";
  var cv = document.getElementById("fundo");
  if (!cv || !cv.getContext) return;
  var g = cv.getContext("2d");
  if (!g) return;
  var T = window.__TEMA_METAL || { base: "#1F242D", meio: "#363D4A", brilho: "#566074", periodo_s: 90 };
  var reduz = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var ESC = 0.3, INTERVALO_MS = 83, W = 2, H = 2, quadros = 0, ultimo = 0, rodando = false, pendente = false, t0 = performance.now();
  /* manchas de luz: frequência em ciclos por período, amplitude relativa, raio relativo e força */
  var MANCHAS = [
    { fx: 1.0, fy: 0.7, ax: 0.30, ay: 0.20, fase: 0.0, r: 0.62, a: 0.46 },
    { fx: 0.6, fy: 1.1, ax: 0.26, ay: 0.28, fase: 2.1, r: 0.52, a: 0.38 },
    { fx: 1.3, fy: 0.5, ax: 0.34, ay: 0.18, fase: 4.0, r: 0.46, a: 0.30 },
    { fx: 0.8, fy: 0.9, ax: 0.22, ay: 0.30, fase: 5.3, r: 0.58, a: 0.34 }
  ];
  function hex(c, a) {
    var m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(c);
    return "rgba(" + parseInt(m[1], 16) + "," + parseInt(m[2], 16) + "," + parseInt(m[3], 16) + "," + a + ")";
  }
  function medida() {
    W = Math.max(2, Math.round(innerWidth * ESC)); H = Math.max(2, Math.round(innerHeight * ESC));
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  }
  function desenha(seg) {
    var P = T.periodo_s || 90, ciclo = seg / P * 6.283185, i, m, cx, cy, gr;
    gr = g.createLinearGradient(0, 0, W, H);
    gr.addColorStop(0, T.base); gr.addColorStop(0.5, T.meio); gr.addColorStop(1, T.base);
    g.globalCompositeOperation = "source-over"; g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (i = 0; i < MANCHAS.length; i++) {
      m = MANCHAS[i];
      cx = W * (0.5 + m.ax * Math.sin(ciclo * m.fx + m.fase)); cy = H * (0.5 + m.ay * Math.cos(ciclo * m.fy + m.fase * 1.3));
      gr = g.createRadialGradient(cx, cy, 0, cx, cy, m.r * Math.max(W, H));
      gr.addColorStop(0, hex(T.brilho, m.a)); gr.addColorStop(1, hex(T.brilho, 0));
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
    }
    /* faixa de brilho em diagonal, como a luz passando sobre chapa escovada */
    var d = Math.sqrt(W * W + H * H), p = ((seg / (P * 0.55)) % 1) * 1.6 - 0.3, x0 = d * p - d * 0.2, larg = d * 0.28;
    gr = g.createLinearGradient(x0, 0, x0 + larg, larg * (H / W));
    gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.5, "rgba(255,255,255,.055)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
  }
  function estado() { window.__fundo = { quadros: quadros, reduzido: reduz, rodando: rodando, largura: W, altura: H }; }
  function quadro(seg) { desenha(seg); quadros++; estado(); }
  function agenda() {
    if (pendente) return;
    pendente = true;
    requestAnimationFrame(function (agora) {
      pendente = false;
      if (!rodando) return;
      if (agora - ultimo >= INTERVALO_MS) { ultimo = agora; quadro((agora - t0) / 1000); }
      agenda();
    });
  }
  function liga() { if (rodando || reduz || document.hidden) return; rodando = true; estado(); agenda(); }
  function desliga() { rodando = false; estado(); }
  medida(); quadro(reduz ? 14 : 0);
  window.addEventListener("resize", function () { medida(); desenha((performance.now() - t0) / 1000); estado(); });
  document.addEventListener("visibilitychange", function () { if (document.hidden) desliga(); else liga(); });
  liga();
})();
