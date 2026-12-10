/* AMGYM, aba Ajustes: dados de exemplo, descanso padrão, som e vibração, tela acesa no treino,
   cópia de segurança (copiar e restaurar o registro inteiro) e apagar os registros. */
(function () {
  var G = window.__G, S = G.S, box = document.getElementById('aba-ajustes');
  function chave(id, on, rot, sub) {
    return '<button type="button" class="aj-lin" id="' + id + '" aria-pressed="' + !!on + '"><span class="aj-t"><span class="aj-n">' + rot + '</span>' +
      (sub ? '<span class="aj-s">' + sub + '</span>' : '') + '</span><span class="aj-chave" aria-hidden="true"><i></i></span></button>';
  }
  function aviso() { document.getElementById('aviso-exemplo').hidden = !S.cfg.demo; }
  function desenha() {
    var desc = S.cfg.desc || 90;
    box.innerHTML =
      '<div class="gt">Treino</div><div class="grp aj">' +
      chave('aj-demo', S.cfg.demo, 'Dados de exemplo', 'Três meses inventados para ver as telas cheias. Seu registro nunca é apagado.') +
      chave('aj-tela', S.cfg.tela !== false, 'Tela acesa no treino', 'Enquanto uma série ou o descanso estiver aberto.') +
      '</div>' +
      '<div class="gt">Descanso</div><div class="grp aj"><div class="aj-lin fixa"><span class="aj-t"><span class="aj-n">Tempo padrão</span>' +
      '<span class="aj-s">Vale para exercício sem tempo próprio.</span></span></div>' +
      '<div class="pilula aj-desc" role="group" aria-label="Tempo padrão de descanso">' + [60, 90, 120, 180].map(function (t) {
        return '<button type="button" data-t="' + t + '" aria-pressed="' + (desc === t) + '">' + (t < 120 ? t + 's' : t / 60 + ' min') + '<i class="flash" aria-hidden="true"></i></button>';
      }).join('') + '</div>' +
      chave('aj-som', S.cfg.som, 'Bipe no fim do descanso') + chave('aj-vibra', S.cfg.vibra, 'Vibrar no fim do descanso') + '</div>' +
      '<div class="gt">Seus dados</div><div class="grp aj">' +
      '<p class="aj-s aj-txt">Tudo fica guardado neste celular. Copie de vez em quando para não perder se trocar de aparelho.</p>' +
      '<div class="duas"><button type="button" class="bt-sec" id="aj-copiar">Copiar meus dados</button><button type="button" class="bt-sec" id="aj-restaurar">Restaurar</button></div>' +
      '<textarea id="aj-caixa" rows="4" hidden spellcheck="false"></textarea><p class="salvo" id="aj-msg" aria-live="polite"></p>' +
      '<button type="button" class="bt-sec perigo" id="aj-apagar">Apagar meus registros</button></div>' +
      '<p class="aj-versao">AMGYM 1.0, parte do AM Operação</p>';
    liga();
  }
  function msg(t) { var m = document.getElementById('aj-msg'); m.textContent = t; }
  function redesenhaTudo() { window.__desenhaSemana(0); window.__seriesSemana(); aviso(); }
  function liga() {
    [['aj-demo', 'demo'], ['aj-tela', 'tela'], ['aj-som', 'som'], ['aj-vibra', 'vibra']].forEach(function (par) {
      document.getElementById(par[0]).addEventListener('click', function () {
        S.cfg[par[1]] = par[1] === 'tela' ? S.cfg.tela === false : !S.cfg[par[1]];
        G.grava(); desenha(); if (par[1] === 'demo') redesenhaTudo();
      });
    });
    box.querySelectorAll('.aj-desc button').forEach(function (b) {
      b.addEventListener('click', function () { S.cfg.desc = +b.dataset.t; G.grava(); desenha(); });
    });
    var caixa = document.getElementById('aj-caixa');
    document.getElementById('aj-copiar').addEventListener('click', function () {
      var txt = JSON.stringify({ amgym: 1, em: G.HOJE, dados: S });
      caixa.hidden = false; caixa.value = txt; caixa.select();
      var ok = function () { msg('Copiado. Cole num lugar seguro, como uma conversa com você mesmo.'); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(ok, function () { msg('Selecione o texto acima e copie.'); });
      else msg('Selecione o texto acima e copie.');
    });
    document.getElementById('aj-restaurar').addEventListener('click', function () {
      if (caixa.hidden || !caixa.value) { caixa.hidden = false; caixa.value = ''; caixa.focus(); msg('Cole a cópia aqui e toque em Restaurar de novo.'); return; }
      var d; try { d = JSON.parse(caixa.value); } catch (e) { msg('Esse texto não é uma cópia do AMGYM.'); return; }
      if (!d || d.amgym !== 1 || !d.dados) { msg('Esse texto não é uma cópia do AMGYM.'); return; }
      window.__confirma('Restaurar a cópia?', 'O que está neste celular será trocado pela cópia de ' + d.em + '.', 'Restaurar', function () {
        Object.keys(S).forEach(function (k) { delete S[k]; });
        Object.keys(d.dados).forEach(function (k) { S[k] = d.dados[k]; });
        G.grava(); location.reload();
      });
    });
    document.getElementById('aj-apagar').addEventListener('click', function () {
      window.__confirma('Apagar seus registros?', 'Séries, metas, pesos e anotações deste celular. Não tem volta.', 'Apagar', function () {
        ['reg', 'meta', 'nota', 'aq', 'peso', 'feitoEm', 'sessao'].forEach(function (k) { S[k] = {}; });
        G.grava(); redesenhaTudo(); msg('Registros apagados.');
      });
    });
  }
  var antes = window.__aoAbrirAba;
  window.__aoAbrirAba = function (id) { if (antes) antes(id); if (id === 'aba-ajustes') desenha(); };
  aviso();
})();
