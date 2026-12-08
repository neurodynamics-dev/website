/* ============================================================
   Marca de projeto da NeuroDynamics

   Toda marca segue o mesmo padrão: uma malha 3x3 de nove figuras
   à esquerda, a palavra PROJETO em Synapse e o nome em Archivo.
   O que muda de um projeto para outro é o desenho que as nove
   células fazem (constelação, cúpula, pedal, olho...), como num
   sistema de identidade generativo.

   Uso:
     NDMarca.icone('opalina')                 -> <svg> só da malha, sempre em squircles
     NDMarca.icone('opalina', { forma: 't' }) -> força outra figura
     NDMarca.assinatura(p, { rotulo: 'Projeto', tamanho: 'g' })
     NDMarca.desenho(slug)                    -> o desenho cru (para quem quiser redesenhar)

   Células: cada uma é um código.
     .   vazia (fica uma marca-d'água muito leve, para a malha se ler)
     o   figura cheia            O  figura cheia no acento
     -   figura só com contorno  p  ponto pequeno
   O dígito depois do código gira a figura em 90° (0 a 3), para
   triângulos, meias-luas e quartos.

   Figuras: c círculo, s squircle, t triângulo arredondado,
            h meia-lua, q quarto de círculo, l lente
   ============================================================ */
(function (raiz) {
  'use strict';

  /* o desenho de cada projeto: figura principal e as nove células */
  var DESENHOS = {
    /* diafragma: uma cúpula que sobe, o ar entrando */
    opalina: { forma: 'h', cel: ['.', '-0', '.', '-0', 'O0', '-0', 'o0', 'o0', 'o0'] },
    /* o cinturão de Órion: três estrelas na diagonal, ombros e pés em pontos */
    orion:   { forma: 'c', cel: ['p', '.', 'o', '.', 'O', '.', 'o', '.', 'p'] },
    /* o pedal: quatro quartos girando em volta do eixo */
    calima:  { forma: 'q', cel: ['o2', 'p', 'o3', 'p', 'O', 'p', 'o1', 'p', 'o0'] },
    /* o pensamento que se propaga até o músculo: uma onda que vai se apagando */
    nebula:  { forma: 's', cel: ['O', 'o', '-', 'o', '-', 'p', '-', 'p', '.'] },
    /* revisão de evidência: o funil dos estudos, do muito para o essencial */
    gaia:    { forma: 's', cel: ['o', 'o', 'o', '.', 'o', '.', '.', 'O', '.'] },
    /* um aparelho que já existe, um sinal a mais: o fluxo segue em frente */
    equio:   { forma: 't', cel: ['.', '-1', '.', 'o1', 'o1', 'O1', '.', '-1', '.'] },
    /* o olhar: a pupila no centro, a íris em volta */
    zefiro:  { forma: 'c', cel: ['p', '-', 'p', '-', 'O', '-', 'p', '-', 'p'] },
    /* o sol nascendo atrás do horizonte: o acervo que se abre */
    aurora:  { forma: 'h', cel: ['.', 'p', '.', '-0', '-0', '-0', 'o0', 'O0', 'o0'] }
  };
  /* para projetos novos sem desenho próprio: um desenho estável tirado do nome */
  var FORMAS = ['c', 's', 't', 'h', 'q', 'l'];
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function gerado(slug) {
    var h = hash(slug || 'x'), cel = [], cod = ['o', 'o', '-', 'p', '.'];
    for (var i = 0; i < 9; i++) { h = Math.imul(h ^ (h >>> 13), 2654435761) >>> 0; cel.push(cod[h % cod.length] + (h >>> 8) % 4); }
    cel[4] = 'O' + (h >>> 3) % 4;
    return { forma: FORMAS[hash(slug + '#') % FORMAS.length], cel: cel };
  }
  function desenho(slug) { return DESENHOS[slug] || gerado(slug); }

  /* ---- geometria: cada figura cabe numa célula de 10 x 10, centro em (0,0) ---- */
  var R = 4.15;
  function n(v) { return Math.round(v * 100) / 100; }
  function squircle(r) {
    var p = [], N = 48, e = 4;   // superelipse, como o quadrado da marca
    for (var i = 0; i < N; i++) {
      var a = i / N * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      p.push(n(Math.sign(c) * Math.pow(Math.abs(c), 2 / e) * r) + ' ' + n(Math.sign(s) * Math.pow(Math.abs(s), 2 / e) * r));
    }
    return 'M' + p.join('L') + 'Z';
  }
  function triangulo(r) {
    /* triângulo equilátero apontando para cima, cantos arredondados, centrado na caixa */
    var k = 0.24, pts = [[0, -r], [r * 0.98, r * 0.8], [-r * 0.98, r * 0.8]], d = '';
    for (var i = 0; i < 3; i++) {
      var a = pts[i], b = pts[(i + 1) % 3], c = pts[(i + 2) % 3];
      var p1 = [a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k], p2 = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
      d += (i ? 'L' : 'M') + n(p1[0]) + ' ' + n(p1[1]) + 'Q' + n(a[0]) + ' ' + n(a[1]) + ' ' + n(p2[0]) + ' ' + n(p2[1]);
    }
    return d + 'Z';
  }
  var GEO = {
    c: function (r) { return 'M' + -r + ' 0A' + r + ' ' + r + ' 0 1 0 ' + r + ' 0A' + r + ' ' + r + ' 0 1 0 ' + -r + ' 0Z'; },
    s: squircle,
    t: triangulo,
    /* meia-lua com a parte reta embaixo: rot 0 = cúpula */
    h: function (r) { var y = n(r * 0.36); return 'M' + -r + ' ' + y + 'A' + r + ' ' + r + ' 0 0 1 ' + r + ' ' + y + 'Z'; },
    /* quarto de círculo com o canto em baixo-direita: rot gira em volta do centro da célula */
    q: function (r) { var a = r * 2 * 0.9, o = -r * 0.9; return 'M' + n(o + a) + ' ' + n(o + a) + 'L' + n(o) + ' ' + n(o + a) + 'A' + n(a) + ' ' + n(a) + ' 0 0 1 ' + n(o + a) + ' ' + n(o) + 'Z'; },
    l: function (r) { return 'M' + -r + ' 0Q0 ' + n(-r * 1.15) + ' ' + r + ' 0Q0 ' + n(r * 1.15) + ' ' + -r + ' 0Z'; }
  };

  function celula(cod, forma, x, y, ac, traco) {
    var t = cod.charAt(0), rot = (+cod.charAt(1) || 0) * 90;
    var tr = 'translate(' + x + ' ' + y + ')' + (rot ? ' rotate(' + rot + ')' : '');
    if (t === '.') return '<circle cx="' + x + '" cy="' + y + '" r=".7" fill="currentColor" opacity=".18"/>';
    if (t === 'p') return '<circle cx="' + x + '" cy="' + y + '" r="1.25" fill="currentColor"/>';
    var g = t === '-' ? GEO[forma](R - traco / 2) : GEO[forma](R);
    if (t === '-') return '<path transform="' + tr + '" d="' + g + '" fill="none" stroke="currentColor" stroke-width="' + traco + '" stroke-linejoin="round"/>';
    return '<path transform="' + tr + '" d="' + g + '" fill="' + (t === 'O' ? ac : 'currentColor') + '"/>';
  }

  /* dez. 2026: toda marca usa o squircle; a figura de cada desenho fica só como opção (o.forma: d.forma) */
  var PADRAO = 's';

  /* a malha sozinha: viewBox 30 x 30, herda a cor do texto; o acento é Synapse por padrão */
  function icone(slug, o) {
    o = o || {};
    var d = o.desenho || desenho(slug), forma = o.forma || PADRAO;
    var ac = o.acento || 'var(--nd-marca-acento, #CEDC00)', traco = o.traco || 1.3;
    var corpo = d.cel.map(function (c, i) { return celula(c, forma, 5 + (i % 3) * 10, 5 + Math.floor(i / 3) * 10, ac, traco); }).join('');
    return '<svg class="nd-marca-ic" viewBox="0 0 30 30" aria-hidden="true" focusable="false">' + corpo + '</svg>';
  }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* a assinatura completa: malha, PROJETO e o nome */
  function assinatura(p, o) {
    o = o || {};
    var slug = p.slug || p, nome = p.nome || slug;
    return '<span class="nd-marca nd-marca-' + (o.tamanho || 'm') + '"' + (o.rotuloAria ? '' : ' role="img" aria-label="' + esc((o.rotulo || 'Projeto') + ' ' + nome) + '"') + '>' +
      icone(slug, o) +
      '<span class="nd-marca-tx" aria-hidden="true"><span class="nd-marca-rot">' + esc(o.rotulo || 'Projeto') + '</span>' +
      '<span class="nd-marca-nome">' + esc(nome) + '</span></span></span>';
  }

  raiz.NDMarca = { icone: icone, assinatura: assinatura, desenho: desenho, DESENHOS: DESENHOS, FORMAS: FORMAS };
})(typeof window !== 'undefined' ? window : globalThis);
