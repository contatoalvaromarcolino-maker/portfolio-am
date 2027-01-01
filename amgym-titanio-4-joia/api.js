/* Chamadas à API do AMGYM. O endereço sai da página (Nucleo.prefixoApi); uma <meta name="api-base"> manda no resto.
   POST leva X-Pedido: 1. O cookie de sessão é do servidor: o front nunca lê nem escreve nele. */
(function () {
  var meta = document.querySelector('meta[name="api-base"]');
  var base = meta ? meta.getAttribute('content') : window.Nucleo.prefixoApi(location.pathname);
  var m2 = document.querySelector('meta[name="midia-base"]');
  var midia = m2 ? m2.getAttribute('content') : 'midia/';   /* a página está em /amgym/ ou em /am-operacao/web/gym/: nos dois o nginx manda midia/ para o serviço */

  function resposta(r) {
    return r.json().catch(function () { return {}; }).then(function (corpo) {
      return { status: r.status, corpo: corpo, esperar: parseInt(r.headers.get('Retry-After') || '0', 10) || 0 };
    });
  }
  /* ---------- sair ----------
     A saída fica anotada no aparelho (amgym-saindo) até o servidor encerrar a sessão, porque só ele apaga o cookie. Com ela
     pendente nada é lido nem enviado: o pedido termina a saída e responde como quem não entrou. Sair e entrar esperam a vez
     um do outro, entre abas também, para o fim atrasado da sessão velha não apagar o cookie da nova. */
  var vez = Promise.resolve();
  function umPorVez(fn) {
    if (navigator.locks) return navigator.locks.request('amgym-entrada', fn);
    var r = vez.then(fn); vez = r.catch(function () {}); return r;
  }
  function saindo() { try { return localStorage.getItem('amgym-saindo') !== null; } catch (e) { return false; } }
  function saiu() { try { localStorage.removeItem('amgym-saindo'); } catch (e) { /* sem armazenamento */ } }
  function encerra() {
    if (!saindo()) return Promise.resolve();
    return rede('POST', 'sair', {}).then(function (r) { if (r.status === 200 || r.status === 401) saiu(); });
  }
  function terminaSaida() { return umPorVez(encerra); }
  function pedir(metodo, rota, corpo) {
    if (rota === 'entrar/confirmar') return umPorVez(function () { return encerra().then(function () { return rede(metodo, rota, corpo); }).then(function (r) { return anota(r); }); });
    if (saindo() && rota.indexOf('entrar/') !== 0) return terminaSaida().then(function () { return { status: 401, corpo: {}, esperar: 0 }; });
    return rede(metodo, rota, corpo);
  }
  /* pedaço de arquivo em bytes, ou apagar: não passam por JSON */
  function cru(metodo, rota, bytes) {
    if (saindo()) return terminaSaida().then(function () { return { status: 401, corpo: {}, esperar: 0 }; });
    var o = { method: metodo, credentials: 'same-origin', headers: { 'X-Pedido': '1' }, cache: 'no-store' };
    if (bytes) { o.headers['Content-Type'] = 'application/octet-stream'; o.body = bytes; }
    if (typeof AbortSignal !== 'undefined' && AbortSignal.timeout) o.signal = AbortSignal.timeout(90000);   /* sinal fraco que trava conta como queda */
    return fetch(base + rota, o).then(resposta).catch(function () { return { status: 0, corpo: {}, esperar: 0 }; });
  }
  function rede(metodo, rota, corpo) {
    var o = { method: metodo, credentials: 'same-origin', headers: { 'X-Pedido': '1' }, cache: 'no-store' };
    if (metodo === 'POST') { o.headers['Content-Type'] = 'application/json'; o.body = JSON.stringify(corpo || {}); }
    if (rota === 'sair' && typeof AbortSignal !== 'undefined' && AbortSignal.timeout) o.signal = AbortSignal.timeout(10000);   /* quem espera para entrar não fica preso */
    return fetch(base + rota, o).then(resposta).catch(function () { return { status: 0, corpo: {}, esperar: 0 }; });
  }
  /* aparelho sem sessão guardada: a tela fica em "Carregando" até api/eu responder (sync.js tira a marca) */
  /* e também quando quem entrou (amgym-sessao) não é o dono do que está guardado (amgym-dono): a troca é em sync.js */
  try {
    var entrou = localStorage.getItem('amgym-sessao');
    if (!entrou || (entrou.indexOf('@') > 0 && entrou !== localStorage.getItem('amgym-dono'))) document.documentElement.classList.add('sem-sessao');
  } catch (e) { /* sem armazenamento */ }
  /* entrou alguém: o servidor diz quem é, e as abas abertas ficam sabendo pelo localStorage */
  function anota(r) {
    var p = r.status === 200 && r.corpo.pessoa;
    if (r.status === 200) saiu();
    try { if (p && p.email) { localStorage.removeItem('amgym-saiu'); localStorage.setItem('amgym-sessao', p.email); } } catch (e) { /* sem armazenamento */ }
    return r;
  }

  window.Api = {
    base: base, midia: midia,
    ler: function (rota) { return pedir('GET', rota); },
    enviar: function (rota, corpo) { return pedir('POST', rota, corpo); },
    mandar: function (rota, bytes) { return cru('POST', rota, bytes); },
    apagar: function (rota) { return cru('DELETE', rota); },
    sair: function () { try { localStorage.setItem('amgym-saindo', '1'); } catch (e) { return rede('POST', 'sair', {}); } return terminaSaida(); },
    terminaSaida: terminaSaida,
    arquivo: function (rota) { return saindo() ? Promise.reject(new Error('saiu')) : fetch(base + rota, { credentials: 'same-origin', cache: 'no-store' }); }
  };
  if (window.Vendo) window.Api = window.Vendo.api(window.Api);      /* administrador vendo os dados de um irmão (vendo.js) */
})();
