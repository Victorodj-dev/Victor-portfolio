/* One entrance, measured against real responsive text lines. No layout library. */
export function prepareEntry(track,restorers) {
  const main=document.querySelector('.information-content');
  if(!main||!main.animate)return;
  const paragraphs=[...main.querySelectorAll('.information-intro p')];
  const originals=paragraphs.map(p=>p.innerHTML);
  const animations=[];
  let finished=false;
  const restore=()=>{
    if(finished)return;
    finished=true;
    animations.forEach(a=>a.cancel());
    paragraphs.forEach((p,i)=>p.innerHTML=originals[i]);
    restorers.delete(restore);
  };
  restorers.add(restore);
  try {
    let lineIndex=0;
    for(const paragraph of paragraphs) {
      const walker=document.createTreeWalker(paragraph,NodeFilter.SHOW_TEXT);
      const words=[];
      let node;
      while((node=walker.nextNode())) {
        for(const match of node.textContent.matchAll(/\S+/g)) {
          const range=document.createRange();
          range.setStart(node,match.index);range.setEnd(node,match.index+match[0].length);
          words.push({text:match[0],top:range.getBoundingClientRect().top,
            muted:!!node.parentElement.closest('.information-muted')});
        }
      }
      const lines=[];
      for(const word of words) {
        if(!lines.length||Math.abs(lines.at(-1)[0].top-word.top)>2)lines.push([]);
        lines.at(-1).push(word);
      }
      const fragment=document.createDocumentFragment();
      for(const words of lines) {
        const mask=document.createElement('span');mask.className='information-reveal-line';
        const content=document.createElement('span');content.className='information-line-content';
        for(const word of words) {
          const span=document.createElement('span');
          if(word.muted)span.className='information-muted';
          span.textContent=word.text+' ';content.append(span);
        }
        mask.append(content);fragment.append(mask);
        animations.push(track(content.animate([
          {transform:'translate3d(0,110%,0)',opacity:0},
          {transform:'translate3d(0,0,0)',opacity:1}
        ],{duration:1800,delay:120*lineIndex++,easing:'cubic-bezier(.16,1,.3,1)',fill:'both'})));
      }
      paragraph.replaceChildren(fragment);
    }
    const detailDelay=Math.max(600,lineIndex*120+200);
    main.querySelectorAll('.portrait-story,.information-details section').forEach((column,i)=>{
      animations.push(track(column.animate([
        {opacity:0,transform:'translate3d(0,24px,0)',clipPath:'inset(0 0 100% 0)'},
        {opacity:1,transform:'translate3d(0,0,0)',clipPath:'inset(0 0 0% 0)'}
      ],{duration:1500,delay:detailDelay+i*150,easing:'cubic-bezier(.16,1,.3,1)',fill:'both'})));
    });
    // Keep the measured lines after completion; restoring them here reflows the page.
  } catch {restore();}
}
