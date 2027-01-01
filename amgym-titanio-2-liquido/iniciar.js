/* AMGYM, arranque: redesenho depois de ler o servidor, service worker próprio e abertura da sincronização. */
(function () {
  function marca(dia, el) {
    if (!el || !dia.contains(el)) return null;
    if (el.id) return '#' + el.id;
    var s = ['data-ex', 'data-pos', 'data-dir'].filter(function (a) { return el.hasAttribute(a); })
      .map(function (a) { return '[' + a + '="' + el.getAttribute(a) + '"]'; }).join('');
    return s || (el.classList.contains('comecar') ? '.comecar' : null);
  }
  window.__redesenha = function () {
    if (window.__redesenhaSemana) window.__redesenhaSemana(); /* fica na semana que está sendo vista */
    if (window.__desenhaGordura) window.__desenhaGordura();
    var aj = document.getElementById('aba-ajustes'), est = document.getElementById('aba-corpo');
    var dieta = document.getElementById('aba-dieta');
    if (dieta && !dieta.hidden && window.__redesenhaDieta) window.__redesenhaDieta(); /* sem a cascata: não pisca */
    var dia = document.getElementById('vista-dia');
    if (dia && !dia.hidden && window.__abreDia) {
      /* abreDia recria a tela e vai ao topo: guarda a rolagem e o foco */
      var y = window.scrollY, onde = marca(dia, document.activeElement);
      var abertos = Array.prototype.map.call(dia.querySelectorAll('[data-prep]'), function (b) { return b.getAttribute('aria-expanded') === 'true'; });
      window.__abreDia(window.__diaAtual);
      /* o preparo aberto continua aberto: o mesmo toque de quem abriu (treino.js) */
      Array.prototype.forEach.call(dia.querySelectorAll('[data-prep]'), function (b, i) { if (abertos[i] && b.getAttribute('aria-expanded') !== 'true') b.click(); });
      var alvo = onde && dia.querySelector(onde);
      if (alvo) alvo.focus({ preventScroll: true });
      window.scrollTo(0, y);
    }
    if (aj && !aj.hidden && window.__aoAbrirAba) window.__aoAbrirAba('aba-ajustes');
    if (est && !est.hidden && window.__aoAbrirAba) window.__aoAbrirAba('aba-corpo');
  };
  /* prévia: sem service worker (exemplo-api.js tira o registro antigo deste endereço) */
  /* dia pedido no endereço (#2026-12-23): só aqui, com todos os scripts carregados */
  if (window.location && window.location.hash.length > 1) window.__abreDia(window.location.hash.slice(1));
  /* voltar do aparelho: uma tela de cada vez. Cada nível aberto por toque (dia ou outra aba, exercício, janela) põe uma
     entrada no histórico; o que se fechou pelos botões do app deixa entrada sobrando, que é pulada. */
  function aberto(id) { return !document.getElementById(id).hidden; }
  /* descanso em tela cheia: um nível acima do exercício, e voltar é o Minimizar */
  function descansoCheio() { return document.getElementById('cr-cheio').hidden === false; }
  function nivel() {
    return (descansoCheio() ? 1 : 0) + (document.body.style.overflow === 'hidden' ? 1 : 0) + (aberto('vista-ex') ? 2 : aberto('vista-dia') ? 1 : 0) + (aberto('aba-semana') ? 0 : 1);
  }
  function voltaUma() {
    if (descansoCheio()) document.getElementById('cc-min').click();
    else if (document.body.style.overflow === 'hidden') document.getElementById('folha-x').click();
    else if (aberto('vista-ex')) document.getElementById('voltar-ex').click();
    else if (aberto('vista-dia')) document.getElementById('voltar').click();
    else window.__vaiAba('aba-semana');
  }
  if (window.history && window.history.pushState) {
    var naPilha = (window.history.state && window.history.state.amgym) || 0;
    document.addEventListener('click', function () { while (naPilha < nivel()) window.history.pushState({ amgym: ++naPilha }, ''); });
    window.addEventListener('popstate', function (ev) {
      var n = (ev.state && ev.state.amgym) || 0, foiParaTras = n < naPilha;
      naPilha = n;
      if (!foiParaTras) return;
      if (nivel() > n) voltaUma(); else window.history.back();
    });
  }
  window.Cat.pronto.then(function () {
    window.__redesenha();
    return window.Cat.garantir(window.Cat.idsDoPlano(window.__G.S)).then(window.__redesenha);
  });
  window.Sync.iniciar().then(function () { return window.Sync.pintar(); }).catch(function () { window.Sync.pintar(); });
})();
