(function () {
  try {
    var root = document.documentElement;
    var themeColors = {
      paper: '#FFFFFF',
      oled: '#000000',
      warm: '#FAF8F4',
      slate: '#121417',
      sepia: '#F3ECD8',
      sage: '#F3F6F3',
      contrast: '#FFFFFF',
    };
    var savedTheme = localStorage.getItem('bozkiredu_not_theme');
    var theme = 'paper';
    if (savedTheme && themeColors[savedTheme]) {
      theme = savedTheme;
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      theme = 'oled';
    }
    root.setAttribute('data-theme', theme);
    var metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', themeColors[theme]);

    var savedLowRam = localStorage.getItem('bozkiredu_not_low_ram');
    var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (savedLowRam === '1' || (savedLowRam === null && prefersReduced)) {
      root.setAttribute('data-motion', 'reduced');
    } else {
      root.setAttribute('data-motion', 'full');
    }

    var savedFont = localStorage.getItem('bozkiredu_not_reader_size');
    if (savedFont === 'sm' || savedFont === 'md' || savedFont === 'lg' || savedFont === 'xl') {
      root.setAttribute('data-reader-size', savedFont);
    } else {
      root.setAttribute('data-reader-size', 'md');
    }
  } catch (e) {
    document.documentElement.setAttribute('data-theme', 'paper');
    document.documentElement.setAttribute('data-motion', 'full');
  }
})();
