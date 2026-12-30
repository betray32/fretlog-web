(() => {
  const key = 'fretlog.theme';
  const root = document.documentElement;
  let theme = 'light';
  try {
    const stored = localStorage.getItem(key);
    const initial = stored || JSON.parse(localStorage.getItem('entre-cuerdas-v1') || '{}')?.theme;
    if (initial === 'dark') theme = 'dark';
  } catch {}
  root.dataset.theme = theme;

  document.addEventListener('DOMContentLoaded', () => {
    const button = document.getElementById('theme-toggle');
    const label = {
      en: ['Switch to dark mode', 'Switch to light mode'],
      es: ['Cambiar a modo oscuro', 'Cambiar a modo claro'],
      pt: ['Mudar para o modo escuro', 'Mudar para o modo claro']
    };
    function paint() {
      const dark = theme === 'dark';
      const text = (label[root.lang.slice(0, 2)] || label.en)[Number(dark)];
      button.textContent = dark ? '☀' : '☾';
      button.setAttribute('aria-label', text);
      button.title = text;
      document.querySelector('meta[name="theme-color"]').content = dark ? '#1c1939' : '#f3f0ff';
    }
    button.addEventListener('click', () => {
      theme = theme === 'dark' ? 'light' : 'dark';
      root.dataset.theme = theme;
      try { localStorage.setItem(key, theme); } catch {}
      paint();
    });
    new MutationObserver(paint).observe(root, {attributes:true, attributeFilter:['lang']});
    paint();
  });
})();
