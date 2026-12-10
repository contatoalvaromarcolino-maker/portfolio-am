/* Tema AM da casa no celular: cores do metal e da seda de sistemas/projetos/painel/padrao/tokens.json (metal e cabecalho).
   Fica em arquivo porque a CSP do servidor é default-src 'self'. fundo.js lê __TEMA_METAL; a seda parte depois que
   seda_robusta.js carregou. */
window.__TEMA_METAL = { base: "#1F242D", meio: "#363D4A", brilho: "#566074", reflexo: "#C9D0DC", grao: 0.05, periodo_s: 90 };
window.__CAB = ["#05070C", "#C7CEDB", "#F0F4FF"];
document.addEventListener("DOMContentLoaded", function () {
  var c = document.querySelector(".cabwrap canvas.seda");
  if (!c || !window.SedaRobusta) return;
  function hx(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16) / 255; }); }
  window.SedaRobusta(c, window.__CAB.map(hx), 0.5);
});
