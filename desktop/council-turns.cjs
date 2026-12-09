const {randomUUID}=require('node:crypto');
const {roleDefinition}=require('./crew-registry.cjs');
const stages=new Set(['plan','specialist','review','synthesis','bulletin']);
const outcomes=new Set(['prepared','returned','rejected','failed','interrupted','unknown']);
const MAX_TURNS=64;
const validCrew=id=>typeof id==='string'&&roleDefinition(id)?.crewId===id;
const validTime=value=>Number.isSafeInteger(value)&&value>=0&&value<=8.64e15;

function restoreTurns(turns){
 if(!Array.isArray(turns))return undefined;
 return turns.slice(-MAX_TURNS).filter(t=>t&&typeof t.id==='string'&&t.id.length<=100&&validCrew(t.crewId)&&stages.has(t.stage)&&outcomes.has(t.outcome)&&validTime(t.startedAt)).map(t=>({
  id:t.id,crewId:t.crewId,stage:t.stage,outcome:t.outcome==='prepared'?'unknown':t.outcome,startedAt:t.startedAt,
  ...(validTime(t.endedAt)?{endedAt:t.endedAt}:{}),model:typeof t.model==='string'?t.model.slice(0,200):'',
  instructions:/^[a-f0-9]{64}$/.test(t.instructions)?t.instructions:'',lessons:Number.isInteger(t.lessons)&&t.lessons>=0&&t.lessons<=10?t.lessons:0,
  sources:Array.isArray(t.sources)?[...new Set(t.sources.filter(validCrew))].slice(0,15):[],
  previousSummary:t.previousSummary===true,ownReport:t.ownReport===true,correction:t.correction===true
 }));
}

function stageFor(record,crewId,mode){
 if(crewId==='morgans')return 'bulletin';
 if(mode==='plan'||mode==='synthesis')return mode;
 return record.status==='reviewing'&&crewId==='zoro'?'review':'specialist';
}

function sourceCrew(record,stage){
 if(stage!=='review'&&stage!=='synthesis')return [];
 const sources=record.contributions.filter(c=>c.status==='ready'&&c.text).map(c=>c.crewId);
 if(stage==='synthesis'&&record.review?.status==='ready')sources.push('zoro');
 return [...new Set(sources)];
}

async function trackedReply(council,record,crewId,mode,prompt,signal,{previousSummary=false,priorReport,reportSource,correction=false,repairQuotes=false}={}){
 let turn;
 const stage=stageFor(record,crewId,mode);
 const prepared=async metadata=>{
  const row={id:randomUUID(),crewId,stage,correction,previousSummary,sources:correction&&!repairQuotes?[]:sourceCrew(record,stage),
   model:metadata.model,instructions:metadata.instructions,lessons:metadata.lessons,ownReport:metadata.ownReport,
   startedAt:Date.now(),outcome:'prepared'};
  const turns=record.turns??=[];
  turns.push(row);
  const evicted=turns.length>MAX_TURNS?turns.shift():undefined;
  try{await council.save();}
  catch(error){
   if(!error.durable&&!error.uncertain){
    const index=turns.indexOf(row);if(index>=0)turns.splice(index,1);
    if(evicted)turns.unshift(evicted);
   }else row.outcome='unknown';
   const failure=new Error('Could not record crew turn: '+error.message,{cause:error});
   Object.assign(failure,{turnPersistence:true,durable:error.durable,uncertain:error.uncertain});
   throw failure;
  }
  turn=row;
 };
 try{
  const result=await council.hub.localCrew.contribute(crewId,record.projectId,prompt,signal,mode,stage==='bulletin'?reportSource:record.objective,{prepared,priorReport,repairQuotes,stage});
  if(turn){turn.outcome='returned';turn.endedAt=Date.now();}
  return result;
 }catch(error){
  if(turn){turn.outcome=signal.aborted?'interrupted':['COUNCIL_QUOTE_MISMATCH','CREW_SOURCE_MISMATCH'].includes(error.code)?'rejected':'failed';turn.endedAt=Date.now();}
  throw error;
 }
}
module.exports={restoreTurns,trackedReply,stageFor};
