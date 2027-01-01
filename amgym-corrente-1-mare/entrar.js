(function () {
  var $ = function (id) { return document.getElementById(id); };
  var AVISOS = ['msg-rede', 'msg-limite', 'msg-envio', 'msg-errado', 'msg-vencido', 'msg-bloqueado'];
  var email = '';      /* para quem é o código que a tela espera */
  var vez = 0;         /* cada pedido e cada "Trocar" sobe: resposta de pedido superado não mexe na tela */
  var comCodigo = '';  /* e-mail do último pedido aceito: é dele o cookie, e só o código dele confere */

  function limpar() { AVISOS.forEach(function (id) { $(id).hidden = true; }); }
  function mostrar(id, texto) {
    limpar();
    if (texto) $(id).textContent = texto;
    $(id).hidden = false;
  }
  function passo(qual) {
    ['passo-email', 'passo-codigo', 'passo-entrou'].forEach(function (id) { $(id).hidden = id !== qual; });
  }
  // destino depois de entrar: só caminho relativo simples (sem esquema, sem //, sem ..)
  function destino() {
    var v = new URLSearchParams(location.search).get('volta') || '';
    return /^[A-Za-z0-9._\/-]+$/.test(v) && v.charAt(0) !== '/' && v.indexOf('..') < 0 ? v : 'index.html';
  }

  /* código incompleto não vai ao servidor: cada envio gasta uma tentativa */
  function incompleto() { return $('codigo').value.length !== 6; }

  function digitado() { return $('email').value.trim().toLowerCase(); }
  function ofereceVolta() { $('ja-tenho').hidden = !comCodigo || digitado() !== comCodigo; }
  function esperaCodigo() {
    limpar(); $('msg-sem-convite').hidden = false; $('para-email').textContent = email; passo('passo-codigo');
    $('codigo').value = ''; $('enviar-codigo').disabled = true; $('codigo').focus();
  }
  function pedirCodigo(botao) {
    var minha = ++vez, para = email;
    botao.disabled = true;
    return Api.enviar('entrar/pedir', { email: para }).then(function (r) {
      botao.disabled = false;
      if (r.status === 200) { comCodigo = para; ofereceVolta(); }
      if (minha !== vez) return;
      if (r.status === 200) esperaCodigo();
      else if (r.status === 429) mostrar('msg-limite');
      else if (r.status === 502) mostrar('msg-envio');
      else if (r.status === 0) mostrar('msg-rede');
      else mostrar('msg-envio', 'Confira o e-mail e tente de novo.');
    });
  }

  if (/[?&]conta=excluida/.test(location.search)) $('msg-excluida').hidden = false;
  /* quem saiu sem rede: a sessão antiga termina aqui, ao abrir a tela ou quando a rede volta (api.js) */
  Api.terminaSaida();
  window.addEventListener('online', Api.terminaSaida);

  $('form-email').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var botao = $('enviar-email');
    if (botao.disabled) return;
    email = digitado();
    if (!email) return;
    pedirCodigo(botao);
  });

  $('outro-codigo').addEventListener('click', function () {
    var botao = $('outro-codigo');
    if (botao.disabled) return;
    pedirCodigo(botao);
  });

  $('trocar-email').addEventListener('click', function () {
    vez++; limpar(); passo('passo-email'); $('email').value = email; ofereceVolta(); $('email').focus();
  });
  $('email').addEventListener('input', ofereceVolta);
  /* quem tocou em Trocar sem querer volta ao código que já pediu, sem gastar outro pedido */
  $('ja-tenho').addEventListener('click', function () { vez++; email = comCodigo; esperaCodigo(); });

  /* sem maxlength no campo: o navegador cortaria "123 456" colado antes de o espaço sair */
  $('codigo').addEventListener('input', function () {
    this.value = this.value.replace(/\D/g, '').slice(0, 6);
    $('enviar-codigo').disabled = incompleto();
  });

  $('form-codigo').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var botao = $('enviar-codigo');
    if (botao.disabled || incompleto()) return;
    botao.disabled = true;
    Api.enviar('entrar/confirmar', { email: email, codigo: $('codigo').value }).then(function (r) {
      if (r.status === 200) {
        passo('passo-entrou');
        $('abrir').setAttribute('href', destino());
        setTimeout(function () { location.replace(destino()); }, 600);
        return;
      }
      $('msg-sem-convite').hidden = true;
      var estado = r.corpo && r.corpo.estado;
      if (r.status === 429) mostrar('msg-limite');
      else if (r.status === 0) mostrar('msg-rede');
      else if (estado === 'errado') {
        var n = r.corpo.restam;
        mostrar('msg-errado', 'Código errado. ' + (n === 1 ? 'Resta 1 tentativa.' : 'Restam ' + n + ' tentativas.'));
        $('codigo').value = ''; $('codigo').focus();
      }
      else if (estado === 'bloqueado') mostrar('msg-bloqueado');
      else mostrar('msg-vencido');
    }).then(function () {
      if ($('passo-entrou').hidden) botao.disabled = incompleto();
    });
  });
})();
