const {test}=require('node:test'),assert=require('node:assert/strict');
const {createWaterMask}=require('../src/waterMask.ts');
test('open sea mask excludes isolated blue roofs, green land and shoreline edges',()=>{
 const w=30,h=20,data=new Uint8ClampedArray(w*h*4);
 const set=(x,y,c)=>data.set([...c,255],(y*w+x)*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)set(x,y,[20,150,190]);
 for(let y=5;y<15;y++)for(let x=8;x<22;x++)set(x,y,[40,120,35]);
 for(let y=8;y<12;y++)for(let x=11;x<19;x++)set(x,y,[20,150,190]);
 const mask=createWaterMask(data,w,h,'grand-line-voyage-map');
 assert.equal(mask[2*w+2],255);assert.equal(mask[9*w+13],0);assert.equal(mask[6*w+9],0);assert.equal(mask[7*w+7],0);
});
test('room mask never animates blue rugs or furnishings outside measured apertures',()=>{
 const w=100,h=100,data=new Uint8ClampedArray(w*h*4);
 for(let i=0;i<w*h;i++)data.set([20,150,190,255],i*4);
 const mask=createWaterMask(data,w,h,'jinbe-helm-room');
 assert.equal(mask[13*w+47],255);assert.equal(mask[70*w+47],0);assert.equal(mask[12*w+70],0);
});
