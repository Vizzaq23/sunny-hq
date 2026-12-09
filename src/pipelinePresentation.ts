import type {LocalPipelineRecord} from './shared';

const stages:Record<string,{label:string;next:string;tone:'active'|'attention'|'complete'|'neutral'}>={
 planning:{label:'Luffy is planning',next:'The crew is choosing assignments and models. No files have changed.',tone:'active'},
 consulting:{label:'The crew is contributing',next:'Specialists are preparing their briefs for the plan.',tone:'active'},
 specifying:{label:'Defining the acceptance criteria',next:'The crew is turning the request into concrete checks.',tone:'active'},
 'preparing-tests':{label:'Preparing independent tests',next:'The tester is proposing checks before implementation.',tone:'active'},
 'preparing-implementation':{label:'Preparing the implementation',next:'The builder is proposing changes for independent review.',tone:'active'},
 reviewing:{label:'Reviewing the proposed files',next:'The reviewer is checking the contract and tests before file approval.',tone:'active'},
 'awaiting-apply':{label:'Ready for your file review',next:'Inspect every proposed change below, then approve the files when ready.',tone:'attention'},
 applying:{label:'Applying approved files',next:'Sunny is applying the exact changes you approved.',tone:'active'},
 'awaiting-check':{label:'Ready to run the tests',next:'Review and approve the test command. Changed files alone do not prove success.',tone:'attention'},
 checking:{label:'Running the approved tests',next:'Wait for the command receipt and independent evidence review.',tone:'active'},
 'evidence-review':{label:'Reviewing the test evidence',next:'The reviewer is checking the actual receipt against the source and criteria.',tone:'active'},
 summarizing:{label:'Luffy is preparing the handoff',next:'Luffy is summarizing the observed results. Your acceptance is still pending.',tone:'active'},
 reporting:{label:'Morgans is preparing the report',next:'The final report is being recorded. Your acceptance is still pending.',tone:'active'},
 'routing-repair':{label:'Choosing the repair model',next:'Luffy is reviewing a bounded repair route.',tone:'active'},
 repairing:{label:'Preparing a repair',next:'The builder is proposing a repair while preserving independent tests.',tone:'active'},
 'needs-repair':{label:'A repair is needed',next:'Read the failure and review evidence, then prepare a bounded repair.',tone:'attention'},
 'awaiting-acceptance':{label:'Ready for captain acceptance',next:'Review the criteria, file changes, reviews and test output before accepting.',tone:'attention'},
 accepted:{label:'Accepted by the captain',next:'The accepted result and crew contributions are saved below.',tone:'complete'},
 'needs-user':{label:'The crew needs your decision',next:'Inspect the review or error before changing the request or starting again.',tone:'attention'},
 failed:{label:'The run stopped with an error',next:'Inspect the error and retained evidence before starting another run.',tone:'attention'},
 interrupted:{label:'The run was interrupted',next:'Saved work is retained. Nothing will resume automatically.',tone:'neutral'},
 unknown:{label:'Work needs reconciliation',next:'The checkout stays reserved until the uncertain effect is checked. Nothing is replayed automatically.',tone:'attention'}
};
export function pipelineStatus(record:Pick<LocalPipelineRecord,'stage'|'acceptance'>){
 if(record.stage==='accepted'&&record.acceptance?.actor!=='captain')return {label:'Acceptance needs verification',next:'The captain acceptance receipt is missing. Inspect the saved record before treating this as complete.',tone:'attention' as const};
 return stages[record.stage]??stages.unknown;
}
export function pipelineStageLabel(stage:string){return stages[stage]?.label??'Saved activity';}
export function pipelineCrewName(id:string){return id.charAt(0).toUpperCase()+id.slice(1);}
export function pipelineJobLabel(job:string){return ({coordinator:'Coordination',criteria:'Acceptance criteria',tests:'Independent tests',implementation:'Implementation',review:'Independent review',specialist:'Specialist brief',reporter:'Reporting'} as Record<string,string>)[job]??job;}
