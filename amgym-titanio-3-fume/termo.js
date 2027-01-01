/* AMGYM, termo de consentimento. Aparece na primeira entrada e quando o texto muda; o texto vem do servidor, e o aceite leva o
   sha do que foi lido. termo.html?ler=1, aberto pelos Ajustes, só mostra. */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var soLer = /[?&]ler=1/.test(location.search), sha = null;
  function rede(caiu) { $('msg-rede').hidden = !caiu; }

  Api.ler('termo').then(function (r) {
    if (r.status === 401) { location.replace('entrar.html?volta=index.html'); return; }
    rede(r.status !== 200);
    if (r.status !== 200) return;
    var t = r.corpo.termo;
    if (!r.corpo.precisa && !soLer) { location.replace('index.html'); return; }
    sha = r.corpo.sha256;
    $('titulo').textContent = t.titulo;
    t.itens.forEach(function (i) { var li = document.createElement('li'); li.textContent = i; $('itens').appendChild(li); });
    $('aceito').textContent = t.botao;
    $('escolha').hidden = !r.corpo.precisa;
    $('volta').hidden = r.corpo.precisa;
    $('quando').hidden = !r.corpo.aceito_em;
    if (r.corpo.aceito_em) $('quando').textContent = 'Você aceitou em ' + new Date(r.corpo.aceito_em).toLocaleDateString('pt-BR') + '.';
  });

  $('aceito').addEventListener('click', function () {
    if (!sha || $('aceito').disabled) return;
    $('aceito').disabled = true;
    Api.enviar('termo', { sha256: sha }).then(function (r) {
      $('aceito').disabled = false;
      if (r.status === 200) location.replace('index.html');
      else if (r.status === 409) location.reload();          /* o texto mudou com a tela aberta */
      else if (r.status === 401) location.replace('entrar.html?volta=index.html');
      else rede(true);
    });
  });
  function recusa(sim) { $('recusou').hidden = !sim; $('leitura').hidden = sim; }
  $('nao').addEventListener('click', function () { recusa(true); });
  $('reler').addEventListener('click', function () { recusa(false); });
  $('sair').addEventListener('click', function () {
    try { localStorage.removeItem('amgym-sessao'); localStorage.setItem('amgym-saiu', '1'); } catch (e) { /* sem armazenamento */ }
    Api.sair().then(function () { location.replace('entrar.html'); });
  });
})();
