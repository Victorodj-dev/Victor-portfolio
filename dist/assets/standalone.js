/* No framework, hosted SDK, analytics, or external network calls. */
(() => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const main = document.querySelector('main');
  if (main) {
    main.id ||= 'content';
    const skip = document.createElement('a');
    skip.href = '#' + main.id;
    skip.textContent = 'Skip to content';
    skip.className = 'skip-link';
    document.body.prepend(skip);
  }
  const updateClock = () => {
    const time = new Intl.DateTimeFormat('en-US',{timeZone:'Africa/Lagos',hour:'numeric',minute:'2-digit',hour12:true}).format(new Date());
    document.querySelectorAll('[data-lagos-clock]').forEach(el => el.textContent=time);
  };
  updateClock();
  setInterval(updateClock,30000);
  // Load only visible previews, avoiding concurrent downloads for hidden variants.
  const videos = [...document.querySelectorAll('video')];
  const observer = new IntersectionObserver(entries => {
    entries.forEach(({target,isIntersecting}) => {
      if (isIntersecting && !reduced.matches && document.visibilityState==='visible') {
        target.muted=true;
        target.play().catch(()=>{});
      } else target.pause();
    });
  },{rootMargin:'180px'});
  videos.forEach(video=>{
    video.removeAttribute('autoplay');
    video.muted=true;
    observer.observe(video);
  });
  const pauseAll=()=>videos.forEach(video=>video.pause());
  document.addEventListener('visibilitychange',()=>{
    if (document.hidden) pauseAll();
    else videos.forEach(video=>{
      const r=video.getBoundingClientRect();
      if(r.width&&r.height&&r.bottom>0&&r.top<innerHeight&&!reduced.matches)video.play().catch(()=>{});
    });
  });
  reduced.addEventListener('change',()=>{
    if(reduced.matches)pauseAll();
  });
  // Load the portrait's local fluid renderer only on the home page.
  const portrait=document.querySelector('.fluid-fallback');
  if(portrait) {
    import('/assets/hero-fluid.js').then(({initHeroFluid})=>{
      initHeroFluid(portrait,reduced);
    }).catch(()=>{});
  }
  // Rebuild the Information page's vertical-to-horizontal desktop scroll.
  const stage=document.querySelector('[data-horizontal-scroll]');
  const track=document.querySelector('[data-horizontal-track]');
  let distance=0;
  const sizeScroll=()=>{
    if(!stage||!track)return;
    const enabled=innerWidth>=1200&&!reduced.matches;
    document.body.classList.toggle('scroll-enhanced',enabled);
    distance=Math.max(0,track.scrollWidth-innerWidth);
    stage.style.height=enabled ? `${distance+innerHeight}px` : '';
    if(!enabled)track.style.transform='none';
  };
  const showcases=[...document.querySelectorAll('[data-project-card]')].map(card=>({
    card,foreground:card.querySelector('.framer-3omie4'),
    backgrounds:[...card.querySelectorAll('.framer-75yplg [style*="transform-origin:50% 50%"]')]
  }));
  let frame=0;
  const paintScroll=()=>{
    frame=0;
    if(stage&&track&&innerWidth>=1200&&!reduced.matches){
      const progress=Math.min(distance,Math.max(0,-stage.getBoundingClientRect().top));
      track.style.transform=`translate3d(${-progress}px,0,0)`;
    }
    showcases.forEach(({card,foreground,backgrounds})=>{
      const r=card.getBoundingClientRect();
      if(!foreground)return;
      if(reduced.matches||!r.width||r.bottom<=0||r.top>=innerHeight){
        foreground.style.transform='none';
        if(reduced.matches)backgrounds.forEach(media=>media.style.transform='scale(1.2)');
        return;
      }
      // Keep the preview at the viewport's center. The full-height section's clipping
      // edge wipes it into the following project, as in the supplied recording.
      const pin=innerHeight*.5-(r.top+r.height*.5);
      foreground.style.transform=`translate3d(0,${pin}px,0)`;
      const shift=Math.max(-28,Math.min(28,(r.top+r.height*.5-innerHeight*.5)*.055));
      backgrounds.forEach(media=>media.style.transform=`translateY(${shift}px) scale(1.2)`);
    });
  };
  const requestPaint=()=>{if(!frame)frame=requestAnimationFrame(paintScroll);};
  const paintWithScroll=()=>{
    if(frame)cancelAnimationFrame(frame);
    paintScroll();
  };
  addEventListener('scroll',requestPaint,{passive:true});
  addEventListener('resize',()=>{sizeScroll();requestPaint();},{passive:true});
  reduced.addEventListener('change',()=>{sizeScroll();requestPaint();});
  sizeScroll();
  document.fonts.ready.then(()=>{sizeScroll();requestPaint();});
  requestPaint();
  // Shared smooth scrolling and restrained reveals on every page.
  import('/assets/smooth-scroll.js?v=b8b71f166534').then(async ({initSmoothScroll})=>{
    await window.siteTransitionReady;
    initSmoothScroll(reduced,paintWithScroll);
  }).catch(()=>{});
})();
