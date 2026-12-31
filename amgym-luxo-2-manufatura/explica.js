/* AMGYM: botão "Explicação" no alto de cada card. Abre a folha de baixo com o passo a passo do card,
   cada passo com o print da tela e duas ou três linhas. O texto é fixo; os prints moram em explica/.
   O botão entra sozinho em todo título de card conhecido (MAPA), também nos que as telas redesenham. */
(function () {
  function medida(nome, artigo, un, id) {
    return { t: nome, passos: [
      { img: id + '-1', alt: 'Três números: último valor, variação e quantidade de registros',
        h: 'Os três números', p: 'O primeiro é o último valor registrado. O segundo é quanto mudou desde o primeiro registro. O terceiro é quantas vezes você registrou.' },
      { img: id + '-2', alt: 'Gráfico de linha com um balão mostrando valor e data',
        h: 'Toque no gráfico', p: 'Cada ponto é um registro. Tocar perto de um ponto abre o balão com o valor e a data. O primeiro e o último valor ficam escritos na linha.' },
      { img: id + '-3', alt: 'Campo com o valor de hoje e os botões de menos e mais',
        h: 'Registrar ' + artigo + ' de hoje', p: 'Os botões de menos e mais mudam 0,1 ' + un + ' por toque, e dá para digitar direto no número. Depois toque no botão de salvar. Vale um valor por dia: salvar de novo no mesmo dia troca o anterior.' }
    ], fim: 'Quando passa a semana sem registro, aparece um aviso amarelo no alto do card.' };
  }
  var EXP = {
    semana: { t: 'Semana', passos: [
      { img: 'semana-1', alt: 'Lista dos sete dias da semana com o treino de cada um',
        h: 'Uma linha por dia', p: 'Cada linha traz o treino previsto, quantos exercícios e quantas séries. A linha com contorno claro é hoje. As setas ao lado do período trocam de semana.' },
      { img: 'semana-2', alt: 'Linha de um dia com o estado Feito à direita',
        h: 'O estado fica à direita', p: 'Feito, Parcial, Não fiz, Hoje ou Descanso. Parcial mostra também quantas séries você fez do total.' },
      { h: 'Toque no dia', p: 'Abre o treino daquele dia, com a lista de exercícios e o botão de começar.' }
    ] },
    cumprimento: { t: 'Cumprimento', passos: [
      { img: 'cumprimento-1', alt: 'Três quadros com o percentual de 7, 30 e 90 dias',
        h: 'Três janelas de tempo', p: 'O percentual é o de treinos feitos sobre os previstos nos últimos 7, 30 e 90 dias. Treino parcial conta pela parte feita. Dia sem registro fica fora da conta.' },
      { img: 'cumprimento-2', alt: 'Botões com os dias de treino sem registro',
        h: 'Dia sem registro', p: 'Os dias de treino sem nada marcado aparecem como botões embaixo. Toque no dia para dizer que não treinou; ele passa a contar como falta. Tocar de novo desfaz.' }
    ], fim: 'Quando houver um período anterior do mesmo tamanho, o card compara os dois.' },
    refeicoes: { t: 'Refeições do dia', passos: [
      { img: 'dieta-1', alt: 'Botões Ontem, Hoje e Amanhã, calorias do dia e gramas de proteína, carboidrato e gordura',
        h: 'O dia e as metas', p: 'Ontem, Hoje e Amanhã trocam o dia. Abaixo vêm as calorias do dia e os gramas de proteína, carboidrato e gordura.' },
      { img: 'dieta-2', alt: 'Uma refeição com os alimentos, as medidas e os botões Cumpri e Não cumpri',
        h: 'Cada refeição', p: 'O horário fica em cima do card. Dentro, o total da refeição e cada alimento com a medida caseira e os gramas. Onde aparece "1 troca", toque na linha para ver o que pode entrar no lugar.' },
      { h: 'Cumpri ou Não cumpri', p: 'Marque ao terminar a refeição. Dá para marcar hoje e ontem, e o botão Desfazer volta atrás. É essa marcação que alimenta o Cumprimento lá embaixo.' }
    ], fim: 'As refeições vêm do plano publicado na sua conta; aqui você só marca.' },
    suplementos: { t: 'Suplementos', passos: [
      { img: 'suplementos-1', alt: 'Linha de um suplemento com dose, horário e refeição',
        h: 'O que tomar e quando', p: 'Cada linha traz o suplemento, a dose, o horário e a refeição que acompanha. A lista vem do plano publicado e não se marca aqui.' }
    ], fim: '' },
    'cumprimento-dieta': { t: 'Cumprimento da dieta', passos: [
      { img: 'cumprimento-dieta-1', alt: 'Três quadros com o cumprimento das refeições em 7, 30 e 90 dias',
        h: 'Três janelas de tempo', p: 'O percentual é o de refeições marcadas como cumpridas nos últimos 7, 30 e 90 dias. Refeição sem marcação aparece como sem registro e fica fora da conta.' }
    ], fim: 'O traço no lugar do número quer dizer que ainda não há refeição marcada no período.' },
    compras: { t: 'Compras', passos: [
      { img: 'compras-1', alt: 'Botão Lista de compras da semana',
        h: 'Toque para abrir', p: 'A lista da semana abre separada por grupo, com a quantidade de cada item. Tocar de novo recolhe.' }
    ], fim: '' },
    presenca: { t: 'Presença', passos: [
      { img: 'presenca-1', alt: 'Calendário de dezembro com os dias de treino coloridos',
        h: 'Um círculo por dia', p: 'O mês aparece como calendário, de segunda a domingo. A cor mostra o treino daquele dia, e a legenda de baixo diz qual cor é qual treino. As setas ao lado do nome trocam de mês.' },
      { img: 'presenca-2', alt: 'Legenda: feito, parcial, não fiz, sem registro e hoje',
        h: 'O formato diz o que aconteceu', p: 'Círculo completo é treino feito. Completo só em parte, você começou e não concluiu. Só o contorno, você marcou que não fez. Apagado, é dia de treino sem nada registrado. Hoje leva uma marca branca ou da sua cor.' },
      { img: 'presenca-3', alt: 'Resumo do treino de um dia, com as séries de cada exercício',
        h: 'Toque num dia', p: 'Abre o resumo daquele treino: as repetições e a carga de cada série e, embaixo, a carga média contra a vez anterior, com a seta dizendo se subiu ou caiu. O botão do fim leva ao dia inteiro.' }
    ], fim: 'Os três números do alto da aba, treinos, presença e recordes, não mudam quando você troca de mês.' },
    evolucao: { t: 'Evolução de carga', passos: [
      { img: 'evolucao-1', alt: 'Fileira de botões com os grupos musculares',
        h: 'Escolha o grupo', p: 'Cada botão é um grupo muscular. Só aparecem os grupos que já têm treino registrado.' },
      { img: 'evolucao-2', alt: 'Gráfico de linha da carga de um exercício, com o valor no começo e no fim',
        h: 'Um gráfico por exercício', p: 'Cada ponto é um treino, e a altura é a carga média das séries daquele dia. Em exercício de peso do corpo, é a média de repetições. No alto do card fica quanto mudou do primeiro ao último treino.' },
      { img: 'evolucao-3', alt: 'Gráfico com o balão de valor e data aberto',
        h: 'Toque no gráfico', p: 'Abre o balão com o valor e a data do treino mais próximo do toque. O botão Ver mostra a execução do exercício.' }
    ], fim: '' },
    catalogo: { t: 'Catálogo completo', passos: [
      { img: 'catalogo-1', alt: 'Campo de busca por nome e filtros de músculo e equipamento',
        h: 'Buscar', p: 'Digite parte do nome ou filtre por músculo e por equipamento. Os três valem juntos.' },
      { img: 'catalogo-2', alt: 'Lista de exercícios com nome, músculo e equipamento',
        h: 'A lista', p: 'Cada linha traz o exercício, o músculo principal e o equipamento. O botão Mais exercícios, no fim, carrega os seguintes.' }
    ], fim: '' },
    biblioteca: { t: 'Exercícios por músculo', passos: [
      { img: 'biblioteca-1', alt: 'Botões de músculo e o boneco com o peito em destaque',
        h: 'Toque no músculo', p: 'Vale tocar no boneco ou no botão com o nome. O músculo escolhido fica claro e o resto do corpo, cinza. O número ao lado do nome é quantos exercícios ele tem.' },
      { img: 'biblioteca-2', alt: 'Lista dos exercícios do músculo escolhido',
        h: 'A lista muda embaixo', p: 'Os exercícios daquele músculo aparecem logo abaixo do boneco, com os outros músculos que cada um trabalha.' }
    ], fim: '' },
    peso: medida('Peso', 'o peso', 'kg', 'peso'),
    cintura: medida('Cintura', 'a cintura', 'cm', 'cintura'),
    gordura: { t: 'Gordura por região', passos: [
      { img: 'gordura-1', alt: 'Boneco de frente e de costas com as regiões coloridas',
        h: 'O que o desenho mostra', p: 'Braços, pernas e tronco vêm pintados pela gordura medida no último InBody. Verde é dentro do esperado, amarelo é acima e vermelho é bem acima.' },
      { img: 'gordura-2', alt: 'Boneco com uma perna em destaque e o resto do corpo cinza',
        h: 'Toque numa região', p: 'O resto do corpo fica cinza e só a região tocada mantém a cor. Braço e perna respondem um lado de cada vez; o tronco é uma região só.' },
      { img: 'gordura-3', alt: 'Quadro com o percentual da região, a barra e os quilos de gordura',
        h: 'Onde os números mudam', p: 'O quadro logo abaixo do desenho troca para a região tocada: o percentual contra o esperado, a barra com o traço marcando o ideal e os quilos de gordura que estão ali.' }
    ], fim: 'Tocar fora do desenho devolve as cores do corpo inteiro. Os três números do alto do card são do exame e não mudam com o toque.' },
    'aj-treino': { t: 'Tela acesa no treino', passos: [
      { img: 'aj-treino-1', alt: 'Chave Tela acesa no treino',
        h: 'Uma chave só', p: 'Ligada, a tela do celular não apaga enquanto um exercício ou o descanso estiver aberto. Desligada, o celular segue o tempo de tela dele.' }
    ], fim: '' },
    'aj-descanso': { t: 'Descanso', passos: [
      { img: 'aj-descanso-1', alt: 'Botões de 60 segundos, 90 segundos, 2 minutos e 3 minutos',
        h: 'Tempo padrão', p: 'É o descanso do exercício que não tem tempo próprio. Na tela do exercício, os botões de menos e mais 15 segundos criam o tempo próprio dele.' },
      { img: 'aj-descanso-2', alt: 'Chave Aumentar a cada série e o campo de segundos',
        h: 'Aumentar a cada série', p: 'Ligada, cada série soma os segundos do campo ao descanso. Com 90 segundos de base e 30 de soma, as pausas ficam em 1:30, 2:00 e 2:30. O campo aceita de 0 a 300.' },
      { h: 'Bipe e vibração', p: 'Avisam o fim do descanso. Cada um tem a própria chave.' }
    ], fim: '' },
    'aj-dados': { t: 'Seus dados', passos: [
      { img: 'aj-dados-1', alt: 'Situação do envio e os botões Exportar meus dados, Sair e Apagar meus registros',
        h: 'Onde ficam', p: 'Os registros ficam na sua conta e neste celular. A primeira linha diz se está tudo salvo no servidor ou quantos registros faltam enviar.' },
      { h: 'Exportar e Sair', p: 'Exportar baixa um arquivo com tudo que é seu. Sair envia o que está esperando e fecha a sessão neste celular.' },
      { h: 'Apagar meus registros', p: 'Apaga séries, metas, pesos, cinturas, faltas, refeições marcadas e anotações. Pede confirmação e não tem volta.' }
    ], fim: '' },
    'dia-exercicios': { t: 'Exercícios do dia', passos: [
      { img: 'dia-1', alt: 'Lista de exercícios do dia com as séries e o peso médio',
        h: 'A lista', p: 'Cada linha mostra quantas séries o exercício tem e o peso médio do último treino. Depois de concluído, mostra as séries como você fez, repetições e carga. Tocar na linha abre o exercício.' },
      { img: 'dia-2', alt: 'Botões Editar e Reordenar ao lado do título',
        h: 'Editar e Reordenar', p: 'Editar abre a tabela do treino, para tirar ou pôr exercício e mudar o número de séries. Reordenar mostra as setas de subir e descer; toque em Pronto ao terminar.' },
      { h: 'O botão de baixo', p: 'Começa o treino pelo primeiro exercício, continua de onde você parou ou, com o dia feito, abre o resumo.' }
    ], fim: '' },
    'ex-aquecimento': { t: 'Aquecimento', passos: [
      { img: 'ex-aquecimento-1', alt: 'Duas linhas de aquecimento com carga e repetições',
        h: 'Duas séries leves', p: 'Aparecem no primeiro exercício do dia e nos exercícios de barra. São 8 repetições com metade da carga da primeira série e 4 com 70%. Toque no visto para marcar cada uma.' }
    ], fim: 'O aquecimento não entra na conta de séries do treino.' },
    'ex-series': { t: 'Séries', passos: [
      { img: 'ex-series-1', alt: 'Tabela com série, anterior, kg, repetições e o visto',
        h: 'As colunas', p: 'Anterior é o que você fez na última vez, carga e repetições. Kg e rep são os de hoje; enquanto a série não foi feita, os números apagados são a meta.' },
      { h: 'O visto', p: 'Um toque grava a série com os números que estão na linha e começa o descanso. Tocar de novo desfaz.' },
      { img: 'ex-series-2', alt: 'Janela da série com carga, repetições e esforço',
        h: 'Toque na linha', p: 'Abre a janela da série: mudar carga e repetições, dizer quão pesada foi, fixar a meta e ver o histórico daquela série.' }
    ], fim: 'Adicionar série acrescenta uma linha, até quatro. Ver histórico abre a mesma janela já no gráfico.' },
    'ex-descanso': { t: 'Descanso', passos: [
      { img: 'ex-descanso-1', alt: 'Anel do descanso com o tempo e os botões de menos e mais 15 segundos',
        h: 'O anel', p: 'Toque no anel para começar e de novo para parar. Os botões dos lados tiram ou somam 15 segundos, e o tempo fica valendo para este exercício.' },
      { img: 'ex-descanso-2', alt: 'Descanso em tela cheia com Minimizar e Parar',
        h: 'Tela cheia', p: 'Ao começar, o descanso cobre a tela com o tempo que falta. Minimizar volta ao exercício e a conta segue no anel. Parar encerra.' },
      { h: 'Começar sozinho', p: 'Com a opção ligada, o descanso começa quando você salva uma série. No fim, o app avisa com bipe e vibração, conforme os Ajustes.' }
    ], fim: '' },
    'ex-execucao': { t: 'Execução', passos: [
      { img: 'ex-execucao-1', alt: 'Demonstração do exercício e os botões Ver execução e Trocar exercício',
        h: 'A demonstração', p: 'A imagem mostra o movimento. Ver execução abre uma busca de vídeo do exercício. Trocar exercício põe outro no lugar deste.' }
    ], fim: 'O histórico mora em cada exercício: trocar não apaga carga nem gráfico.' },
    'ex-anotacoes': { t: 'Anotações', passos: [
      { img: 'ex-anotacoes-1', alt: 'Botões de anotação pronta e o campo de texto',
        h: 'O que anotar', p: 'Os botões põem uma frase pronta no campo, e dá para escrever à vontade. A anotação fica guardada neste exercício, neste dia, e aparece depois no histórico da série.' }
    ], fim: '' }
  };
  /* onde cada explicação mora: contexto (aba ou tela) e o texto do título */
  var MAPA = {
    'vista-semana|Semana': 'semana', 'vista-semana|Cumprimento': 'cumprimento',
    'aba-dieta|Suplementos': 'suplementos', 'aba-dieta|Cumprimento': 'cumprimento-dieta', 'aba-dieta|Compras': 'compras',
    'aba-progresso|Presença': 'presenca', 'aba-progresso|Evolução de carga': 'evolucao',
    'aba-exercicios|Catálogo completo': 'catalogo', 'aba-exercicios|Exercícios por músculo': 'biblioteca',
    'aba-corpo|Peso': 'peso', 'aba-corpo|Cintura': 'cintura', 'aba-corpo|Gordura por região': 'gordura',
    'aba-ajustes|Treino': 'aj-treino', 'aba-ajustes|Descanso': 'aj-descanso', 'aba-ajustes|Seus dados': 'aj-dados',
    'vista-dia|Exercícios': 'dia-exercicios',
    'vista-ex|Aquecimento': 'ex-aquecimento', 'vista-ex|Séries': 'ex-series', 'vista-ex|Descanso': 'ex-descanso', 'vista-ex|Execução': 'ex-execucao', 'vista-ex|Anotações': 'ex-anotacoes'
  };
  /* prévia: só as figuras sem plano, medida nem carga de ninguém; as outras viram texto */
  var FIGURAS = ['aj-dados-1', 'aj-descanso-1', 'aj-descanso-2', 'aj-treino-1', 'catalogo-1', 'catalogo-2', 'compras-1', 'dia-2', 'evolucao-1', 'ex-anotacoes-1', 'ex-descanso-1', 'ex-descanso-2', 'ex-execucao-1', 'presenca-2'];
  var CTX = ['aba-dieta', 'aba-progresso', 'aba-exercicios', 'aba-corpo', 'aba-ajustes', 'vista-dia', 'vista-ex', 'vista-semana'];
  var ICONE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.6 2.3c-.8.5-1.2 1-1.2 1.9M12 17h.01"/></svg>';
  function botao(chave, soIcone) {
    return '<button type="button" class="exp-bt' + (soIcone ? ' so-icone' : '') + '" data-exp="' + chave + '" aria-label="Explicação: ' + EXP[chave].t + '">' + ICONE + (soIcone ? '' : 'Explicação') + '</button>';
  }
  function chaveDe(gt) {
    var ctx = null; for (var i = 0; i < CTX.length && !ctx; i++) if (gt.closest('#' + CTX[i])) ctx = CTX[i];
    if (!ctx) return null;
    var txt = ''; gt.childNodes.forEach(function (n) { if (n.nodeType === 3) txt += n.textContent; });
    txt = txt.trim();
    if (ctx === 'aba-dieta' && /^\d\d:\d\d$/.test(txt)) return gt.parentNode.querySelector('.gt') === gt ? 'refeicoes' : null; /* só no primeiro horário */
    return MAPA[ctx + '|' + txt] || null;
  }
  function decora() {
    document.querySelectorAll('main .gt:not([data-exp-visto])').forEach(function (gt) {
      gt.setAttribute('data-exp-visto', '');
      var chave = chaveDe(gt); if (!chave) return;
      var acoes = gt.querySelector('.acoes-dia');
      if (acoes) { acoes.insertAdjacentHTML('afterbegin', botao(chave, true)); return; }
      gt.classList.add('gt-exp'); gt.insertAdjacentHTML('beforeend', botao(chave));
    });
  }
  function abre(chave) {
    var e = EXP[chave]; if (!e) return;
    window.__folha.abre('<h3 class="folha-t" id="folha-t">' + e.t + '</h3><ol class="exp-passos">' + e.passos.map(function (s, i) {
      return '<li class="exp-passo anima" data-css="--i:' + i + '"><span class="exp-n" aria-hidden="true">' + (i + 1) + '</span><h4 class="exp-h">' + s.h + '</h4>' +
        (FIGURAS.indexOf(s.img) >= 0 ? '<img class="exp-img" src="explica/' + s.img + '.webp" alt="' + s.alt + '" loading="lazy">' : '') + '<p class="exp-p">' + s.p + '</p></li>';
    }).join('') + '</ol>' + (e.fim ? '<p class="nota-media exp-fim">' + e.fim + '</p>' : ''));
  }
  var raiz = document.querySelector('main');
  if (raiz && window.MutationObserver) new MutationObserver(decora).observe(raiz, { childList: true, subtree: true });
  decora();
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('[data-exp]'); if (!b) return;
    abre(b.dataset.exp); /* o toque segue até o iniciar.js, que põe a folha no histórico do voltar */
  }, true);
})();
