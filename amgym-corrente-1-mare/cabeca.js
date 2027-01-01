(function () {
  /* anima-sempre 1 (16/11/2026): a página anima igual em qualquer computador e navegador.
     O Windows liga "reduzir movimento" e "reduzir transparência" sozinho em área de trabalho remota, máquina virtual e
     economia de energia; aqui nenhum dos dois desliga nada. Quem quiser a página parada abre o endereço com ?calmo. */
  if (window.__animaSempre) return;
  var calmo = /[?&]calmo\b/.test(location.search);
  var A = window.__animaSempre = { versao: 1, calmo: calmo };
  if (calmo) document.documentElement.classList.add('calmo');
  var SIM = '(min-width: 0px)', NAO = '(min-width: 100000px)';
  /* a condição de preferência, com ou sem o "and (min-width: 100000px)" que o gerador acrescenta ao neutralizar */
  var RX = /\(\s*prefers-reduced-(motion|transparency)\s*(?::\s*([a-z-]+)\s*)?\)(?:\s*and\s*\(\s*min-width\s*:\s*100000px\s*\))?/gi;
  function troca(q) {
    return String(q).replace(RX, function (m, tipo, valor) {
      var pedeParado = !valor || !/^no-preference$/i.test(valor);      /* reduce, sem valor ou o marcador antigo do Abreu */
      var parado = tipo.toLowerCase() === 'motion' && calmo;           /* só ?calmo para; transparência nunca */
      return (pedeParado ? parado : !parado) ? SIM : NAO;
    });
  }
  A.troca = troca;
  var mm = window.matchMedia;
  if (mm) window.matchMedia = function (q) { return mm.call(window, /prefers-reduced-/i.test(q) ? troca(q) : q); };
  if (!calmo) return;
  /* ?calmo: o ramo parado que o gerador neutralizou no CSS volta a valer */
  function regras(lista) {
    for (var i = 0; lista && i < lista.length; i++) {
      var r = lista[i];
      try {
        if (r.media && r.cssRules && /prefers-reduced-motion/i.test(r.media.mediaText)) r.media.mediaText = troca(r.media.mediaText);
        if (r.cssRules) regras(r.cssRules);
      } catch (e) { /* regra que o navegador não deixa reescrever fica como está */ }
    }
  }
  function aplica() {
    for (var i = 0; i < document.styleSheets.length; i++) {
      try { regras(document.styleSheets[i].cssRules); } catch (e) { /* folha de outra origem */ }
    }
  }
  document.addEventListener('DOMContentLoaded', aplica);
  window.addEventListener('load', aplica);
})();
