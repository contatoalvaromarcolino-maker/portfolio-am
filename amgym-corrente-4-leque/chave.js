/* Só da prévia: a chave "Como é hoje / Sugestão". Liga a classe sug no <html>, guarda a escolha e avisa quem redesenha componente.
   As propostas usam Sugestao.aoDesenhar e Sugestao.aoMudar dentro de tema/sugestao.js; este arquivo não muda. */
(function () {
  var CH = 'amgym-sugestao-m', H = document.documentElement, on = true, aoMudar = [], aoDesenhar = [], olho = null, marcado = 0;
  try { on = localStorage.getItem(CH) !== '0'; } catch (e) { /* sem armazenamento */ }
  H.classList.toggle('sug', on);
  function palco() { return document.querySelector('.palco'); }
  /* o app refaz as telas por innerHTML; cada vez que uma muda, as funções de aoDesenhar rodam uma vez, sem se ouvirem */
  function desenha() {
    marcado = 0; if (!on || !olho) return;
    aoDesenhar.forEach(function (f) { f(palco()); });
    olho.takeRecords();
  }
  function agenda() { if (on && !marcado) marcado = requestAnimationFrame(desenha); }
  /* devolve as telas ao desenho do app, na mesma rolagem */
  function refaz() {
    var y = window.scrollY, dia = document.getElementById('vista-dia'), ex = document.getElementById('vista-ex'), aba = document.querySelector('.aba[aria-selected="true"]');
    if (!ex.hidden) window.__redesenhaEx();
    else if (!dia.hidden) window.__abreDia(window.__diaAtual);
    else if (aba) window.__vaiAba(aba.dataset.alvo);
    window.scrollTo(0, y);
  }
  function liga(v) {
    on = !!v; H.classList.toggle('sug', on);
    try { localStorage.setItem(CH, on ? '1' : '0'); } catch (e) { /* sem armazenamento */ }
    refaz(); pinta(); aoMudar.forEach(function (f) { f(on); }); agenda();
  }
  function pinta() {
    var b = document.getElementById('chave-sug'); b.setAttribute('aria-pressed', on);
    b.querySelector('span').textContent = on ? 'Sugestão' : 'Como é hoje';
  }
  window.Sugestao = {
    ligada: function () { return on; }, liga: liga,
    aoMudar: function (f) { aoMudar.push(f); },
    aoDesenhar: function (f) { aoDesenhar.push(f); agenda(); }
  };
  document.addEventListener('DOMContentLoaded', function () {
    document.getElementById('chave-sug').addEventListener('click', function () { liga(!on); });
    pinta();
    olho = new MutationObserver(agenda); olho.observe(palco(), { childList: true, subtree: true });
    agenda();
  });
})();
