import {useEffect,useRef} from 'react';
import {createWaterMask} from '../waterMask';

const vertex=`attribute vec2 position;varying vec2 uv;void main(){uv=position*.5+.5;gl_Position=vec4(position,0.,1.);}`;
const fragment=`precision highp float;
varying vec2 uv;uniform float time;uniform float illustrated;uniform float reflectHull;uniform float islandChart;uniform float aspect;uniform float imageRatio;uniform sampler2D art;uniform sampler2D mask;
uniform vec3 drops[4];
float heightAt(vec2 p){
 vec2 drift=vec2(sin(p.y*4.+time*.32),cos(p.x*3.-time*.27));
 vec2 q=p+.095*drift;
 float swell=.48*sin(dot(q,vec2(8.,5.))-time*.84)
            +.31*cos(dot(q,vec2(-5.,11.))+time*.72)
            +.12*sin(dot(q,vec2(18.,-9.))+time*1.25)
            +.075*cos(dot(q,vec2(-19.,36.))+1.7*sin(q.x*9.+time*.4)-time*1.1)
            +.035*sin(dot(q,vec2(31.,54.))+1.5*cos(q.y*11.-time*.3)+time*1.6);
 for(int i=0;i<4;i++){
  float age=time-drops[i].z;
  if(age>=0. && age<3.5){
   float d=length(p-drops[i].xy);
   float front=d-age*.32;
   swell+=.21*sin(front*78.)*exp(-front*front*65.-age*.85)*smoothstep(0.,.12,age);
  }
 }
 return swell;
}
// Deep Ocean, Yahyavision 09/20. Sample the printed quarter stops.
vec3 ocean(float depth){
 vec3 ice=vec3(224.,247.,255.)/255.,skyBlue=vec3(127.,212.,245.)/255.;
 vec3 blue=vec3(42.,143.,216.)/255.,cobalt=vec3(20.,70.,160.)/255.;
 vec3 abyss=vec3(10.,26.,74.)/255.;
 vec3 c=mix(ice,skyBlue,smoothstep(0.,.25,depth));
 c=mix(c,blue,smoothstep(.25,.5,depth));
 c=mix(c,cobalt,smoothstep(.5,.75,depth));
 return mix(c,abyss,smoothstep(.75,1.,depth));
}
void main(){
 vec2 p=vec2(uv.x*aspect,uv.y*1.48);
 float h=heightAt(p);
 vec2 slope=vec2(heightAt(p+vec2(.003,0.))-h,heightAt(p+vec2(0.,.003))-h)/.003;
 vec3 normal=normalize(vec3(-slope.x*.082,1.,-slope.y*.082));
 vec3 reflected=reflect(normalize(vec3(.06,-.75,-.66)),normal);
 float sky=smoothstep(-.2,.76,reflected.y);
 float sun=pow(max(dot(reflected,normalize(vec3(-.36,.68,-.64))),0.),30.);
 vec2 floorUV=p*11.+slope*.037+vec2(time*.085,-time*.05);
 // Two bent wave fronts focus refracted light into shifting arcs.
 float focus=sin(floorUV.x*2.8+1.7*sin(floorUV.y*2.1))
            +cos(floorUV.y*2.7+1.6*cos(floorUV.x*1.9));
 float caustic=exp(-abs(focus)*13.)*(.55+.45*cos(floorUV.y+floorUV.x));
 vec3 deep=ocean(.83);
 vec3 color=ocean(clamp(.69-.22*sky-.12*h+.055*sin(p.y*3.+p.x),0.,1.));
 float skyPatch=smoothstep(.15,.82,sin(reflected.x*6.+reflected.z*3.)*.52+cos(reflected.z*8.)*.48);
 color=mix(color,ocean(.19),.24*skyPatch*sky+.31*caustic);
 color=mix(color,ocean(.0),sun*.66);
 vec2 tex=vec2(uv.x,1.-uv.y);
if(illustrated>.5 && islandChart<.5){if(aspect>imageRatio)tex.x=(tex.x-.5)*aspect/imageRatio+.5;else tex.y=(tex.y-.5)*imageRatio/aspect+.5;if(tex.x<0.||tex.x>1.||tex.y<0.||tex.y>1.)discard;}
if(reflectHull>.5){
  // The red channel records the bottom of the opaque hull at each column.
  float contact=texture2D(mask,vec2(tex.x,.5)).r;
  float depth=tex.y-contact;
  if(contact<=0. || depth<=0. || depth>.19)discard;
  float ripple=sin(depth*105.+time*1.2+2.*h+slope.x*.18);
  vec2 mirror=vec2(tex.x+depth*(.07*ripple+.035*h),contact-depth*2.65+.012*ripple);
  vec4 hull=texture2D(art,mirror);
  float fade=1.-smoothstep(.012,.19,depth);
  float band=.72+.28*ripple;
  gl_FragColor=vec4(mix(hull.rgb,deep,.24),hull.a*fade*band*.64);
  return;
 }
 float coverage=texture2D(mask,tex).r;
 if(illustrated>.5){
  vec2 shift=slope*.00035;
  float safe=coverage*texture2D(mask,tex+shift).r;
  vec3 original=texture2D(art,tex+shift*safe).rgb;
  color=mix(original,color,.30)+ocean(.10)*(.075*caustic+.16*sun);
  if(islandChart>.5){
   // The chart artwork fills its bounds, including when its viewport stretches.
   // Sea carries the swell; retain the painting's shoreline and underwater detail.
   vec3 sea=ocean(clamp(.63-.24*sky-.10*h,0.,1.));
   sea=mix(sea,ocean(.08),clamp(.38*caustic+.65*sun,0.,1.));
   color=mix(original,sea,.77);
   // Lower hull contour measured on the original 1536 x 1024 voyage chart.
   float hullX=(tex.x-.481)/.057;
   float keel=.506-.043*hullX*hullX-.012*hullX;
   float below=tex.y-keel;
   if(abs(hullX)<1. && below>0. && below<.052){
    vec2 mirrored=vec2(tex.x+below*.12*sin(235.*below+time*1.7+slope.x),keel-2.4*below+.0015*slope.y);
    float fade=(1.-smoothstep(.0,.052,below))*(1.-smoothstep(.78,1.,abs(hullX)));
    float solid=1.-texture2D(mask,mirrored).r;
    color=mix(color,texture2D(art,mirrored).rgb,solid*fade*.53);
   }
  }
  gl_FragColor=vec4(color,coverage*(islandChart>.5?1.:.88));
 }else{gl_FragColor=vec4(color,1.);}
}`;

/** Decorative only: no input, network, task state or provider activity. */
export function WaterSurface({source,scene='',paused=false,className=''}:{source?:string;scene?:string;paused?:boolean;className?:string}){
 const ref=useRef<HTMLCanvasElement>(null),wakeRef=useRef<()=>void>(()=>{}),pausedRef=useRef(paused);pausedRef.current=paused;
 useEffect(()=>wakeRef.current(),[paused]);
 useEffect(()=>{
  const canvas=ref.current!;canvas.dataset.waterReady='false';const gl=canvas.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:false,powerPreference:'low-power'});
  if(!gl)return;
  let disposed=false,frame=0,visible=true,ready=!source,last=0,elapsed=0;
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  const shaders:WebGLShader[]=[];
  const compile=(type:number,code:string)=>{const shader=gl.createShader(type)!;shaders.push(shader);gl.shaderSource(shader,code);gl.compileShader(shader);if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error('Water shader compilation failed');return shader;};
  const program=gl.createProgram()!,buffer=gl.createBuffer()!,textures:WebGLTexture[]=[];
  try{gl.attachShader(program,compile(gl.VERTEX_SHADER,vertex));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Water shader link failed');}catch{shaders.forEach(s=>gl.deleteShader(s));gl.deleteProgram(program);gl.deleteBuffer(buffer);return;}
  gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);
  const position=gl.getAttribLocation(program,'position');gl.enableVertexAttribArray(position);gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);
  const upload=(unit:number,data:TexImageSource)=>{const texture=gl.createTexture()!;textures.push(texture);gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,texture);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,data);};
  const placeholder=document.createElement('canvas');placeholder.width=placeholder.height=1;upload(0,placeholder);upload(1,placeholder);
  gl.uniform1i(gl.getUniformLocation(program,'art'),0);gl.uniform1i(gl.getUniformLocation(program,'mask'),1);gl.uniform1f(gl.getUniformLocation(program,'illustrated'),source?1:0);
  gl.uniform1f(gl.getUniformLocation(program,'islandChart'),scene==='grand-line-voyage-map'?1:0);
  const reflection=scene==='sunny-reflection';
  gl.uniform1f(gl.getUniformLocation(program,'reflectHull'),reflection?1:0);
  const time=gl.getUniformLocation(program,'time'),aspect=gl.getUniformLocation(program,'aspect');
  const drops=new Float32Array(12);
  for(let i=2;i<drops.length;i+=3)drops[i]=-10;
  const disturbances=gl.getUniformLocation(program,'drops[0]');
  gl.uniform3fv(disturbances,drops);
  let nextDrop=0,lastDrop=-1;
  const disturb=(event:PointerEvent)=>{
    if(pausedRef.current||media.matches||!visible||!ready||elapsed-lastDrop<.14)return;
    if(event.target instanceof Element && event.target.closest('button,select,input,a'))return;
    if(event.type==='pointermove' && !event.buttons)return;
    const box=canvas.getBoundingClientRect();
    const x=(event.clientX-box.left)/box.width,y=(event.clientY-box.top)/box.height;
    if(x<0||x>1||y<0||y>1)return;
    drops.set([x*canvas.width/canvas.height,(1-y)*1.48,elapsed],nextDrop*3);
    nextDrop=(nextDrop+1)%4;lastDrop=elapsed;
    gl.uniform3fv(disturbances,drops);
  };
  const sceneRoot=canvas.closest('.island-viewport,.harbor-scene,.helm-scene')??canvas.parentElement;
  sceneRoot?.addEventListener('pointerdown',disturb as EventListener,{passive:true});
  sceneRoot?.addEventListener('pointermove',disturb as EventListener,{passive:true});
  const draw=()=>{if(disposed||!ready||gl.isContextLost())return;gl.uniform1f(time,elapsed);gl.drawArrays(gl.TRIANGLES,0,6);canvas.dataset.waterReady='true';};
  const target=source?canvas.parentElement?.querySelector<HTMLImageElement>(':scope > img'):null;
  const resize=()=>{if(target){canvas.style.left=target.offsetLeft+'px';canvas.style.top=target.offsetTop+'px';canvas.style.width=target.clientWidth+'px';canvas.style.height=target.clientHeight+'px';}const box=canvas.getBoundingClientRect();const scale=Math.min(devicePixelRatio,1.25,1200/Math.max(box.width,1));canvas.width=Math.max(1,Math.round(box.width*scale));canvas.height=Math.max(1,Math.round(box.height*scale));gl.viewport(0,0,canvas.width,canvas.height);gl.uniform1f(aspect,canvas.width/canvas.height);draw();};
  const tick=(now:number)=>{frame=0;if(disposed||!ready||gl.isContextLost()||document.hidden||!visible)return;if(now-last>=33){if(!pausedRef.current&&!media.matches)elapsed+=Math.min((now-last)/1000,.05);last=now;draw();}if(!pausedRef.current&&!media.matches)frame=requestAnimationFrame(tick);};
  const wake=()=>{cancelAnimationFrame(frame);frame=0;last=performance.now();draw();if(ready&&!gl.isContextLost()&&!document.hidden&&visible&&!pausedRef.current&&!media.matches)frame=requestAnimationFrame(tick);};
  wakeRef.current=wake;
  const observer=new ResizeObserver(resize);observer.observe(canvas);if(target){observer.observe(target);observer.observe(canvas.parentElement!);}
  const intersection=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;wake();});intersection.observe(canvas);
  document.addEventListener('visibilitychange',wake);media.addEventListener('change',wake);
  const lost=(event:Event)=>{event.preventDefault();cancelAnimationFrame(frame);canvas.dataset.waterReady='false';};canvas.addEventListener('webglcontextlost',lost);
  const image=new Image();
  image.onload=()=>{if(disposed)return;try{const scratch=document.createElement('canvas');scratch.width=image.naturalWidth;scratch.height=image.naturalHeight;const ctx=scratch.getContext('2d',{willReadFrequently:true})!;ctx.drawImage(image,0,0);const pixels=ctx.getImageData(0,0,scratch.width,scratch.height);if(reflection){
    // Store one waterline sample per column of the actual keyed ship art.
    const line=ctx.createImageData(scratch.width,1);
    for(let x=0;x<scratch.width;x++){
      for(let y=scratch.height-1;y>=0;y--){
        if(pixels.data[(y*scratch.width+x)*4+3]<160)continue;
        line.data[x*4]=Math.ceil(255*(y+1)/scratch.height);
        line.data[x*4+3]=255;
        break;
      }
    }
    scratch.height=1;
    ctx.putImageData(line,0,0);
  }else{
    const mask=createWaterMask(pixels.data,scratch.width,scratch.height,scene);
    for(let i=0;i<mask.length;i++){pixels.data[i*4]=pixels.data[i*4+1]=pixels.data[i*4+2]=mask[i];pixels.data[i*4+3]=255;}
    ctx.putImageData(pixels,0,0);
  }
  textures.forEach(t=>gl.deleteTexture(t));textures.length=0;upload(0,image);upload(1,scratch);gl.uniform1f(gl.getUniformLocation(program,'imageRatio'),image.naturalWidth/image.naturalHeight);ready=true;resize();wake();}catch{/* Original illustration remains visible if decoding fails. */}};
  if(source)image.src=source;
  resize();wake();
  return()=>{wakeRef.current=()=>{};disposed=true;
    sceneRoot?.removeEventListener('pointerdown',disturb as EventListener);
    sceneRoot?.removeEventListener('pointermove',disturb as EventListener);
    image.onload=null;cancelAnimationFrame(frame);observer.disconnect();intersection.disconnect();document.removeEventListener('visibilitychange',wake);media.removeEventListener('change',wake);canvas.removeEventListener('webglcontextlost',lost);textures.forEach(t=>gl.deleteTexture(t));shaders.forEach(s=>gl.deleteShader(s));gl.deleteBuffer(buffer);gl.deleteProgram(program);};
 },[source,scene]);
 return <canvas ref={ref} className={`water-surface ${className}`} aria-hidden="true" data-water-scene={scene||'open-sea'}/>;
}
