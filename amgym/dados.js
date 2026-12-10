/* Três meses de exemplo, terminando hoje (a data real do aparelho).
   Serve só para ver como as telas ficam com a pessoa já em operação. Nada disso é registro real.
   O sorteio usa semente fixa, então o link mostra sempre a mesma história a cada visita.
   Como a história é gerada: falta de vez em quando, uma semana de gripe, semana de descarga,
   progressão dupla (sobe repetição até o topo da faixa, depois sobe a carga), dias bons e ruins
   que mexem nas repetições e no esforço, e anotações nos dias que pedem. */
(function () {
  var T = window.__TREINO, PLANO = T.PLANO, HOJE = window.__G.HOJE;
  function desl(n) { var x = new Date(HOJE + 'T12:00:00'); x.setDate(x.getDate() + n); return iso(x); }
  /* 13 semanas para trás, começando numa segunda */
  var d0 = new Date(HOJE + 'T12:00:00'); d0.setDate(d0.getDate() - ((d0.getDay() + 6) % 7) - 7 * 12);
  var INICIO = iso(d0);
  var BASE = { supino_inclinado_halter: 20, crucifixo_polia: 12.5, supino_maquina: 40, triceps_overhead: 20, triceps_testa: 25,
    triceps_polia: 25, barra_fixa: 0, remada_curvada: 40, pullover_polia: 25, rosca_direta: 25, rosca_alternada: 12, rosca_martelo: 12,
    agachamento_livre: 60, leg_press: 160, extensora: 45, flexora_sentado: 40, levantamento_terra: 80, panturrilha_pe: 60,
    desenvolvimento_halter: 18, elevacao_lateral_polia: 7.5, crucifixo_inverso: 8, crossover: 15, triceps_frances: 20, elevacao_pernas: 0,
    puxada_frente: 50, remada_sentada: 50, remada_unilateral: 22, biceps_maquina: 30, flexora_deitado: 35 };

  var h = 20261210;
  function rnd() { h += 0x6D2B79F5; var t = h; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  function gauss() { var u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function faixa(p) { var m = /(\d+)\s*×\s*(\d+)-(\d+)/.exec(p); return m ? { n: +m[1], lo: +m[2], hi: +m[3] } : null; }
  function passo(kg) { return kg >= 10 ? 2.5 : 1; }
  function arred(kg, b) { var p = passo(b); return Math.round(kg / p) * p; }
  function lim(v, a, b) { return Math.max(a, Math.min(b, v)); }

  var hist = {}, notas = {}, feitos = {}, hojeReg = {}, cardio = {}, estadoEx = {};
  function semana(n) { var x = new Date(INICIO + 'T12:00:00'); x.setDate(x.getDate() + 7 * n); return [iso(x), (x.setDate(x.getDate() + 4), iso(x))]; }
  var GRIPE = semana(6), DESCARGA = semana(8), FERIADO = {}; FERIADO[desl(-38)] = 1; FERIADO[desl(-20)] = 1;
  var RUIM = ['Dormi mal, umas cinco horas.', 'Comi pouco antes do treino.', 'Dia puxado no trabalho, sem energia.', 'Acordei com dor de cabeça.'];
  var BOM = ['Me senti forte hoje.', 'Dormi bem e rendeu.', 'Treino bom, carga subiu fácil.'];
  var DOR = ['Ombro direito incomodou um pouco.', 'Lombar travada no fim, parei antes.', 'Cotovelo estalando, reduzi a carga.'];

  /* exercícios de hoje: os dois primeiros completos e uma série no terceiro, treino em andamento */
  var d = new Date(INICIO + 'T12:00:00'), fimD = new Date(HOJE + 'T12:00:00');
  for (; d <= fimD; d.setDate(d.getDate() + 1)) {
    var k = iso(d), dow = d.getDay(), p = PLANO[dow]; if (!p) continue;
    var hoje = k === HOJE;
    if (!hoje) {
      var falta = rnd() < 0.13 || FERIADO[k] || (k >= GRIPE[0] && k <= GRIPE[1] && dow !== 1) || k === desl(-1);
      if (falta) continue;
      feitos[k] = 1;
    }
    var forma = gauss() * 0.55, nota = null;
    if (rnd() < 0.12) { forma = -1.3 + gauss() * 0.3; nota = RUIM[Math.floor(rnd() * RUIM.length)]; }
    else if (forma > 0.75 && rnd() < 0.5) nota = BOM[Math.floor(rnd() * BOM.length)];
    var dor = rnd() < 0.05 ? DOR[Math.floor(rnd() * DOR.length)] : null;
    var descarga = k >= DESCARGA[0] && k <= DESCARGA[1];
    var primeiroForca = null;

    p.ex.forEach(function (x, i) {
      if (hoje && i > 2) return;
      var f = faixa(x.p);
      if (!f) { (cardio[x.id] = cardio[x.id] || []).push({ d: k, min: lim(Math.round(parseInt(x.p, 10) + gauss() * 5), 15, 45) }); return; }
      var b = BASE[x.id] != null ? BASE[x.id] : 20;
      var st = estadoEx[x.id] || (estadoEx[x.id] = { kg: b ? arred(b * 0.78, b) : 0, cap: f.lo + 0.5 });
      var kg = descarga && b ? arred(st.kg * 0.85, b) : st.kg;
      var nS = f.n; if (rnd() < 0.05) nS = f.n - 1; else if (rnd() < 0.05) nS = f.n + 1;
      if (hoje && i === 2) nS = 1;
      var s = [];
      for (var j = 0; j < nS; j++) {
        var reps = descarga ? f.lo + 1 : Math.round(st.cap + forma * 1.6 - j * 0.8 + gauss() * 0.7);
        reps = lim(reps, Math.max(1, f.lo - 3), f.hi + 2);
        if (b === 0) reps = lim(Math.round(st.cap + 2 + forma * 2 - j + gauss()), 3, 20);
        var esf = lim(Math.round(7.2 - forma * 1.3 + j * 0.6 + (descarga ? -2 : 0) + gauss() * 0.6), 4, 10);
        s.push([kg, reps, esf]);
      }
      if (hoje) hojeReg[x.id] = s;
      else (hist[x.id] = hist[x.id] || []).push({ d: k, s: s });
      if (primeiroForca === null) primeiroForca = x.id;
      /* progressão dupla, fora da descarga */
      if (!descarga && !hoje) {
        st.cap += 0.55 + rnd() * 0.5 + forma * 0.2;
        if (s.every(function (z) { return z[1] >= f.hi; }) || st.cap > f.hi - 0.2) {
          if (b) { st.kg = arred(st.kg + passo(st.kg), b); st.cap = f.lo + 0.8 + rnd(); } else st.cap = f.lo + 1;
        }
      }
      if (dor && i === 1 && !hoje) notas[x.id + '|' + k] = dor;
    });
    if (nota && primeiroForca && !hoje) notas[primeiroForca + '|' + k] = nota;
  }

  window.__SIM = { INICIO: INICIO, hist: hist, notas: notas, hoje: hojeReg, cardio: cardio, BASE: BASE, feitos: feitos };
  if (window.__desenhaSemana) window.__desenhaSemana(0);
})();
