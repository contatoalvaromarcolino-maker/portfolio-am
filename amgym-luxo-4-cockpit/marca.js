/* Ponto único da marca: { nome, logo, joia }. Guarda no aparelho e aplica em tudo que mostra marca.
   HTML: data-marca="nome" recebe o nome; <img data-marca="logo"> recebe a logo. A joia vira data-joia no <html>, e as cores saem de tema/tokens.css. */
(function () {
  var CH = 'amgym-marca', PADRAO = { nome: 'AMGYM', logo: '', joia: 'onix' };
  var JOIAS = [['onix', 'Ônix'], ['rubi', 'Rubi'], ['jade', 'Jade'], ['safira', 'Safira'], ['esmeralda', 'Esmeralda'], ['ametista', 'Ametista'], ['ambar', 'Âmbar'], ['champanhe', 'Champanhe']];
  var m = {};
  try { m = JSON.parse(localStorage.getItem(CH)) || {}; } catch (e) { m = {}; }
  function v(c) { return m[c] || PADRAO[c]; }
  function esc(t) { return String(t).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function aplica() {
    var h = document.documentElement; h.dataset.joia = v('joia');
    h.classList.toggle('logo-propria', !!m.logo);
    document.querySelectorAll('[data-marca="nome"]').forEach(function (e) { e.textContent = v('nome'); });
    document.querySelectorAll('[data-marca="logo"]').forEach(function (e) { e.src = m.logo || 'am-mark.png'; });
    document.querySelectorAll('[data-marca-rotulo]').forEach(function (e) { e.setAttribute('aria-label', e.dataset.marcaRotulo + ' ' + v('nome')); });
    document.title = v('nome');
    var t = document.querySelector('meta[name="apple-mobile-web-app-title"]'); if (t) t.content = v('nome');
    var i = document.querySelector('link[rel="icon"]'); if (i) i.href = m.logo || 'am-mark.png';
  }
  /* devolve false se o aparelho não guardou (sem espaço); na tela vale assim mesmo */
  function muda(p) {
    Object.keys(p).forEach(function (k) { if (p[k] && p[k] !== PADRAO[k]) m[k] = p[k]; else delete m[k]; });
    aplica();
    document.dispatchEvent(new CustomEvent('marca', { detail: window.Marca.atual() }));
    try { localStorage.setItem(CH, JSON.stringify(m)); return true; } catch (e) { return false; }
  }
  window.Marca = {
    JOIAS: JOIAS, muda: muda, aplica: aplica,
    atual: function () { return { nome: v('nome'), logo: m.logo || '', joia: v('joia') }; },
    nomeSeguro: function () { return esc(v('nome')); }
  };
  document.documentElement.dataset.joia = v('joia');       /* antes da primeira pintura */
  document.addEventListener('DOMContentLoaded', aplica);
})();
