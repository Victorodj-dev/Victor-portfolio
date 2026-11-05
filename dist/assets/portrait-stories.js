/* Portraits share the work gallery's measured diagonal, zoom, tilt, and timing. */
import {diagonalReveal,holdDuration} from '/assets/diagonal-reveal.js?v=64ce8a4a6907';
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
for(const card of document.querySelectorAll('[data-portrait-story]')) {
  const photos=[...card.querySelectorAll('.portrait-story-image')];
  const faces=photos.map(photo=>{
    const face=document.createElement('div');face.className='portrait-story-slide';
    photo.before(face);face.append(photo);return face;
  });
  const bars=[...card.querySelectorAll('.portrait-story-progress i')];
  const pause=card.querySelector('.portrait-story-pause');
  let index=0,elapsed=0,last=0,frame=0,userPaused=false,inView=false,ready=false,motion=[],turn=null;
  const render=()=>{
    const count=card.querySelector('[data-portrait-count]');
    if(count)count.textContent=`${String(index+1).padStart(2,'0')} / ${String(photos.length).padStart(2,'0')}`;
    if(!turn)faces.forEach((face,i)=>{
      face.classList.toggle('is-current',i===index);face.classList.remove('is-entering');
      face.setAttribute('aria-hidden',String(i!==index));
    });
    bars.forEach((bar,i)=>bar.style.setProperty('--story-progress',i<index?'1':i===index?String(elapsed/holdDuration):'0'));
  };
  const settle=()=>{
    const active=motion;motion=[];turn=null;render();active.forEach(a=>a.cancel());
  };
  const advance=next=>{
    if(turn||next===index)return;
    elapsed=0;last=0;
    const previous=index;index=next;
    if(reduced.matches||!faces[0].animate){settle();return;}
    faces[next].classList.add('is-entering');faces[next].setAttribute('aria-hidden','false');
    motion=diagonalReveal(faces[previous],faces[next],photos[previous],photos[next]);
    turn=motion[0];render();
    turn.finished.then(()=>{settle();sync();}).catch(()=>{});
  };
  const running=()=>ready&&inView&&!userPaused&&!document.hidden&&!reduced.matches;
  const tick=now=>{
    frame=0;
    if(!running()){last=0;return;}
    if(!turn){
      if(last)elapsed+=Math.min(100,now-last);
      last=now;render();
      if(elapsed>=holdDuration)advance((index+1)%photos.length);
    }else last=0;
    frame=requestAnimationFrame(tick);
  };
  const sync=()=>{cancelAnimationFrame(frame);frame=0;last=0;if(running())frame=requestAnimationFrame(tick);};
  const select=step=>{advance((index+step+photos.length)%photos.length);sync();};
  card.querySelector('.portrait-story-previous').addEventListener('click',()=>select(-1));
  card.querySelector('.portrait-story-next').addEventListener('click',()=>select(1));
  pause.addEventListener('click',()=>{
    userPaused=!userPaused;pause.setAttribute('aria-pressed',String(userPaused));
    pause.setAttribute('aria-label',userPaused?'Play photo slideshow':'Pause photo slideshow');
    pause.firstElementChild.textContent=userPaused?'▶':'Ⅱ';sync();
  });
  document.addEventListener('visibilitychange',sync);
  reduced.addEventListener('change',()=>{settle();sync();});
  new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;sync();},{threshold:.25}).observe(card);
  addEventListener('pagehide',()=>{cancelAnimationFrame(frame);frame=0;last=0;settle();});
  addEventListener('pageshow',sync);
  card.querySelector('.portrait-story-controls').hidden=false;
  Promise.allSettled(photos.map(photo=>photo.decode())).then(()=>{ready=true;sync();});
  render();
}
