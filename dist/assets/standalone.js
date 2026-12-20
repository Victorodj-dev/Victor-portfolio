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
  const mobile=matchMedia('(max-width:809.98px)');
  const home=document.body.dataset.page==='home';
  const videos = [...document.querySelectorAll('video')];
  const visibleVideos=new Set();
  const playPreview=video=>{
    const rect=video.getBoundingClientRect();
    const backdrop=mobile.matches&&video.closest('.framer-75yplg');
    if(visibleVideos.has(video)&&rect.width>0&&rect.height>0&&!backdrop&&!reduced.matches&&!document.hidden){
      video.muted=true;
      video.play().catch(()=>{});
    } else video.pause();
  };
  const observer = new IntersectionObserver(entries => {
    entries.forEach(({target,isIntersecting}) => {
      if(isIntersecting)visibleVideos.add(target);else visibleVideos.delete(target);
      playPreview(target);
    });
  },{rootMargin:'0px'});
  videos.forEach(video=>{
    video.removeAttribute('autoplay');
    video.muted=true;
    observer.observe(video);
  });
  const pauseAll=()=>videos.forEach(video=>video.pause());
  document.addEventListener('visibilitychange',()=>{
    if (document.hidden) pauseAll();
    else visibleVideos.forEach(playPreview);
  });
  reduced.addEventListener('change',()=>{
    if(reduced.matches)pauseAll();else visibleVideos.forEach(playPreview);
  });
  mobile.addEventListener('change',()=>videos.forEach(playPreview));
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
  const visibleShowcases=new Set();
  let frame=0,lastHomeY=null;
  const paintScroll=()=>{
    frame=0;
    if(home)lastHomeY=window.scrollY;
    if(stage&&track&&innerWidth>=1200&&!reduced.matches){
      const progress=Math.min(distance,Math.max(0,-stage.getBoundingClientRect().top));
      track.style.transform=`translate3d(${-progress}px,0,0)`;
    }
    // Mobile project pinning is entirely native CSS sticky positioning.
    if(mobile.matches)return;
    // Read all visible geometry before writing transforms to avoid forced layouts.
    const layouts=[...visibleShowcases].map(item=>({...item,r:item.card.getBoundingClientRect()}));
    layouts.forEach(({foreground,backgrounds,r})=>{
      if(!foreground||reduced.matches||!r.width||r.bottom<=0||r.top>=innerHeight)return;
      // Keep the preview at the viewport's center. The full-height section's clipping
      // edge wipes it into the following project, as in the supplied recording.
      const viewport=mobile.matches?r.height:innerHeight;
      const pin=viewport*.5-(r.top+r.height*.5);
      foreground.style.transform=`translate3d(0,${pin}px,0)`;
      if(!mobile.matches){
        const shift=Math.max(-28,Math.min(28,(r.top+r.height*.5-viewport*.5)*.055));
        backgrounds.forEach(media=>media.style.transform=`translateY(${shift}px) scale(1.2)`);
      }
    });
  };
  const requestPaint=()=>{if(!frame)frame=requestAnimationFrame(paintScroll);};
  const showcaseObserver=new IntersectionObserver(entries=>{
    entries.forEach(({target,isIntersecting})=>{
      const item=showcases.find(({card})=>card===target);
      if(!item)return;
      const visible=isIntersecting&&target.getBoundingClientRect().width>0;
      if(visible)visibleShowcases.add(item);
      else visibleShowcases.delete(item);
      // Promote only nearby motion layers; keep the rest of the project media lightweight.
      if(home){
        for(const layer of [item.foreground,...item.backgrounds])if(layer)layer.style.willChange=visible&&!mobile.matches&&!reduced.matches?'transform':'';
      }
    });
    requestPaint();
  },{rootMargin:home?'140px 0px':'0px'});
  showcases.forEach(({card})=>showcaseObserver.observe(card));
  const resetMotion=()=>{
    showcases.forEach(({foreground,backgrounds})=>{
      if(foreground)foreground.style.transform='none';
      backgrounds.forEach(media=>media.style.transform='scale(1.2)');
    });
    requestPaint();
  };
  addEventListener('scroll',()=>{if(!home||lastHomeY!==window.scrollY)requestPaint();},{passive:true});
  addEventListener('resize',()=>{sizeScroll();requestPaint();},{passive:true});
  reduced.addEventListener('change',()=>{sizeScroll();resetMotion();});
  mobile.addEventListener('change',resetMotion);
  sizeScroll();
  document.fonts.ready.then(()=>{sizeScroll();requestPaint();});
  requestPaint();
  // Shared smooth scrolling and restrained reveals on every page.
  import('/assets/smooth-scroll.js?v=home-easing-1').then(async ({initSmoothScroll})=>{
    await window.siteTransitionReady;
    initSmoothScroll(reduced,()=>{
      if(!home||mobile.matches||reduced.matches){requestPaint();return;}
      // Lenis has just updated the scroll position in this animation frame.
      // Paint dependent transforms now, not a frame later.
      if(frame)cancelAnimationFrame(frame);
      paintScroll();
    });
  }).catch(()=>{});
})();

