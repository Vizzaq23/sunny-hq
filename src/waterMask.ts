// Normalized water apertures, measured against the original 3:2 room illustrations.
const apertures:Record<string,number[][]>={
 'jinbe-helm-room':[[0,.14,.08,.26],[.40,.09,.55,.17],[.89,.19,1,.29]],
 'nami-chart-room':[[.57,.10,.63,.16],[.79,.15,.91,.25],[.96,.15,1,.25]],
 'luffy-captains-den':[[0,.13,.06,.28],[.21,.17,.26,.23],[.77,.19,.88,.27],[.96,.17,1,.28]],
 'zoro-dojo-room':[[0,.17,.08,.31],[.69,.17,.79,.25],[.96,.16,1,.29]],
 'sanji-galley-room':[[0,.16,.06,.29],[.67,.16,.77,.24],[.97,.23,1,.29]],
 'chopper-infirmary-room':[[0,.14,.06,.27],[.07,.25,.11,.30],[.71,.20,.79,.28],[.96,.16,1,.29]],
 'robin-ship-library':[[0,.15,.07,.29],[.70,.19,.80,.28],[.96,.16,1,.30]],
 'franky-shipwright-room':[[0,.16,.08,.28],[.18,.18,.23,.23],[.69,.19,.79,.27]],
 'brook-music-room':[[0,.15,.05,.28],[.38,.13,.42,.18],[.68,.16,.79,.24],[.96,.23,1,.31]],
 'usopp-inventors-workshop':[[0,.15,.08,.29],[.69,.16,.80,.24],[.96,.19,1,.29]],
 'project-quarters':[[.04,.24,.12,.34],[.83,.27,.89,.32],[.97,.43,1,.47]],
};

export function createWaterMask(pixels:Uint8ClampedArray,width:number,height:number,scene:string){
 const mask=new Uint8Array(width*height),bounds=apertures[scene];
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const p=y*width+x,i=p*4,r=pixels[i],g=pixels[i+1],b=pixels[i+2];
  // Saturated cyan sea, never white foam, clouds, timber or green foliage.
  const water=b>85&&g>65&&b>r*1.35&&g>r*1.28&&b>g*.91&&b<g*1.8;
  if(water&&(!bounds||bounds.some(([l,t,r,b])=>x/width>=l&&x/width<=r&&y/height>=t&&y/height<=b)))mask[p]=255;
 }
 if(!bounds){
  // Open sea must connect to the image edge; blue rooftops are not water.
  const seen=new Uint8Array(mask.length),queue=new Int32Array(mask.length);let head=0,tail=0;
  const add=(p:number)=>{if(mask[p]&&!seen[p]){seen[p]=255;queue[tail++]=p;}};
  for(let x=0;x<width;x++){add(x);add((height-1)*width+x);}
  for(let y=0;y<height;y++){add(y*width);add(y*width+width-1);}
  while(head<tail){const p=queue[head++],x=p%width;if(x)add(p-1);if(x<width-1)add(p+1);if(p>=width)add(p-width);if(p<mask.length-width)add(p+width);}
  mask.set(seen);
 }
 // Erode one pixel so refraction cannot pull land across a shoreline.
 const safe=new Uint8Array(mask.length);
 for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++){const p=y*width+x;if(mask[p]&&mask[p-1]&&mask[p+1]&&mask[p-width]&&mask[p+width])safe[p]=255;}
 return safe;
}
