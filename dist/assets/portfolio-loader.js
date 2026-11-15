(() => {
  const root = document.documentElement;
  if (!root.classList.contains('portfolio-loading')) return;

  const loader = document.querySelector('.portfolio-loader');
  const count = loader.querySelector('.portfolio-loader__value');
  const page = document.querySelector('#main');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const minimumTime = 1900;
  const maximumTime = 2800;
  let assetsReady = false;
  let finishing = false;
  let frame = 0;
  let progress = -1;

  const releasePage = () => {
    if (page) page.inert = false;
    root.classList.remove('portfolio-loading');
    window.finishPortfolioLoader();
    loader.remove();
  };

  const finish = () => {
    if (finishing) return;
    finishing = true;
    count.textContent = '100';
    window.setTimeout(() => {
      loader.classList.add('is-leaving');
      window.finishPortfolioLoader();
      loader.addEventListener('transitionend', releasePage, { once: true });
      window.setTimeout(releasePage, 850);
    }, 100);
  };

  const paint = now => {
    if (!root.classList.contains('portfolio-loading')) {
      releasePage();
      return;
    }
    const elapsed = now - start;
    if (elapsed >= maximumTime || (elapsed >= minimumTime && assetsReady)) {
      finish();
      return;
    }
    const fraction = Math.min(1, elapsed / minimumTime);
    const value = Math.min(98, Math.floor(100 * (1 - (1 - fraction) ** 1.55)));
    if (value !== progress) count.textContent = String(progress = value);
    frame = requestAnimationFrame(paint);
  };

  if (page) page.inert = true;
  const portrait = document.querySelector('#hero .fluid-fallback img');
  Promise.allSettled([
    document.fonts.load('500 96px "Funnel Display"'),
    portrait?.decode(),
  ]).then(() => { assetsReady = true; });

  addEventListener('pagehide', releasePage, { once: true });
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) {
      cancelAnimationFrame(frame);
      releasePage();
    }
  });
  loader.classList.add('is-running');
  const start = performance.now();
  frame = requestAnimationFrame(paint);
})();
