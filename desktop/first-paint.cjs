// Windows can initially report a loaded foreground window as occluded. Allow
// its first frame to paint, then restore normal background resource limits.
function prepareFirstPaint(window,{record=()=>{},timeoutMs=10000}={}){
 const contents=window.webContents;
 let settled=false;
 contents.setBackgroundThrottling(false);
 const finish=event=>{
  if(settled)return;settled=true;clearTimeout(timer);
  window.removeListener('ready-to-show',ready);
  window.removeListener('closed',closed);
  if(!contents.isDestroyed())contents.setBackgroundThrottling(true);
  if(event!=='closed')record(event,{surface:'hub'});
 };
 const ready=()=>finish('first-paint-ready'),closed=()=>finish('closed');
 const timer=setTimeout(()=>finish('first-paint-timeout'),timeoutMs);timer.unref?.();
 window.once('ready-to-show',ready);window.once('closed',closed);
}
module.exports={prepareFirstPaint};
