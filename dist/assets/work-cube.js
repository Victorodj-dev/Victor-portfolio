import {diagonalReveal,holdDuration} from '/assets/diagonal-reveal.js?v=64ce8a4a6907';
const gallery=document.querySelector('[data-work-cube]');
if(gallery) {
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const stage=gallery.querySelector('.work-cube-stage');
  const faces=[...stage.children];
  const images=faces.map(face=>face.querySelector('img'));
  const buttons=[...gallery.querySelectorAll('[data-work-slide]')];
  const pause=gallery.querySelector('.work-cube-pause');
  const slides=JSON.parse(gallery.querySelector('[data-work-slides]').textContent);
  let index=0,elapsed=0,last=0,frame=0,inView=false,userPaused=false,turn=null,motion=[],ready=false;
  const duration=holdDuration;
  const paintProgress=()=>buttons.forEach((button,i)=>{
    button.style.setProperty('--work-progress',i<index?'1':i===index?String(elapsed/duration):'0');
    button.setAttribute('aria-current',String(i===index));
  });
  const showImage=(image,i)=>{image.src=slides[i].src;image.alt=slides[i].alt;};
  const settle=()=>{
    showImage(images[0],index);
    showImage(images[1],(index+1)%slides.length);
    motion.forEach(animation=>animation.cancel());motion=[];turn=null;
  };
  const advance=(next,animate=true)=>{
    if(turn||next===index)return;
    elapsed=0;last=0;
    showImage(images[1],next);
    if(!animate||reduced.matches||!faces[0].animate){index=next;settle();paintProgress();return;}
    index=next;paintProgress();
    motion=diagonalReveal(faces[0],faces[1],images[0],images[1]);
    turn=motion[0];
    turn.finished.then(()=>{settle();sync();}).catch(()=>{});
  };
  const running=()=>ready&&inView&&!userPaused&&!document.hidden&&!reduced.matches;
  const tick=now=>{
    frame=0;
    if(!running()){last=0;return;}
    if(!turn){
      if(last)elapsed+=Math.min(100,now-last);
      last=now;paintProgress();
      if(elapsed>=duration)advance((index+1)%slides.length);
    }else last=0;
    frame=requestAnimationFrame(tick);
  };
  const sync=()=>{cancelAnimationFrame(frame);frame=0;last=0;if(running())frame=requestAnimationFrame(tick);};
  buttons.forEach((button,i)=>button.addEventListener('click',()=>{advance(i,!reduced.matches);sync();}));
  pause.addEventListener('click',()=>{
    userPaused=!userPaused;
    pause.textContent=userPaused?'Play slideshow':'Pause slideshow';
    pause.setAttribute('aria-pressed',String(userPaused));sync();
  });
  new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;sync();},{threshold:.25}).observe(gallery);
  document.addEventListener('visibilitychange',sync);
  reduced.addEventListener('change',()=>{settle();sync();});
  addEventListener('pagehide',()=>{cancelAnimationFrame(frame);frame=0;motion.forEach(animation=>animation.cancel());motion=[];turn=null;});
  addEventListener('pageshow',sync);
  Promise.allSettled(slides.map(slide=>{const image=new Image();image.src=slide.src;return image.decode();})).then(()=>{ready=true;sync();});
  settle();paintProgress();
}
