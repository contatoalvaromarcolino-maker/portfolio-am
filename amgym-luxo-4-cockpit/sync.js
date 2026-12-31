/* AMGYM, ligação com o servidor. O servidor é a cópia de verdade; aqui moram a fila de saída e o cache.
   - Cada mudança em G.grava() vira evento (Nucleo.diffEstado) com id do aparelho e entra na fila, que fica em IndexedDB.
   - A fila vai em lote para api/sincronizar. O evento só sai dela quando o servidor responde gravado ou ja_existia.
   - Ao abrir e ao voltar ao app, lê api/estado (desde= o último proximo_desde) e junta ao que está no aparelho.
   - Tudo isso tem dono, o e-mail da conta: ver "de quem são os dados".
   - Na primeira vez com registros do app antigo, envia uma vez api/migrar, sem o dia copiado do exemplo. */
(function () {
  var N = window.Nucleo, G = window.__G, S = G.S;
  var st = { fila: [], espelho: null, desde: null, falhas: 0, proximo: 0, emVoo: false, pronto: false, migracao: null, migrado: false,
             salvando: Promise.resolve(), sessaoAcabou: false, ultimaLeitura: 0, naoSalva: false, semLer: false, chegou: [], devendo: [], guardado: null, dono: null, quem: null, quedas: 0 };

  function novoId() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    var b = new Uint8Array(16); crypto.getRandomValues(b);
    return Array.prototype.map.call(b, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
  }
  var LEITURA = 11;
  var ctx = { novoId: novoId, agora: function () { return new Date().toISOString(); } };
  function esperando() { return st.fila.filter(function (e) { return !e.recusado; }).length; }
  function recusados() { return st.fila.length - esperando(); }
  /* fotos e exames à espera (arquivos.js) entram na mesma conta */
  function arquivos(so) { return window.Arquivos ? window.Arquivos.itens().filter(function (i) { return !so || i.recusado; }).length : 0; }

  /* ---------- linha discreta: "Salvo" ou "N por enviar" ---------- */
  function pintar() {
    var el = document.getElementById('sync-estado'); if (!el) return;
    var n = st.fila.length + arquivos(), rec = recusados() + arquivos(true), t = N.textoFila(n);   /* o recusado também conta: ele não está no servidor */
    if (st.sessaoAcabou) t = 'Entre de novo para salvar';
    else if (!st.pronto) t = n ? t : 'Conectando';
    if (rec) t += ' · ' + rec + ' recusado' + (rec > 1 ? 's' : '');
    if (st.naoSalva) t += ' · fila só na memória';
    el.textContent = t;
    el.dataset.estado = st.sessaoAcabou ? 'sessao' : (n ? 'esperando' : 'salvo');
    var b = document.getElementById('sync-entrar'); if (!b) return;   /* com a sessão vencida, o aviso é o botão; a linha fica só para o leitor de tela */
    b.hidden = !st.sessaoAcabou; b.textContent = t;
    b.onclick = function () { ate(2000, st.salvando).catch(function () {}).then(vaiEntrar); };
  }

  /* ---------- de quem são os dados ----------
     amgym-sessao: quem entrou ('1' na versão antiga, que não sabia). O meta 'dono' do banco manda: diz de quem é o retrato
     e a fila em uso. O estado traz o dono dentro dele (estado.js) e amgym-dono avisa as outras abas. Cada evento da fila
     leva o dono e só sai na sessão dele. O meta 'dentro' diz se a pessoa está dentro (1) ou saiu (0): com o localStorage
     cheio, a falta de amgym-sessao não prova que ela saiu. amgym-saiu diz a mesma saída, para o banco que não grava.
     Trocar de pessoa é uma transação só no banco: o estado da anterior vai inteiro para 'conta|e-mail', com o retrato, e
     o da nova passa a valer. O localStorage vem depois e pode falhar ou ficar pelo meio: estado de outro dono é jogado
     fora, e estado que falta ou ficou velho se refaz com o que está no banco (refaz).
     Dado sem dono, da versão antiga, fica com a primeira pessoa que a sessão confirmar. */
  var PARTES = ['espelho', 'desde', 'migracao', 'migrado', 'leitura'];
  function le(c) { try { return localStorage.getItem(c); } catch (e) { return null; } }
  function poe(c, v) { try { if (v === null) localStorage.removeItem(c); else localStorage.setItem(c, v); return true; } catch (e) { return false; } }
  function abreJson(t) { try { return JSON.parse(t); } catch (e) { return null; } }
  function quemEntrou() { var v = le('amgym-sessao'); return v && v.indexOf('@') > 0 ? v : null; }
  /* outra aba trocou de pessoa: esta não grava nem envia mais nada */
  function trocado() {
    var q = quemEntrou(), d = le('amgym-dono');
    return !!st.excluida || !!st.dono && ((!!q && q !== st.dono) || (!!d && d !== st.dono && !G.soMemoria));
  }
  function trancado(fn) { return navigator.locks ? navigator.locks.request('amgym-dono', fn) : fn(); }
  function doBanco(chaves) { return Banco.ler(chaves).catch(function () { st.naoSalva = st.semLer = true; return { fila: [] }; }); }
  /* o estado do localStorage, se for desta pessoa */
  function estadoDe(pessoa) { var s = abreJson(le('amgym')); return s && (s._dono || le('amgym-dono')) === pessoa ? s : null; }
  /* o estado guardado de quem saiu de cena; a v17 o deixava no localStorage */
  function guardado(pessoa, conta) { return (conta && conta.S) || abreJson(le('amgym|' + pessoa)); }
  /* deixa o localStorage com esta pessoa. s = o estado dela; null = refazer na abertura */
  function assenta(pessoa, s) {
    poe('amgym', null); poe('amgym-resumo', null);
    if (!poe('amgym-dono', pessoa)) poe('amgym-dono', null);
    if (s) poe('amgym', JSON.stringify(Object.assign({}, s, { _dono: pessoa })));
  }
  function recarrega() { location.reload(); return true; }
  function enche(novo) { Object.keys(S).forEach(function (k) { delete S[k]; }); Object.keys(novo).forEach(function (k) { S[k] = novo[k]; }); }
  /* a sessão é desta pessoa: adota o que está sem dono ou troca de estado. true = a página vai recarregar */
  function assumir(pessoa) { return st.salvando.then(function () { return trancado(function () { return troca(pessoa); }); }); }
  function troca(pessoa) {
    return doBanco(PARTES.concat('dono', 'conta|' + pessoa)).then(function (b) {
      var meu = st.dono || G.dono, de = b.dono || meu || le('amgym-dono') || pessoa, conta = b['conta|' + pessoa];
      var semDono = b.fila.filter(function (e) { return !e.dono; }).map(function (e) { return Object.assign({}, e, { dono: de }); });
      if (quemEntrou() !== pessoa && !poe('amgym-sessao', pessoa)) poe('amgym-sessao', null);
      if (de === pessoa) {
        if (meu && meu !== pessoa) return recarrega();   /* outra aba já trocou */
        poe('amgym-dono', pessoa); st.dono = G.dono = pessoa;
        st.fila.forEach(function (e) { e.dono = pessoa; });
        return Banco.gravar({ marcar: semDono }, { dono: pessoa, dentro: 1 }, pessoa).then(function (ok) { return ok === false ? recarrega() : false; }, function () { st.naoSalva = true; return false; });
      }
      if (!Banco.persistente()) return naMemoria(pessoa, b);
      var metas = { dono: pessoa, dentro: 1 }, dela = { S: estadoDe(de) };
      PARTES.forEach(function (p) { dela[p] = b[p]; metas[p] = conta ? conta[p] : undefined; });
      metas['conta|' + de] = dela;
      var s = conta ? guardado(pessoa, conta) : {};
      if (conta) metas['conta|' + pessoa] = Object.assign({}, conta, { S: s });
      return Banco.gravar({ marcar: semDono }, metas, b.dono || null).then(function (ok) {
        if (ok !== false) { assenta(pessoa, s); poe('amgym|' + pessoa, null); }   /* false = outra aba trocou antes */
        return recarrega();
      }, function () { return naMemoria(pessoa, b); });
    });
  }
  /* o banco não grava, então não há onde guardar o que é da outra pessoa: fica como está no aparelho, e quem entrou usa o
     app só com a memória e o servidor */
  function naMemoria(pessoa, b) {
    if (st.pronto) {   /* a tela já mostrava a outra: começa limpa; sem como anotar quem entrou, para aqui */
      if (quemEntrou() === pessoa) return recarrega();
      st.sessaoAcabou = true; return true;
    }
    var conta = b['conta|' + pessoa], metas = {};
    metas['conta|' + pessoa] = conta;
    PARTES.forEach(function (p) { metas[p] = conta ? conta[p] : undefined; });
    Banco.soMemoria(metas, b.fila);
    st.naoSalva = G.soMemoria = G.vazio = true; st.dono = G.dono = pessoa;
    enche({}); LIDO = N.espelhoDe(S);
    return false;
  }
  /* antes de enviar ou ler: de quem é a sessão? 200 = conferida, 401 = acabou, -1 = trocou de pessoa, outro = não se sabe */
  function identificar() {
    if (st.quem && quemEntrou() === st.quem) return Promise.resolve(200);
    return Api.ler('eu').then(function (r) {
      caiu(r.status);
      if (st.saindo) return -1;
      if (r.status === 401) { st.sessaoAcabou = true; pintar(); }
      var email = r.status === 200 && r.corpo && r.corpo.email;
      if (!email) return r.status;
      /* primeira entrada neste aparelho: o termo vem antes de qualquer tela */
      var h = document.documentElement, nova = h && h.classList.contains && h.classList.contains('sem-sessao');
      return (nova ? Api.ler('termo') : Promise.resolve({})).then(function (t) {
        if (t.status === 200 && t.corpo && t.corpo.precisa) return pedeTermo();
        return mesmaConta(email, r.corpo.desde).then(function (mesma) { return mesma ? assumir(email) : true; }).then(function (trocou) {
          if (trocou) return -1;
          st.quem = email; mostra(true);
          return 200;
        });
      });
    });
  }
  /* desde = quando a conta nasceu. Mesmo e-mail com outra data: a conta foi excluída e convidada de novo, e o que este aparelho
     guardou é da anterior. Sai antes de enviar qualquer coisa. false = limpou, e a página vai recarregar */
  function mesmaConta(email, desde) {
    var chave = 'nasceu|' + email, m = {}; m[chave] = desde;
    if (!desde) return Promise.resolve(true);
    return Banco.meta(chave).then(function (v) {
      if (v === desde) return true;
      if (!v) return Banco.gravar(null, m).then(function () { return true; });
      st.excluida = G.soMemoria = true;
      return st.salvando.then(function () { return Banco.esquece(email, m); }).then(function () { recarrega(); return false; });
    }).catch(function () { return !st.excluida; });      /* banco fora do ar: sem saber, segue; se a limpeza falhou, para aqui */
  }
  /* o servidor não aceita nem entrega nada sem o termo vigente; a fila fica como está e sobe depois do aceite */
  function pedeTermo() { location.replace('termo.html'); return -1; }
  function faltaTermo(r) { return r.status === 403 && !!r.corpo && r.corpo.motivo === 'termo'; }

  /* ---------- gravar no IndexedDB, sempre em ordem ---------- */
  /* mud = o que mudou na fila desta aba (incluir, remover, marcar): o banco nunca recebe a fila inteira, porque outra aba
     pode ter acrescentado eventos que esta não conhece. */
  function persistir(mud, extra) {
    var m = Object.assign({ desde: st.desde }, extra || {});
    if (st.espelho) m.espelho = Object.assign({}, st.espelho, { _rev: G.rev });   /* sem retrato ainda, não grava um vazio: ele faria a migração ser pulada */
    st.salvando = st.salvando.then(function () {
      if (trocado()) return;
      /* o que uma gravação que falhou deixou de fora entra na próxima, se ainda não subiu */
      var devia = st.devendo.filter(function (e) { return st.fila.some(function (x) { return x.id === e.id; }); });
      if (devia.length) mud = Object.assign({}, mud, { incluir: devia.concat((mud && mud.incluir) || []) });
      return Banco.gravar(mud, m, st.dono).then(function (ok) {
        st.devendo = [];
        if (ok === false) return recarrega();
        if (st.naoSalva && Banco.persistente() && !st.semLer) { st.naoSalva = false; pintar(); }
      });
    }).catch(function () { st.devendo = (mud && mud.incluir) || []; st.naoSalva = true; pintar(); });
    return st.salvando;
  }

  /* ---------- do app para a fila ---------- */
  function mudou() {
    if (!st.pronto || trocado()) return;
    var r = N.diffEstado(st.espelho, S, ctx);
    st.espelho = r.espelho;
    if (st.dono) r.eventos.forEach(function (e) { e.dono = st.dono; });
    if (r.eventos.length) st.fila = st.fila.concat(r.eventos);
    if (r.eventos.length) {
      persistir({ incluir: r.eventos });
      /* só passa pelo localStorage para chegar às outras abas; não fica lá */
      if (poe('amgym-aba', JSON.stringify({ dono: st.dono, eventos: r.eventos }))) poe('amgym-aba', null);
    }
    pintar();
    if (r.eventos.length) agendar(700);
  }
  /* o que outra aba da mesma conta gravou entra aqui também. A fila não muda: quem envia é a aba que gravou */
  function recebe(m) {
    if (!m || m.dono !== st.dono || trocado()) return;
    if (!st.pronto) { st.chegou.push(m); return; }
    var r = N.mesclarServidor(S, st.espelho, N.comoEstado(m.eventos), []);
    enche(r.S); st.espelho = r.espelho;
    G.gravaLocal(); persistir(null);
    var foco = document.activeElement, digitando = !!foco && /^(INPUT|TEXTAREA)$/.test(foco.tagName);
    if (!digitando && window.__redesenha) window.__redesenha();
    if (window.__redesenhaEx) window.__redesenhaEx(digitando);
  }
  var tempo = null;
  function agendar(ms) { clearTimeout(tempo); tempo = setTimeout(function () { enviar(false); }, ms); }

  /* pedido que nem saiu do aparelho, com registro esperando: tenta de novo em 5 s, no máximo 12 vezes seguidas e só com a tela
     à vista. O navegador pode dizer que há rede sem haver (app recarregado sem sinal), e aí o aviso de volta não vem. */
  function caiu(status) {
    if (status !== 0) { st.quedas = 0; return; }
    if (!esperando() || document.hidden || st.quedas >= 12) return;
    st.quedas++; st.proximo = 0; agendar(5000);
  }

  /* ---------- fila para o servidor ---------- */
  /* os registros vão primeiro; os arquivos seguem depois sem prender quem espera os registros */
  function enviar(forcado) {
    return enviarFila(forcado).then(function () { if (window.Arquivos && st.pronto && !st.sessaoAcabou && !st.saindo) window.Arquivos.enviar(forcado); });
  }
  function enviarFila(forcado) {
    if (st.devendo.length) persistir(null);
    if (st.emVoo || st.sessaoAcabou || !st.pronto) return Promise.resolve();
    if (!esperando() && !st.migracao) return Promise.resolve();
    if (navigator.onLine === false) { pintar(); return Promise.resolve(); }
    if (!forcado && Date.now() < st.proximo) return Promise.resolve();
    st.emVoo = true;
    return identificar().then(function (s) { if (s === 200) return migrarSeFaltar().then(function () { return laco(); }); }).then(function () { st.emVoo = false; pintar(); }, function () { st.emVoo = false; pintar(); });
  }
  /* 413 e 400 valem para o pedido inteiro, e repetir o mesmo lote daria sempre o mesmo erro. No 413 o lote cai pela metade;
     no 400 vai um evento por vez até achar o que o servidor não aceita. Esse fica na fila marcado, e os outros seguem. */
  function laco(max) {
    if (trocado()) return Promise.resolve();
    var lote = N.montarLote(st.fila, { maxEventos: max });
    if (!lote.length) return Promise.resolve();
    return Api.enviar('sincronizar', { eventos: lote }).then(function (r) {
      if (r.status === 401) { st.sessaoAcabou = true; return; }
      if (faltaTermo(r)) { pedeTermo(); return; }
      if (r.status === 413 || r.status === 400) {
        var menos = window.FilaSegura.corta(r.status, lote.length);
        if (menos) return laco(menos);
        var ruim = Object.assign({}, lote[0], { recusado: 'http_' + r.status });
        st.fila = st.fila.map(function (e) { return e.id === ruim.id ? ruim : e; });
        return persistir({ marcar: [ruim] }).then(function () { return laco(); });
      }
      if (r.status !== 200) {
        st.falhas++;
        st.proximo = Date.now() + Math.max(N.espera(st.falhas - 1), (r.esperar || 0) * 1000);
        caiu(r.status);
        return;
      }
      var antes = st.fila.length, marcados = recusados(), anterior = st.fila;
      st.fila = N.aplicarResultados(st.fila, lote, r.corpo);
      st.falhas = st.proximo = st.quedas = 0;
      var vivos = {};
      st.fila.forEach(function (e) { vivos[e.id] = e; });
      var mud = { remover: [], marcar: [] };
      anterior.forEach(function (e) {
        if (!vivos[e.id]) mud.remover.push(e.id);
        else if (vivos[e.id].recusado && !e.recusado) mud.marcar.push(vivos[e.id]);
      });
      return persistir(mud).then(function () {
        pintar();
        var andou = st.fila.length < antes || recusados() > marcados;
        if (andou) return laco(max);
      });
    });
  }

  /* ---------- migração do app antigo, uma vez ---------- */
  function migrarSeFaltar() {
    if (!st.migracao || st.migrado) return Promise.resolve();
    return Api.enviar('migrar', st.migracao.corpo).then(function (r) {
      if (r.status !== 200) { if (r.status === 401) st.sessaoAcabou = true; st.proximo = Date.now() + N.espera(1); return; }
      st.migrado = true;
      var bruto = st.migracao.bruto, info = { subiram: r.corpo.subiram, em: ctx.agora() };
      st.migracao = null;
      /* o localStorage antigo não é apagado; fica uma cópia renomeada e a marca de migrado */
      try {
        if (bruto) localStorage.setItem('amgym-antigo-copia', bruto);
        localStorage.setItem('amgym-migrado', JSON.stringify(info));
      } catch (e) { /* sem espaço: a marca fica no IndexedDB */ }
      return persistir(null, { migracao: null, migrado: info });
    });
  }

  /* ---------- do servidor para o app ---------- */
  function ler() {
    if (st.sessaoAcabou || navigator.onLine === false) return Promise.resolve(false);
    return identificar().then(function (s) {
      return s === 200 ? Api.ler('estado' + (st.desde ? '?desde=' + encodeURIComponent(st.desde) : '')) : { status: s };
    }).then(function (r) {
      if (trocado()) return false;
      if (r.status === 401) { st.sessaoAcabou = true; pintar(); return false; }
      if (faltaTermo(r)) { pedeTermo(); return false; }
      if (r.status !== 200) return false;
      var m = N.mesclarServidor(S, st.espelho, r.corpo, st.fila);
      enche(m.S);
      st.espelho = m.espelho; st.desde = r.corpo.proximo_desde || st.desde;
      st.ultimaLeitura = Date.now();
      G.gravaLocal();
      persistir(null);
      if (window.__redesenha) window.__redesenha();
      return window.Cat.garantir(window.Cat.idsDoPlano(S)).then(function () { if (window.__redesenha) window.__redesenha(); return true; });
    });
  }

  /* pede ao navegador que não apague os dados do app para liberar espaço. true = concedido, false = negado, null = não há
     como pedir. O app funciona igual nos três; o resultado aparece nos ajustes e fica no banco. */

  /* ---------- tela escondida de quem nunca entrou ---------- */
  function mostra(entrou) {
    if (entrou && st.saindo) return;   /* resposta atrasada não reabre a sessão de quem tocou em Sair */
    try { if (entrou) localStorage.setItem('amgym-sessao', st.quem || quemEntrou() || '1'); else localStorage.removeItem('amgym-sessao'); } catch (e) { /* sem armazenamento */ }
    poe('amgym-saiu', entrou ? null : '1');
    var h = document.documentElement;
    if (entrou && h) h.classList.remove('sem-sessao');
  }

  /* ---------- abertura ---------- */
  function iniciar() {
    return Banco.abrir().then(function () { st.naoSalva = !Banco.persistente(); return trancado(function () {
      return doBanco(['dono']).then(function (b) {
        var d = b.dono, quem = quemEntrou();
        /* o estado que esta página leu é de outra pessoa: ela carregou durante uma troca, ou a troca parou no meio */
        if (d && G.dono && d !== G.dono) { if (!estadoDe(d)) assenta(d, null); return recarrega(); }
        st.dono = G.dono = d || G.dono || le('amgym-dono') || null;
        return quem && quem !== st.dono ? troca(quem) : false;
      });
    }); }).then(function (trocou) { if (!trocou) return carregar(); });
  }
  /* o estado do aparelho vale, inclusive no que falta nele, se o seu _rev alcança o do retrato: o que falta a pessoa
     desmarcou, e o app fechou antes de o banco saber. Com número menor (não coube no localStorage) ou sem estado, vale o
     retrato. Sem número de um dos lados, quem gravou foi a versão anterior: soma os dois, porque na dúvida nada se apaga.
     Sem estado, entra o que ficou guardado na última troca (base). O que a pessoa tocou durante a abertura vai por cima. */
  var LIDO = N.espelhoDe(S);
  function refaz(base) {
    var esp = st.espelho, r = esp && esp._rev, vazio = G.vazio || !!(G.antigo && esp), s = S, rev = G.rev;
    if (vazio) { s = abreJson(JSON.stringify(base || {})); rev = s._rev; delete s._dono; delete s._rev; st.desde = null; }
    if (esp ? !(rev >= r) : vazio) {
      LIDO.ids = esp ? esp.ids : {};
      var toques = N.diffEstado(LIDO, S, ctx).eventos;
      if (esp) N.recupera(s, esp, vazio || rev < r);
      enche(N.mesclarServidor(s, esp, N.comoEstado(toques), []).S);
    } else if (vazio) enche(s);
    N.completa(S);
    S.cfg = Object.assign({ som: true, vibra: true }, S.cfg, { demo: false });
    G.vazio = false; G.antigo = esp ? null : G.antigo;
    G.rev = Math.max(rev || 0, r || 0); G.certo = true;
    G.gravaLocal();   /* a abertura nunca termina com o aparelho sem estado, se houver espaço */
    if (vazio && window.__redesenha && !document.documentElement.classList.contains('sem-sessao')) window.__redesenha();
  }
  function carregar() {
    var jaLeu = false, dentro;
    return doBanco(PARTES.concat('dono', 'dentro', 'conta|' + st.dono))
      .then(function (b) {
        if (b.dono && b.dono !== st.dono) { recarrega(); return true; }   /* outra aba trocou de pessoa agora */
        st.espelho = b.espelho; st.desde = b.desde || null; st.migracao = b.migracao || null; st.migrado = !!b.migrado;
        /* recusa do pedido inteiro (http_) pode ter vindo da rede do lugar ou de um defeito já consertado: cada abertura tenta de novo */
        st.fila = b.fila.filter(function (e) { return !e.dono || e.dono === st.dono; }).map(function (e) {
          if (!/^http_/.test(e.recusado || '')) return e;
          var c = Object.assign({}, e); delete c.recusado; return c;
        });
        jaLeu = !!b.desde || !!G.soMemoria; dentro = b.dentro;
        refaz(guardado(st.dono, b['conta|' + st.dono]));
        if (jaLeu && quemEntrou()) mostra(true);   /* a troca, se houve, já terminou: abre sem esperar a rede */
        /* a versão anterior lia o servidor e jogava fora o que não conhecia (gym, falta, cintura, o id de cada apagar): lê tudo de novo uma vez */
        if (b.leitura !== LEITURA) { st.desde = null; persistir(null, { leitura: LEITURA }); }
        if (!st.espelho) {
          /* primeira vez neste aparelho: o que já está no localStorage é o ponto de partida e não vira evento.
             Os registros reais dele sobem por api/migrar. */
          var bruto = G.antigo || localStorage.getItem('amgym');
          var tem = bruto && (Object.keys(S.reg || {}).length || Object.keys(S.peso || {}).length || Object.keys(S.plano || {}).length || Object.keys(S.nota || {}).length);
          if (tem && !st.semLer && !localStorage.getItem('amgym-migrado')) {
            st.migracao = { corpo: N.prepararMigracao(S), bruto: bruto };
          }
          st.espelho = N.espelhoDe(S);
          if (S.cfg) S.cfg.demo = false;
          G.gravaLocal();
          return persistir(null, { migracao: st.migracao, migrado: false });
        }
      }).then(function (saiu) {
        if (saiu === true) return -1;
        st.pronto = true;
        if (window.Arquivos) window.Arquivos.carrega().then(function () { window.Arquivos.enviar(true); });
        if (st.desde && !S.gym && window.__redesenhaSemana) window.__redesenhaSemana();   /* sem sinal não vem outra leitura: troca o "Buscando" de quem não tem plano publicado (treino.js) */
        mudou();                         /* o que mudou com o app fechado, ou antes de a fila gravar */
        st.chegou.splice(0).forEach(recebe);
        window.FilaSegura.protege().then(function (v) { st.guardado = v; return persistir(null, { persistente: v }); });
        return ate(10000, identificar());   /* servidor mudo conta como sem resposta: ninguém fica preso em Carregando */
      }).then(function (s) {
        if (s === -1) return;
        if (s === 401) return semSessao();
        if (s === 200 || (jaLeu && (le('amgym-sessao') || (dentro && !le('amgym-saiu')) || !st.dono))) mostra(true);   /* sem resposta do servidor, abre com os dados de quem está dentro (sem dono: versão antiga, que não marcava a sessão) */
        else if (jaLeu) { vaiEntrar(); return; }   /* a pessoa saiu: o que ficou no aparelho não aparece */
        else { var h = document.documentElement;   /* sem sessão neste aparelho, erro do servidor não abre a tela: tenta de novo */
          if (navigator.onLine !== false && h && h.classList.contains && h.classList.contains('sem-sessao')) setTimeout(function () {
            if (st.sessaoAcabou) semSessao();   /* a resposta chegou depois do tempo da abertura */
            else if (h.classList.contains('sem-sessao')) location.reload();
          }, 5000); }
        return enviar(true).then(ler).then(function () { pintar(); });
      });
  }

  /* ---------- gatilhos ---------- */
  window.addEventListener('online', function () {
    if (navigator.onLine === false) return;   /* sem sinal, o navegador avisa que a rede voltou a cada página aberta, e recarregar aí não acaba mais */
    var h = document.documentElement;
    if (h && h.classList && h.classList.contains && h.classList.contains('sem-sessao')) { location.reload(); return; }
    st.proximo = st.quedas = 0; enviar(true).then(ler);
  });
  window.addEventListener('offline', pintar);
  window.addEventListener('storage', function (ev) {
    if (ev.key === 'amgym-aba' && ev.newValue) recebe(abreJson(ev.newValue));
    else if (ev.key === 'amgym-saindo' && ev.newValue) vaiEntrar();
    else if (ev.key === 'amgym-dono' && ev.newValue && !st.dono) recarrega();
    else if ((ev.key === 'amgym-sessao' || ev.key === 'amgym-dono') && trocado()) recarrega();
  });
  /* página que o navegador guardou e trouxe de volta: pode ter perdido a saída ou o que outra aba gravou */
  window.addEventListener('pageshow', function (ev) { if (ev.persisted) recarrega(); });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) return;
    st.proximo = st.quedas = 0;
    enviar(true).then(function () { if (Date.now() - st.ultimaLeitura > 10000) return ler(); });
  });
  setInterval(function () { enviar(false); }, 30000);

  /* anota no banco que saiu, sem prender quem sai se ele não responder: o localStorage já anotou */
  function anotaSaida() { return ate(2000, persistir(null, { dentro: 0 })); }
  function ate(ms, p) { return Promise.race([p, new Promise(function (ok) { setTimeout(ok, ms); })]); }
  function semSessao() { mostra(false); return anotaSaida().then(vaiEntrar); }
  function vaiEntrar() { location.replace('entrar.html?volta=index.html'); }

  /* ---------- ajustes: exportar e sair ---------- */
  function exportar() {
    return Api.arquivo('exportar').then(function (r) {
      if (!r.ok) throw new Error('falhou');
      return r.blob();
    }).then(function (b) {
      var a = document.createElement('a'), u = URL.createObjectURL(b);
      a.href = u; a.download = 'amgym-' + G.HOJE + '.json'; document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(u); a.remove(); }, 1000);
      return true;
    });
  }
  function sair() {
    return ate(4000, enviar(true)).then(function () { st.saindo = true; mostra(false); var fim = Api.sair(); return anotaSaida().then(function () { return fim; }); }).then(vaiEntrar);
  }

  /* a conta acaba no servidor primeiro; só com o sim dele o aparelho esquece a pessoa. Devolve a resposta, para a tela */
  function excluir(palavra) {
    return Api.enviar('excluir', { confirma: palavra }).then(function (r) {
      if (r.status !== 200) return r;
      st.excluida = st.saindo = st.sessaoAcabou = G.soMemoria = true;      /* daqui em diante esta página não grava mais nada */
      function segue() { /* a conta já acabou: o que não deu para limpar sai na próxima entrada (nasceu) */ }
      return ate(4000, st.salvando.then(function () { return Banco.esquece(st.dono); })).catch(segue)
        .then(function () { return window.caches && caches.delete('amgym-midia-v1'); }).catch(segue).then(function () {
          if (poe('amgym-saindo', '1')) poe('amgym-saindo', null);          /* as outras abas vão para o Entrar */
          location.replace('entrar.html?conta=excluida');
          return r;
        });
    });
  }

  if (window.Arquivos) window.Arquivos.liga({
    dono: function () { return st.dono; }, hoje: function () { return G.HOJE; }, trocado: trocado, identificar: identificar, pintar: pintar,
    acorda: function () { if (st.pronto) agendar(0); }, acabou: function () { st.sessaoAcabou = true; pintar(); }
  });
  window.Sync = {
    iniciar: iniciar, mudou: mudou, enviar: function () { st.proximo = 0; return enviar(true); }, ler: ler, exportar: exportar, sair: sair, excluir: excluir,
    pintar: pintar, estado: function () { return { fila: st.fila.length + arquivos(), esperando: esperando(), recusados: recusados() + arquivos(true), guardado: st.guardado, desde: st.desde, migrado: st.migrado, pronto: st.pronto }; }
  };
  if (!document.getElementById('sync-estado')) {
    var el = document.createElement('div'); el.id = 'sync-estado'; el.className = 'sync'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
    var ir = document.createElement('button'); ir.id = 'sync-entrar'; ir.className = 'sync-entrar'; ir.type = 'button'; ir.hidden = true;
    var c = document.querySelector('.cabwrap'); if (c) { c.appendChild(el); c.appendChild(ir); }
  }
  pintar();
})();
