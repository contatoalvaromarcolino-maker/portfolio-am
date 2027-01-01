/* AMGYM, fotos e bioimpedância: o que a pessoa escolheu fica guardado no aparelho e sobe em pedaços.
   - O arquivo é lido inteiro para a memória na hora da escolha e gravado no IndexedDB antes de qualquer pedido de rede: o iOS
     já mandou corpo vazio, sem erro, ao enviar direto o arquivo escolhido.
   - Os bytes ficam como ArrayBuffer, nunca Blob.
   - Só sai da fila quando o servidor fecha o envio, depois de conferir tamanho e sha256. Envio interrompido retoma do pedaço
     que falta: abrir de novo o mesmo arquivo devolve o que já chegou.
   - Cada item tem dono e só sobe na sessão dele. Quem é o dono e a hora de enviar vêm do sync.js (liga). */
(function () {
  var MAX = 15 * 1024 * 1024, LADO = 2560, PESADA = 3 * 1024 * 1024;
  var itens = [], emVoo = null, proximo = 0, falhas = 0, ouvintes = [], casa = null;

  function mudou() { if (casa) casa.pintar(); ouvintes.forEach(function (f) { f(); }); }
  function meus() { var d = casa && casa.dono(); return itens.filter(function (i) { return i.dono === d; }); }
  function vivo(item) { return itens.indexOf(item) >= 0; }
  function falha(motivo, texto) { var e = new Error(texto); e.motivo = motivo; return e; }
  function hex(b) { return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
  function novoId() { return hex(crypto.getRandomValues(new Uint8Array(16))); }

  /* pelo começo do arquivo, como no servidor: nome e tipo declarado não valem */
  function tipoDe(buf) {
    var b = new Uint8Array(buf, 0, Math.min(12, buf.byteLength)), s = String.fromCharCode.apply(null, b);
    if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
    if (s.slice(0, 8) === '\x89PNG\r\n\x1a\n') return 'image/png';
    if (s.slice(0, 5) === '%PDF-') return 'application/pdf';
    if (/^(hei[cxms]|hev[cx]|mif1|msf1)$/.test(s.slice(8, 12)) && s.slice(4, 8) === 'ftyp') return 'image/heic';
    return null;
  }
  /* foto grande é redesenhada menor: sobe mais rápido, cabe no espaço da conta e já sai sem os metadados. Se o aparelho não
     conseguir, vai a original, e o servidor trata. */
  function reduz(buf, tipo) {
    if (tipo === 'application/pdf' || !window.createImageBitmap) return Promise.resolve(buf);
    return createImageBitmap(new Blob([buf], { type: tipo })).then(function (img) {
      var k = Math.min(1, LADO / Math.max(img.width, img.height));
      if (k === 1 && buf.byteLength <= PESADA && tipo !== 'image/heic') { img.close(); return buf; }
      var c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); img.close();
      return new Promise(function (ok) { c.toBlob(ok, 'image/jpeg', 0.88); }).then(function (b) {
        c.width = c.height = 0;                    /* o iOS só devolve a memória do canvas assim */
        return b ? b.arrayBuffer() : buf;
      }).then(function (novo) { return tipoDe(novo) === 'image/jpeg' ? novo : buf; });
    }).catch(function () { return buf; });
  }

  function guardar(arquivo, nome) {
    var dono = casa.dono(), item, bytes;
    return arquivo.arrayBuffer().catch(function () { return new ArrayBuffer(0); }).then(function (buf) {
      if (!buf.byteLength || buf.byteLength !== arquivo.size) throw falha('vazio', 'O celular entregou o arquivo vazio. Escolha de novo.');
      var tipo = tipoDe(buf);
      if (!tipo) throw falha('tipo', 'Só entra foto JPEG ou PNG, ou PDF.');
      return reduz(buf, tipo);
    }).then(function (buf) {
      if (buf.byteLength > MAX) throw falha('grande', 'O arquivo passa de 15 MB. Escolha um menor.');
      bytes = buf;
      return crypto.subtle.digest('SHA-256', buf);
    }).then(function (sha) {
      item = { id: novoId(), dono: dono, nome: nome, tipo: tipoDe(bytes), bytes: bytes.byteLength, sha256: hex(sha), feito_em: casa.hoje() };
      return Banco.arquivoPoe(item, bytes).catch(function () { throw falha('espaco', 'Não coube no celular. Libere espaço e escolha de novo.'); });
    }).then(function () {
      itens.push(item); proximo = 0; mudou(); casa.acorda();
      return item;
    });
  }

  /* ---------- envio ---------- */
  function para(espera) {                          /* o servidor não pode agora: tenta depois, sem marcar nada */
    falhas++; proximo = Date.now() + Math.max(window.Nucleo.espera(falhas - 1), (espera || 0) * 1000);
    return 'para';
  }
  function recusa(item, texto) {
    item.recusado = texto; delete item.pct;
    return Banco.arquivoPoe(item).then(mudou);
  }
  /* 'segue' vai ao próximo arquivo, 'para' encerra esta rodada */
  function sobe(item, volta) {
    var idServidor, bytes;
    function pct(feitos, total) { item.pct = Math.round(100 * feitos / total); mudou(); }
    /* resposta que não é 200 */
    function erro(r) {
      if (r.status === 401) { casa.acabou(); return 'para'; }
      if (r.status === 404 || r.status === 409) return volta < 2 ? sobe(item, volta + 1) : para();     /* expirou, ou falta pedaço: abre de novo */
      if (r.status === 400 || r.status === 413 || r.status === 415 || r.corpo.motivo === 'grande') return recusa(item, r.corpo.erro || 'o servidor não aceitou').then(function () { return 'segue'; });
      item.aviso = r.status === 507 ? r.corpo.erro : undefined;
      return para(r.esperar);
    }
    return Banco.arquivoBytes(item.id).then(function (b) {
      if (!b) return Banco.arquivos().then(function (l) {
        if (l.some(function (i) { return i.id === item.id; })) return recusa(item, 'o celular apagou este arquivo; escolha de novo');
        tira(item);                                /* outra aba já enviou ou apagou */
      }).then(function () { return 'segue'; });
      if (b.byteLength !== item.bytes) return recusa(item, 'o celular apagou este arquivo; escolha de novo').then(function () { return 'segue'; });
      bytes = b;
      return Api.enviar('arquivos', { nome: item.nome, bytes: item.bytes, sha256: item.sha256, feito_em: item.feito_em }).then(function (r) {
        if (r.status !== 200) return erro(r);
        idServidor = r.corpo.id; delete item.aviso;
        var passo = r.corpo.pedaco, total = Math.ceil(item.bytes / passo), tem = r.corpo.estado === 'enviado' ? total : 0;
        var faltam = [];
        if (!tem) for (var n = 0; n < total; n++) if (r.corpo.recebidos.indexOf(n) < 0) faltam.push(n);
        function proximoPedaco() {
          if (casa.trocado()) return 'para';
          if (!vivo(item)) return Api.apagar('arquivos/' + idServidor).then(function () { return 'segue'; });
          pct(total - faltam.length, total);
          if (!faltam.length) return fecha();
          var n = faltam[0];
          return Api.mandar('arquivos/' + idServidor + '/pedacos/' + n, bytes.slice(n * passo, (n + 1) * passo)).then(function (r) {
            if (r.status !== 200) return erro(r);
            faltam.shift();
            return proximoPedaco();
          });
        }
        return proximoPedaco();
      });
    });
    function fecha() {
      return Api.enviar('arquivos/' + idServidor + '/fechar').then(function (r) {
        if (r.status !== 200 || r.corpo.estado !== 'enviado') return erro(r);
        falhas = 0;
        if (!vivo(item)) return Api.apagar('arquivos/' + idServidor).then(function () { return 'segue'; });   /* apagado enquanto fechava */
        return Banco.arquivoTira(item.id).then(function () { tira(item); return 'segue'; });
      });
    }
  }
  function tira(item) { itens = itens.filter(function (i) { return i !== item; }); mudou(); }
  function esperando() { return meus().filter(function (i) { return !i.recusado; }); }
  function rodada(feitos) {
    var item = esperando().filter(function (i) { return feitos.indexOf(i.id) < 0; })[0];
    if (!item || casa.trocado()) return Promise.resolve();
    return Promise.resolve(sobe(item, 0)).then(function (fim) {
      delete item.pct; mudou();
      return fim === 'para' ? undefined : rodada(feitos.concat(item.id));
    });
  }
  function enviar(forcado) {
    if (emVoo) return emVoo;
    if (!casa || !esperando().length || navigator.onLine === false || casa.trocado() || (!forcado && Date.now() < proximo)) return Promise.resolve();
    function trabalha() { return casa.identificar().then(function (s) { if (s === 200) return rodada([]); }); }
    /* duas abas não mandam o mesmo arquivo ao mesmo tempo */
    var p = navigator.locks ? navigator.locks.request('amgym-arquivos', { ifAvailable: true }, function (l) { return l ? trabalha() : undefined; }) : trabalha();
    function fim() { emVoo = null; }
    emVoo = p.then(fim, fim);
    return emVoo;
  }

  /* ---------- o que já está no servidor ---------- */
  function ler() {
    return Api.ler('arquivos').then(function (r) {
      if (r.status === 503) throw falha('indisponivel', 'O envio de arquivos está fora do ar.');
      if (r.status !== 200) throw falha('rede', 'Não deu para buscar a lista agora.');
      return r.corpo.arquivos;
    });
  }
  /* x: item da fila (tem dono) ou linha da lista do servidor */
  function apagar(x) {
    if (x.dono) {
      tira(x);                                     /* já: o envio em curso vê que saiu e desfaz o que chegou ao servidor */
      return Banco.arquivoTira(x.id).catch(function () { itens.push(x); mudou(); throw falha('banco', 'Não deu para apagar agora. Tente de novo.'); });
    }
    return Api.apagar('arquivos/' + x.id).then(function (r) {
      if (r.status !== 200 && r.status !== 404) throw falha('rede', 'Não deu para apagar agora. Veja se há internet.');
      mudou();
    });
  }

  window.Arquivos = {
    liga: function (c) { casa = c; },
    /* recusa pode ter vindo de um defeito já consertado, mas aqui ela é sobre o arquivo: fica até a pessoa apagar */
    carrega: function () { return Banco.arquivos().then(function (l) { itens = l; mudou(); }, function () { /* banco fora: a fila de registros já avisa */ }); },
    guardar: guardar, enviar: enviar, ler: ler, apagar: apagar, itens: meus, tipoDe: tipoDe,
    aoMudar: function (f) { ouvintes.push(f); }
  };
})();
