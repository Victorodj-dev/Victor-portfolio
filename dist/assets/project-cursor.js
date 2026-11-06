/* A single pointer label shared by the Home and Selected Works project links. */
(() => {
  const links = document.querySelectorAll('a[data-project-link]');
  if (!links.length) return;
  const mouse = matchMedia('(hover: hover) and (pointer: fine)');
  const label = document.createElement('span');
  label.className = 'project-cursor';
  label.textContent = 'View project';
  label.setAttribute('aria-hidden', 'true');
  document.body.append(label);
  let x = 0, y = 0, inside = false, frame = 0;
  const hide = () => label.classList.remove('is-visible');
  const paint = () => {
    frame = 0;
    const blocked = document.documentElement.matches('.page-transition-preparing,.page-transition-leaving,.page-transition-arriving') || document.body.hasAttribute('aria-busy');
    if (!mouse.matches || !inside || document.hidden || blocked) return hide();
    const link = document.elementFromPoint(x, y)?.closest('a[data-project-link]');
    if (!link) return hide();
    // Keep the rectangle inside the viewport near the edges.
    const halfWidth = label.offsetWidth / 2 + 8;
    const halfHeight = label.offsetHeight / 2 + 8;
    const left = Math.max(halfWidth, Math.min(innerWidth - halfWidth, x));
    const top = Math.max(halfHeight, Math.min(innerHeight - halfHeight, y));
    label.style.transform = `translate3d(${left}px,${top}px,0) translate(-50%,-50%)`;
    label.classList.add('is-visible');
  };
  const schedule = () => { if (!frame) frame = requestAnimationFrame(paint); };
  document.addEventListener('pointermove', event => {
    inside = event.pointerType === 'mouse';
    x = event.clientX; y = event.clientY;
    schedule();
  }, { passive: true });
  document.addEventListener('pointerout', event => {
    if (!event.relatedTarget) { inside = false; hide(); }
  }, { passive: true });
  document.addEventListener('pointerdown', hide, { passive: true });
  document.addEventListener('focusin', hide);
  document.addEventListener('visibilitychange', () => { inside = false; hide(); });
  addEventListener('blur', () => { inside = false; hide(); });
  addEventListener('pagehide', hide);
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', schedule, { passive: true });
  mouse.addEventListener('change', () => { inside = false; hide(); });
})();
