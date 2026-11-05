/* Prepared behind the shared cover; played with the other entrance elements. */
export function prepareEntry(track) {
  document.querySelectorAll('.information-masthead [data-masthead-line]').forEach((line,i)=>{
    track(line.animate([
      {transform:'translate3d(0,110%,0)',opacity:0},
      {transform:'translate3d(0,0,0)',opacity:1}
    ],{duration:1800,delay:i*120,easing:'cubic-bezier(.16,1,.3,1)',fill:'both'}));
  });
}
