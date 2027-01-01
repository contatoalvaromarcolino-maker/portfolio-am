/* AMGYM, aba Ajustes: descanso padrão, som e vibração, tela acesa no treino,
   cópia de segurança (copiar e restaurar o registro inteiro) e apagar os registros. */
(function () {
  var G = window.__G, S = G.S, box = document.getElementById('aba-ajustes');
  function chave(id, on, rot, sub) {
    return '<button type="button" class="aj-lin" id="' + id + '" aria-pressed="' + !!on + '"><span class="aj-t"><span class="aj-n">' + rot + '</span>' +
      (sub ? '<span class="aj-s">' + sub + '</span>' : '') + '</span><span class="aj-chave" aria-hidden="true"><i></i></span></button>';
  }
  function desenha() {
    var desc = S.cfg.desc || 90, mais = S.cfg.descPasso === undefined ? 30 : S.cfg.descPasso;
    box.innerHTML =
      window.Aparencia.linha() +
      '<div class="gt">Treino</div><div class="grp aj">' +
      chave('aj-tela', S.cfg.tela !== false, 'Tela acesa no treino', 'Enquanto uma série ou o descanso estiver aberto.') +
      '</div>' +
      '<div class="gt">Descanso</div><div class="grp aj"><div class="aj-lin fixa"><span class="aj-t"><span class="aj-n">Tempo padrão</span>' +
      '<span class="aj-s">Vale para exercício sem tempo próprio.</span></span></div>' +
      '<div class="pilula aj-desc" role="group" aria-label="Tempo padrão de descanso">' + [60, 90, 120, 180].map(function (t) {
        return '<button type="button" data-t="' + t + '" aria-pressed="' + (desc === t) + '">' + (t < 120 ? t + 's' : t / 60 + ' min') + '<i class="flash" aria-hidden="true"></i></button>';
      }).join('') + '</div>' +
      chave('aj-mais', S.cfg.descMais, 'Aumentar a cada série', 'A pausa cresce conforme as séries ficam mais pesadas.') +
      '<div class="passos peso-passo aj-passo"' + (S.cfg.descMais ? '' : ' hidden') + '><div class="passo"><label class="p-r" for="aj-mais-v">Somar a cada série</label><div class="p-l">' +
      '<button type="button" data-d="-5" aria-label="Menos 5 segundos">−</button>' +
      '<input class="p-v p-in" type="text" inputmode="numeric" enterkeyhint="done" id="aj-mais-v" value="' + mais + '">' +
      '<button type="button" data-d="5" aria-label="Mais 5 segundos">+</button></div><span class="p-u">segundos</span></div></div>' +
      chave('aj-som', S.cfg.som, 'Bipe no fim do descanso') + chave('aj-vibra', S.cfg.vibra, 'Vibrar no fim do descanso') + '</div>' +
      '<div class="gt">Seus dados</div><div class="grp aj">' +
      '<p class="aj-s aj-txt" id="aj-sync" role="status"></p>' +
      (window.Sync && window.Sync.estado().guardado === false ? '<p class="aj-s aj-txt">Se faltar espaço, o celular pode limpar os dados do app. O que já foi enviado volta da sua conta.</p>' : '') +
      '<p class="aj-s aj-txt">Seus registros ficam na sua conta e neste celular. Sem sinal, o app guarda e envia quando voltar.</p>' +
      '<p class="aj-s aj-txt">É um arquivo técnico (.json) com todos os seus registros, para guardar ou passar a outro sistema. Fotos e exames você baixa abrindo cada um em Corpo.</p>' +
      '<div class="duas"><button type="button" class="bt-sec" id="aj-exportar">Exportar meus dados</button><button type="button" class="bt-sec" id="aj-sair">Sair</button></div>' +
      '<p class="aj-s aj-txt" id="aj-msg" aria-live="polite"></p>' +
      '<a class="bt-sec" id="aj-termo" href="termo.html?ler=1">Ler o termo</a>' +
      '<div class="duas"><button type="button" class="bt-sec perigo" id="aj-apagar">Apagar meus registros</button>' +
      '<button type="button" class="bt-sec perigo" id="aj-excluir">Excluir minha conta</button></div></div>' +
      '<p class="aj-versao">' + window.Marca.nomeSeguro() + ', prévia com dados de exemplo</p>';
    liga();
  }
  function msg(t) { var m = document.getElementById('aj-msg'); m.textContent = t; }
  function liga() {
    [['aj-tela', 'tela'], ['aj-som', 'som'], ['aj-vibra', 'vibra'], ['aj-mais', 'descMais']].forEach(function (par) {
      document.getElementById(par[0]).addEventListener('click', function () {
        S.cfg[par[1]] = par[1] === 'tela' ? S.cfg.tela === false : !S.cfg[par[1]];
        G.grava(); desenha();
      });
    });
    box.querySelectorAll('.aj-desc button').forEach(function (b) {
      b.addEventListener('click', function () { S.cfg.desc = +b.dataset.t; G.grava(); desenha(); });
    });
    /* quanto somar a cada série: de 0 a 300 segundos, digitado ou de 5 em 5 */
    var campo = document.getElementById('aj-mais-v');
    function soma(v) { S.cfg.descPasso = Math.max(0, Math.min(300, Math.round(v))); G.grava(); campo.value = S.cfg.descPasso; }
    campo.addEventListener('focus', function () { campo.select(); });
    campo.addEventListener('change', function () { var v = parseInt(campo.value, 10); soma(isNaN(v) ? 0 : v); });
    box.querySelectorAll('.aj-passo button').forEach(function (b) {
      b.addEventListener('click', function () { soma((S.cfg.descPasso === undefined ? 30 : S.cfg.descPasso) + +b.dataset.d); campo.classList.remove('liga'); void campo.offsetWidth; campo.classList.add('liga'); });
    });
    var el = document.getElementById('aj-sync'); if (el && window.Sync) { var e = window.Sync.estado(); el.textContent = !e.fila ? 'Tudo salvo no servidor.' : e.fila + ' por enviar.' + (e.recusados ? ' O servidor recusou ' + e.recusados + ', que continua' + (e.recusados > 1 ? 'm' : '') + ' neste celular.' : ''); }
    document.getElementById('aj-exportar').addEventListener('click', function () {
      msg('Preparando o arquivo...');
      window.Sync.exportar().then(function () { msg('Arquivo baixado.'); }, function () { msg('Não foi possível exportar agora. Veja se há sinal.'); });
    });
    document.getElementById('aj-sair').addEventListener('click', function () {
      window.__confirma('Sair da conta?', navigator.onLine === false ? 'Você está sem internet. O treino guardado só volta a aparecer quando houver internet e você entrar de novo.' : 'O app envia o que está esperando e fecha a sessão neste celular.', 'Sair', function () { window.Sync.sair(); });
    });
    document.getElementById('aj-apagar').addEventListener('click', function () {
      window.__confirma('Apagar seus registros?', 'Séries, metas, pesos, cinturas, faltas, refeições marcadas e anotações deste celular. Não tem volta.', 'Apagar', function () {
        ['reg', 'meta', 'nota', 'aq', 'peso', 'cintura', 'falta', 'refeicao', 'feitoEm', 'concluido', 'carimbo', 'sessao'].forEach(function (k) { S[k] = {}; });
        G.grava(); window.__desenhaSemana(0); msg('Registros apagados.');
      });
    });
    document.getElementById('aj-excluir').addEventListener('click', function () {
      window.__confirma('Excluir sua conta?', 'Sai tudo do app e do servidor na hora: treino, medidas, fotos e bioimpedância. Das cópias de segurança, só sai quando elas vencem, em até 6 meses. O que estiver no computador de quem monta seu treino sai à mão.', 'Continuar', digitaExcluir);
    });
  }
  /* segundo passo: a palavra digitada. O servidor também a exige */
  var PALAVRA = 'EXCLUIR';
  function digitaExcluir() {
    window.__folha.abre('<h3 class="folha-t" id="folha-t">Não tem volta</h3><label class="folha-sub" for="ex-palavra">Digite ' + PALAVRA + ' para confirmar.</label>' +
      '<input class="ex-palavra" id="ex-palavra" type="text" autocomplete="off" autocapitalize="characters" enterkeyhint="done">' +
      '<p class="arq-msg ruim" id="ex-msg" role="alert"></p>' +
      '<button type="button" class="comecar salvar perigo" id="ex-ok" disabled>Excluir minha conta</button><button type="button" class="bt-sec cf-nao" id="ex-nao">Cancelar</button>');
    var campo = document.getElementById('ex-palavra'), ok = document.getElementById('ex-ok'), diz = document.getElementById('ex-msg'), indo = false;
    function certa() { return campo.value.trim().toUpperCase() === PALAVRA; }
    ok.disabled = true;
    campo.addEventListener('input', function () { ok.disabled = indo || !certa(); });
    document.getElementById('ex-nao').addEventListener('click', window.__folha.fecha);
    ok.addEventListener('click', function () {
      if (indo || !certa()) return;
      indo = ok.disabled = true; diz.textContent = '';
      window.Sync.excluir(PALAVRA).then(function (r) {
        if (r.status === 200) return;                          /* a página está indo para o Entrar */
        indo = ok.disabled = false;
        diz.textContent = r.status === 0 ? 'Precisa de internet para excluir.'
          : r.corpo && r.corpo.motivo === 'ultimo-admin' ? 'É a única conta de administrador, e ela não se exclui.' : 'Não deu para excluir agora. Tente de novo.';
      });
    });
  }
  var antes = window.__aoAbrirAba;
  window.__aoAbrirAba = function (id) { if (antes) antes(id); if (id === 'aba-ajustes') desenha(); };
})();
