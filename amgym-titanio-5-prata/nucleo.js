/* AMGYM, núcleo sem tela: o que mudou vira evento, a fila só solta o que o servidor confirmou,
   o dia copiado do exemplo não sobe, o prefixo da API sai do endereço da página.
   Roda no navegador (window.Nucleo) e no node (node --test). Nada aqui toca DOM, rede ou disco. */
(function (raiz, fabrica) {
  var N = fabrica();
  if (typeof module === 'object' && module.exports) module.exports = N;
  else raiz.Nucleo = N;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function copia(x) { return x === undefined ? undefined : JSON.parse(JSON.stringify(x)); }
  function js(x) { return JSON.stringify(x === undefined ? null : x); }
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

  /* ---------- prefixo da API ----------
     Na casca do AM Operação a página está em /am-operacao/web/gym/ e a API em /am-operacao/api/gym/.
     No Chrome ou Safari a página está em /amgym/ e a API em /amgym/api/. O prefixo é relativo à página. */
  function prefixoApi(pathname) { return String(pathname || '').indexOf('/web/') >= 0 ? '../../api/gym/' : 'api/'; }

  /* ---------- retrato do estado, para ver o que mudou ---------- */
  /* apagados = o último apagar que este aparelho conhece de cada item ('medida|peso:2026-12-30': id do evento) */
  function espelhoVazio() { return { reg: {}, ids: {}, peso: {}, cintura: {}, plano: {}, sessoes: {}, ajustes: {}, apagados: {} }; }

  function slotsValidos(arr) {
    return (arr || []).map(function (z) {
      return z && typeof z === 'object' && z.length >= 1 && z[0] !== undefined ? [z[0], z[1] === undefined ? null : z[1]] : null;
    });
  }
  function regDe(S) {
    var out = {};
    Object.keys(S.reg || {}).forEach(function (ex) {
      Object.keys(S.reg[ex] || {}).forEach(function (k) {
        var s = slotsValidos(S.reg[ex][k]);
        if (s.some(Boolean)) { (out[ex] = out[ex] || {})[k] = s; }
      });
    });
    return out;
  }
  function ajustesDe(S) {
    var out = {};
    function cada(obj, pref, vazioOk) { Object.keys(obj || {}).forEach(function (c) { var v = obj[c]; if (v !== undefined && (vazioOk || v !== '')) out[pref + c] = copia(v); }); }   /* cópia: a tela altera a lista no lugar */
    cada(S.meta, 'meta:', false); cada(S.desc, 'descanso:', false); cada(S.aq, 'aquecimento:', false);
    cada(S.ordem, 'ordem:', false); cada(S.nota, 'nota:', false); cada(S.troca, 'troca:', false);
    cada(S.falta, 'falta:', false); cada(S.refeicao, 'refeicao:', false); /* S.gym e S.dieta não entram: só o PC escreve */
    var cfg = copia(S.cfg || {}); delete cfg.demo;
    if (Object.keys(cfg).length) out.cfg = cfg;
    if (S.auto !== undefined) out.auto = S.auto;
    return out;
  }
  function carimboDe(x) {
    var c = { regra: x.regra, nome: x.nome, total: x.total };
    ['series', 'posicao', 'reaberto'].forEach(function (k) { if (x[k]) c[k] = copia(x[k]); });
    return c;
  }
  function sessoesDe(S) {
    var out = {}, datas = {};
    Object.keys(S.feitoEm || {}).forEach(function (k) { if (S.feitoEm[k]) datas[k] = 1; });
    Object.keys(S.concluido || {}).forEach(function (c) { if (S.concluido[c]) datas[c.split('|').pop()] = 1; });
    Object.keys(S.carimbo || {}).forEach(function (k) { datas[k] = 1; });
    Object.keys(datas).forEach(function (k) {
      var conc = Object.keys(S.concluido || {}).filter(function (c) { return S.concluido[c] && c.split('|').pop() === k; })
        .map(function (c) { return c.split('|')[0]; }).sort();
      out[k] = { feito: S.feitoEm && S.feitoEm[k] ? 1 : 0, concluidos: conc };
      var car = (S.carimbo || {})[k];
      if (car) Object.assign(out[k], carimboDe(car));
    });
    return out;
  }
  function instantaneo(S, ids, apagados) {
    var e = espelhoVazio();
    e.reg = regDe(S);
    e.ids = copia(ids || {});
    e.apagados = copia(apagados || {});
    ['peso', 'cintura'].forEach(function (m) { Object.keys(S[m] || {}).forEach(function (k) { if (typeof S[m][k] === 'number') e[m][k] = S[m][k]; }); });
    Object.keys(S.plano || {}).forEach(function (d) { if (S.plano[d] !== undefined) e.plano[d] = copia(S.plano[d]); });
    e.sessoes = sessoesDe(S);
    e.ajustes = ajustesDe(S);
    return e;
  }
  function espelhoDe(S) { return instantaneo(S, {}); }

  /* ---------- do que mudou para eventos ---------- */
  function planejadoDe(S, ex) {
    var t = S.troca || {};
    for (var o in t) if (t[o] === ex) return o;
    return ex;
  }
  function diffEstado(esp, S, ctx) {
    esp = esp || espelhoVazio();
    var ev = [], agora = ctx.agora();
    function novo(tipo, dados, id) { return { tipo: tipo, id: id || ctx.novoId(), feito_em_aparelho: agora, dados: dados }; }
    var cur = instantaneo(S, esp.ids, esp.apagados);
    /* item que já foi apagado só volta no servidor se o evento citar esse apagar: é como ele sabe que não é evento atrasado */
    function grava(tipo, id, dados) {
      var e = novo(tipo, dados), x = cur.apagados[tipo + '|' + id];
      if (x) e.apos_apagar = x;
      ev.push(e);
    }
    function apaga(tipo, id) {
      var e = novo('apagar', { alvo_tipo: tipo, alvo_id: id });
      cur.apagados[tipo + '|' + id] = e.id;
      ev.push(e);
    }
    var demo = !!(S.cfg && S.cfg.demo);

    /* séries: com o exemplo ligado nada sobe e o retrato anterior fica como está */
    if (demo) { cur.reg = copia(esp.reg || {}); cur.ids = copia(esp.ids || {}); }
    else {
      var chaves = {};
      Object.keys(esp.reg || {}).forEach(function (ex) { Object.keys(esp.reg[ex]).forEach(function (k) { chaves[ex + '\u0001' + k] = [ex, k]; }); });
      Object.keys(cur.reg).forEach(function (ex) { Object.keys(cur.reg[ex]).forEach(function (k) { chaves[ex + '\u0001' + k] = [ex, k]; }); });
      var idsNovos = {};
      Object.keys(cur.ids).forEach(function (c) { idsNovos[c] = cur.ids[c]; });
      Object.keys(chaves).forEach(function (c) {
        var ex = chaves[c][0], k = chaves[c][1];
        var antes = ((esp.reg || {})[ex] || {})[k] || [], agoraS = (cur.reg[ex] || {})[k] || [];
        var n = Math.max(antes.length, agoraS.length);
        for (var i = 0; i < n; i++) {
          var a = antes[i] || null, b = agoraS[i] || null, chave = ex + '|' + k + '|' + i;
          if (a && b && a[0] === b[0] && a[1] === b[1]) continue;
          if (a && idsNovos[chave]) { ev.push(novo('apagar', { alvo_tipo: 'serie', alvo_id: idsNovos[chave] })); }
          if (a) delete idsNovos[chave];
          if (b) {
            var id = ctx.novoId() + '~' + i;
            idsNovos[chave] = id;
            ev.push(novo('serie', { sessao_id: k, exercicio_planejado: planejadoDe(S, ex), exercicio_executado: ex, carga: b[0], reps: b[1] }, id));
          }
        }
      });
      cur.ids = idsNovos;
    }

    /* medidas do corpo: peso e cintura, um valor por dia */
    ['peso', 'cintura'].forEach(function (m) {
      var antes = esp[m] || {};
      Object.keys(cur[m]).forEach(function (k) {
        if (antes[k] === cur[m][k]) return;
        grava('medida', m + ':' + k, { medida_id: m + ':' + k, valor: cur[m][k] });
      });
      Object.keys(antes).forEach(function (k) {
        if (!(k in cur[m])) apaga('medida', m + ':' + k);
      });
    });
    /* plano do dia da semana: objeto, null (descanso) ou ausente (sem plano na conta) */
    Object.keys(cur.plano).forEach(function (d) {
      if (esp.plano && d in esp.plano && js(esp.plano[d]) === js(cur.plano[d])) return;
      grava('plano', d, { plano_id: String(d), plano: cur.plano[d] });
    });
    Object.keys(esp.plano || {}).forEach(function (d) {
      if (!(d in cur.plano)) apaga('plano', String(d));
    });
    /* sessão do dia */
    Object.keys(cur.sessoes).forEach(function (k) {
      if (esp.sessoes && js(esp.sessoes[k]) === js(cur.sessoes[k])) return;
      grava('sessao', k, Object.assign({ sessao_id: k }, cur.sessoes[k]));
    });
    Object.keys(esp.sessoes || {}).forEach(function (k) {
      if (!(k in cur.sessoes)) grava('sessao', k, { sessao_id: k, feito: 0, concluidos: [] });
    });
    /* metas, anotações, ordem, troca, ajustes */
    Object.keys(cur.ajustes).forEach(function (c) {
      if (esp.ajustes && c in esp.ajustes && js(esp.ajustes[c]) === js(cur.ajustes[c])) return;
      ev.push(novo('ajuste', { chave: c, valor: cur.ajustes[c] }));
    });
    Object.keys(esp.ajustes || {}).forEach(function (c) {
      if (!(c in cur.ajustes)) ev.push(novo('ajuste', { chave: c, valor: null }));
    });
    return { eventos: ev, espelho: cur };
  }

  /* ---------- registros do app antigo ---------- */
  function prepararMigracao(S) {
    var out = copia(S);
    if (out.cfg) delete out.cfg.demo;
    return { localstorage: out };
  }

  /* ---------- fila de saída ---------- */
  /* o servidor conta o corpo em bytes (1.000.000), e acento ocupa mais de um */
  function bytesDe(e) { return new TextEncoder().encode(JSON.stringify(e)).length + 1; }
  function montarLote(fila, o) {
    o = o || {};
    var maxE = o.maxEventos || 500, maxB = o.maxBytes || 900000, lote = [], bytes = 0;
    for (var i = 0; i < fila.length && lote.length < maxE; i++) {
      if (fila[i].recusado) continue;
      var t = bytesDe(fila[i]);
      if (lote.length && bytes + t > maxB) break;
      lote.push(fila[i]); bytes += t;
    }
    return lote;
  }
  /* sai da fila só o que o servidor devolveu como gravado ou já existia, com o mesmo id e a mesma posição */
  function aplicarResultados(fila, lote, resp) {
    var rs = resp && resp.resultados;
    if (!Array.isArray(rs)) return fila.slice();
    var sai = {}, marca = {};
    rs.forEach(function (r) {
      var e = lote[r.indice];
      if (!e || e.id !== r.id) return;
      if (r.status === 'gravado' || r.status === 'ja_existia') sai[e.id] = 1;
      else if (r.status === 'recusado') marca[e.id] = r.motivo || 'recusado';
    });
    return fila.filter(function (e) { return !sai[e.id]; }).map(function (e) {
      return marca[e.id] ? Object.assign({}, e, { recusado: marca[e.id] }) : e;
    });
  }
  /* toque dobrado: na academia, de mão suada, o dedo toca duas vezes seguidas o mesmo visto. Sem guarda,
     o 2º toque desmarca a série que o 1º marcou (marcaSerie é alterna), e some em silêncio. true = ignorar. */
  function toqueDobrado(ultimoMs, agoraMs, janelaMs) {
    if (!ultimoMs) return false;
    return (agoraMs - ultimoMs) < (janelaMs || 400);
  }
  function espera(falhas) { return Math.min(60000, 30000 * Math.pow(2, Math.min(falhas || 0, 10))); }
  function textoFila(n) { return n === 0 ? 'Salvo' : n + ' por enviar'; }

  /* ---------- troca de exercício ---------- */
  /* Carga: só vem sugerida num substituto de aparelho de grau 3, e com aviso. Com histórico do exercício
     que vai ser feito, vale a última carga dele. Em qualquer outro caso o campo abre vazio. */
  function sugestaoCarga(rel, cargaOriginal, ultimaDoExecutado) {
    if (typeof ultimaDoExecutado === 'number') return { carga: ultimaDoExecutado, aviso: null };
    if (rel && rel.tipo === 'substituto_aparelho' && Number(rel.grau) === 3 && typeof cargaOriginal === 'number') {
      return { carga: cargaOriginal, aviso: 'O implemento mudou. Confira a carga antes de começar.' };
    }
    return { carga: null, aviso: null };
  }

  /* ---------- estado que não chegou inteiro ----------
     O retrato mora no banco e o estado no localStorage. Ao abrir, o que está no retrato e falta no estado (gravação que
     falhou, app fechado no meio) volta para o estado: falta de dado no aparelho nunca é lida como "a pessoa apagou".
     velho = o estado é sabidamente mais antigo que o retrato: em vez de somar os dois, vale o retrato. */
  var MAPA = { 'meta:': 'meta', 'descanso:': 'desc', 'aquecimento:': 'aq', 'ordem:': 'ordem', 'nota:': 'nota', 'troca:': 'troca', 'falta:': 'falta', 'refeicao:': 'refeicao' };
  function completa(S) {
    ['troca', 'reg', 'meta', 'nota', 'desc', 'aq', 'ordem', 'peso', 'cintura', 'falta', 'refeicao', 'cfg', 'plano', 'feitoEm', 'carimbo'].forEach(function (k) { S[k] = S[k] || {}; });
  }
  function recupera(S, esp, velho) {
    if (velho) { ['reg', 'peso', 'cintura', 'plano', 'feitoEm', 'concluido', 'carimbo', 'cfg', 'auto'].forEach(function (k) { delete S[k]; }); for (var m in MAPA) delete S[MAPA[m]]; }
    completa(S);
    var e = copia(esp), tem = sessoesDe(S), aj = e.ajustes || {};
    Object.keys(e.reg || {}).forEach(function (ex) {
      Object.keys(e.reg[ex]).forEach(function (k) {
        var r = S.reg[ex] = S.reg[ex] || {}, d = (r[k] || []).slice();
        e.reg[ex][k].forEach(function (z, i) { d[i] = d[i] || z; });
        r[k] = d;
      });
    });
    ['peso', 'cintura', 'plano'].forEach(function (m) { Object.keys(e[m] || {}).forEach(function (k) { if (S[m][k] === undefined) S[m][k] = e[m][k]; }); });
    S.concluido = S.concluido || {};
    Object.keys(e.sessoes || {}).forEach(function (k) {
      if (tem[k]) return;
      var x = e.sessoes[k];
      if (x.feito) S.feitoEm[k] = 1;
      (x.concluidos || []).forEach(function (id) { S.concluido[id + '|' + k] = 1; });
      if (x.regra) S.carimbo[k] = carimboDe(x);
    });
    Object.keys(aj).forEach(function (c) {
      if (c === 'cfg') { S.cfg = Object.assign({}, aj.cfg, S.cfg); return; }
      if (c === 'auto') { if (S.auto === undefined) S.auto = aj.auto; return; }
      for (var p in MAPA) if (c.indexOf(p) === 0) { var o = S[MAPA[p]], n = c.slice(p.length); if (o[n] === undefined) o[n] = aj[c]; }
    });
  }
  /* os eventos de outra aba, na forma em que o servidor os devolveria a mesclarServidor */
  function comoEstado(eventos) {
    var r = { series: [], apagados: [], sessoes: [], planos: [], medidas: [], ajustes: [] };
    eventos.forEach(function (e) {
      var d = e.dados;
      if (e.tipo === 'serie') r.series.push(Object.assign({ id: e.id }, d));
      else if (e.tipo === 'sessao') r.sessoes.push({ id: d.sessao_id, dados: d });
      else if (e.tipo === 'plano') r.planos.push({ id: d.plano_id, dados: d.plano });
      else if (e.tipo === 'medida') r.medidas.push({ id: d.medida_id, dados: d });
      else if (e.tipo === 'ajuste') r.ajustes.push({ chave: d.chave, dados: d.valor });
      else {
        r.apagados.push(Object.assign({ id: e.id }, d));
        if (d.alvo_tipo !== 'serie') r[d.alvo_tipo + 's'].push({ id: d.alvo_id, apagado: true });
      }
    });
    return r;
  }

  /* ---------- leitura do servidor ---------- */
  function mesclarServidor(Slocal, esp, estado, fila) {
    var S = copia(Slocal), ids = copia((esp && esp.ids) || {}), apagados = copia((esp && esp.apagados) || {});
    completa(S);
    /* o app v7 gravava qualquer medida dentro do peso: o que entrou ali como cintura sai, sem virar evento */
    Object.keys(S.peso).forEach(function (k) { if (k.indexOf('cintura:') === 0) delete S.peso[k]; });
    var pend = {}, meus = {};   /* meus = apagar daqui que ainda não subiu: chega depois do que a leitura traz */
    (fila || []).forEach(function (e) {
      var d = e.dados || {};
      if (e.tipo === 'serie') pend['s|' + d.exercicio_executado + '|' + d.sessao_id] = 1;
      else if (e.tipo === 'plano') pend['p|' + d.plano_id] = 1;
      else if (e.tipo === 'medida') pend['m|' + d.medida_id] = 1;
      else if (e.tipo === 'ajuste') pend['a|' + d.chave] = 1;
      else if (e.tipo === 'sessao') pend['x|' + d.sessao_id] = 1;
      else if (e.tipo === 'apagar') {
        meus[d.alvo_tipo + '|' + d.alvo_id] = 1;
        if (d.alvo_tipo === 'plano') pend['p|' + d.alvo_id] = 1;
        if (d.alvo_tipo === 'medida') pend['m|' + d.alvo_id] = 1;
        if (d.alvo_tipo === 'serie') Object.keys(ids).forEach(function (c) { if (ids[c] === d.alvo_id) { var p = c.split('|'); pend['s|' + p[0] + '|' + p[1]] = 1; } });
      }
    });
    function slotDe(ex, k) { return (S.reg[ex] && S.reg[ex][k]) || null; }
    function poe(ex, k, i, v) {
      S.reg[ex] = S.reg[ex] || {};
      var a = S.reg[ex][k] = S.reg[ex][k] || [];
      while (a.length <= i) a.push(null);
      a[i] = v;
    }
    function limpa(ex, k) {
      var a = slotDe(ex, k);
      if (a) { while (a.length && !a[a.length - 1]) a.pop(); if (!a.length) delete S.reg[ex][k]; }
      if (S.reg[ex] && !Object.keys(S.reg[ex]).length) delete S.reg[ex];
    }
    /* séries: junta por id; posição vem do sufixo ~n do id, senão no primeiro lugar livre */
    (estado.series || []).forEach(function (s) {
      var ex = s.exercicio_executado, k = s.sessao_id;
      if (pend['s|' + ex + '|' + k]) return;
      var m = /~(\d+)$/.exec(s.id), idx = -1, prefixo = ex + '|' + k + '|';
      Object.keys(ids).forEach(function (c) { if (ids[c] === s.id && c.indexOf(prefixo) === 0) idx = +c.slice(prefixo.length); });
      if (idx < 0 && m) idx = +m[1];
      if (idx < 0) { idx = 0; while (ids[prefixo + idx] || (slotDe(ex, k) && slotDe(ex, k)[idx])) idx++; }
      var ja = (slotDe(ex, k) || [])[idx], v = [s.carga, s.reps];
      if (ja && ja[2] && ja[0] === v[0] && ja[1] === v[1]) v.push(ja[2]);   /* a nota de esforço só existe no aparelho */
      poe(ex, k, idx, v);
      ids[prefixo + idx] = s.id;
    });
    (estado.apagados || []).forEach(function (a) {
      if (a.alvo_tipo !== 'serie') { var c0 = a.alvo_tipo + '|' + a.alvo_id; if (!meus[c0]) apagados[c0] = a.id; return; }
      Object.keys(ids).forEach(function (c) {
        if (ids[c] !== a.alvo_id) return;
        var p = c.split('|'), ex = p[0], k = p[1], i = +p[2];
        if (pend['s|' + ex + '|' + k]) return;
        var a2 = slotDe(ex, k); if (a2) a2[i] = null;
        delete ids[c]; limpa(ex, k);
      });
    });
    (estado.sessoes || []).forEach(function (s) {
      if (pend['x|' + s.id]) return;
      var d = s.dados || {};
      if (d.feito) S.feitoEm[s.id] = 1; else delete S.feitoEm[s.id];
      /* app antigo grava a sessão sem o carimbo: o que este aparelho já tem fica */
      if (d.regra) S.carimbo[s.id] = carimboDe(d);
      S.concluido = S.concluido || {};
      Object.keys(S.concluido).forEach(function (c) { if (c.split('|').pop() === s.id) delete S.concluido[c]; });
      (d.concluidos || []).forEach(function (ex) { S.concluido[ex + '|' + s.id] = 1; });
    });
    (estado.planos || []).forEach(function (p) {
      if (pend['p|' + p.id]) return;
      if (p.apagado) delete S.plano[p.id]; else S.plano[p.id] = p.dados;
    });
    (estado.medidas || []).forEach(function (m) {
      if (pend['m|' + m.id]) return;
      var par = /^(peso|cintura):(.*)$/.exec(String(m.id)); if (!par) return; /* medida que o app não conhece fica de fora */
      if (m.apagado || !m.dados) delete S[par[1]][par[2]]; else S[par[1]][par[2]] = m.dados.valor;
    });
    (estado.ajustes || []).forEach(function (a) {
      if (a.chave === 'gym' || a.chave === 'inbody' || a.chave === 'dieta') { if (a.dados) S[a.chave] = a.dados; else delete S[a.chave]; return; } /* escritos fora do aparelho: o app só lê */
      if (pend['a|' + a.chave]) return;
      if (a.chave === 'cfg') { if (a.dados) S.cfg = Object.assign({}, S.cfg, a.dados); return; }
      if (a.chave === 'auto') { if (a.dados === null) delete S.auto; else S.auto = a.dados; return; }
      for (var p in MAPA) if (a.chave.indexOf(p) === 0) {
        var campo = MAPA[p], c = a.chave.slice(p.length);
        if (a.dados === null || a.dados === undefined) delete S[campo][c]; else S[campo][c] = a.dados;
        return;
      }
    });
    return { S: S, espelho: instantaneo(S, ids, apagados) };
  }

  return {
    prefixoApi: prefixoApi, espelhoVazio: espelhoVazio, espelhoDe: espelhoDe, diffEstado: diffEstado,
    prepararMigracao: prepararMigracao, montarLote: montarLote,
    aplicarResultados: aplicarResultados, espera: espera, textoFila: textoFila, sugestaoCarga: sugestaoCarga,
    mesclarServidor: mesclarServidor, recupera: recupera, completa: completa, comoEstado: comoEstado, iso: iso, toqueDobrado: toqueDobrado
  };
});
