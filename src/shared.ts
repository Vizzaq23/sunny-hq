export type CrewId=string;
export interface IslandResident extends Crew {recruited:boolean;district:string;}
export interface IslandJob {id:string;name:string;crewId:CrewId;projectId:string;district:string;objective:string;intervalMinutes:number;maxRunsPerDay:number;maxTotalRuns:number;maxRunMinutes:number;dailyTokenLimit:number;requiresReview:boolean;enabled:boolean;status:string;error?:string;activeTaskId?:string;nextAt?:number|null;runs:{taskId:string;startedAt:number;status:string}[];}
export interface IslandWorld {paused:boolean;maxConcurrentJobs?:number;residents:IslandResident[];jobs:IslandJob[];error?:string;ledger:{id:string;amount:number;note:string;time:number;source:string}[];}
export interface CrewBinding {crewId:CrewId;roleId:string;capabilities:string[];access:'coordinator'|'specialist'|'sanitized-report';eligible:boolean;roleRevision:string;}
export interface Crew {roleId?:string;capabilities?:string[];access?:CrewBinding['access'];spriteRow?:number;district?:string;id:CrewId;name:string;role:string;color:string;station:string;description:string;}
export interface Project {id:string;name:string;path:string;category:string;notePath?:string;}
export interface SkillChoice {id:string;revision:string;}
export interface SkillOption extends SkillChoice {name:string;path:string;category:string;purpose:string;roles:string[];}
export interface ExecutionSelection {projectId:string;taskId?:string;workspaceId?:string;runId?:string;}
export interface Task {launchNotSubmitted?:boolean;retryTaskId?:string;recoveryOfTaskId?:string;crewBinding?:CrewBinding;runId?:string;assignmentId?:string;workspaceId?:string;selectedSkills?:SkillOption[];jobId?:string;model?:string;effort?:string;selectionReason?:string;tokenUsage?:{total:{totalTokens:number;inputTokens:number;outputTokens:number;cachedInputTokens:number;reasoningOutputTokens:number}};captain?:boolean;parentTaskId?:string;id:string;title:string;projectId:string;crewId:CrewId;threadId?:string;status:string;createdAt:number;updatedAt:number;messages:Message[];turnId?:string;external?:boolean;error?:string;}
export type TaskSummary=Omit<Task,'messages'> & {kind?:'conversation'|'supervised-assignment';transcriptRevision:number;messageCount:number;lastAssistantPreview?:string;latestActivity?:string};
export interface MissionResultStatus {epoch:string;missionId:string;revision:number;runRevision?:number;attemptId?:string;resultId?:string;producerTaskId?:string;ref?:MissionResultRef;available:boolean;unavailable?:string;preview?:string;playable?:PlayableResultSummary;}
export interface PlayableResultSummary {source:{baseCommit:string;headCommit:string;fingerprint:string;artifactHashes:{path:string;sha256:string}[]};build:{program:string;args:string[]};runtime:string;toolchain:string;entrypoint:string;artifactCount:number;totalBytes:number;limitations:string[];candidateEligible:boolean;candidateBlockers:string[];ready:boolean;readinessBlockers:string[];missingCheckIds:string[];}
export interface ResultStatusEntry {key:string;state:'loading'|'ready'|'error';status?:MissionResultStatus;error?:string;retry?:()=>void;}
export interface Message {id:string;role:'user'|'assistant'|'system';text:string;time:number;}
export interface HandoffExcerpt {text:string;limited:boolean;}
export interface HandoffParcel {
 id:string;basis:string;from:{id:string;crewId:string;status:string}|null;to:{id:string;crewId:string;status:string}|null;assignmentId:string|null;
 brief:(HandoffExcerpt & {source:'recipient-message'|'assignment-objective';messageId:string|null})|null;
 result:(HandoffExcerpt & {messageId:string|null;attribution:string})|null;recordedAt:number|null;
 source:{commit:string|null;fingerprint:string|null;files:{path:string;sha256:string|null}[];limited:boolean}|null;
}
export interface HandoffReport {
 version:1;projectId:string;missionId:string;attemptId:string;revision:number;runRevision:number|null;historical:boolean;requestedChanges:HandoffExcerpt|null;
 parcels:HandoffParcel[];evidence:{id:string;kind:'git'|'check';commit:string|null;fingerprint:string|null;recordedAt:number|null;paths:string[];limited:boolean;script:string|null;status:string|null;exitCode:number|null;durationMs:number|null}[];limited:boolean;coverage:string;
}
export interface ProjectDecision {text:string;reason:string;version:number;updatedAt:number;withdrawn:boolean;}
export interface AcceptedWorkEntry {projectDecision?:ProjectDecision;projectId:string;missionId:string;title:string;revision:number;attemptId:string;acceptanceId:string;acceptedAt:number;resultId:string;resultSha256:string;kind:'reply'|'deliverable'|'playable';decisionId:string|null;recovery:boolean;}
export interface AcceptedWorkPage {projectId:string;entries:AcceptedWorkEntry[];total:number;nextOffset:number|null;excluded:number;limited:boolean;scanned:number;}
export interface AcceptedWorkPreview extends AcceptedWorkEntry {status:'verified'|'changed'|'unavailable';preview:string|null;sourceCommit:string|null;reason:string;}
export interface CriterionEvidenceReport {
 projectId:string;missionId:string;attemptId:string;revision:number;historical:boolean;resultId:string|null;resultSha256:string|null;source:{commit:string|null;fingerprint:string|null}|null;evidenceBound:boolean;limited:boolean;
 rows:{index:number;criterion:string;criterionId:string|null;limited:boolean;
 checks:{id:string;kind:string;status:string;sourceMatches:boolean;commit:string|null;evidenceRef:string|null;justification:string|null}[];
 reviews:{id:string;taskId:string;decision:string;sourceMatches:boolean;time:number;limited:boolean;findings:{id:string;severity:string;status:string;text:string|null;path:string|null}[]}[];
 captain:{id:string;decision:string;confirmed:boolean;note:string|null;time:number;reviewedRevision:number}|null;}[];
}
export interface DiagnosticEntry {id:string;kind:string;label:string;time:number|null;outcome:string;basis:string;source:string;sourceRef:string|null;projectRef:string|null;taskRef?:string|null;missionRef?:string|null;attemptRef?:string|null;executionRef?:string|null;turnRef?:string|null;requestRef?:string|null;itemRef?:string|null;exitCode?:number;}
export interface DiagnosticTimeline {version:1;generatedAt:number;projectRef:string;privacy:string;ordering:string;coverage:string;persistence:string;truncated:boolean;retainedEntries:number;observationLimit:number;droppedObservations:number;tasksWithoutObservations:number;entries:DiagnosticEntry[];}
export type MissionResultRef={kind:'reply';taskId:string;messageId:string;sha256:string}|{kind:'deliverable'|'playable';artifactId:string;sha256:string};
export interface MissionResult {id:string;attemptId:string;producerTaskId:string;ref:MissionResultRef;selectedAt:number;}
export interface MissionAcceptance {legacy?:false;id:string;actor:'captain';attemptId:string;reviewedRevision:number;resultId:string;resultSha256:string;criteria:boolean[];acceptedAt:number;prArtifactId?:string;}
export interface LegacyAcceptance {legacy:true;id?:never;actor:'captain';attemptId:string;reviewedRevision:number;criteria:boolean[];prArtifactId?:string;}
export interface WorkContext {runId?:string;projectId:string;missionId?:string;attemptId?:string;taskId?:string;surface:'deck'|'workbench'|'franky';returnTo:{view:string;runId?:string;attemptId?:string;projectId?:string;missionId?:string;taskId?:string};}
export interface WorkspaceDraft {id:string;kind:'brief'|'message';projectId:string;taskId?:string;title?:string;text:string;criteria?:string[];completionBoundary?:'review'|'merge';revision:number;updatedAt:number;}
export interface WorkspaceState {version:1;revision:number;context:WorkContext|null;drafts:WorkspaceDraft[];seenAcceptanceIds:string[];}
export interface WorkspaceUpdate {expectedRevision:number;context?:WorkContext|null;draft?:WorkspaceDraft;deleteDraft?:{id:string;expectedDraftRevision:number};seenAcceptanceId?:string;}
export interface Tool {id:string;name:string;category:string;description:string;status:string;url?:string;path?:string;}
export interface CallBinding {requestId:string;projectId:string;runId:string;attemptId:string;revision:number;}
export interface Approval {binding?:CallBinding;id:string;method:string;params:any;taskId?:string;}
export interface MissionRole {id:string;label:string;crewId:string;capability:string;capabilities:string[];access:CrewBinding['access'];provider:string;}
export interface MissionAttempt {requestedChanges?:string;selectedSkills?:SkillOption[];workflowVersion?:number;workflow?:{complete:boolean;stages:{id:string;status:string;taskId?:string}[]};routing?:{roleId:string;crewId:string;provider:string;reason:string} & Partial<CrewBinding>;id:string;taskId:string;taskIds:string[];status:string;startedAt:number;completedAt?:number;error?:string;}
export interface ReaFinding {feature:string;code:string;evidenceIds:string[];confidence:'static observation'|'runtime observation'|'inference';limitations:string;}
export type ReaEvidenceRecord={type:'feature-to-code-mapping';findings:ReaFinding[];proposalOnly:true}|{type:'rea-analysis';tool:string;result:unknown};
export interface MissionArtifact {evidence?:ReaEvidenceRecord;id:string;attemptId:string;projectId:string;producer:string;kind:'git'|'check'|'pull-request'|'deliverable'|'deployment'|'image'|'playable'|'rea-evidence';width?:number;height?:number;mimeType?:string;provenance?:{source:string;usage:string};repository?:string;limited?:boolean;deployments?:{id:number;environment:string;state:string;createdAt:string;statusAt:string|null;statusId:number|null;url:string;production:boolean}[];filePath?:string;bytes?:number;sha256?:string;number?:number;url?:string;state?:string;checkStatus?:string;reviewDecision?:string;recordedAt:number;commit?:string;branch?:string;fingerprint?:string;dirty?:boolean;paths?:string[];script?:string;command?:string;status?:'passed'|'failed'|'stale';exitCode?:number|null;durationMs?:number;}
export interface Mission {reviewDecisions?:{id:string;attemptId:string;decision:'accepted'|'changes-requested';note?:string;criteria?:boolean[];reviewedRevision:number;time:number;actor:'captain'}[];runId?:string;acceptancePending?:boolean;selectedResult?:MissionResult;acceptance?:MissionAcceptance|LegacyAcceptance;acceptedAt?:number;checkExecution?:{id:string;attemptId:string;script:string;startedAt:number};seenEventIds?:string[];mergeRequest?:{id:string;attemptId:string;repository:string;number:number;url:string;commit:string;baseBranch:string;method:string;state:string;expiresAt:number};prPublication?:{id:string;attemptId:string;repository:string;branch:string;base:string;commit:string;fingerprint?:string;title:string;body:string;state:string;url?:string;number?:number;expiresAt:number};branch?:{name:string;baseCommit:string;baseBranch:string;state:string};id:string;projectId:string;title:string;objective:string;acceptanceCriteria:string[];completionBoundary:'review'|'merge';status:string;connection:'connected'|'reconciling';revision:number;createdAt:number;updatedAt:number;taskIds:string[];activeAttemptId?:string;attempts:MissionAttempt[];artifacts:MissionArtifact[];events:{id:string;type:string;time:number;sequence:number}[];}
export interface CrewMemory {id:string;kind:'note'|'conversation'|'exchange';text:string;time:number;source?:{localOnly?:boolean;taskId?:string;messageId?:string;projectId?:string;exchangeId?:string;otherCrew?:CrewId};}
export interface CrewProgress {xp:number;conversations:number;memories:CrewMemory[];relationships:Partial<Record<CrewId,{exchanges:number;lastTopic:string;lastAt:number}>>;}
export interface CrewDiscussion {id:string;crew:CrewId[];topic:string;status:string;time:number;error?:string;messages:{crewId:CrewId;text:string;time:number}[];}
export interface NewsItem {id:string;url:string;title:string;summary:string;why:string;nextStep:string;source:string;category:string;projectId:string;publishedAt:string|null;capturedAt:number;origin:string;verification:string;status:string;}
export interface NewsState {items:NewsItem[];captureMode:string;lastCaptureAt:number|null;lastOrigin:string;preferences:{roles:string;location:string;topics:string};}
export interface CrewReportEntry {id:string;description:string;source:string;time:number|null}
export interface CrewReportPacket {version:1;runId:string;projectId:string;revision:number;time:number;confirmedEvidence:CrewReportEntry[];attributedClaims:CrewReportEntry[];failedChecks:CrewReportEntry[];unavailableServices:CrewReportEntry[]}
export interface CouncilTurn {id:string;crewId:string;stage:'plan'|'specialist'|'review'|'synthesis'|'bulletin';outcome:'prepared'|'returned'|'rejected'|'failed'|'interrupted'|'unknown';startedAt:number;endedAt?:number;model:string;instructions:string;lessons:number;sources:string[];previousSummary:boolean;ownReport:boolean;correction:boolean;}
export interface LocalCouncil {turns?:CouncilTurn[];parentId?:string;contextLimited?:boolean;synthesisLimited?:boolean;review?:{status:string;text:string;model:string;error:string};report?:{status:string;text:string;model:string;error:string;time:number};handoff?:{version?:2;reviewedBrief?:{title:string;objective:string;acceptanceCriteria:string[];completionBoundary:'review'};briefSha256?:string;status:string;missionId?:string;runId?:string;taskId?:string;error?:string;time:number};id:string;projectId:string;objective:string;status:string;createdAt:number;updatedAt:number;concurrency:number;plan:string;summary:string;model:string;error:string;contributions:{crewId:string;objective:string;status:string;model:string;text:string;error:string}[];}
export interface LocalCrewSession {projectId:string;status:string;error?:string;messageCount:number;lastMessageId?:string;}
export interface LocalSourcePreview {filePath:string;bytes:number;sha256:string;recordedAt:number;startLine:number;endLine:number;totalLines:number;truncated:boolean;text:string;}
export interface LocalCrewProfile {model:string;skills:string[];instructions?:string;sessions:LocalCrewSession[];}
export interface Snapshot {supervisedExecutionAvailable?:boolean;localCrew?:{version:1;pipelines?:LocalPipelineRecord[];execution?:LocalExecutionRecord[];councils?:LocalCouncil[];profiles:Record<string,LocalCrewProfile>};resultSaves?:ResultSave[];crewReports?:CrewReportPacket[];runs?:SupervisedRunSummary[];protocolVersion:2;epoch:string;sequence:number;resultStatuses?:Record<string,ResultStatusEntry>;liveAcceptanceIds?:string[];workspace:WorkspaceState;persistence:{state:'saved'|'pending'|'uncertain'|'unsaved';failures:number;uncertain?:boolean};missionRoles?:MissionRole[];missions?:Mission[];news?:NewsState;world?:IslandWorld;growth?:{enabled:boolean;profiles:Record<CrewId,CrewProgress>};discussions?:CrewDiscussion[];projects:Project[];tasks:TaskSummary[];tools:Tool[];settings:{reducedMotion:boolean;notifications:boolean;roomSoundEnabled?:boolean;roomSoundVolume?:number;model?:string;routingPolicy?:'efficient'|'balanced'|'thorough'};codex:{status:string;version?:string;account?:string;error?:string};approvals:Approval[];models:any[];usage:any;automations:any[];}
export type PublicSnapshot=Omit<Snapshot,'tasks'|'resultStatuses'|'liveAcceptanceIds'> & {taskSummaries:TaskSummary[]};
export interface FileEntry {name:string;path:string;directory:boolean;}
export interface FileData {path:string;text:string;hash:string;}
export interface SunnyAPI {invoke:(action:string,args?:any)=>Promise<any>;subscribe:(handler:(event:{type:string;epoch?:string;sequence?:number;data:any})=>void)=>()=>void;}
declare global {interface Window {sunny?:SunnyAPI;}}

// IPC action contract (all return promises; failures reject with readable Error):
// localCrew:models {} -> {name:string,size:number}[] (live local catalog)
// localCouncil:setup {model,refreshSkills?:boolean} -> {configured,reporter}; explicit refresh preserves personal instructions and conversations
// localCrew:configure {crewId,model,skills:string[],instructions?:string} -> Pick<LocalCrewProfile,"model"|"skills"|"instructions">
// localCrew:history {crewId,projectId,latestReplyOnly?:boolean} -> (Message & {model?:string})[]
// localCrew:source {crewId,projectId,path,startLine?} -> LocalSourcePreview (read only)
// localCrew:recall {crewId,projectId,query?} -> {enabled:boolean,memories:CrewMemory[]} (pinned lessons only)
// localCrew:ask {crewId,projectId,prompt} -> Message; localCrew:stop {crewId,projectId}
// localCrew:teach {crewId,projectId,text} -> CrewMemory; localCrew:clear {crewId,projectId}
// snapshot -> PublicSnapshot (protocol v2, no task messages); project:add -> Project (native folder dialog); project:remove {projectId}
// task:start {projectId,crewId,prompt,title?,model?,selectedSkills?:SkillChoice[]} -> TaskSummary
// task:send {taskId,prompt} -> void; task:interrupt {taskId}; task:handoff {taskId,crewId,prompt} -> TaskSummary
// task:history {} -> external read-only thread summaries; task:readExternalPage {threadId,direction?,sessionId?,revision?,cursor?,limit?} -> bounded private history page; task:readExternal is a compatibility alias
// codex:connect {}; codex:login {} -> {authUrl?}; approval:respond {id,decision:'accept'|'decline',answers?}
// Privileged file/Git/terminal creation requests accept ExecutionSelection IDs; main resolves the root.
// files:list {projectId,taskId?,workspaceId?,runId?,path?} -> FileEntry[]; files:read {projectId,path} -> FileData
// files:write {projectId,path,text,hash} -> FileData; files:search {projectId,query} -> {path,line,text}[]
// git:status {projectId} -> {branch,files:{path,status}[],diff}; git:diff {projectId,path?} -> string
// git:commit {projectId,paths,message} -> string; git:branches {projectId} -> string
// terminal:create {projectId} -> {id}; terminal:write {id,data}; terminal:resize {id,cols,rows}; terminal:close {id}
// tools:open {toolId,projectId?}; tools:refresh {}; tools:call {taskId,server,name,arguments}
// library:search {query,includeCoverage?:boolean} -> {path,title,excerpt}[] or {results,scanned,partial,skipped}; library:read {path} -> FileData
// library:write {path,text,hash} -> FileData; library:capture {title,text,projectId?} -> {path}
// settings:update {...partialSettings}; dialog:openExternal {url}; preview:open {url}; app:export -> {path?}
// docker:list -> any[]; docker:action {id,action:'start'|'stop'|'logs'}; github:prs {projectId} -> any[]
// events: {epoch,sequence,type,data}; snapshot (PublicSnapshot), task (TaskSummary), transcript:delta (TranscriptDelta), terminal:data {id,data}, terminal:exit {id,exitCode}, approval (Approval), error {message}

// transcript:page {projectId,taskId,epoch,revision,cursor?,direction,limit?} -> TranscriptPage | StaleTranscriptPage
// Page segments may contain main-computed canonical replyRef; segment text never grants result authority.
// mission:resultStatus {projectId,missionId,revision} -> MissionResultStatus (display verification only)

// Sanitized projection only; private accounting and workspace records stay in main.
export type SupervisedRunPhase = 'planning'|'executing'|'validating'|'reviewing'|'repairing'|'ready'|'waiting'|'paused'|'stopping'|'stopped'|'unknown'|'blocked';
export interface SupervisedAssignmentSummary {id:string;crewId:string;roleId:string;capability:string;objective:string;state:string;taskId?:string;dependencies:string[];criteriaIds:string[];}
export interface SupervisionScope {projectId:string;objective:string;activities:('read'|'write'|'test'|'build'|'review'|'research'|'integrate')[];standingImprovement?:string;}
export interface SupervisionGrant {id:string;createdBy:'captain';version?:1;revision?:number;scope:SupervisionScope;maxWorkers:number;maxInitialAssignments:number;maxLaunches:number;maxRepairs:number;workerMs:number;activeMs:number;tokenLimit:number;improvementMs:number;improvementTokens:number;}
export interface SupervisionDecision {id:string;runId:string;revision:number;type:string;time:number;option:string;reason:string;dissent:string[];owner:string;nextAction:string;reopenEvidence:string;details:{assignmentId?:string;taskId?:string;reason?:string;sourceId?:string;findingId?:string;outcome?:string};}
export interface PlayableLaunchReceipt {id:string;missionId:string;attemptId:string;resultId:string;resultSha256:string;state:string;startup:string;cleanup:string;createdAt:number;startedAt?:number;endedAt?:number;error?:string;interactionCount:number;runtime:{version:string;sha256:string};source:{headCommit:string;fingerprint:string};feedback:{id:string;text:string;attachments:{path:string;sha256:string;bytes:number}[];improvement:string;attemptOutcome?:string}[]}
export interface SupervisedRunSummary {resolution?:{assignmentId:string;state:'prepared'|'completed'};playableLaunches?:PlayableLaunchReceipt[];presentation?:{calls:(CallBinding & {state:'seen'|'snoozed';time:number;taskId?:string;type?:'input'|'permission';resolved?:boolean})[]};controlIntent?:{action:'pause'|'stop'|'redirect';state:'pending'|'confirmed';revision:number;time:number};controlReport?:RunRecoveryReport;readiness?:{version?:2;resultId?:string;resultSha256?:string;checkIds?:string[];criteriaIds:string[];reviewIds:string[];time:number}|null;counters:{launches:number;repairs:number;activeMs:number;tokens:number;improvementMs:number;improvementTokens:number};budget:{warningIssued:boolean;clockUncertain:boolean;telemetryUncertain:boolean};id:string;projectId:string;missionIds:string[];revision:number;phase:SupervisedRunPhase;objective?:string;originalScope?:SupervisionScope;criteria?:{id:string;text:string}[];grant:Omit<SupervisionGrant,'createdBy'|'version'>;assignments:SupervisedAssignmentSummary[];decisions:SupervisionDecision[];blockers?:{id:string;kind:'scope'|'intent';reason:string;time:number;revision:number}[];stopIntent:{id:string;requestedBy:'captain'|'policy';reason:string;time:number;revision:number}|null;disagreementRounds?:number;}
export interface RunCreateCommand {runId:string;projectId:string;expectedRevision:0;objective:string;criteria:{id:string;text:string}[];grant:SupervisionGrant;missionIds?:string[];parentTaskId?:string;}
export interface RunControlCommand {runId:string;projectId:string;expectedRevision:number;control:'pause'|'resume'|'stop'|'redirect';objective?:string;reason?:string;}
export interface RunActionCommand {runId:string;projectId:string;expectedRevision:number;action:'pause'|'resume'|'stop'|'redirect';redirect?:{objective:string;criteria?:{id:string;text:string}[]};reason?:string;}
export interface RunRecoveryReport {runId:string;revision:number;queuedCancelled:string[];interruptionRequested:string[];confirmedStopped:string[];unknownEffects:string[];errors:{id:string;message:string}[];}
export interface RunControlResult {run:SupervisedRunSummary;report:RunRecoveryReport;}
// run:create RunCreateCommand; run:control RunControlCommand; run:setGrant {runId,projectId,expectedRevision,grant,reason}; run:inspect {runId,projectId} -> SupervisedRunSummary.
// Coordinator sunny_plan/sunny_decide are provider dynamic tools bound in main, never renderer mutation routes.

export interface WorkReportItem {projectId:string;kind:'task'|'mission'|'approval'|'check'|'pull-request'|'deployment';id:string;title:string;status:string;observedAt:number;target:{view:'task'|'mission';id:string};sourceId:string;sourceTime:number;detail?:string;}
export interface WorkReportPacket {createdAt:number;scope:{projectIds:string[];since:number;until:number};coverage:{source:'saved-local-records';truncated:boolean;retainedEventLimit:number};projects:{id:string;name:string;tasks:WorkReportItem[];missions:WorkReportItem[];observations:WorkReportItem[]}[];attention:WorkReportItem[];}
export interface WorkReportResult {packet:WorkReportPacket;task?:TaskSummary;error?:string;}
export interface ResultSave {id:string;taskId:string;projectId:string;messageId:string;missionId?:string;attemptId?:string;title:string;text:string;path:string;sha256:string;reviewedAt:number;createdAt:number;updatedAt:number;status:'saving'|'saved'|'failed'|'needs-recovery';error?:string;receipt?:{id:string;path:string;sha256:string;bytes:number;verifiedAt:number};}


export interface LocalExecutionRecord {purpose?:'baseline';investigation?:{action:string;path?:string;query?:string;hash?:string;startLine?:number;endLine?:number;scanned?:number;limited?:boolean}[];id:string;pipelineId?:string;projectId:string;crewId:string;model:string;prompt:string;status:string;summary?:string;error?:string;createdAt:number;completedAt?:number;edits:{path:string;before:string;after:string;kind?:'create'}[];applied?:string[];check?:{script:string;command:string;startedAt:number;completedAt?:number;output:string;exitCode?:number|null;timedOut?:boolean;signal?:string|null};}

export interface LocalPipelineRecord {investigate?:boolean;editFormat?:'single'|'blocks';workspace?:{id:string;canonicalRoot:string;branch:string;state:string};mode?:'bugfix-v1';baselineExecutionId?:string;contextPaths?:string[];modelRouting?:'luffy-v1';coordinatorModel?:string;modelDecisions?:{crewId:string;stage:string;from:{provider:string;model:string};to:{provider:string;model:string};reason:string;status:'pending'|'approved'|'denied';decisionReason?:string;revision:number}[];participation?:'full-roster-v1';routingPolicy?:'local'|'hybrid';coordinator?:string;plan?:{summary:string;assignments:{crewId:string;job:string;provider:string;model?:string;objective:string;reason:string}[]};pendingProvider?:{crewId:string;stage:string;provider:string;model:string;reason:string};id:string;projectId:string;objective:string;stage:string;revision:number;repairs:number;criteria?:string;error?:string;executionId?:string;executions:string[];events:{usage?:{inputTokens:number;outputTokens:number};contribution?:{deliverable:string;application:string;limitations:string};crewId:string;stage:string;model:string;provider?:string;reason?:string;text:string;approved?:boolean;executionId?:string;time:number;revision:number}[];acceptance?:{actor:string;time:number;revision:number};}
