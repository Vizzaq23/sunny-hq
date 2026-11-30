import {useEffect,useRef} from 'react';
import {createWaterMask} from '../waterMask';

const vertex=`attribute vec2 position;varying vec2 uv;void main(){uv=position*.5+.5;gl_Position=vec4(position,0.,1.);}`;
const fragment=`precision highp float;
varying vec2 uv;uniform float time;uniform float illustrated;uniform float reflectHull;uniform float aspect;uniform float imageRatio;uniform sampler2D art;uniform sampler2D mask;
float heightAt(vec2 p){
 return sin(dot(p,vec2(1.,.28))*24.+time*.72)*.48
 +sin(dot(p,vec2(-.55,1.))*39.-time*.91)*.24
 +sin(dot(p,vec2(.8,.6))*83.+time*1.15)*.13
 +sin(dot(p,vec2(-.3,1.))*159.-time*1.5)*.065;
}
void main(){
 vec2 p=vec2(uv.x*aspect,uv.y*2.4)*.49;
 p.x+=.045*sin(p.y*3.+time*.32);float h=heightAt(p);
 vec2 slope=vec2(heightAt(p+vec2(.003,0.))-h,heightAt(p+vec2(0.,.003))-h)/.003;
 vec3 normal=normalize(vec3(-slope.x*.034,1.,-slope.y*.034));
 vec3 view=normalize(vec3(0.,1.,1.4));vec3 light=normalize(vec3(-.45,.85,.5));
 float fresnel=.06+.94*pow(1.-max(dot(normal,view),0.),5.);
 float sun=pow(max(dot(normal,normalize(view+light)),0.),100.);
 float sky=pow(max(dot(normal,normalize(vec3(.3,1.,.2))),0.),3.);
 vec3 deep=vec3(.025,.28,.35),shallow=vec3(.07,.52,.56);
 vec3 color=mix(deep,shallow,.48+h*.33)+vec3(.22,.40,.42)*sky*.32;
 color=mix(color,vec3(.60,.82,.85),fresnel*.6);
 color+=vec3(1.,.88,.61)*sun*.64;
 vec2 tex=vec2(uv.x,1.-uv.y);
if(illustrated>.5){if(aspect>imageRatio)tex.x=(tex.x-.5)*aspect/imageRatio+.5;else tex.y=(tex.y-.5)*imageRatio/aspect+.5;if(tex.x<0.||tex.x>1.||tex.y<0.||tex.y>1.)discard;}
if(reflectHull>.5){
  // The red channel records the bottom of the opaque hull at each column.
  float contact=texture2D(mask,vec2(tex.x,.5)).r;
  float depth=tex.y-contact;
  if(contact<=0. || depth<=0. || depth>.19)discard;
  float ripple=sin(depth*145.+time*1.6+3.*h);
  vec2 mirror=vec2(tex.x+depth*(.07*ripple+.035*h),contact-depth*2.9+.006*ripple);
  vec4 hull=texture2D(art,mirror);
  float fade=1.-smoothstep(.012,.19,depth);
  float band=.83+.17*ripple;
  gl_FragColor=vec4(mix(hull.rgb,deep,.35),hull.a*fade*band*.64);
  return;
 }
 float coverage=texture2D(mask,tex).r;
 if(illustrated>.5){
  vec2 shift=vec2(slope.x,slope.y)*.000055;
  float safe=coverage*texture2D(mask,tex+shift).r;
  vec3 original=texture2D(art,tex+shift*safe).rgb;
  color=original*(.93+h*.095)+vec3(.30,.55,.58)*sky*.10+vec3(1.,.90,.70)*sun*.34;
  gl_FragColor=vec4(color,coverage*.88);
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
  const reflection=scene==='sunny-reflection';
  gl.uniform1f(gl.getUniformLocation(program,'reflectHull'),reflection?1:0);
  const time=gl.getUniformLocation(program,'time'),aspect=gl.getUniformLocation(program,'aspect');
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
  return()=>{wakeRef.current=()=>{};disposed=true;image.onload=null;cancelAnimationFrame(frame);observer.disconnect();intersection.disconnect();document.removeEventListener('visibilitychange',wake);media.removeEventListener('change',wake);canvas.removeEventListener('webglcontextlost',lost);textures.forEach(t=>gl.deleteTexture(t));shaders.forEach(s=>gl.deleteShader(s));gl.deleteBuffer(buffer);gl.deleteProgram(program);};
 },[source,scene]);
 return <canvas ref={ref} className={`water-surface ${className}`} aria-hidden="true" data-water-scene={scene||'open-sea'}/>;
}
