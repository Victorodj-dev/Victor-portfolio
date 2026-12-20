/* Self-hosted Lenis 1.3.19 (MIT) + shared progressive scroll animation. */
import Lenis from './lenis.mjs';

export function initSmoothScroll(reducedMotion,onScroll=()=>{}) {
  let engine=null,observer=null;
  const home=document.body.dataset.page==='home';
  const nativeScroll=matchMedia('(max-width:809.98px), (hover:none) and (pointer:coarse)');
  const animations=new Set();
  const revealed=new WeakSet();
  const targets=[...document.querySelectorAll(
    'main h1:not(.information-masthead-name):not([data-page-entry]), main [data-framer-background-image-wrapper], footer [data-framer-name="Contact"]'
  )].filter(target=>!target.closest('#hero,[data-page-entry-media]')&&!target.querySelector('.fluid-fallback')&&!target.querySelector('[data-page-entry-media]')&&(!home||!target.closest('[data-project-card]')));
  const stop=()=>{
    observer?.disconnect();observer=null;
    animations.forEach(animation=>animation.cancel());animations.clear();
    engine?.destroy();engine=null;
  };
  const start=()=>{
    if(reducedMotion.matches||observer)return;
    // Touch momentum and sticky layout stay in the browser's own scroll pipeline.
    if(!nativeScroll.matches) {
      engine=new Lenis({
        autoRaf:true,autoResize:true,lerp:home?.075:.10,smoothWheel:true,syncTouch:false,
        wheelMultiplier:home?.94:1,
        allowNestedScroll:true,anchors:false,stopInertiaOnNavigate:true
      });
      engine.on('scroll',onScroll);
    }
    observer=new IntersectionObserver(entries=>{
      entries.forEach(({target,isIntersecting})=>{
        if(!isIntersecting||revealed.has(target))return;
        revealed.add(target);observer?.unobserve(target);
        if(reducedMotion.matches||!target.animate)return;
        const animation=target.animate([
          {opacity:home?.72:.25,transform:home?'translate3d(0,12px,0)':'translate3d(0,20px,0)'},
          {opacity:1,transform:'translate3d(0,0,0)'}
        ],{duration:home?760:650,easing:'cubic-bezier(.22,1,.36,1)'});
        animations.add(animation);
        animation.finished.then(()=>animations.delete(animation),()=>animations.delete(animation));
      });
    },{threshold:.12,rootMargin:'0px 0px -24px 0px'});
    targets.forEach(target=>{if(!revealed.has(target))observer.observe(target);});
  };
  const onAnchor=event=>{
    if(!engine||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey)return;
    const link=event.target?.closest?.('a[href]');
    if(!link||link.hasAttribute('download')||(link.target&&link.target!=='_self'))return;
    const url=new URL(link.href,location.href);
    if(url.origin!==location.origin||url.pathname!==location.pathname||url.search!==location.search||!url.hash)return;
    let id;
    try {id=decodeURIComponent(url.hash.slice(1));} catch {return;}
    const target=document.getElementById(id);
    if(!target)return;
    event.preventDefault();
    if(location.hash!==url.hash)history.pushState(null,'',url.hash);
    engine.scrollTo(target,{
      offset:-88,duration:1.05,
      onComplete:()=>{
        const temporary=!target.hasAttribute('tabindex');
        if(temporary)target.setAttribute('tabindex','-1');
        target.focus({preventScroll:true});
        if(temporary)target.addEventListener('blur',()=>target.removeAttribute('tabindex'),{once:true});
      }
    });
  };
  const onPreference=()=>{if(reducedMotion.matches)stop();else start();};
  const onInputChange=()=>{stop();start();};
  document.addEventListener('click',onAnchor);
  reducedMotion.addEventListener('change',onPreference);
  nativeScroll.addEventListener('change',onInputChange);
  window.addEventListener('pagehide',stop);
  window.addEventListener('pageshow',start);
  start();
  return ()=>{
    stop();document.removeEventListener('click',onAnchor);
    reducedMotion.removeEventListener('change',onPreference);
    nativeScroll.removeEventListener('change',onInputChange);
    window.removeEventListener('pagehide',stop);window.removeEventListener('pageshow',start);
  };
}

