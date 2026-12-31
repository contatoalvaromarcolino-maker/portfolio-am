/* MAISON: o pouco que o CSS não resolve. Tudo que entra no palco some quando o app refaz a tela; o fio do descanso mora fora dele e sai em aoMudar. */
(function () {
  function cada(raiz, sel, fn) {
    raiz.querySelectorAll(sel).forEach(function (e) { if (e.dataset.maison) return; e.dataset.maison = 1; fn(e); });
  }
  Sugestao.aoDesenhar(function (palco) {
    /* "dezembro de 2026" vira mês em título e ano em itálico */
    cada(palco, '.cal-nav .periodo', function (p) {
      var q = p.textContent.split(' de '); if (q.length < 2) return;
      p.innerHTML = '<span class="cal-m"></span><span class="cal-a"></span>';
      p.firstChild.textContent = q[0]; p.lastChild.textContent = q[1];
    });
    /* carga por extenso ("corpo", "metade da carga") não leva kg; "—" não leva "Antes:" */
    cada(palco, '.s-kg', function (e) { if (!/\d/.test(e.textContent) || /%/.test(e.textContent)) e.classList.add('s-txt'); });
    cada(palco, '.s-ant', function (e) { if (e.textContent === '—') { e.classList.add('s-nada'); e.textContent = 'Primeira vez'; } });
    /* carga do último treino por escrito, lida do próprio gráfico */
    cada(palco, '.evo', function (e) {
      var g = e.querySelector('.evo-g'), m = g && / a ([\d.,]+) (\S+)$/.exec(g.getAttribute('aria-label') || ''); if (!m) return;
      var n = document.createElement('p'); n.className = 'evo-atual'; n.textContent = m[1];
      var u = document.createElement('small'); u.textContent = m[2]; n.appendChild(u);
      e.querySelector('.evo-cab').insertAdjacentElement('afterend', n);
    });
  });

  /* a aba escondida não é refeita ao trocar a chave: aqui ela volta ao que o app escreveu */
  function desfaz() {
    document.querySelectorAll('.evo-atual').forEach(function (e) { e.remove(); });
    document.querySelectorAll('[data-maison]').forEach(function (e) {
      delete e.dataset.maison;
      if (e.matches('.periodo')) e.textContent = e.textContent.replace(/(\d{4})$/, ' de $1');
      if (e.matches('.s-nada')) { e.classList.remove('s-nada'); e.textContent = '—'; }
      e.classList.remove('s-txt');
    });
  }

  /* descanso: o que falta corre num fio, lido do anel que o app já calcula */
  var cheio = document.getElementById('cr-cheio'), t = document.getElementById('cc-t'), prog = document.getElementById('cc-prog'), fio = null, olho = null;
  function mede() {
    if (!fio) return;
    var c = parseFloat(prog.style.strokeDasharray) || 1, o = parseFloat(prog.style.strokeDashoffset) || 0;
    fio.firstChild.style.transform = 'scaleX(' + Math.max(0, 1 - o / c) + ')';
  }
  function poe(ligada) {
    if (ligada && !fio) {
      fio = document.createElement('div'); fio.className = 'cc-fio'; fio.setAttribute('aria-hidden', 'true'); fio.appendChild(document.createElement('i'));
      cheio.insertBefore(fio, cheio.querySelector('.cc-aj'));
      olho = new MutationObserver(mede); olho.observe(prog, { attributes: true, attributeFilter: ['style'] }); mede();
    } else if (!ligada && fio) { olho.disconnect(); fio.remove(); fio = olho = null; }
  }
  Sugestao.aoMudar(function (ligada) { poe(ligada); if (!ligada) desfaz(); }); poe(Sugestao.ligada());
})();
