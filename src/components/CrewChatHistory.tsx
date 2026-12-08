import {useEffect,useState} from 'react';
import type {LocalCrewSession,Message} from '../shared';

export type Invoke=<T=unknown>(action:string,args?:unknown)=>Promise<T>;
type ChatMessage=Message & {model?:string};

export function CrewChatHistory({crewId,session,name,latestReplyOnly=false,invoke}:{
 crewId:string;session:LocalCrewSession;name:string;latestReplyOnly?:boolean;invoke:Invoke;
}){
 const {projectId,lastMessageId,messageCount}=session;
 const [messages,setMessages]=useState<ChatMessage[]>();
 const [error,setError]=useState('');
 const [retry,setRetry]=useState(0);
 useEffect(()=>{
  let active=true;
  setError('');
  invoke<ChatMessage[]>('localCrew:history',{crewId,projectId,latestReplyOnly}).then(
   history=>{if(active)setMessages(history);},
   cause=>{if(active){setMessages(undefined);setError(cause instanceof Error?cause.message:String(cause));}}
  );
  return ()=>{active=false;};
 },[crewId,projectId,lastMessageId,messageCount,latestReplyOnly,invoke,retry]);
 if(error)return <p role="alert">{error} <button onClick={()=>setRetry(n=>n+1)}>Retry conversation</button></p>;
 if(!messages)return <p role="status">Loading conversation…</p>;
 if(latestReplyOnly){
  const reply=messages[0];
  return reply?<><p>{reply.text}</p><time dateTime={new Date(reply.time).toISOString()}>{new Date(reply.time).toLocaleString()}</time></>:<p>No saved reply yet.</p>;
 }
 return <>{messages.map(m=><article key={m.id}><strong>{m.role==='user'?'You':name}</strong>{m.model?<small> · {m.model}</small>:null}<p>{m.text}</p></article>)}</>;
}
