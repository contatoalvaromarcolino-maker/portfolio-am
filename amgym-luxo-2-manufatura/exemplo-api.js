/* Prévia sem servidor: responde no navegador às chamadas que o app faz para api/. É o primeiro script do app (depois de exemplo-dados.js).
   - Data fixa em 2026-12-31, para os dados de exemplo ficarem coerentes em qualquer dia.
   - Cinco prévias dividem a mesma origem no GitHub Pages: localStorage, IndexedDB e caches ganham o caminho da pasta como prefixo.
   - O que a pessoa marca fica no estado do próprio app (localStorage e IndexedDB). Aqui o envio só responde "gravado". */
(function () {
  var D = window.__EXEMPLO, PASTA = location.pathname.replace(/[^\/]*$/, ''), PRE = 'previa:' + PASTA + ':';
  window.__HOJE_FIXO = '2026-12-31';

  var P = Storage.prototype, le = P.getItem, poe = P.setItem, tira = P.removeItem;
  P.getItem = function (c) { return le.call(this, PRE + c); };
  P.setItem = function (c, v) { return poe.call(this, PRE + c, v); };
  P.removeItem = function (c) { return tira.call(this, PRE + c); };
  if (window.IDBFactory) {
    var abre = IDBFactory.prototype.open, apaga = IDBFactory.prototype.deleteDatabase;
    IDBFactory.prototype.open = function (n, v) { return v === undefined ? abre.call(this, PRE + n) : abre.call(this, PRE + n, v); };
    IDBFactory.prototype.deleteDatabase = function (n) { return apaga.call(this, PRE + n); };
  }
  if (window.CacheStorage) {
    var abreC = CacheStorage.prototype.open, apagaC = CacheStorage.prototype.delete;
    CacheStorage.prototype.open = function (n) { return abreC.call(this, PRE + n); };
    CacheStorage.prototype.delete = function (n) { return apagaC.call(this, PRE + n); };
  }

  /* sem login: abre como o Rafael Exemplo, também depois de Sair ou de Excluir */
  if (!/\/(entrar|termo)\.html$/.test(location.pathname)) try {
    localStorage.removeItem('amgym-saiu'); localStorage.removeItem('amgym-saindo');
    if (!localStorage.getItem('amgym-sessao')) localStorage.setItem('amgym-sessao', D.eu.email);
    if (!localStorage.getItem('amgym-dono')) localStorage.setItem('amgym-dono', D.eu.email);
  } catch (e) { /* sem armazenamento */ }

  /* sem service worker: um registro antigo DESTA pasta sai; o de outra pasta não é nosso */
  if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) navigator.serviceWorker.getRegistrations().then(function (l) {
    l.forEach(function (r) { if (new URL(r.scope).pathname === PASTA) r.unregister(); });
  }).catch(function () {});

  /* ---------- as rotas ---------- */
  var arquivos = D.arquivos.slice(), novos = {}, n = 0;
  var AGORA = '2026-12-31T12:00:00Z';
  var TERMO = { titulo: 'Termo', botao: 'Li e aceito', itens: ['Texto de exemplo da prévia.', 'O app guarda treino, medidas, fotos e exames na conta de cada pessoa.', 'Você pode exportar ou apagar tudo em Ajustes.'] };
  function vazio(e) { var o = {}; Object.keys(e).forEach(function (k) { o[k] = Array.isArray(e[k]) ? [] : e[k]; }); return o; }
  function busca(q) {
    var t = (q.get('q') || '').toLowerCase(), m = q.get('musculo'), eq = q.get('equipamento'), lim = +(q.get('limite') || 30), off = +(q.get('offset') || 0);
    var l = D.catalogo.filter(function (x) { return (!t || x.nome_pt.toLowerCase().indexOf(t) >= 0) && (!m || x.musculo_principal === m) && (!eq || x.equipamento === eq); });
    return { total: l.length, limite: lim, offset: off, itens: l.slice(off, off + lim) };
  }
  function responde(metodo, rota, q, corpo) {
    var p = rota.split('/'), x;
    if (metodo === 'DELETE') { arquivos = arquivos.filter(function (a) { return a.id !== p[1]; }); return {}; }
    if (metodo === 'GET') {
      if (rota === 'eu') return D.eu;
      if (rota === 'termo') return { precisa: false, sha256: 'exemplo', aceito_em: '2026-07-01T12:00:00Z', termo: TERMO };
      if (rota === 'estado') return Object.assign({ horario_servidor: AGORA, proximo_desde: '2026-12-31T12:00:00.000000Z' }, q.get('desde') ? vazio(D.estado) : D.estado);
      if (rota === 'arquivos') return { arquivos: arquivos };
      if (rota === 'catalogo') return busca(q);
      if (p[0] === 'catalogo') return D.catalogo.filter(function (c) { return c.id === p[1]; })[0] || null;
      if (rota === 'exportar') return D.estado;
      return { itens: [] };
    }
    if (rota === 'sincronizar') return { resultados: (corpo.eventos || []).map(function (e, i) { return { indice: i, id: e.id, status: 'gravado' }; }) };
    if (rota === 'arquivos') {
      x = { id: 'n' + (++n), nome: corpo.nome, tipo: 'image/jpeg', feito_em: corpo.feito_em }; novos[x.id] = { x: x, bytes: [] };
      return { id: x.id, pedaco: 1048576, recebidos: [], estado: 'aberto' };
    }
    if (p[0] === 'arquivos' && p[2] === 'pedacos') { novos[p[1]].bytes[+p[3]] = corpo; return {}; }
    if (p[0] === 'arquivos' && p[2] === 'fechar') {
      x = novos[p[1]]; var c = new Uint8Array(x.bytes[0].slice(0, 4));
      x.x.tipo = c[0] === 0x25 ? 'application/pdf' : c[0] === 0x89 ? 'image/png' : 'image/jpeg';
      x.url = URL.createObjectURL(new Blob(x.bytes, { type: x.x.tipo })); arquivos.unshift(x.x);
      return { estado: 'enviado' };
    }
    if (rota === 'entrar/confirmar') return { pessoa: D.eu };
    return { subiram: 0 };
  }
  var rede = window.fetch;
  window.fetch = function (alvo, o) {
    var u = new URL(typeof alvo === 'string' ? alvo : alvo.url, location.href);
    if (u.pathname.indexOf(PASTA + 'api/') !== 0) return rede.apply(this, arguments);
    if (navigator.onLine === false) return Promise.reject(new TypeError('sem rede'));
    o = o || {};
    var corpo = o.body; if (typeof corpo === 'string') corpo = JSON.parse(corpo);
    var r = responde(o.method || 'GET', u.pathname.slice((PASTA + 'api/').length), u.searchParams, corpo);
    return Promise.resolve(new Response(JSON.stringify(r === null ? {} : r), { status: r === null ? 404 : 200, headers: { 'Content-Type': 'application/json' } }));
  };

  var LOCAL = { a0: 'frente.svg', a1: 'costas.svg', a2: 'lado-direito.svg', a3: 'lado-esquerdo.svg', a9: 'bioimpedancia.pdf' };
  window.Exemplo = { conteudo: function (id) { return LOCAL[id] ? 'exemplo/' + LOCAL[id] : (novos[id] || {}).url || 'am-mark.png'; } };
})();
