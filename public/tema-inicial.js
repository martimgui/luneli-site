;(function () {
  var r = document.documentElement;
  r.classList.add('js');
  try {
    var s = JSON.parse(localStorage.getItem('luneli-aparencia') || '{}');
    var m = s.modo === 'claro' ? 'claro' : 'escuro';
    var e = s.estilo === 'retro' ? 'retro' : 'moderno';
    var c =
      typeof s.cor === 'string' &&
      /^(ambar|tomate|rosa|roxo|azul|turquesa|verde|grafite|coral|indigo|esmeralda|lavanda)$/.test(s.cor)
        ? s.cor
        : 'ambar';
    r.dataset.modo = m;
    r.dataset.estilo = e;
    r.dataset.cor = c;
    var mt = document.querySelector('meta[name="theme-color"]');
    if (mt && m === 'claro') mt.setAttribute('content', '#F4F3EF');
  } catch (_) {}
})();
