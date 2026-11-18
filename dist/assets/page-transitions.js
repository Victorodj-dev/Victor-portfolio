/* Shared navigation: upward cover, then masked lines and media, as in the film. */
(() => {
  const root=document.documentElement;
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const key='victor-page-transition';
  const coverTime=800;
  const entranceModules=[];
  // Fetch the small page-specific reveal module while the document is parsing.
  if(location.pathname.replace(/\/$/,'')==='/about')entranceModules.push(import('/assets/information-motion.js?v=b938e109ae18'));
  if(location.pathname.replace(/\/$/,'')==='/works')entranceModules.push(import('/assets/folio-hero.js?v=177635acf226'));
  let prepared=[];
  const preparedModules=Promise.allSettled(entranceModules).then(results=>{prepared=results;});
  const waitAtMost=(work,ms)=>{
    let timer;
    return Promise.race([work,new Promise(resolve=>{timer=setTimeout(resolve,ms);})])
      .finally(()=>clearTimeout(timer));
  };
  let busy=!reduced.matches,coming=false,release;
  const animations=new Set(),restorers=new Set();
  window.siteTransitionReady=new Promise(resolve=>{release=resolve;});
  try {
    const pending=JSON.parse(sessionStorage.getItem(key)||'null');
    sessionStorage.removeItem(key);
    if(pending?.top)root.style.setProperty('--page-transition-top',pending.top);
    coming=!!pending&&Date.now()-pending.time<15000&&pending.path===location.pathname.replace(/\/$/,'')+location.search;
  } catch {}
  if(!reduced.matches)root.classList.add('page-transition-preparing');
  if(coming&&!reduced.matches)root.classList.add('page-transition-arriving');

  const track=animation=>{
    animation.pause();animation.currentTime=0;
    const timing=animation.effect.getTiming();
    const text=animation.effect.target.matches('.page-reveal-content,.information-line-content,[data-masthead-line]');
    if(text) {
      // Balanced text timing; keep the curtain and media entrance at their existing pace.
      animation.effect.updateTiming({duration:Number(timing.duration)*.75,delay:Math.min(Number(timing.delay)*.75,400)});
    } else if(coming) {
      animation.effect.updateTiming({delay:Number(timing.delay)+450});
    }
    animations.add(animation);
    animation.finished.then(()=>{animations.delete(animation);animation.cancel();},()=>animations.delete(animation));
    return animation;
  };
  const visible=el=>{
    const r=el.getBoundingClientRect();
    return r.width>1&&r.height>1&&r.top<innerHeight&&r.bottom>0&&!el.closest('.sr-only,[aria-hidden=true]');
  };
  const revealLines=(el,startDelay)=>{
    if(!visible(el))return 0;
    const original=el.innerHTML,walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),lines=[];
    let node;
    while((node=walker.nextNode())) {
      if(node.parentElement.closest('svg,[aria-hidden=true]'))continue;
      for(const word of node.textContent.matchAll(/\S+/g)) {
        const range=document.createRange();
        range.setStart(node,word.index);range.setEnd(node,word.index+word[0].length);
        const box=range.getBoundingClientRect();
        if(!box.width)continue;
        if(!lines.length||Math.abs(lines.at(-1).top-box.top)>3)lines.push({top:box.top,words:[]});
        lines.at(-1).words.push({node,start:word.index,end:word.index+word[0].length});
      }
    }
    if(!lines.length)return 0;
    const fragment=document.createDocumentFragment(),contents=[];
    for(const line of lines) {
      const first=line.words[0],last=line.words.at(-1),range=document.createRange();
      range.setStart(first.node,first.start);range.setEnd(last.node,last.end);
      const mask=document.createElement('span'),content=document.createElement('span');
      mask.className='page-reveal-line';content.className='page-reveal-content';
      content.append(range.cloneContents());mask.append(content);fragment.append(mask);contents.push(content);
    }
    el.replaceChildren(fragment);el.dataset.pageEntry='';
    const active=contents.map((content,i)=>track(content.animate([
      {transform:'translate3d(0,112%,0)',opacity:0},
      {transform:'translate3d(0,0,0)',opacity:1}
    ],{duration:1800,delay:startDelay+i*120,easing:'cubic-bezier(.16,1,.3,1)',fill:'both'})));
    let restored=false;
    const restore=()=>{if(restored)return;restored=true;active.forEach(a=>a.cancel());el.innerHTML=original;restorers.delete(restore);};
    restorers.add(restore);
    // Release measured line widths after the entrance so later font/layout
    // changes can never leave text trapped in a clipped, non-wrapping line.
    Promise.allSettled(active.map(animation=>animation.finished)).then(restore);
    return lines.length;
  };
  const revealEntry=(layoutReady)=>{
    if(reduced.matches||!document.body.animate)return;
    let line=0;
    if(layoutReady)document.querySelectorAll('main h1:not(.sr-only):not(.information-masthead-name),#hero .framer-5v7mhw p').forEach(el=>{
      if(el.closest('#hero')&&matchMedia('(max-width:809.98px)').matches) {
        // Keep mobile paragraphs intact; Safari must own their line wrapping.
        track(el.animate([
          {transform:'translate3d(0,12px,0)',opacity:0},
          {transform:'translate3d(0,0,0)',opacity:1}
        ],{duration:900,delay:80+line*90,easing:'cubic-bezier(.22,1,.36,1)',fill:'both'}));
        line++;
        return;
      }
      line+=revealLines(el,80+line*120);
    });
    const mediaTargets=new Set();
    document.querySelectorAll('main img,main video').forEach(media=>{
      if(!visible(media)||media.closest('#hero,.fluid-fallback,.portrait-story,.work-cube'))return;
      const target=media.closest('.fluid-fallback')||media.parentElement;
      if(target&&visible(target))mediaTargets.add(target);
    });
    [...mediaTargets].slice(0,4).forEach((target,i)=>{
      target.dataset.pageEntryMedia='';
      track(target.animate([
        {clipPath:'inset(100% 0 0 0)',translate:'0 32px',opacity:.8},
        {clipPath:'inset(0% 0 0 0)',translate:'0 0px',opacity:1}
      ],{duration:1800,delay:250+i*140,easing:'cubic-bezier(.16,1,.3,1)',fill:'both'}));
    });
  };
  const setTop=()=>{
    const nav=document.querySelector('nav[aria-label="Main navigation"]');
    root.style.setProperty('--page-transition-top',`${Math.max(0,nav?.getBoundingClientRect().bottom||72)}px`);
  };
  const clean=(restoreLayout=true)=>{
    busy=false;root.classList.remove('page-transition-leaving','page-transition-arriving','page-transition-preparing','page-transition-uncovering');
    animations.forEach(a=>a.cancel());animations.clear();if(restoreLayout)restorers.forEach(restore=>restore());
    document.body?.removeAttribute('aria-busy');
  };
  const enter=async()=>{
    try {
      setTop();
      if(!reduced.matches) {
        const fonts=document.fonts.ready;
        if(coming) {
          // An arriving document is already covered. Don't hold the curtain
          // at the handoff while media decodes or an optional module downloads.
          await waitAtMost(Promise.all([fonts,preparedModules]),240);
        } else {
          const images=[...document.querySelectorAll('main img')].filter(visible);
          await Promise.all([
            preparedModules,
            waitAtMost(fonts,1200),
            waitAtMost(Promise.allSettled(images.map(img=>img.decode())),900)
          ]);
        }
        if (window.portfolioLoaderEntrance) await window.portfolioLoaderEntrance;
        const layoutReady=document.fonts.status==='loaded';
        revealEntry(layoutReady);
        if(layoutReady)prepared.forEach(result=>{
          if(result.status==='fulfilled')result.value.prepareEntry(track,restorers);
        });
      }
      // Start the prepared entrance and the curtain in the same paint.
      // The uncover keyframe starts fully opaque, so no extra frames are needed.
      root.classList.remove('page-transition-leaving','page-transition-preparing');
      if(coming&&!reduced.matches)root.classList.add('page-transition-uncovering');
      else root.classList.remove('page-transition-arriving');
      const start=document.timeline.currentTime;
      animations.forEach(animation=>{animation.play();animation.startTime=start;});
      // Keep the same opaque cover until the next page is painted, then move it
      // completely off screen. Removing it here used to expose a one-frame cut.
      const uncover=document.getAnimations().find(animation=>animation.animationName==='site-page-uncover');
      if(uncover)uncover.finished.then(()=>{
        busy=false;root.classList.remove('page-transition-arriving','page-transition-uncovering');
      },()=>{});
      else busy=false;
      if(coming) {
        const main=document.querySelector('main');
        if(main){main.setAttribute('tabindex','-1');main.focus({preventScroll:true});}
      }
    } catch {
      clean();
    } finally {
      root.classList.remove('page-transition-preparing');
      release();
    }
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',enter,{once:true});
  else enter();

  const warmed=new Set();
  const preload=(href,as)=>{
    const url=new URL(href,location.href);
    if(url.origin!==location.origin)return;
    const link=document.createElement('link');
    link.rel='preload';link.as=as;link.href=url.href;
    document.head.append(link);
  };
  const warmPage=url=>{
    if(warmed.has(url.href)||navigator.connection?.saveData)return;
    warmed.add(url.href);
    // Use the cover's travel time to cache the destination and its styles.
    fetch(url.href,{credentials:'same-origin',priority:'high'})
      .then(response=>response.ok?response.text():null)
      .then(html=>{
        if(!html)return;
        const page=new DOMParser().parseFromString(html,'text/html');
        page.querySelectorAll('link[rel=stylesheet][href]').forEach(link=>{
          if(![...document.styleSheets].some(sheet=>sheet.href===new URL(link.getAttribute('href'),url).href))
            preload(new URL(link.getAttribute('href'),url).href,'style');
        });
        page.querySelectorAll('img[fetchpriority="high"][src]').forEach(img=>{
          const link=document.createElement('link');
          link.rel='preload';link.as='image';
          if(img.srcset) {
            link.imageSrcset=img.srcset;
            link.imageSizes=img.sizes;
          } else link.href=new URL(img.getAttribute('src'),url).href;
          document.head.append(link);
        });
      }).catch(()=>{});
  };
  const internalUrl=link=>{
    if(!link||link.hasAttribute('download')||(link.target&&link.target!=='_self'))return null;
    const url=new URL(link.href,location.href);
    if(!/^https?:$/.test(url.protocol)||url.origin!==location.origin)return null;
    // Static routes are directories; avoid a redirect during the covered handoff.
    if(!url.pathname.endsWith('/')&&!url.pathname.split('/').at(-1).includes('.'))url.pathname+='/';
    return url;
  };
  const warmIntent=event=>{
    const url=internalUrl(event.target.closest?.('a[href]'));
    if(url&&url.pathname.replace(/\/$/,'')!==location.pathname.replace(/\/$/,''))warmPage(url);
  };
  document.addEventListener('pointerover',warmIntent,{passive:true});
  document.addEventListener('focusin',warmIntent);
  document.addEventListener('pointerdown',warmIntent,{passive:true});
  const routeLink=event=>{
    if(event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return null;
    const link=event.target.closest?.('a[href]');
    const url=internalUrl(link);
    if(!url)return null;
    if(url.pathname.replace(/\/$/,'')===location.pathname.replace(/\/$/,'')&&url.search===location.search){
      if(!url.hash)event.preventDefault();
      return null;
    }
    return url;
  };
  document.addEventListener('click',async event=>{
    const url=routeLink(event);
    if(!url||reduced.matches)return;
    event.preventDefault();if(busy)return;
    busy=true;warmPage(url);setTop();document.body.setAttribute('aria-busy','true');
    try {sessionStorage.setItem(key,JSON.stringify({path:url.pathname.replace(/\/$/,'')+url.search,time:Date.now(),top:root.style.getPropertyValue('--page-transition-top')}));}catch{}
    root.classList.add('page-transition-leaving');
    // Wait for the painted cover, rather than racing its first frame with a timer.
    await new Promise(resolve=>requestAnimationFrame(resolve));
    const cover=document.getAnimations().find(animation=>animation.animationName==='site-page-cover');
    if(cover)await cover.finished.catch(()=>{});
    else await new Promise(resolve=>setTimeout(resolve,coverTime));
    location.assign(url.href);
  });
  // Leave the covered document intact during navigation and BFCache capture.
  // pageshow cleans it when restoring a history entry.
  addEventListener('pageshow',event=>{if(event.persisted){clean(false);release();}});
  let layoutWidth=innerWidth;
  addEventListener('resize',()=>{
    setTop();
    if(innerWidth!==layoutWidth){layoutWidth=innerWidth;restorers.forEach(restore=>restore());}
  },{passive:true});
  reduced.addEventListener('change',()=>{if(reduced.matches){clean();release();}});
})();

