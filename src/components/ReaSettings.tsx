import {useEffect,useRef,useState} from 'react';
import {Search} from 'lucide-react';

type Invoke=<T=unknown>(action:string,args?:unknown)=>Promise<T>;
type ReaConfig={enabled:boolean;command:string;args:string[];timeoutMs:number};
type ReaStatus={state:'disabled'|'disconnected'|'connecting'|'ready'|'failed';error:string;toolCount:number;config:ReaConfig};
const labels={disabled:'Disabled',disconnected:'Disconnected',connecting:'Connecting',ready:'Ready',failed:'Failed'};

export function ReaSettings({invoke}:{invoke:Invoke}){
 const [status,setStatus]=useState<ReaStatus|null>(null),[draft,setDraft]=useState<ReaConfig|null>(null);
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[readError,setReadError]=useState(''),[notice,setNotice]=useState('');
 const pending=useRef(false),alive=useRef(false),generation=useRef(0);
 useEffect(()=>{
  alive.current=true;let active=true,reading=false;
  const refresh=async()=>{
   if(reading||pending.current)return;reading=true;const requestedGeneration=generation.current;
   try{const value=await invoke<ReaStatus>('rea:status');if(active&&requestedGeneration===generation.current){setStatus(value);setReadError('');setDraft(previous=>previous??value.config);}}
   catch(cause){if(active&&requestedGeneration===generation.current)setReadError(cause instanceof Error?cause.message:String(cause));}
   finally{reading=false;}
  };
  void refresh();const timer=setInterval(()=>void refresh(),3000);
  return()=>{active=false;alive.current=false;clearInterval(timer);};
 },[invoke]);
 const perform=async(action:'rea:configure'|'rea:connect'|'rea:disconnect')=>{
  if(pending.current||!draft)return;pending.current=true;generation.current++;setBusy(true);setError('');setReadError('');setNotice('');
  try{
   await invoke(action,action==='rea:configure'?draft:undefined);
   const value=await invoke<ReaStatus>('rea:status');
   if(alive.current){setStatus(value);if(action==='rea:configure'){setDraft(value.config);setNotice('REA settings saved. Start a new mission to use this configuration.');}}
  }catch(cause){if(alive.current)setError(cause instanceof Error?cause.message:String(cause));}
  finally{pending.current=false;if(alive.current)setBusy(false);}
 };
 const changed=!!draft&&!!status&&JSON.stringify(draft)!==JSON.stringify(status.config);
 const edit=(patch:Partial<ReaConfig>)=>{setDraft(previous=>previous?{...previous,...patch}:previous);setNotice('');};
 return <section className="settings-section" aria-labelledby="rea-settings-title">
  <header><span><Search aria-hidden="true"/></span><div><h3 id="rea-settings-title">REA investigations</h3><p>Trace app features to code and retain the evidence in Sunny.</p></div></header>
  <div className="setting-row"><div><b>Connection</b><small role="status">{status?labels[status.state]:'Checking connection'}{status?.state==='ready'?` · ${status.toolCount} tools discovered`:''}</small></div></div>
  {draft?<>
   <fieldset disabled={busy} style={{border:0,padding:0,margin:0,minWidth:0}}>
    <legend>REA launch settings</legend>
    <label className="setting-row"><span><b>Enable REA</b><small>Allow crew investigations through the backend.</small></span><input type="checkbox" checked={draft.enabled} onChange={event=>edit({enabled:event.target.checked})}/></label>
    <label className="setting-row" style={{flexDirection:'column',alignItems:'stretch',gap:6}}><span><b>Node runtime</b><small>Full path to the installed Node executable.</small></span><input aria-label="REA Node runtime path" type="text" value={draft.command} spellCheck={false} maxLength={4096} onChange={event=>edit({command:event.target.value})}/></label>
    <label className="setting-row" style={{flexDirection:'column',alignItems:'stretch',gap:6}}><span><b>REA script</b><small>Full path to the installed rea.mjs file.</small></span><input aria-label="REA script path" type="text" value={draft.args[0]??''} spellCheck={false} maxLength={4096} onChange={event=>edit({args:[event.target.value,'mcp']})}/></label>
    <label className="setting-row"><span><b>Request timeout</b><small>Seconds before an unanswered request is stopped.</small></span><input aria-label="REA timeout in seconds" type="number" min={1} max={600} step={1} value={draft.timeoutMs/1000} style={{width:85}} onChange={event=>edit({timeoutMs:Number(event.target.value)*1000})}/></label>
    <div className="setting-row" style={{flexWrap:'wrap',gap:8}}>
     <button className="small-button" type="button" onClick={()=>void perform('rea:configure')}>Save settings</button>
     <button className="small-button" type="button" disabled={!status?.config.enabled||changed||status.state==='connecting'||status.state==='ready'} onClick={()=>void perform('rea:connect')}>Connect</button>
     <button className="small-button" type="button" disabled={!status||['disabled','disconnected'].includes(status.state)} onClick={()=>void perform('rea:disconnect')}>Disconnect</button>
    </div>
   </fieldset>
   <p className="local-setup-note">Start a new mission after enabling REA or changing its launch settings. Ask the crew to “Investigate this with REA” and include a website URL or local path.</p>
   {changed?<p role="status" className="local-setup-note">Unsaved changes. Save settings before connecting.</p>:null}
  </>:null}
  {notice?<p role="status" className="local-setup-note">{notice}</p>:null}
  {error||readError||status?.error?<p role="alert" className="journal-error">{error||readError||status?.error}</p>:null}
 </section>;
}
