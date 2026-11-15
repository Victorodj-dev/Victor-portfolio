(() => {
  const root = document.documentElement;
  if (!root.classList.contains('portfolio-loading')) return;

  const loader = document.querySelector('.portfolio-loader');
  const counter = loader.querySelector('.portfolio-loader__count');
  const count = loader.querySelector('.portfolio-loader__value');
  const previousCount = loader.querySelector('.portfolio-loader__previous');
  const projects = [...loader.querySelectorAll('.portfolio-loader__swatch img')];
  const page = document.querySelector('#main');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const minimumTime = 2250;
  const maximumTime = 3050;
  const milestones = [0, 9, 27, 39, 52, 64, 78, 89];
  const rollTiming = { duration: 205, easing: 'cubic-bezier(.22, .75, .28, 1)' };
  let assetsReady = false;
  let finishing = false;
  let frame = 0;
  let progress = 0;
  let activeProject;
  const readyProjects = new Set();

  const showProject = milestoneIndex => {
    const target = Math.floor(milestoneIndex * projects.length / milestones.length);
    for (let index = target; index >= 0; index--) {
      const project = projects[index];
      if (!readyProjects.has(project)) continue;
      if (project !== activeProject) {
        activeProject?.classList.remove('is-current');
        project.classList.add('is-current');
        activeProject = project;
      }
      break;
    }
  };

  const rollTo = value => {
    if (value === progress) return;
    previousCount.textContent = String(progress);
    count.textContent = String(value);
    progress = value;
    previousCount.animate([
      { transform: 'translateY(0)', visibility: 'visible' },
      { transform: 'translateY(-100%)', visibility: 'visible' },
    ], rollTiming);
    count.animate([
      { transform: 'translateY(100%)' },
      { transform: 'translateY(0)' },
    ], rollTiming);
  };

  const releasePage = () => {
    if (page) page.inert = false;
    root.classList.remove('portfolio-loading');
    window.finishPortfolioLoader();
    loader.remove();
  };

  const finish = () => {
    if (finishing) return;
    finishing = true;
    counter.style.setProperty('--counter-travel', '0');
    rollTo(100);
    window.setTimeout(() => {
      loader.classList.add('is-leaving');
      window.finishPortfolioLoader();
      loader.addEventListener('transitionend', releasePage, { once: true });
      window.setTimeout(releasePage, 850);
    }, 360);
  };

  const paint = now => {
    if (!root.classList.contains('portfolio-loading')) {
      releasePage();
      return;
    }
    const elapsed = now - start;
    const fraction = Math.min(1, elapsed / minimumTime);
    const travel = fraction * fraction * (3 - 2 * fraction);
    counter.style.setProperty('--counter-travel', String(1 - travel));
    if (elapsed >= maximumTime || (elapsed >= minimumTime && assetsReady)) {
      finish();
      return;
    }
    const index = Math.min(milestones.length - 1, Math.floor(fraction * milestones.length));
    rollTo(milestones[index]);
    showProject(index);
    frame = requestAnimationFrame(paint);
  };

  if (page) page.inert = true;
  const projectLoads = projects.map(project => {
    if (project.dataset.src) project.src = project.dataset.src;
    return project.decode().then(() => readyProjects.add(project)).catch(() => {});
  });
  const portrait = document.querySelector('#hero .fluid-fallback img');
  Promise.allSettled([
    document.fonts.load('600 100px "Funnel Display"'),
    document.fonts.load('300 20px "Funnel Sans"'),
    projectLoads[0],
    portrait?.decode(),
  ]).then(() => { assetsReady = true; });

  addEventListener('pagehide', releasePage, { once: true });
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) {
      cancelAnimationFrame(frame);
      releasePage();
    }
  });
  const start = performance.now();
  frame = requestAnimationFrame(paint);
})();
