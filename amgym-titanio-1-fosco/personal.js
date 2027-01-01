/* AMGYM, contas do personal: fase, cumprimento, reavaliação e plano publicado.
   Roda no navegador (window.Personal) e no node (node --test). Nada aqui toca DOM, rede ou disco.
   O ajuste `gym` é escrito só pela publicação do PC; aqui ele é lido. */
(function (raiz, fabrica) {
  var P = fabrica();
  if (typeof module === 'object' && module.exports) module.exports = P;
  else raiz.Personal = P;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* Sem os tempos publicados (gym.tempos) valem estes dois e a tela diz "estimado". */
  var PADRAO = { serie_seg: 40, troca_seg: 120, aquecimento_seg: 0 };
  function temposValidos(t) {
    return !!t && ['serie_seg', 'descanso_seg', 'troca_seg', 'aquecimento_seg'].every(function (k) { return typeof t[k] === 'number' && t[k] >= 0; });
  }

  /* ---------- datas: sempre AAAA-MM-DD; as contas em UTC ao meio-dia, sem fuso do aparelho ---------- */
  function ms(k) { return Date.parse(k + 'T12:00:00Z'); }
  function somaDias(k, n) { return new Date(ms(k) + n * 864e5).toISOString().slice(0, 10); }
  function dias(de, ate) { return Math.round((ms(ate) - ms(de)) / 864e5); }
  function diaDaSemana(k) { return new Date(ms(k)).getUTCDay(); }
  function dm(k) { return k.slice(8, 10) + '/' + k.slice(5, 7); }
  /* Fortaleza é UTC-3 o ano inteiro */
  function hojeFortaleza(agora) { return new Date((agora || new Date()).getTime() - 3 * 36e5).toISOString().slice(0, 10); }

  /* ---------- fase e reavaliação ---------- */
  function fase(f, hoje) {
    if (!f || !f.inicio || !f.semanas) return null;
    var d = dias(f.inicio, hoje);
    if (d < 0) return { estado: 'antes', texto: f.nome + ' começa em ' + dm(f.inicio) + '.' };
    var semana = Math.floor(d / 7) + 1;
    if (semana > f.semanas) return { estado: 'depois', texto: f.nome + ': as ' + f.semanas + ' semanas terminaram.' };
    return { estado: 'durante', semana: semana, texto: f.nome + ', semana ' + semana + ' de ' + f.semanas };
  }
  function reavaliacao(proxima, hoje) {
    if (!proxima) return null;
    var falta = dias(hoje, proxima);
    if (falta > 7) return null;
    var texto = falta < 0 ? 'Reavaliação vencida desde ' + dm(proxima) + '.' : falta === 0 ? 'A reavaliação é hoje.' :
      (falta === 1 ? 'Falta 1 dia' : 'Faltam ' + falta + ' dias') + ' para a reavaliação.';
    return { vencida: falta <= 0, faltam: Math.max(0, falta), texto: texto };
  }
  /* peso e cintura: uma vez por semana */
  function venceSemana(registros, hoje) {
    var ult = Object.keys(registros || {}).sort().pop();
    return !ult || dias(ult, hoje) >= 7;
  }

  /* ---------- dia do treino: feito ou parcial ----------
     Regra 2: o dia ganha um carimbo (nome do treino e séries previstas) no primeiro registro e só é Feito com o
     treino concluído. Sem carimbo vale o critério antigo (qualquer série é Feito): o passado não muda.
     REGRA2_DESDE impede carimbar um dia anterior à versão que trouxe a regra. */
  var REGRA2_DESDE = '2026-12-23';
  function carimbo(plano) { return { regra: 2, nome: plano.n, total: series(plano) }; }
  function situacao(c, concluiu, feitas) {
    if (!c || c.regra !== 2) { var f = !!concluiu || feitas > 0; return { feito: f, parcial: false, parte: f ? 1 : 0 }; }
    var n = Math.min(feitas, c.total);
    return { feito: !!concluiu, parcial: !concluiu && n > 0, feitas: n, total: c.total, parte: concluiu ? 1 : c.total ? n / c.total : 0 };
  }
  /* o que encerra o treino: a contagem no total, com todos os exercícios concluídos ou o "Concluir treino" */
  function encerra(todos, ultimo, feitas, total) { return feitas >= total && (todos || (ultimo && total > 0)); }
  /* séries do dia. carimbo.series traz as previstas do exercício concluído e do que passou das previstas: nele valem as
     marcadas, até as previstas, e sem nenhuma marcada valem as previstas. Série extra não cobre exercício pulado.
     Exercício sem esse campo (e carimbo antigo) conta as marcadas. marcadas: {exercício: quantas}
     carimbo.posicao diz de que exercício do plano é cada substituto: original e substitutos são uma posição só, somam juntos
     até as previstas dela. so: conta só estas posições */
  function posicaoDe(c, id) { return ((c && c.posicao) || {})[id] || id; }
  function contadas(marcadas, c, so) {
    var previstas = {}, soma = {}, t = 0;
    Object.keys((c && c.series) || {}).forEach(function (id) { previstas[posicaoDe(c, id)] = c.series[id]; soma[posicaoDe(c, id)] = 0; });
    Object.keys(marcadas).forEach(function (id) { var p = posicaoDe(c, id); soma[p] = (soma[p] || 0) + marcadas[id]; });
    Object.keys(soma).forEach(function (p) {
      if (so && so.indexOf(p) < 0) return;
      t += p in previstas ? Math.min(soma[p] || previstas[p], previstas[p]) : soma[p];
    });
    return t;
  }
  function feitasEm(reg, k, c, so) {
    var m = {};
    Object.keys(reg || {}).forEach(function (id) { m[id] = ((reg[id] || {})[k] || []).filter(Boolean).length; });
    return contadas(m, c, so);
  }

  /* ---------- cumprimento ---------- */
  /* o previsto de cada data vem do plano que valia naquele dia; publicar plano novo não muda o passado */
  function doDia(historico, data) {
    var vale = null;
    (historico || []).forEach(function (h) { if (h.desde <= data && (!vale || h.desde >= vale.desde)) vale = h; });
    return (vale && (vale.dias || {})[diaDaSemana(data)]) || [];
  }
  function previsto(historico, data) { return doDia(historico, data).length > 0; }
  /* na dieta a unidade é a refeição prevista naquele dia, 'AAAA-MM-DD:id'; no treino é o próprio dia */
  function refeicoesDe(historico) {
    return function (k) { return doDia(historico, k).map(function (id) { return k + ':' + id; }); };
  }
  function janela(o, de, ate) {
    var r = { feitos: 0, parciais: 0, naoFeitos: 0, semRegistro: 0 }, soma = 0;
    /* dia com carimbo e treino feito, inteiro ou em parte, conta mesmo que o plano daquela data tenha virado descanso */
    function treinado(k) { return !!o.carimbado && o.carimbado(k) && (o.feito(k) || o.parte(k) > 0); }
    var unidades = o.unidades || function (k) { return previsto(o.historico, k) || treinado(k) ? [k] : []; };
    function conta(k, u) {
      var parte = o.parte && !o.feito(u) ? o.parte(u) : 0;
      if (o.feito(u)) r.feitos++;
      else if (parte > 0) { r.parciais++; soma += parte; }
      else if (o.faltou(u)) r.naoFeitos++;
      else if (k < o.hoje && k >= o.inicio) r.semRegistro++; /* antes do primeiro registro o app nem era usado */
    }
    for (var k = de; k <= ate; k = somaDias(k, 1)) unidades(k).forEach(conta.bind(null, k));
    var n = r.feitos + r.parciais + r.naoFeitos;
    r.pct = n ? Math.round((r.feitos + soma) / n * 100) : null;
    return r;
  }
  function caiu(anterior, atual) { return anterior !== null && atual !== null && anterior - atual >= 20; }
  /* janela de n dias terminando hoje, contra os n dias anteriores */
  function cumprimento(o, n) {
    var r = janela(o, somaDias(o.hoje, 1 - n), o.hoje), a = janela(o, somaDias(o.hoje, 1 - 2 * n), somaDias(o.hoje, -n));
    r.anterior = a.pct;
    r.comparavel = r.pct !== null && a.pct !== null;
    r.aviso = caiu(a.pct, r.pct);
    return r;
  }

  /* ---------- plano publicado ---------- */
  function estavel(x) {
    if (Array.isArray(x)) return '[' + x.map(estavel).join(',') + ']';
    if (x && typeof x === 'object') return '{' + Object.keys(x).sort().map(function (k) { return JSON.stringify(k) + ':' + estavel(x[k]); }).join(',') + '}';
    return String(JSON.stringify(x));
  }
  function publicado(S, dow) { var p = S.gym && S.gym.planos; return !!p && Object.prototype.hasOwnProperty.call(p, dow); }
  function idsDe(plano) { return ((plano && plano.ex) || []).map(function (x) { return x.id; }); }
  function difere(S, dow) {
    if (!publicado(S, dow)) return false;
    var pub = S.gym.planos[dow], meu = S.plano[dow];   /* dia que falta no aparelho mostra o publicado (treino.js) */
    return (meu !== undefined && estavel(meu) !== estavel(pub)) || !!(S.ordem && S.ordem[dow]) || idsDe(pub).some(function (id) { return S.troca && S.troca[id]; });
  }
  function voltarPublicado(S, dow) {
    var pub = S.gym.planos[dow];
    S.plano[dow] = JSON.parse(JSON.stringify(pub));
    delete S.ordem[dow];
    idsDe(pub).forEach(function (id) { delete S.troca[id]; });
  }

  /* ---------- números do dia ---------- */
  function nSeries(p) { var m = /(\d+)\s*×/.exec(p || ''); return m ? +m[1] : 0; }
  /* carga média das séries com peso, uma casa; null quando nenhuma tem peso (o que mostrar aí é de cada tela) */
  function mediaCarga(ss) {
    var c = ss.filter(function (z) { return z && z[0] > 0; });
    return c.length ? Math.round(c.reduce(function (a, z) { return a + z[0]; }, 0) / c.length * 10) / 10 : null;
  }
  function series(plano) { return plano.ex.reduce(function (t, x) { return t + nSeries(x.p); }, 0); }
  function minutos(plano, descansoDe, tempos) {
    var seg = 0, forca = 0, t = temposValidos(tempos) ? tempos : PADRAO;
    plano.ex.forEach(function (x) {
      var n = nSeries(x.p);
      if (n) { forca++; seg += n * t.serie_seg + (n - 1) * descansoDe(x); }
      else seg += (parseInt(x.p, 10) || 0) * 60; /* cardio: "20 min" */
    });
    var aquecimento = temPreparo(plano) ? +plano.preparo_seg || 0 : forca ? t.aquecimento_seg : 0;
    return Math.round((seg + Math.max(0, forca - 1) * t.troca_seg + aquecimento) / 60);
  }
  /* preparo do fisioterapeuta (aquecimento e mobilidade do dia): cartão fechado, antes dos exercícios */
  function temPreparo(plano) { return Array.isArray(plano.preparo) && plano.preparo.length > 0; }
  function dose(x) {
    var um = x.min ? x.min + ' min' : x.seg ? x.seg + ' s' : x.reps + (x.reps === 1 ? ' repetição' : ' repetições');
    return (x.series > 1 ? x.series + ' x ' : '') + um + (x.lado ? ', cada lado' : '');
  }
  var SETA = '<svg class="seta" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  function preparoHtml(plano, esc) {
    if (!temPreparo(plano)) return '';
    var n = plano.preparo.length;
    return '<div class="grp bloco preparo"><button type="button" class="lin prep-cab" data-prep="lista" aria-expanded="false">' +
      '<span class="t">Preparo · ' + Math.round((+plano.preparo_seg || 0) / 60) + ' min</span><span class="m">' + n +
      (n === 1 ? ' movimento' : ' movimentos') + ', antes do primeiro exercício</span>' + SETA + '</button><ol class="prep-lista" hidden>' +
      plano.preparo.map(function (x) {
        return '<li><button type="button" class="lin" data-prep="item" aria-expanded="false"><span class="t">' + esc(x.n) + '</span><span class="m">' +
          esc(dose(x)) + '</span>' + SETA + '<span class="det"><span><span class="dt">' + esc(x.como) + '</span></span></span></button></li>';
      }).join('') + '</ol></div>';
  }
  /* músculos cheios do desenho: os do dia mais o `mu` de exercício que não é dos antigos */
  function principais(plano, conhecido) {
    var m = (plano.m || []).slice();
    plano.ex.forEach(function (x) { if (x.mu && x.mu !== 'cardio' && !conhecido(x.id) && m.indexOf(x.mu) < 0) m.push(x.mu); });
    return m;
  }

  /* bioimpedância lida da conta (ajuste `inbody`): as regiões são obrigatórias e numéricas; sem elas, null */
  function inbody(x) {
    function num(v) { return typeof v === 'number' && isFinite(v) && v > 0; }
    function lados(v) { return !!v && num(v.left) && num(v.right); }
    function regioes(r) { return !!r && lados(r.braco) && num(r.tronco) && lados(r.perna); }
    function texto(v) { return /^\d+([.,]\d+)?$/.test(String(v)) ? v : '—'; }
    if (!x || !/^\d{2}\/\d{2}\/\d{4}$/.test(x.data) || !regioes(x) || !regioes(x.kg)) return null;
    return { v: x.v, data: x.data, pgc: texto(x.pgc), peso: texto(x.peso), visceral: texto(x.visceral),
      braco: x.braco, tronco: x.tronco, perna: x.perna, kg: x.kg };
  }

  return {
    inbody: inbody, somaDias: somaDias, diaDaSemana: diaDaSemana, hojeFortaleza: hojeFortaleza, fase: fase, reavaliacao: reavaliacao, venceSemana: venceSemana,
    doDia: doDia, refeicoesDe: refeicoesDe, previsto: previsto, cumprimento: cumprimento, caiu: caiu, publicado: publicado, difere: difere, voltarPublicado: voltarPublicado,
    REGRA2_DESDE: REGRA2_DESDE, carimbo: carimbo, situacao: situacao, encerra: encerra, posicaoDe: posicaoDe, contadas: contadas, feitasEm: feitasEm,
    series: series, mediaCarga: mediaCarga, minutos: minutos, preparoHtml: preparoHtml, temposValidos: temposValidos, principais: principais
  };
});
