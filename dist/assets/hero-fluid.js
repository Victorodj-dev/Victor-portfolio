/* Pointer-driven portrait distortion. Local, dependency-free WebGL + 2D fallback. */
const TRAIL_SIZE=12;
const RADIUS=.36;
const STRENGTH=1.15;
const DISTORTION=.40;
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const smooth=(lo,hi,v)=>{const t=clamp((v-lo)/(hi-lo),0,1);return t*t*(3-2*t);};

// Same travelling ripple and pointer-drag model used by both renderers. Coordinates start
// at the top-left; aspect correction makes the influence circular on screen.
export function displacement(u,v,aspect,pointer,active,trails,time) {
  const radius=RADIUS*Math.max(aspect,1);
  let dx=0,dy=0;
  for(const trail of trails) {
    if(trail.life<.001)continue;
    const x=(u-trail.x)*aspect,y=v-trail.y;
    const distance=Math.hypot(x,y);
    const weight=Math.pow(1-smooth(0,radius,distance),2)*trail.life;
    const speed=Math.hypot(trail.vx*aspect,trail.vy);
    const momentum=clamp(speed*22,0,1);
    const ripple=Math.sin(distance*38-(1-trail.life)*9)*weight*momentum*.014;
    const swirl=weight*speed*.35;
    dx+=x/Math.max(distance,.025)*ripple-y/Math.max(distance,.025)*swirl+trail.vx*aspect*weight*1.3;
    dy+=y/Math.max(distance,.025)*ripple+x/Math.max(distance,.025)*swirl+trail.vy*weight*1.3;
  }
  const distance=Math.hypot((u-pointer.x)*aspect,v-pointer.y);
  const hover=Math.pow(1-smooth(0,radius,distance),3)*active;
  const flowX=Math.sin(v*10+time*.3)*Math.cos(u*aspect*8-time*.21);
  const flowY=-Math.cos(v*7-time*.24)*Math.sin(u*aspect*9+time*.18);
  dx=(dx*STRENGTH*DISTORTION+flowX*hover*.003)/aspect;
  dy=dy*STRENGTH*DISTORTION+flowY*hover*.003;
  const edge=smooth(0,.045,Math.min(u,v,1-u,1-v));
  return [clamp(dx*edge,-.14,.14),clamp(dy*edge,-.14,.14)];
}

export function triangleTransform(source,destination) {
  const [s0,s1,s2]=source,[d0,d1,d2]=destination;
  const x1=s1[0]-s0[0],y1=s1[1]-s0[1],x2=s2[0]-s0[0],y2=s2[1]-s0[1];
  const determinant=x1*y2-x2*y1;
  if(Math.abs(determinant)<1e-8)return null;
  const a=((d1[0]-d0[0])*y2-(d2[0]-d0[0])*y1)/determinant;
  const c=(x1*(d2[0]-d0[0])-x2*(d1[0]-d0[0]))/determinant;
  const b=((d1[1]-d0[1])*y2-(d2[1]-d0[1])*y1)/determinant;
  const d=(x1*(d2[1]-d0[1])-x2*(d1[1]-d0[1]))/determinant;
  return [a,b,c,d,d0[0]-a*s0[0]-c*s0[1],d0[1]-b*s0[0]-d*s0[1]];
}

export const vertexShader=`
attribute vec2 aPosition;
varying vec2 vUv;
void main(){
  vUv=vec2(aPosition.x*.5+.5,.5-aPosition.y*.5);
  gl_Position=vec4(aPosition,0.,1.);
}`;
export const fragmentShader=`
precision mediump float;
varying vec2 vUv;
uniform sampler2D uImage;
uniform vec2 uCover;
uniform float uAspect;
uniform vec2 uPointer;
uniform float uActive;
uniform float uTime;
uniform vec4 uTrail[12];
uniform float uLife[12];
void main(){
  vec2 uv=vUv;
  float radius=.36*max(uAspect,1.);
  vec2 warp=vec2(0.);
  for(int i=0;i<12;i++){
    vec2 delta=(uv-uTrail[i].xy)*vec2(uAspect,1.);
    float dist=length(delta);
    float weight=pow(1.-smoothstep(0.,radius,dist),2.)*uLife[i];
    vec2 velocity=uTrail[i].zw*vec2(uAspect,1.);
    float momentum=clamp(length(velocity)*22.,0.,1.);
    float ripple=sin(dist*38.-(1.-uLife[i])*9.)*weight*momentum*.014;
    float swirl=weight*length(velocity)*.35;
    warp+=delta/max(dist,.025)*ripple+vec2(-delta.y,delta.x)/max(dist,.025)*swirl+velocity*weight*1.3;
  }
  float dist=length((uv-uPointer)*vec2(uAspect,1.));
  float hover=pow(1.-smoothstep(0.,radius,dist),3.)*uActive;
  vec2 flow=vec2(sin(uv.y*10.+uTime*.3)*cos(uv.x*uAspect*8.-uTime*.21),
    -cos(uv.y*7.-uTime*.24)*sin(uv.x*uAspect*9.+uTime*.18));
  warp=warp*1.15*.40+flow*hover*.003;
  warp.x/=uAspect;
  float edge=smoothstep(0.,.045,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
  warp=clamp(warp*edge,vec2(-.14),vec2(.14));
  vec2 texUv=clamp((uv+warp-.5)*uCover+.5,0.,1.);
  vec4 color=texture2D(uImage,texUv);
  // Fine refracted edges follow the moving wake, disappearing as it settles.
  vec2 fringe=clamp(warp*.055,vec2(-.0035),vec2(.0035))*uCover;
  color.r=texture2D(uImage,clamp(texUv+fringe,0.,1.)).r;
  color.b=texture2D(uImage,clamp(texUv-fringe,0.,1.)).b;
  gl_FragColor=color;
}`;

function cover(image,width,height) {
  const scale=Math.max(width/image.naturalWidth,height/image.naturalHeight);
  return [width/(image.naturalWidth*scale),height/(image.naturalHeight*scale)];
}

function webglRenderer(canvas,image) {
  const gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});
  if(!gl)return null;
  const shaders=[];
  const compile=(type,source)=>{
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);gl.compileShader(shader);shaders.push(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error('Shader unavailable');
    return shader;
  };
  const program=gl.createProgram();
  let texture,buffer;
  try {
    gl.attachShader(program,compile(gl.VERTEX_SHADER,vertexShader));
    gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragmentShader));
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error('Program unavailable');
    gl.useProgram(program);
    buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const position=gl.getAttribLocation(program,'aPosition');
    gl.enableVertexAttribArray(position);gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);
    texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
    const uniform={};
    for(const name of ['uImage','uCover','uAspect','uPointer','uActive','uTime','uTrail[0]','uLife[0]'])uniform[name]=gl.getUniformLocation(program,name);
    gl.uniform1i(uniform.uImage,0);
    const trailData=new Float32Array(TRAIL_SIZE*4),lifeData=new Float32Array(TRAIL_SIZE);
    return {
      kind:'webgl',
      resize(width,height){
        const dpr=Math.min(devicePixelRatio||1,1.75);
        canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
        gl.viewport(0,0,canvas.width,canvas.height);
        gl.uniform1f(uniform.uAspect,width/height);
        gl.uniform2fv(uniform.uCover,cover(image,width,height));
        gl.bindTexture(gl.TEXTURE_2D,texture);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
      },
      draw(pointer,active,trails,time){
        for(let i=0;i<TRAIL_SIZE;i++){
          const t=trails[i];trailData.set([t.x,t.y,t.vx,t.vy],i*4);lifeData[i]=t.life;
        }
        gl.uniform2f(uniform.uPointer,pointer.x,pointer.y);
        gl.uniform1f(uniform.uActive,active);gl.uniform1f(uniform.uTime,time);
        gl.uniform4fv(uniform['uTrail[0]'],trailData);gl.uniform1fv(uniform['uLife[0]'],lifeData);
        gl.drawArrays(gl.TRIANGLES,0,3);
      },
      destroy(){gl.deleteTexture(texture);gl.deleteBuffer(buffer);gl.deleteProgram(program);shaders.forEach(s=>gl.deleteShader(s));}
    };
  } catch {
    if(texture)gl.deleteTexture(texture);if(buffer)gl.deleteBuffer(buffer);
    gl.deleteProgram(program);shaders.forEach(s=>gl.deleteShader(s));
    return null;
  }
}

function meshRenderer(canvas,image) {
  const context=canvas.getContext('2d',{alpha:true});
  if(!context)return null;
  const source=document.createElement('canvas');
  const sourceContext=source.getContext('2d');
  if(!sourceContext)return null;
  let width=0,height=0,dpr=1,columns=0,rows=0;
  return {
    kind:'mesh',
    resize(w,h){
      width=w;height=h;dpr=Math.min(devicePixelRatio||1,1.5);
      canvas.width=source.width=Math.round(w*dpr);canvas.height=source.height=Math.round(h*dpr);
      const fit=cover(image,w,h),sw=image.naturalWidth*fit[0],sh=image.naturalHeight*fit[1];
      sourceContext.drawImage(image,(image.naturalWidth-sw)/2,(image.naturalHeight-sh)/2,sw,sh,0,0,source.width,source.height);
      columns=24;rows=Math.max(8,Math.round(columns*h/w));
    },
    draw(pointer,active,trails,time){
      context.setTransform(1,0,0,1,0,0);context.clearRect(0,0,canvas.width,canvas.height);
      const vertices=[];
      for(let y=0;y<=rows;y++)for(let x=0;x<=columns;x++){
        const u=x/columns,v=y/rows;
        const warp=displacement(u,v,width/height,pointer,active,trails,time);
        vertices.push([u*width-warp[0]*width,v*height-warp[1]*height]);
      }
      const drawTriangle=(from,to,x,y,cw,ch)=>{
        const transform=triangleTransform(from,to);
        if(!transform)return;
        context.save();context.setTransform(dpr,0,0,dpr,0,0);
        const cx=(to[0][0]+to[1][0]+to[2][0])/3,cy=(to[0][1]+to[1][1]+to[2][1])/3;
        context.beginPath();
        to.forEach((p,i)=>{
          const length=Math.hypot(p[0]-cx,p[1]-cy)||1;
          const px=p[0]+(p[0]-cx)/length*.45,py=p[1]+(p[1]-cy)/length*.45;
          if(i===0)context.moveTo(px,py);else context.lineTo(px,py);
        });
        context.closePath();context.clip();
        context.setTransform(...transform.map(v=>v*dpr));
        // Crop each tile before drawing, rather than re-rasterizing the full photo.
        const left=Math.max(0,x-.7),top=Math.max(0,y-.7);
        const right=Math.min(width,x+cw+.7),bottom=Math.min(height,y+ch+.7);
        context.drawImage(source,left*dpr,top*dpr,(right-left)*dpr,(bottom-top)*dpr,left,top,right-left,bottom-top);
        context.restore();
      };
      const cw=width/columns,ch=height/rows;
      for(let y=0;y<rows;y++)for(let x=0;x<columns;x++){
        const x0=x*cw,y0=y*ch,i=y*(columns+1)+x;
        const tl=vertices[i],tr=vertices[i+1],bl=vertices[i+columns+1],br=vertices[i+columns+2];
        drawTriangle([[x0,y0],[x0+cw,y0],[x0+cw,y0+ch]],[tl,tr,br],x0,y0,cw,ch);
        drawTriangle([[x0,y0],[x0+cw,y0+ch],[x0,y0+ch]],[tl,br,bl],x0,y0,cw,ch);
      }
    },
    destroy(){}
  };
}

export async function initHeroFluid(element,reducedMotion) {
  const image=element.querySelector('img');
  const finePointer=window.matchMedia('(hover:hover) and (pointer:fine)');
  if(!image||!finePointer.matches||reducedMotion.matches)return;
  try {await image.decode();} catch {if(!image.naturalWidth)return;}
  let canvas=document.createElement('canvas'),renderer;
  try {renderer=webglRenderer(canvas,image);} catch {renderer=null;}
  if(!renderer){canvas=document.createElement('canvas');renderer=meshRenderer(canvas,image);}
  if(!renderer)return;
  canvas.className='hero-fluid-canvas';canvas.setAttribute('aria-hidden','true');
  element.appendChild(canvas);element.dataset.fluidRenderer=renderer.kind;
  let width=0,height=0,frame=0,previousTime=0,active=0,hovered=false,visible=true,lastMeshTime=0,available=true;
  const pointer={x:.5,y:.5},target={x:.5,y:.5};
  const trails=Array.from({length:TRAIL_SIZE},()=>({x:.5,y:.5,vx:0,vy:0,life:0}));
  const clear=()=>{
    hovered=false;active=0;trails.forEach(t=>t.life=0);
    cancelAnimationFrame(frame);frame=0;previousTime=0;element.removeAttribute('data-fluid-active');
  };
  const allowed=()=>available&&visible&&!document.hidden&&!reducedMotion.matches&&finePointer.matches&&width>0&&height>0;
  const tick=now=>{
    frame=0;
    if(!allowed()){clear();return;}
    const dt=previousTime?clamp((now-previousTime)/16.667,.25,3):1;previousTime=now;
    const oldX=pointer.x,oldY=pointer.y;
    const follow=1-Math.pow(.8,dt);
    pointer.x+=(target.x-pointer.x)*follow;pointer.y+=(target.y-pointer.y)*follow;
    active+=((hovered?1:0)-active)*(1-Math.pow(.83,dt));
    trails.forEach(t=>t.life*=Math.pow(.92,dt));
    const vx=clamp((pointer.x-oldX)/dt,-.065,.065),vy=clamp((pointer.y-oldY)/dt,-.065,.065);
    if(hovered&&Math.hypot(vx,vy)>.00006){
      trails.pop();trails.unshift({x:pointer.x,y:pointer.y,vx,vy,life:1});
    }
    if(renderer.kind!=='mesh'||now-lastMeshTime>30){
      renderer.draw(pointer,active,trails,now/1000);lastMeshTime=now;
      element.setAttribute('data-fluid-active','');
    }
    if(hovered||active>.001||trails.some(t=>t.life>.001))frame=requestAnimationFrame(tick);
    else {element.removeAttribute('data-fluid-active');previousTime=0;}
  };
  const wake=()=>{if(!frame&&allowed())frame=requestAnimationFrame(tick);};
  const resize=()=>{
    const rect=element.getBoundingClientRect();width=rect.width;height=rect.height;
    if(available&&width>0&&height>0){
      try {renderer.resize(width,height);renderer.draw(pointer,active,trails,performance.now()/1000);} catch {clear();}
    }
  };
  const move=event=>{
    if(event.pointerType==='touch'||!allowed())return;
    const rect=element.getBoundingClientRect();
    target.x=clamp((event.clientX-rect.left)/rect.width,0,1);
    target.y=clamp((event.clientY-rect.top)/rect.height,0,1);
    if(!hovered){pointer.x=target.x;pointer.y=target.y;}
    hovered=true;wake();
  };
  element.addEventListener('pointerenter',move);
  element.addEventListener('pointermove',move,{passive:true});
  element.addEventListener('pointerleave',()=>{hovered=false;wake();});
  element.addEventListener('pointercancel',clear);
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();available=false;clear();});
  canvas.addEventListener('webglcontextrestored',()=>{
    renderer?.destroy();
    try {renderer=webglRenderer(canvas,image);available=!!renderer;if(available)resize();} catch {available=false;}
  });
  const sizeObserver=new ResizeObserver(resize);sizeObserver.observe(element);
  const visibilityObserver=new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;if(!visible)clear();
  });visibilityObserver.observe(element);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
  reducedMotion.addEventListener('change',()=>{if(reducedMotion.matches)clear();});
  finePointer.addEventListener('change',()=>{if(!finePointer.matches)clear();});
  image.addEventListener('load',resize);
  window.addEventListener('pagehide',event=>{
    clear();
    if(!event.persisted){sizeObserver.disconnect();visibilityObserver.disconnect();renderer?.destroy();}
  });
  resize();
}
