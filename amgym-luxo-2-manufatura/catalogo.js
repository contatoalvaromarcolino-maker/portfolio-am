/* AMGYM, catálogo de 5.632 exercícios, relações e troca na tela.
   - Cat: busca no servidor (api/catalogo), cache do que já foi visto, imagem só quando o catálogo diz (midia/<id>.webp).
   - Os 47 exercícios do plano antigo seguem com os desenhos de demos/; o ponte api/legado liga cada um ao id novo.
   - TrocaUI: mostra as relações (tipo, grau, o que perde, o que ganha), nunca copia carga sem aviso. */
(function () {
  var N = window.Nucleo;
  var MEM = {};            /* id -> item do catálogo, só o que já foi visto */
  var LEG = null;          /* id antigo -> { id_novo, nome_antigo } */
  var LEGADOS = {};        /* ids do plano antigo, preenchido a partir de __EXCAT */
  (window.__EXCAT || []).forEach(function (c) { LEGADOS[c[0]] = c[1]; });

  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  /* código do vocabulário (catalogo/terms.py) que não vira nome só tirando o "_". Músculo novo aqui entra também no DOCAT de progresso.js */
  var ROTULO = { treno: 'Máquina', maquina: 'Máquina', isquiotibiais: 'Posterior de coxa', quadriceps: 'Quadríceps', biceps: 'Bíceps', triceps: 'Tríceps', gluteos: 'Glúteos',
    trapezio: 'Trapézio', antebraco: 'Antebraço', obliquos: 'Oblíquos', serratil: 'Serrátil', elevador_da_escapula: 'Elevador da escápula', flexores_do_quadril: 'Flexores do quadril',
    elastico: 'Elástico', suspensao: 'Suspensão', bola_suica: 'Bola suíça', eliptico: 'Elíptico', barra_olimpica: 'Barra olímpica', ergometro_de_bracos: 'Ergômetro de braços' };
  function rot(v) { v = String(v || ''); if (Object.prototype.hasOwnProperty.call(ROTULO, v)) return ROTULO[v]; v = v.replace(/_/g, ' '); return v.charAt(0).toUpperCase() + v.slice(1); }
  /* no filtro, dois códigos não podem ter o mesmo nome */
  function rotFiltro(e) { return e === 'treno' ? 'Máquina com carrinho' : rot(e); }

  var Cat = {
    esc: esc, rot: rot,
    nome: function (id) { return LEGADOS[id] || (MEM[id] && MEM[id].nome_pt) || id; },
    /* imagem do exercício: desenho do app antigo para os 47, mídia do catálogo para os outros, e nada quando o catálogo não traz */
    imagem: function (id) {
      if (LEGADOS[id]) return 'demos/' + id + '.webp';
      var it = MEM[id];
      return it && it.midia ? Api.midia + it.midia : 'am-mark.png';
    },
    /* folha com o nome e a demonstração; meio e fim já vêm em HTML seguro */
    folha: function (id, nome, meio, fim) {
      window.__folha.abre('<h3 class="folha-t" id="folha-t">' + window.MF.fim(esc(nome)) + '</h3>' + (meio || '') +
        '<div class="demo demo-folha"><img src="' + esc(Cat.imagem(id)) + '" alt="Demonstração: ' + esc(nome) + '"></div>' + (fim || ''));
    },
    lembrar: function (it) { if (it && it.id) { MEM[it.id] = it; Banco.catPoe(it).catch(function () {}); } return it; },
    musculoTxt: function (id) { return MEM[id] ? rot(MEM[id].musculo_principal) : 'Exercício'; },
    /* traz nome e imagem e deixa a imagem guardada, para abrir sem rede depois */
    garantir: function (ids) {
      return Promise.all((ids || []).map(function (i) {
        return Cat.item(i).then(function (it) {
          if (it && it.midia && window.caches) {
            var u = Api.midia + it.midia;
            caches.open('amgym-midia-v1').then(function (c) { return c.match(u).then(function (tem) { return tem || c.add(u); }); }).catch(function () {});
          }
          return it;
        });
      }));
    },
    /* o que o plano em uso, o publicado e as trocas citam */
    idsDoPlano: function (S) {
      var out = {};
      [S.plano, S.gym && S.gym.planos].forEach(function (ps) {
        Object.keys(ps || {}).forEach(function (d) { ((ps[d] && ps[d].ex) || []).forEach(function (x) { out[x.id] = 1; }); });
      });
      Object.keys(S.troca || {}).forEach(function (o) { out[S.troca[o]] = 1; });
      return Object.keys(out);
    },
    item: function (id) {
      if (LEGADOS[id]) return Promise.resolve(null);
      if (MEM[id]) return Promise.resolve(MEM[id]);
      return Banco.catGet(id).then(function (c) { if (c) { MEM[id] = c; return c; } return null; }).then(function (c) {
        if (c) return c;
        return Api.ler('catalogo/' + encodeURIComponent(id)).then(function (r) { return r.status === 200 ? Cat.lembrar(r.corpo) : null; });
      });
    },
    buscar: function (o) {
      var q = ['limite=' + (o.limite || 30), 'offset=' + (o.offset || 0)];
      if (o.q) q.push('q=' + encodeURIComponent(o.q));
      if (o.musculo) q.push('musculo=' + encodeURIComponent(o.musculo));
      if (o.equipamento) q.push('equipamento=' + encodeURIComponent(o.equipamento));
      return Api.ler('catalogo?' + q.join('&')).then(function (r) {
        if (r.status !== 200) return { erro: r.status, itens: [], total: 0 };
        r.corpo.itens.forEach(Cat.lembrar);
        return r.corpo;
      });
    },
    /* id novo de um exercício do plano antigo, pela tabela do servidor */
    idCatalogo: function (id) {
      if (!LEGADOS[id]) return Promise.resolve(id);
      var pronto = LEG ? Promise.resolve() : Banco.catGet('__legado').then(function (c) { if (c) LEG = c.mapa; }).then(function () {
        if (LEG) return;
        return Api.ler('legado').then(function (r) {
          if (r.status !== 200) return;
          LEG = {}; (r.corpo.itens || []).forEach(function (x) { LEG[x.id_antigo] = x; });
          Banco.catPoe({ id: '__legado', mapa: LEG }).catch(function () {});
        });
      });
      return pronto.then(function () { return LEG && LEG[id] ? LEG[id].id_novo : null; });
    },
    relacoes: function (id) {
      return Api.ler('relacoes?de=' + encodeURIComponent(id)).then(function (r) {
        if (r.status === 200) { Banco.catPoe({ id: 'rel:' + id, itens: r.corpo.itens }).catch(function () {}); return { itens: r.corpo.itens || [] }; }
        return Banco.catGet('rel:' + id).then(function (c) { return c ? { itens: c.itens, cache: true } : { itens: [], erro: r.status }; });
      });
    }
  };
  window.Cat = Cat;
  /* o que já foi visto volta do IndexedDB, para o nome de um exercício trocado aparecer sem rede */
  Cat.pronto = Banco.abrir().then(function () { return Banco.catTodos(); }).then(function (l) {
    (l || []).forEach(function (it) { if (it && it.nome_pt) MEM[it.id] = it; });
  }).catch(function () {});

  /* ---------- troca de exercício ---------- */
  var TIPO = { substituto_aparelho: 'Outro aparelho', substituto_alvo: 'Mesmo músculo', variacao: 'Variação', progressao: 'Mais difícil', regressao: 'Mais fácil' };
  function grauTxt(r) { return Number(r.grau) === 1 ? 'só o mesmo músculo' : (Number(r.grau) === 3 ? 'troca direta' : 'troca boa'); }

  function ultimaCarga(S, id) {
    var r = S.reg[id] || {}, ds = Object.keys(r).sort(), i, j, d;
    for (i = ds.length - 1; i >= 0; i--) { d = r[ds[i]] || []; for (j = d.length - 1; j >= 0; j--) if (d[j] && typeof d[j][0] === 'number') return d[j][0]; }
    return null;
  }
  var TrocaUI = {
    /* o = { at, abreFolha, fechaFolha, aplicar(id, carga) } */
    abrir: function (o) {
      var at = o.at, S = window.__G.S;
      o.abreFolha('<h3 class="folha-t" id="folha-t">Trocar ' + esc(at.tr.n.toLowerCase()) + '</h3>' +
        '<p class="folha-sub" id="tr-st" role="status">Buscando as trocas...</p>' +
        (at.tr.trocado ? '<button type="button" class="bt-sec" id="tr-orig">Voltar ao original do plano</button>' : '') +
        '<div class="filtros-tr" id="tr-filtros" hidden><label class="rot-campo" for="tr-eq">Equipamento</label><select id="tr-eq"></select></div>' +
        '<ol class="grp exs troca" id="tr-lista"></ol><div id="tr-conf"></div>');
      var st = document.getElementById('tr-st'), lista = document.getElementById('tr-lista'), eq = document.getElementById('tr-eq');
      var orig = document.getElementById('tr-orig');
      if (orig) orig.addEventListener('click', function () { o.aplicar(at.x.id, null); });
      var todos = [];
      function desenha() {
        var f = eq.value;
        var v = todos.filter(function (t) { return !f || (t.item && t.item.equipamento === f); });
        lista.innerHTML = v.map(function (t, i) {
          var r = t.rel, it = t.item;
          return '<li><button type="button" class="ex tr-op" data-i="' + todos.indexOf(t) + '"><img src="' + esc(Cat.imagem(r.para_id)) + '" alt="" loading="lazy">' +
            '<span class="ex-t"><span class="ex-n">' + esc(it ? it.nome_pt : r.para_id) + '</span>' +
            '<span class="ex-p">' + esc(TIPO[r.tipo] || r.tipo) + ', ' + grauTxt(r) + (it ? ' · ' + esc(rot(it.equipamento)) : '') + '</span>' +
            (r.perde ? '<span class="tr-perde">Perde: ' + esc(r.perde) + '</span>' : '') +
            (r.ganha ? '<span class="tr-ganha">Ganha: ' + esc(r.ganha) + '</span>' : '') + '</span></button></li>';
        }).join('');
        st.textContent = v.length ? 'Escolha por quanto a troca se parece.' : 'Nenhuma troca com esse equipamento.';
        lista.querySelectorAll('.tr-op').forEach(function (b) { b.addEventListener('click', function () { confirma(todos[+b.dataset.i]); }); });
      }
      function confirma(t) {
        var r = t.rel, ult = ultimaCarga(S, r.para_id);
        var atual = ultimaCarga(S, at.tr.id);
        var sug = N.sugestaoCarga(r, atual, ult);
        var box = document.getElementById('tr-conf');
        box.innerHTML = '<div class="tr-confirma" role="group" aria-label="Confirmar a troca"><p class="ex-n">' + esc(t.item ? t.item.nome_pt : r.para_id) + '</p>' +
          '<p class="tr-perde">Perde: ' + esc(r.perde || 'não informado') + '</p><p class="tr-ganha">Ganha: ' + esc(r.ganha || 'não informado') + '</p>' +
          (sug.aviso ? '<p class="tr-aviso" role="alert">' + esc(sug.aviso) + ' Sugestão: ' + String(sug.carga).replace('.', ',') + ' kg.</p>'
            : '<p class="tr-aviso">A carga não é copiada: o campo abre ' + (sug.carga != null ? 'com a última que você fez neste exercício.' : 'vazio.') + '</p>') +
          '<button type="button" class="comecar salvar" id="tr-ok">Trocar por este</button></div>';
        document.getElementById('tr-ok').addEventListener('click', function () { o.aplicar(r.para_id, sug.carga); });
        box.scrollIntoView({ block: 'nearest' });
      }
      Cat.idCatalogo(at.tr.id).then(function (idc) {
        if (!idc) { st.textContent = 'Este exercício ainda não tem troca sugerida.'; return null; }
        return Cat.relacoes(idc);
      }).then(function (res) {
        if (!res) return;
        if (!res.itens.length) { st.textContent = res.erro === 0 ? 'Sem sinal. As trocas precisam de internet na primeira vez.' : res.erro ? 'As trocas ainda não estão disponíveis no servidor.' : 'Este exercício não tem troca sugerida.'; return; }
        var ord = res.itens.slice().sort(function (a, b) { return (b.grau - a.grau) || (a.tipo < b.tipo ? -1 : 1); });
        return Promise.all(ord.map(function (r) { return Cat.item(r.para_id); })).then(function (its) {
          todos = ord.map(function (r, i) { return { rel: r, item: its[i] }; });
          var eqs = {}; todos.forEach(function (t) { if (t.item) eqs[t.item.equipamento] = 1; });
          eq.innerHTML = '<option value="">Todos</option>' + Object.keys(eqs).sort().map(function (e) { return '<option value="' + esc(e) + '">' + esc(rotFiltro(e)) + '</option>'; }).join('');
          document.getElementById('tr-filtros').hidden = false;
          eq.addEventListener('change', desenha);
          desenha();
        });
      });
    }
  };
  window.TrocaUI = TrocaUI;

  /* ---------- catálogo completo na aba Exercícios ---------- */
  var MUSC = ['abdominais', 'abdutores', 'adutores', 'antebraco', 'biceps', 'cardiovascular', 'coluna', 'costas_superiores', 'deltoide_anterior', 'deltoide_lateral',
    'deltoide_posterior', 'dorsais', 'elevador_da_escapula', 'flexores_do_quadril', 'gluteos', 'isquiotibiais', 'obliquos', 'panturrilha', 'peitoral', 'quadriceps',
    'serratil', 'tibiais', 'trapezio', 'triceps'];
  var EQUIP = ['anilha', 'assistido', 'barra', 'barra_w', 'bola_suica', 'bosu', 'corda', 'elastico', 'halter', 'kettlebell', 'landmine', 'maquina', 'medicine_ball',
    'peso_adicional', 'peso_corporal', 'polia', 'rolo', 'smith', 'suspensao', 'treno'];
  function montaCatalogo() {
    var aba = document.getElementById('aba-exercicios'); if (!aba) return;
    var sec = document.createElement('div'); sec.id = 'catalogo-busca';
    sec.innerHTML = '<div class="gt">Catálogo completo</div><div class="grp bloco cat-form">' +
      '<label class="rot-campo" for="cat-q">Buscar pelo nome</label><input id="cat-q" type="search" inputmode="search" enterkeyhint="search" autocomplete="off" placeholder="Por exemplo: remada">' +
      '<label class="rot-campo" for="cat-m">Músculo</label><select id="cat-m"><option value="">Todos</option>' + MUSC.map(function (m) { return '<option value="' + m + '">' + esc(rot(m)) + '</option>'; }).join('') + '</select>' +
      '<label class="rot-campo" for="cat-e">Equipamento</label><select id="cat-e"><option value="">Todos</option>' + EQUIP.map(function (m) { return '<option value="' + m + '">' + esc(rotFiltro(m)) + '</option>'; }).join('') + '</select></div>' +
      '<p class="nada" id="cat-st" role="status"></p><ol class="exs grp" id="cat-lista"></ol><button type="button" class="bt-sec" id="cat-mais" hidden>Mais exercícios</button>';
    aba.appendChild(sec);
    var q = document.getElementById('cat-q'), m = document.getElementById('cat-m'), e = document.getElementById('cat-e');
    var lista = document.getElementById('cat-lista'), st = document.getElementById('cat-st'), mais = document.getElementById('cat-mais');
    var off = 0, tm = null, vez = 0;
    function item(it) {
      return '<li><button type="button" class="ex" data-ficha="' + esc(it.id) + '"><img src="' + esc(Cat.imagem(it.id)) + '" alt="" loading="lazy"><span class="ex-t"><span class="ex-n">' + esc(it.nome_pt) + '</span>' +
        '<span class="ex-p">' + trabalha(it) + '</span></span></button></li>';
    }
    function trabalha(it) { return esc(rot(it.musculo_principal)) + ' · ' + esc(rot(it.equipamento)); }
    /* ficha só para ver: quem põe no treino é o editor do dia */
    function ficha(it) {
      Cat.folha(it.id, it.nome_pt, '<p class="folha-sub">' + trabalha(it) + '</p>',
        '<a class="bt-sec cat-exec" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=' + encodeURIComponent(it.nome_pt + ' execução correta') + '">Ver execução</a>');
    }
    lista.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-ficha]'); if (b) Cat.item(b.dataset.ficha).then(function (it) { if (it) ficha(it); });
    });
    function busca(anexa) {
      var minha = ++vez; if (!anexa) off = 0;
      st.textContent = 'Buscando...';
      Cat.buscar({ q: q.value.trim(), musculo: m.value, equipamento: e.value, limite: 30, offset: off }).then(function (r) {
        if (minha !== vez) return;
        if (r.erro !== undefined) { st.textContent = r.erro === 0 ? 'Sem sinal. O catálogo precisa de internet.' : 'Não foi possível abrir o catálogo agora.'; mais.hidden = true; return; }
        if (!anexa) lista.innerHTML = '';
        lista.insertAdjacentHTML('beforeend', r.itens.map(item).join(''));  // nosemgrep: react-unsanitized-method -- item() passa todo texto por esc()
        off += r.itens.length;
        st.textContent = r.total.toLocaleString('pt-BR') + (r.total === 1 ? ' exercício' : ' exercícios');
        mais.hidden = off >= r.total;
      });
    }
    q.addEventListener('input', function () { clearTimeout(tm); tm = setTimeout(function () { busca(false); }, 350); });
    m.addEventListener('change', function () { busca(false); }); e.addEventListener('change', function () { busca(false); });
    mais.addEventListener('click', function () { busca(true); });
    var antes = window.__aoAbrirAba, carregou = false;
    window.__aoAbrirAba = function (id) { if (antes) antes(id); if (id === 'aba-exercicios' && !carregou) { carregou = true; busca(false); } };
  }
  montaCatalogo();
})();
