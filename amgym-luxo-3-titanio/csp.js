/* A VPS serve o app com Content-Security-Policy default-src 'self', que recusa style="" escrito em HTML.
   As telas escrevem data-css="..." e aqui o estilo entra pelo CSSOM, que a política permite. */
(function () {
  function aplica(raiz) {
    if (raiz.nodeType !== 1) return;
    if (raiz.hasAttribute('data-css')) { raiz.style.cssText += ';' + raiz.getAttribute('data-css'); raiz.removeAttribute('data-css'); }
    var l = raiz.querySelectorAll('[data-css]');
    for (var i = 0; i < l.length; i++) { l[i].style.cssText += ';' + l[i].getAttribute('data-css'); l[i].removeAttribute('data-css'); }
  }
  new MutationObserver(function (ms) {
    ms.forEach(function (m) { for (var i = 0; i < m.addedNodes.length; i++) aplica(m.addedNodes[i]); });
  }).observe(document.documentElement, { childList: true, subtree: true });
})();
