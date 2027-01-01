/* Defesas da fila de saída, iguais em todo app: o registro que a pessoa fez não se perde no aparelho nem trava a fila.
   - banco(nome, versao, atualiza): IndexedDB com escrita strict, que só conta como feita depois de chegar ao disco. Se a
     conexão caiu, reabre e repete a transação uma vez: por isso toda escrita tem de ser put ou delete por chave.
     atualiza(req, ev) monta as lojas no onupgradeneeded. Sem IndexedDB, sem() diz true e o app usa a memória e avisa.
   - corta(status, n): quantos itens mandar na volta quando o servidor recusa o lote inteiro. 413 cai pela metade, 400 vai um
     por vez. 0 = o item estava sozinho: ele fica na fila marcado como recusado, e os outros seguem.
   - protege(): pede ao navegador para não limpar os dados do app. true, false ou null (não dá para pedir). */
(function () {
  function banco(nome, versao, atualiza) {
    var db = null, semBanco = false, jaAbriu = false, abrindo = null;

    function abrir() {
      if (db || semBanco) return Promise.resolve(!semBanco);
      if (abrindo) return abrindo;
      abrindo = new Promise(function (ok, erro) {
        /* banco que já abriu nesta página e agora não reabre: falha desta vez, e a próxima operação tenta de novo */
        function falhou() { if (jaAbriu) return erro(new Error('o banco não reabriu')); semBanco = true; ok(false); }
        if (!window.indexedDB) return falhou();
        var r;
        try { r = indexedDB.open(nome, versao); } catch (e) { return falhou(); }
        r.onupgradeneeded = function (ev) { atualiza(r, ev); };
        r.onsuccess = function () {
          var con = db = r.result; jaAbriu = true;
          con.onclose = function () { if (db === con) db = null; };
          con.onversionchange = function () { solta(con); };   /* versão nova do app em outra aba */
          ok(true);
        };
        r.onerror = r.onblocked = falhou;
      });
      function fim() { abrindo = null; }
      abrindo.then(fim, fim);
      return abrindo;
    }
    /* o iOS derruba a conexão quando o app vai para segundo plano, às vezes sem avisar */
    function solta(con) { try { con.close(); } catch (e) { /* já fechada */ } if (db === con) db = null; }
    function caiu(e) { return !!e && ['InvalidStateError', 'UnknownError', 'AbortError'].indexOf(e.name) >= 0; }
    /* uma transação: fn(t) faz os pedidos e o que ela devolve sai no fim */
    function tx(lojas, modo, fn, denovo) {
      return abrir().then(function () {
        var con = db;
        return new Promise(function (ok, erro) {
          var t = con.transaction(lojas, modo, modo === 'readwrite' ? { durability: 'strict' } : undefined), res;
          t.oncomplete = function () { ok(res); };
          t.onerror = function (ev) { erro((ev && ev.target && ev.target.error) || t.error); };
          t.onabort = function () { erro(t.error); };
          res = fn(t);
        }).catch(function (e) {
          if (denovo || !caiu(e)) throw e;
          solta(con);
          return tx(lojas, modo, fn, true);
        });
      });
    }
    return { abrir: abrir, tx: tx, sem: function () { return semBanco; }, soMemoria: function () { semBanco = true; } };
  }

  function corta(status, n) { return n < 2 ? 0 : status === 413 ? Math.ceil(n / 2) : 1; }

  function protege() {
    var s = navigator.storage;
    if (!s || !s.persist) return Promise.resolve(null);
    return Promise.resolve().then(function () { return s.persisted ? s.persisted() : false; }).then(function (ja) { return ja || s.persist(); }).then(Boolean, function () { return false; });
  }

  window.FilaSegura = { banco: banco, corta: corta, protege: protege };
})();
