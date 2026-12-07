// Explicit local experiment. Never run against the user's checkout or profile.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{execFileSync,spawnSync}=require('node:child_process');
const {TaskGate}=require('../desktop/core.cjs'),{LocalExecution,source}=require('../desktop/local-execution.cjs');
const {requestOllama,defaults}=require('../desktop/local-crew.cjs');
const {repairPrompt,correctableProposal}=require('../desktop/local-bug-loop.cjs');
const {localModelOptions}=require('../desktop/local-model-options.cjs');
const repo=path.resolve(__dirname,'..'),out=path.resolve(process.argv[2]||''),baselineMode=process.argv[3]==='--selected-source',transferCases=process.argv[3]==='--transfer-cases',allCases=process.argv[3]==='--all-cases';
if(process.argv[3]&&!baselineMode&&!transferCases&&!allCases)throw Error('Unknown experiment option.');
if(!process.argv[2]||fs.existsSync(path.join(out,'results.json')))throw Error('Supply a fresh evidence directory; never overwrite an experiment.');
fs.mkdirSync(out,{recursive:true});
const save=(name,value)=>fs.writeFileSync(path.join(out,name),typeof value==='string'?value:JSON.stringify(value,null,2));
const git=args=>execFileSync('git',args,{cwd:repo,windowsHide:true,encoding:'utf8',maxBuffer:8*1024*1024});
const allTasks=[
 {id:'recovery',fix:'98f1e15',file:'desktop/recovery-reader-ipc.cjs',test:'tests/recovery-reader-ipc.test.cjs',prompt:'Sunny recovery-window cleanup can throw after the window has closed. Repeated cleanup can also break a subsequently registered window. Diagnose and return a minimal fix while preserving the sender/frame checks and read-only boundary.'},
 {id:'routing',fix:'39aeb84',file:'desktop/jev-context.cjs',test:'tests/jev-context.test.cjs',extra:['desktop/crew-registry.cjs'],prompt:'Sunny Jev advice sometimes offers duplicate or unavailable crew, including residents who have not been recruited and reporting-only crew. Produce a minimal fix using the existing crew registry. Preserve saved role descriptions, captain-only suggestions, and mission-stage eligibility.'},
 {id:'journey',fix:'3ebdd6d',file:'desktop/journey-provider.cjs',test:'tests/journey-provider.test.cjs',prompt:'A worker sometimes edits the wrong file after recalling earlier work. Diagnose the cause and return a minimal patch.'},
 {id:'review-citations',fix:'0f274e0',file:'desktop/pipeline-review.cjs',test:'tests/pipeline-review.test.cjs',prompt:'Sunny rejects an exact review citation when the supplied evidence is a JSON-encoded command receipt containing newlines and quotes. Accept exact citations in either representation while continuing to reject fabricated evidence.'}
];
const tasks=allTasks.filter(t=>allCases||(transferCases?['recovery','routing']:['journey','review-citations']).includes(t.id));
const models=['qwen2.5-coder:14b','gemma4:12b'];
function score(root,file){const r=spawnSync(process.execPath,['--test','--test-reporter=tap',file],{cwd:root,encoding:'utf8',windowsHide:true,timeout:60000});const output=(r.stdout||'')+(r.stderr||'');return {exitCode:r.status,passed:Number(output.match(/^# pass (\d+)/m)?.[1]||0),total:Number(output.match(/^# tests (\d+)/m)?.[1]||0),output,error:r.error?.message};}
async function tree(task,label,work){const root=path.join(os.tmpdir(),'sunny-bug-eval-'+process.pid+'-'+label+'-'+task.id);git(['worktree','add','--detach',root,task.fix+'^']);try{fs.writeFileSync(path.join(root,task.file),git(['show',task.fix+'^:'+task.file]));fs.writeFileSync(path.join(root,task.test),git(['show',task.fix+':'+task.test]));for(const p of task.extra||[])fs.writeFileSync(path.join(root,p),git(['show',task.fix+'^:'+p]));return await work(root);}finally{if(path.dirname(root)!==path.resolve(os.tmpdir())||!path.basename(root).startsWith('sunny-bug-eval-'))throw Error('Unsafe cleanup');git(['worktree','remove','--force',root]);}}
async function main(){
 save('protocol.json',{date:'2026-11-30',caseGroup:allCases?'all-four':transferCases?'additional-validation':'context-diagnosis-repeats',mode:baselineMode?'selected-source-single-edit':'budgeted-deduplicated-context',models,tasks,attemptLimit:2,temperature:0,context:32768,answerBudget:2048,reasoningReserve:6144,implementation:'Production LocalExecution controlled by mode: selected-source/single-edit or opt-in three-operation investigation/multiple-blocks; baseline/prepare/apply/check + shared repairPrompt. Programmatic approval only in disposable worktrees. UI independent model review/acceptance is outside this builder-loop benchmark.',hidden:'Fixed implementation and test source never supplied; actual failing test output is feedback. Read/search of eligible tracked pre-fix source; no command tool, git/history or fixed test source. Discovery grants no write authority.',limitations:'Two repeated historical cases, two models, up to two patch attempts. Compare descriptively with prior three-attempt baseline; investigation, edit format and attempt budget changed. Not a causal estimate or novel held-out qualification. No manual patch repair or within-run adaptive protocol tuning. This context revision was designed using earlier failures on these same cases; not held-out evidence.'});
 const controls=[];for(const task of tasks){await tree(task,'control',async root=>{const baseline=score(root,task.test);fs.writeFileSync(path.join(root,task.file),git(['show',task.fix+':'+task.file]));const reference=score(root,task.test);controls.push({task:task.id,baseline,reference});save('controls.json',controls);if(baseline.exitCode===0||reference.exitCode!==0)throw Error('Invalid controls '+task.id);});}
 const results=[];
 for(const model of models){
  const slug=model.replace(/[^a-z0-9]/g,'-'),info=await requestOllama('show',{model},AbortSignal.timeout(30000));save(slug+'-show.json',info);
  const settings=localModelOptions(info,{contextLimit:32768,maxOutput:2048});
  console.log('LOAD '+model);save(slug+'-load.json',await requestOllama('generate',{model,stream:false,keep_alive:'15m',options:{num_ctx:settings.options.num_ctx}},AbortSignal.timeout(240000)));
  for(const task of tasks){
   console.log('START '+model+' '+task.id);
   const row={model,task:task.id,attempts:[],fixed:false};results.push(row);save('results.json',results);
   await tree(task,slug,async root=>{
    const pkg=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8'));pkg.scripts={test:'node --test --test-reporter=tap '+task.test};fs.writeFileSync(path.join(root,'package.json'),JSON.stringify(pkg,null,2));
    const immutable=[task.test,'package.json',...(task.extra||[])].map(p=>source(root,p));
    const token=Symbol('benchmark'),pipelineId='local-pipeline:benchmark',prefix=slug+'-'+task.id;let attempt;
    const hub={state:{localCrew:{}},gate:new TaskGate(),localCouncil:{},localPipeline:{token,assertOwner(t){if(t!==token)throw Error('Benchmark owner required');},retained(){return true;}},assertOpenForEffect(){},project(){return {id:'benchmark',path:root};},markDirty(){},changed(){},async persist(){},localCrew:{scope(){},profile(){return {model,...defaults('franky')};},async models(signal){return (await requestOllama('tags',undefined,signal)).models;},async request(route,body,signal){
     if(route!=='chat')return requestOllama(route,body,signal);
     attempt.calls??=[];const call=attempt.calls.length+1;save(prefix+'-'+attempt.number+'-'+call+'-request.json',body);const started=performance.now();const result=await requestOllama(route,body,signal);save(prefix+'-'+attempt.number+'-'+call+'-response.json',result);
     attempt.calls.push({wallSeconds:(performance.now()-started)/1000,answerSeconds:(result.total_duration-result.load_duration)/1e9,tokensPerSecond:result.eval_count/(result.eval_duration/1e9),tokens:result.eval_count,promptTokens:result.prompt_eval_count,doneReason:result.done_reason,placement:execFileSync('ollama',['ps'],{encoding:'utf8',windowsHide:true}).trim()});return result;
    }}};
    const execution=hub.localExecution=new LocalExecution(hub);
    const baseline=await execution.baseline({crewId:'franky',projectId:'benchmark',paths:[task.file,...immutable.map(f=>f.path)]},token,pipelineId);
    await execution.check({id:baseline.id,script:'test'},execution.checkPlan({id:baseline.id,script:'test'},token),token);save(prefix+'-baseline.json',baseline.check);
    if(baseline.status!=='check-failed'||baseline.check.timedOut)throw Error('Baseline did not reproduce reliably');
    let failure=baseline.check.output,proposalError='';
    for(let number=1;number<=2;number++){
     attempt={number};row.attempts.push(attempt);
     try{
      for(const f of immutable)if(source(root,f.path).hash!==f.hash)throw Error('Immutable input changed');
      const context=repairPrompt(task.prompt,failure,immutable.filter(f=>(task.extra||[]).includes(f.path)),number,{proposalError,attemptLimit:2});
      const e=await execution.prepare({crewId:'franky',projectId:'benchmark',paths:[task.file],prompt:context.length>4000?'Produce the bounded proposal described in the attached pipeline handoff.':context},token,pipelineId,{provider:'ollama',model,bugfix:true,investigate:!baselineMode,editFormat:baselineMode?'single':'blocks',excludedPaths:[task.test],...(context.length>4000?{context}:{})});
      save(prefix+'-'+number+'-proposal.json',e);if(e.status!=='review'){attempt.error='No actionable proposal';proposalError=attempt.error;continue;}
      e.files.push(...immutable);await execution.apply({id:e.id},token);await execution.check({id:e.id,script:'test'},execution.checkPlan({id:e.id,script:'test'},token),token);
      for(const f of immutable)if(source(root,f.path).hash!==f.hash)throw Error('Immutable input changed');
      const scoreResult=score(root,task.test);attempt.score={exitCode:scoreResult.exitCode,passed:scoreResult.passed,total:scoreResult.total};save(prefix+'-'+number+'-tests.tap',scoreResult.output);save(prefix+'-'+number+'-patched.cjs',fs.readFileSync(path.join(root,task.file),'utf8'));save(prefix+'-'+number+'-execution.json',e);
      row.fixed=e.status==='checked'&&scoreResult.exitCode===0;failure=e.check.output;proposalError='';
      if(row.fixed||e.check.timedOut)break;
     }catch(error){attempt.error=String(error.message);proposalError='Previous proposal was rejected before writing: '+attempt.error;if(!correctableProposal(error))break;}
     finally{save('results.json',results);console.log(JSON.stringify({model,task:task.id,...attempt,fixed:row.fixed}));}
    }
    row.final=score(root,task.test);save(prefix+'-final.tap',row.final.output);delete row.final.output;row.diff=git(['-C',root,'diff','--',task.file]);save(prefix+'-final.diff',row.diff);delete row.diff;save('results.json',results);
   });
  }
  // Keep runner lifetime under Ollama's normal expiry; do not unload concurrent work.
 }
}
main().catch(error=>{save('fatal.json',{error:error.stack});console.error(error);process.exitCode=1});
