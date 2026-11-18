(() => {
  const menu=document.querySelector('.mobile-menu');
  const toggle=document.querySelector('.mobile-menu-toggle');
  if(!menu?.showModal||!toggle)return;
  const root=document.documentElement;
  const mobile=matchMedia('(max-width:809px)');
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const header=menu.querySelector('.mobile-menu-header');
  const closeButton=menu.querySelector('.mobile-menu-close');
  const expandedClip='inset(0px 0px 0px 0px)';
  const collapsedClip=()=>`inset(0px 0px ${Math.max(0,menu.getBoundingClientRect().height-header.getBoundingClientRect().height)}px 0px)`;
  const easing='cubic-bezier(.65,0,.35,1)';
  let motion,iconMotion,closing=false;
  const cancelMotion=()=>{motion?.cancel();iconMotion?.cancel();motion=iconMotion=null;};
  const reset=()=>{
    cancelMotion();closing=false;
    if(menu.open)menu.close();
    toggle.setAttribute('aria-expanded','false');
  };
  const open=event=>{
    if(!mobile.matches||menu.open||root.classList.contains('page-transition-leaving'))return;
    root.dataset.menuInput=event?.detail===0?'keyboard':'pointer';
    menu.showModal();
    menu.scrollTop=0;
    toggle.setAttribute('aria-expanded','true');
    if(!reduced.matches&&menu.animate) {
      motion=menu.animate([{clipPath:collapsedClip()},{clipPath:expandedClip}],{duration:360,easing});
      iconMotion=closeButton.animate([{transform:'rotate(-45deg)'},{transform:'none'}],{duration:360,easing});
    }
  };
  const close=async()=>{
    if(!menu.open||closing||root.classList.contains('page-transition-leaving'))return;
    closing=true;
    if(!reduced.matches&&menu.animate) {
      const from=getComputedStyle(menu).clipPath;
      const iconFrom=getComputedStyle(closeButton).transform;
      cancelMotion();
      motion=menu.animate([{clipPath:from==='none'?expandedClip:from},{clipPath:collapsedClip()}],
        {duration:300,easing,fill:'forwards'});
      iconMotion=closeButton.animate([{transform:iconFrom},{transform:'rotate(-45deg)'}],{duration:300,easing,fill:'forwards'});
      await motion.finished.catch(()=>{});
      if(!closing)return;
    }
    reset();
    if(mobile.matches)toggle.focus({preventScroll:true});
  };
  toggle.addEventListener('click',open);
  // Dialog autofocus can look keyboard-triggered on Safari even after a tap.
  document.addEventListener('pointerdown',event=>{
    if(event.target.closest?.('.mobile-menu,.mobile-menu-toggle'))root.dataset.menuInput='pointer';
  },{passive:true});
  document.addEventListener('keydown',event=>{
    if(event.key==='Tab')root.dataset.menuInput='keyboard';
  });
  closeButton.addEventListener('click',close);
  menu.querySelector('.mobile-menu-blogs').addEventListener('click',event=>event.currentTarget.focus());
  menu.addEventListener('cancel',event=>{event.preventDefault();close();});
  menu.addEventListener('click',event=>{
    if(closing){event.preventDefault();return;}
    if(event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    if(event.target===menu&&event.clientY>=menu.getBoundingClientRect().bottom){close();return;}
    const link=event.target.closest('a[href]');
    if(!link)return;
    if(link.protocol==='mailto:')close();
    else if(link.pathname.replace(/\/$/,'')===location.pathname.replace(/\/$/,'')&&link.search===location.search){
      event.preventDefault();close();
    }
  });
  mobile.addEventListener('change',()=>{if(!mobile.matches)reset();});
  reduced.addEventListener('change',()=>{if(reduced.matches){if(closing)reset();else cancelMotion();}});
  addEventListener('pageshow',event=>{if(event.persisted)reset();});
  toggle.hidden=false;
  root.classList.add('has-mobile-menu');
})();

