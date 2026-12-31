/* AMGYM, cache no aparelho em IndexedDB: a fila de saída, o retrato do que já foi enviado (para ver o que mudou)
   e o que veio do catálogo. A fila tem um registro por evento, chaveado pelo id do evento: incluir é um put, confirmar é
   um delete daquele id, nunca se apaga a fila inteira (duas abas abertas não se atropelam). Versão 2 do banco; a 1 tinha a fila por seq. O servidor é a cópia de verdade; aqui só mora o que ainda não foi confirmado.
   Conexão, escrita strict e reabertura: fila-segura.js. Sem IndexedDB (modo privado antigo), cai para a memória e o app avisa que a fila não sobrevive ao fechar. */
(function () {
  var memoria = { meta: {}, fila: [], cat: {} }, ultimaOrdem = 0;

  function lojas(r, ev) {
    var d = r.result;
    if (!ev || !ev.oldVersion) {
      d.createObjectStore('meta');
      d.createObjectStore('fila', { keyPath: 'id' });
      d.createObjectStore('cat');
      return;
    }
    /* v1 -> v2: a fila por seq vira fila por id, sem perder evento pendente nem a ordem. put (não add) e id próprio
       para o que veio sem id: nada pode abortar a troca de versão. */
    var ler = r.transaction.objectStore('fila').getAll();
    ler.onsuccess = function () {
      var antigos = ler.result || [];
      d.deleteObjectStore('fila');
      var nova = d.createObjectStore('fila', { keyPath: 'id' });
      antigos.forEach(function (e, i) {
        var c = Object.assign({}, e), n = typeof e.seq === 'number' ? e.seq : i + 1;
        delete c.seq;
        if (typeof c.id !== 'string' || !c.id) c.id = 'v1-' + n;
        c._ord = n;
        nova.put(c);
      });
    };
  }
  var banco = window.FilaSegura.banco('amgym-fila', 2, lojas), tx = banco.tx, semBanco = banco.sem;
  /* ordem de chegada na fila: o relógio, e nunca igual ao anterior deste módulo */
  function ordem() { ultimaOrdem = Math.max(Date.now(), ultimaOrdem + 1); return ultimaOrdem; }
  function emOrdem(r) {
    return (r || []).sort(function (a, b) { return (a._ord || 0) - (b._ord || 0); }).map(function (e) { var c = Object.assign({}, e); delete c._ord; return c; });
  }
  function pedido(req) { return new Promise(function (ok, erro) { req.onsuccess = function () { ok(req.result); }; req.onerror = function () { erro(req.error); }; }); }

  /* a lista e os bytes na mesma transação: ou o arquivo está inteiro aqui, ou não está. bytes ausente = só a lista muda */
  function arquivoMuda(id, item, bytes) {
    function nova(l) {
      var ha = (l || []).some(function (i) { return i.id === id; });
      if (item && (ha || bytes)) return (l || []).filter(function (i) { return i.id !== id; }).concat(item);
      return (l || []).filter(function (i) { return i.id !== id; });
    }
    if (semBanco()) {
      memoria.meta.arquivos = nova(memoria.meta.arquivos);
      if (!item) delete memoria.meta['arquivo|' + id]; else if (bytes) memoria.meta['arquivo|' + id] = bytes;
      return Promise.resolve();
    }
    return tx(['meta'], 'readwrite', function (t) {
      var m = t.objectStore('meta'), q = m.get('arquivos');
      q.onsuccess = function () {
        m.put(nova(q.result), 'arquivos');
        if (!item) m.delete('arquivo|' + id); else if (bytes) m.put(bytes, 'arquivo|' + id);
      };
    });
  }

  /* a conta acabou: sai daqui tudo o que é da pessoa, no localStorage e no banco. O que for de outra conta deste celular fica.
     novas = campos de meta que entram na mesma transação */
  function esquece(pessoa, novas) {
    try {
      var s = JSON.parse(localStorage.getItem('amgym') || 'null'), d = localStorage.getItem('amgym-dono');
      if (!(s && s._dono && s._dono !== pessoa) && !(d && d !== pessoa)) ['amgym', 'amgym-dono', 'amgym-sessao', 'amgym-resumo', 'amgym-aba', 'amgym-migrado', 'amgym-antigo-copia', 'treino-am-proto'].forEach(function (c) { localStorage.removeItem(c); });
      localStorage.removeItem('amgym|' + pessoa);
    } catch (e) { /* sem armazenamento */ }
    if (semBanco()) { memoria = { meta: Object.assign({}, novas), fila: [], cat: {} }; return Promise.resolve(); }
    return tx(['meta', 'fila', 'cat'], 'readwrite', function (t) {
      var m = t.objectStore('meta'), f = t.objectStore('fila'), qd = m.get('dono'), qa = m.get('arquivos'), qf = f.getAll();
      qf.onsuccess = function () {                /* o último dos três pedidos: os outros já responderam */
        var dono = qd.result || pessoa, arqs = qa.result || [];
        if (dono === pessoa) ['espelho', 'desde', 'migracao', 'migrado', 'leitura', 'dono', 'dentro', 'persistente'].forEach(function (c) { m.delete(c); });
        m.delete('conta|' + pessoa); m.delete('nasceu|' + pessoa);
        arqs.filter(function (i) { return i.dono === pessoa; }).forEach(function (i) { m.delete('arquivo|' + i.id); });
        m.put(arqs.filter(function (i) { return i.dono !== pessoa; }), 'arquivos');
        (qf.result || []).forEach(function (e) { if ((e.dono || dono) === pessoa) f.delete(e.id); });
        t.objectStore('cat').clear();
        Object.keys(novas || {}).forEach(function (c) { m.put(novas[c], c); });
      };
    });
  }

  window.Banco = {
    abrir: banco.abrir,
    esquece: esquece,
    persistente: function () { return !semBanco(); },
    meta: function (chave) {
      if (semBanco()) return Promise.resolve(memoria.meta[chave]);
      return tx(['meta'], 'readonly', function (t) { return pedido(t.objectStore('meta').get(chave)); });
    },
    /* retrato de um instante só: os campos de meta pedidos e a fila, na mesma transação */
    ler: function (chaves) {
      var r = {};
      if (semBanco()) { chaves.forEach(function (c) { r[c] = memoria.meta[c]; }); r.fila = memoria.fila.slice(); return Promise.resolve(r); }
      return tx(['meta', 'fila'], 'readonly', function (t) {
        chaves.forEach(function (c) { var q = t.objectStore('meta').get(c); q.onsuccess = function () { r[c] = q.result; }; });
        var f = t.objectStore('fila').getAll(); f.onsuccess = function () { r.fila = emOrdem(f.result); };
      }).then(function () { return r; });
    },
    /* daqui em diante só a memória, a partir deste retrato: o que está no disco não se toca mais */
    soMemoria: function (metas, fila) { banco.soMemoria(); memoria.meta = metas; memoria.fila = fila; },
    /* grava de uma vez, na mesma transação: mudanças da fila e campos de meta. Ou tudo, ou nada.
       dono = de quem quem chama acha que o banco é: se já é de outra pessoa, não grava nada e devolve false.
       O retrato (espelho) de uma aba atrasada, com _rev menor que o do banco, não entra; a fila dela entra.
       mud = { incluir: [eventos], remover: [ids], marcar: [eventos já na fila com campo novo, como recusado] }.
       Cada evento é um registro; nada aqui apaga o que outra aba pôs na fila. */
    gravar: function (mud, metas, dono) {
      mud = mud || {};
      var inc = mud.incluir || [], rem = mud.remover || [], mar = mud.marcar || [];
      if (semBanco()) {
        inc.forEach(function (e) { memoria.fila.push(e); });
        memoria.fila = memoria.fila.filter(function (e) { return rem.indexOf(e.id) < 0; }).map(function (e) {
          var m = mar.filter(function (x) { return x.id === e.id; })[0]; return m || e; });
        Object.keys(metas || {}).forEach(function (c) { memoria.meta[c] = metas[c]; });
        return Promise.resolve();
      }
      var gravou;
      return tx(['meta', 'fila'], 'readwrite', function (t) {
        gravou = true;
        var f = t.objectStore('fila'), de = t.objectStore('meta').get('dono'), ja = t.objectStore('meta').get('espelho');
        ja.onsuccess = function () {
          if (dono !== undefined && de.result && de.result !== dono) { gravou = false; return; }
          if (metas && metas.espelho && !metas.dono && ja.result && ja.result._rev > metas.espelho._rev) { metas = Object.assign({}, metas); delete metas.espelho; delete metas.desde; }
          inc.forEach(function (e) { var c = Object.assign({}, e); c._ord = ordem(); f.put(c); });
          rem.forEach(function (id) { f.delete(id); });
          mar.forEach(function (e) {
            var q = f.get(e.id);
            q.onsuccess = function () {            /* se outra aba já confirmou esse evento, ele não volta */
              if (q.result) f.put(Object.assign({}, e, { _ord: q.result._ord }));
            };
          });
          Object.keys(metas || {}).forEach(function (c) { t.objectStore('meta').put(metas[c], c); });
        };
      }).then(function () { return gravou; });
    },
    fila: function () {
      if (semBanco()) return Promise.resolve(memoria.fila.slice());
      return tx(['fila'], 'readonly', function (t) { return pedido(t.objectStore('fila').getAll()); }).then(emOrdem);
    },
    /* fotos e exames à espera de envio (arquivos.js): a lista na chave 'arquivos' e os bytes de cada um em 'arquivo|id', na
       loja que já existe. Subir a versão do banco faria a versão anterior do app, se ela voltasse, não abrir mais a fila. */
    arquivos: function () { return this.meta('arquivos').then(function (l) { return l || []; }); },
    arquivoBytes: function (id) { return this.meta('arquivo|' + id); },
    arquivoPoe: function (item, bytes) {
      var c = Object.assign({}, item); delete c.pct;
      return arquivoMuda(item.id, c, bytes);
    },
    arquivoTira: function (id) { return arquivoMuda(id, null); },
    catGet: function (id) {
      if (semBanco()) return Promise.resolve(memoria.cat[id]);
      return tx(['cat'], 'readonly', function (t) { return pedido(t.objectStore('cat').get(id)); });
    },
    catTodos: function () {
      if (semBanco()) return Promise.resolve(Object.keys(memoria.cat).map(function (c) { return memoria.cat[c]; }));
      return tx(['cat'], 'readonly', function (t) { return pedido(t.objectStore('cat').getAll()); });
    },
    catPoe: function (item) {
      if (semBanco()) { memoria.cat[item.id] = item; return Promise.resolve(); }
      return tx(['cat'], 'readwrite', function (t) { t.objectStore('cat').put(item, item.id); });
    }
  };
})();
