/* Aparência, dentro de Ajustes: nome do aplicativo, logo e joia. Grava por Marca.muda; nada aqui escolhe cor. */
(function () {
  function el(id) { return document.getElementById(id); }
  function diz(t, ruim) { var m = el('ap-msg'); if (m) { m.textContent = t; m.className = 'arq-msg' + (ruim ? ' ruim' : ''); } }
  function guarda(p) { if (!window.Marca.muda(p)) diz('Vale só até fechar: falta espaço neste aparelho.', true); else diz(''); }
  function linha() {
    return '<div class="grp aj ap-grp"><button type="button" class="aj-lin" id="aj-aparencia"><span class="aj-t"><span class="aj-n">Aparência</span>' +
      '<span class="aj-s">Nome, logo e cor do aplicativo.</span></span><i class="joia" aria-hidden="true"></i>' +
      '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button></div>';
  }
  function abre() {
    var a = window.Marca.atual();
    window.__folha.abre('<h3 class="folha-t" id="folha-t">Aparência</h3>' +
      '<div class="ap-marca"><img class="cab-logo" data-marca="logo" alt="Logo em uso"><b data-marca="nome"></b></div>' +
      '<label class="rot-campo" for="ap-nome">Nome do aplicativo</label><input class="campo" id="ap-nome" type="text" maxlength="18" autocomplete="off" enterkeyhint="done">' +
      '<p class="rot-campo">Logo</p><div class="duas ap-duas"><button type="button" class="bt-sec" id="ap-logo">Enviar imagem</button><button type="button" class="bt-sec" id="ap-volta">Voltar à padrão</button></div>' +
      '<input type="file" id="ap-arq" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden>' +
      '<p class="rot-campo" id="ap-rot-joia">Cor de destaque</p><div class="joias" role="group" aria-labelledby="ap-rot-joia">' + window.Marca.JOIAS.map(function (j) {
        return '<button type="button" data-escolhe="' + j[0] + '" aria-pressed="' + (j[0] === a.joia) + '"><i class="joia" data-joia="' + j[0] + '" aria-hidden="true"></i><span>' + j[1] + '</span></button>';
      }).join('') + '</div><p class="arq-msg" id="ap-msg" role="status"></p>');
    window.Marca.aplica();
    var nome = el('ap-nome'), arq = el('ap-arq'), volta = el('ap-volta');
    nome.value = a.nome; volta.disabled = !a.logo;
    nome.addEventListener('input', function () { guarda({ nome: nome.value.trim() }); });
    nome.addEventListener('blur', function () { nome.value = window.Marca.atual().nome; });
    nome.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') nome.blur(); });
    el('ap-logo').addEventListener('click', function () { arq.click(); });
    volta.addEventListener('click', function () { guarda({ logo: '' }); volta.disabled = true; });
    arq.addEventListener('change', function () {
      var f = arq.files && arq.files[0]; if (!f) return;
      reduz(f).then(function (d) { guarda({ logo: d }); volta.disabled = false; }, function () { diz('Não deu para abrir essa imagem.', true); }).then(function () { arq.value = ''; });
    });
    el('folha').querySelectorAll('[data-escolhe]').forEach(function (b) {
      b.addEventListener('click', function () {
        guarda({ joia: b.dataset.escolhe });
        el('folha').querySelectorAll('[data-escolhe]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      });
    });
  }
  /* até 384 px no lado maior, em PNG para guardar a transparência; foto (JPEG) segue em JPEG. Cabe no localStorage */
  function reduz(f) {
    return new Promise(function (ok, ruim) {
      var u = URL.createObjectURL(f), i = new Image();
      i.onerror = function () { URL.revokeObjectURL(u); ruim(); };
      i.onload = function () {
        var w = i.naturalWidth || 384, h = i.naturalHeight || 384, q = Math.min(1, 384 / Math.max(w, h));
        if (f.type === 'image/svg+xml') q = 384 / Math.max(w, h);
        var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * q)); c.height = Math.max(1, Math.round(h * q));
        c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
        ok(f.type === 'image/jpeg' ? c.toDataURL('image/jpeg', .86) : c.toDataURL('image/png'));
      };
      i.src = u;
    });
  }
  document.addEventListener('click', function (ev) { if (ev.target.closest('#aj-aparencia')) abre(); });
  window.Aparencia = { linha: linha, abre: abre };
})();
