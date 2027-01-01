/* AMGYM, aba Corpo: fotos e bioimpedância. Ensina a tirar a foto, deixa escolher, lista o que já foi e o que falta, abre e apaga.
   O envio é do arquivos.js. A foto e o PDF abrem pelo endereço da própria conta (api/arquivos/<id>/conteudo); a foto que
   ainda não subiu é desenhada num canvas, para a política de segurança continuar fechada. */
(function () {
  var A = window.Arquivos, box = document.getElementById('arquivos'), lista = null, falhou = false, erro = '', pose = 'frente';
  var NOME = { frente: 'Frente', costas: 'Costas', 'lado-direito': 'Lado direito', 'lado-esquerdo': 'Lado esquerdo', contraida: 'Contraída', bioimpedancia: 'Bioimpedância' };
  var POSES = ['frente', 'costas', 'lado-direito', 'lado-esquerdo'];
  var MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  var LIXO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>';
  if (!A || !box) return;
  function esc(s) { return window.Cat.esc(s); }
  function el(id) { return document.getElementById(id); }
  function dia(d) { var p = String(d || '').slice(0, 10).split('-'); return p.length === 3 ? +p[2] + ' ' + MES[+p[1] - 1] : ''; }

  /* ---------- lista ---------- */
  function estado(x) {
    if (!x.dono) return ['f-circulo c-verde', 'enviado'];
    if (x.recusado) return ['f-quadrado c-vermelho', 'recusado: ' + x.recusado];
    if (x.pct !== undefined) return ['f-meio c-info', 'enviando ' + x.pct + '%'];
    return ['f-anel c-amarelo', 'por enviar' + (x.aviso ? ': ' + x.aviso : '')];
  }
  function linha(x) {
    var e = estado(x), n = NOME[x.nome] || 'Arquivo';
    return '<div class="arq-lin"><button type="button" class="arq-abre" data-ver="' + esc(x.id) + '"><span class="arq-n"><i class="dot ' + e[0] + '" aria-hidden="true"></i>' + n + '</span>' +
      '<span class="arq-m">' + dia(x.feito_em || x.feito_em_aparelho || x.enviado_em) + ' · ' + esc(e[1]) + '</span></button>' +
      '<button type="button" class="arq-x" data-apaga="' + esc(x.id) + '" aria-label="Apagar ' + n.toLowerCase() + '">' + LIXO + '</button></div>';
  }
  function chegou(nome) { return (lista || []).some(function (x) { return x.nome === nome; }); }
  /* só se diz "primeira" sabendo: sem a lista do servidor, vale a dica de quem já mandou */
  function primeiraFoto() { return !!lista && !A.itens().concat(lista).some(function (x) { return x.nome !== 'bioimpedancia'; }); }
  /* "sem bioimpedância" só com a lista do servidor na mão */
  function quadro() {
    if (chegou('bioimpedancia')) return 'Bioimpedância enviada. Os números entram depois da consulta.';
    if (lista && !falhou) return 'Sem bioimpedância registrada.';
    if (A.itens().some(function (x) { return x.nome === 'bioimpedancia'; })) return 'Bioimpedância guardada neste celular, ainda não enviada.';
    return falhou ? 'Sem conexão para conferir os arquivos enviados.' : 'Conferindo os arquivos enviados.';
  }
  function pinta() {
    el('vazio-inbody').textContent = quadro();
    var tudo = A.itens().concat(lista || []);
    el('arquivos-lista').innerHTML = tudo.map(linha).join('') +
      (erro ? '<p class="dica"><i class="dot f-losango c-amarelo" aria-hidden="true"></i><span>' + esc(erro) + '</span></p>'
        : !tudo.length && lista ? '<p class="dica">Nada enviado ainda.</p>' : '');
  }
  function busca() {
    return A.ler().then(function (l) { lista = l; falhou = false; erro = ''; }, function (e) { falhou = true; erro = e.message; }).then(pinta);
  }
  function acha(id) { return A.itens().concat(lista || []).filter(function (x) { return x.id === id; })[0]; }

  /* ---------- folhas ---------- */
  /* silhueta: cabeça, tronco e pernas; de lado, mais estreita, com o pé apontando para o lado */
  function boneco(p) {
    var corpo = p === 'lado-direito' || p === 'lado-esquerdo'
      ? '<g' + (p === 'lado-esquerdo' ? ' transform="matrix(-1 0 0 1 48 0)"' : '') + '><circle cx="24" cy="9" r="5"/><path d="M27.5 9h2M21 17c-2 6-2 11-.5 16L20 62h8M27 17c2 6 1.5 11 .5 16L26.5 57M24 19v17"/></g>'
      : '<circle cx="24" cy="9" r="5"/><path d="M16 18h16l-2 17H18zM16 18l-5 19M32 18l5 19M19 35l-1 27M29 35l1 27"/>' + (p === 'costas' ? '<path d="M24 20v13"/>' : '<path d="M22.5 8.5h.01M25.5 8.5h.01M24 30h.01"/>');
    return '<svg viewBox="0 0 48 66" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + corpo + '</svg>';
  }
  /* celular apoiado na altura do umbigo, corpo inteiro no quadro */
  var CENA = '<svg class="arq-cena" viewBox="0 0 240 92" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="Celular em pé na altura do umbigo, pegando o corpo inteiro">' +
    '<path d="M12 84h216" opacity=".4"/><rect x="34" y="34" width="11" height="20" rx="2.5"/><path d="M39.5 54v30M31 84l8.5-14L48 84"/><path d="M50 40L176 10M50 48l126 34" stroke-dasharray="4 6" opacity=".5"/><path d="M50 44h134" opacity=".7"/>' +
    '<circle cx="196" cy="17" r="6"/><path d="M186 28h20l-3 24h-14zM186 28l-6 24M206 28l6 24M190 52l-1 32M202 52l1 32"/></svg>';
  function campo(id, aceita, camera) { return '<input type="file" id="' + id + '" accept="' + aceita + '"' + (camera ? ' capture="environment"' : '') + ' hidden>'; }
  function ouve(botao, id, nome, depois) {
    var c = el(id);
    el(botao).addEventListener('click', function () { c.click(); });
    c.addEventListener('change', function () {
      var f = c.files && c.files[0], n = nome(); if (!f) return;
      msg('Guardando...');
      A.guardar(f, n).then(function () { depois(n); }, function (e) { msg(e.message, true); }).then(function () { c.value = ''; });   /* só depois de lido: limpar o campo solta o arquivo */
    });
  }
  function msg(t, ruim) { var m = el('arq-msg'); if (!m) return; m.textContent = t; m.className = 'arq-msg' + (ruim ? ' ruim' : ''); }

  function fotos() {
    pose = 'frente';
    window.__folha.abre('<h3 class="folha-t" id="folha-t">Como tirar as fotos</h3>' + CENA +
      '<ul class="arq-dicas"><li>Celular em pé, na altura do umbigo, com o corpo inteiro no quadro.</li><li>' + (primeiraFoto() ? 'Guarde a luz e a distância para repetir no mês que vem.' : 'Mesma luz e mesma distância do mês passado.') + '</li><li>Roupa parecida, que deixe ver o corpo.</li></ul>' +
      '<div class="arq-poses" role="group" aria-label="Qual foto">' + POSES.map(function (p) {
        return '<button type="button" data-pose="' + p + '" aria-pressed="' + (p === pose) + '">' + boneco(p) + '<span>' + NOME[p] + '</span></button>';
      }).join('') + '</div>' +
      '<div class="duas"><button type="button" class="bt-sec" id="arq-camera">Tirar foto</button><button type="button" class="bt-sec" id="arq-galeria">Escolher da galeria</button></div>' +
      campo('arq-f-camera', 'image/jpeg,image/png', true) + campo('arq-f-galeria', 'image/jpeg,image/png') +
      '<p class="arq-msg" id="arq-msg" role="status"></p><p class="nota-media">Só você e quem monta seu treino veem.</p>');
    var bs = el('folha').querySelectorAll('[data-pose]');
    function escolhe(p) { pose = p; bs.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.pose === p); }); }
    bs.forEach(function (b) { b.addEventListener('click', function () { escolhe(b.dataset.pose); msg(''); }); });
    function guardada(n) {
      var i = POSES.indexOf(n), prox = POSES[i + 1];
      bs.forEach(function (b) { if (b.dataset.pose === n) b.classList.add('feita'); });
      if (prox && pose === n) escolhe(prox);
      msg(NOME[n] + ' guardada.' + (prox ? ' Agora ' + NOME[prox].toLowerCase() + '.' : ' Pronto, pode fechar.'));
    }
    ouve('arq-camera', 'arq-f-camera', function () { return pose; }, guardada);
    ouve('arq-galeria', 'arq-f-galeria', function () { return pose; }, guardada);
  }
  function exame() {
    window.__folha.abre('<h3 class="folha-t" id="folha-t">Bioimpedância</h3><p class="folha-sub">Mande o PDF do aparelho ou uma foto do papel, reta e sem sombra.</p>' +
      '<button type="button" class="comecar" id="arq-exame">Enviar arquivo</button>' + campo('arq-f-exame', 'application/pdf,image/jpeg,image/png') +
      '<p class="arq-msg" id="arq-msg" role="status"></p>');
    ouve('arq-exame', 'arq-f-exame', function () { return 'bioimpedancia'; }, function () { msg('Guardado. Pode fechar.'); });
  }
  function ver(x) {
    var url = window.Exemplo.conteudo(x.id), pdf = x.tipo === 'application/pdf', n = NOME[x.nome] || 'Arquivo', corpo;
    if (x.dono) corpo = pdf ? '<p class="folha-sub">O PDF abre aqui depois de enviado.</p>' : '<canvas class="arq-foto" id="arq-tela" role="img" aria-label="' + n + '"></canvas>';
    else corpo = pdf ? '<iframe class="arq-pdf" title="' + n + '" src="' + url + '"></iframe>' : '<img class="arq-foto" id="arq-img" alt="' + n + '" src="' + url + '">';
    window.__folha.abre('<div class="arq-cheia"><h3 class="folha-t" id="folha-t">' + n + '</h3>' + corpo + '<p class="arq-msg" id="arq-msg" role="status"></p>' +
      (pdf && !x.dono ? '<p class="nota-media">Se aparecer só a primeira página, abra em tela cheia.</p><button type="button" class="bt-sec" id="arq-fora">Abrir em tela cheia</button>' : '') + '</div>');
    if (x.dono && !pdf) Banco.arquivoBytes(x.id).then(function (b) { return createImageBitmap(new Blob([b], { type: x.tipo })); }).then(function (i) {
      var c = el('arq-tela'); if (!c) return; c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); i.close();
    }).catch(function () { msg('Não deu para mostrar a foto agora.', true); });
    if (!x.dono && !pdf) el('arq-img').addEventListener('error', function () { msg('Não deu para abrir. Veja se há internet.', true); });
    if (!x.dono && pdf) prepara(url, n);
  }
  /* No iPhone, um PDF aberto direto no app instalado cobre a tela sem botão de voltar. Pela folha de compartilhar o próprio
     iPhone mostra o PDF e devolve ao app. Os bytes são buscados antes, porque ela só abre no instante do toque. */
  function prepara(url, n) {
    var arq = null;
    if (navigator.canShare && window.File) fetch(url, { credentials: 'same-origin', cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(function (b) {
      var f = new File([b], n + '.pdf', { type: 'application/pdf' }); if (navigator.canShare({ files: [f] })) arq = f;
    }).catch(function () { /* sem os bytes, vale a outra aba */ });
    el('arq-fora').addEventListener('click', function () {
      if (arq) navigator.share({ files: [arq] }).catch(function () { /* a pessoa desistiu */ });
      else if (navigator.standalone) msg('Ainda buscando o arquivo. Toque de novo em instantes.');
      else window.open(url, '_blank', 'noopener');
    });
  }
  function apaga(x) {
    var n = NOME[x.nome] || 'Arquivo';
    window.__confirma('Apagar ' + n.toLowerCase() + '?', x.dono ? 'Este arquivo ainda não foi enviado. Sai deste celular e não tem volta.' : 'Sai do app e do servidor. Não tem volta.', 'Apagar', function () {
      A.apagar(x).then(function () { lista = lista && lista.filter(function (y) { return y !== x; }); pinta(); }, function (e) { erro = e.message; pinta(); });
    });
  }

  /* ---------- ligação ---------- */
  box.innerHTML = '<div class="duas arq-bts"><button type="button" class="bt-sec" id="arq-fotos">Mandar fotos</button><button type="button" class="bt-sec" id="arq-exames">Mandar bioimpedância</button></div><div id="arquivos-lista"></div>';
  el('arq-fotos').addEventListener('click', fotos);
  el('arq-exames').addEventListener('click', exame);
  box.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-ver],[data-apaga]'); if (!b) return;
    var x = acha(b.dataset.ver || b.dataset.apaga); if (!x) return;
    if (b.dataset.ver) ver(x); else apaga(x);
  });
  var quantos = 0;
  A.aoMudar(function () {
    var n = A.itens().length;
    if (n < quantos && lista) busca(); else pinta();     /* um saiu da fila: já está no servidor */
    quantos = n;
  });
  var antes = window.__aoAbrirAba;
  window.__aoAbrirAba = function (id) { if (antes) antes(id); if (id === 'aba-corpo') { pinta(); busca(); } };
  window.__arquivos = { fotos: fotos, exame: exame, ver: ver };
})();
