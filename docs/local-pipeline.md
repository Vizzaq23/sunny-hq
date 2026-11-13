# Local crew pipeline — 2026-11-12

Status: implemented, verified and installed on 2026-11-12 (runtime ab58b7d). Full clean validation passed; a real five-role Ollama run through the installed UI created an empty-folder project, passed six tests and reached explicit acceptance. Separate real-model repair evidence preserves independent tests and package.json. See [verification evidence](evidence/local-pipeline-2026-11-12.md). Existing local execution remains usable independently.

## Required outcome

One captain request in Sunny must produce one durable, inspectable Ollama-only run through planning, assignment, real source handoffs, implementation, independent review, actual checks, bounded repair and retest when needed, and explicit captain acceptance. More advisory replies or manually copied prompts do not establish this outcome. Relevant roles must do actual work; invoking every sprite without a task is not pipeline coverage.

## Implementation boundary

Extend the existing local council and LocalExecution services under Hub ownership. Do not change the Codex supervised admission gate, use Codex as fallback, or construct a second shell executor. Preserve explicit review/apply and native package-command approvals. The coordinator may advance read-only stages automatically; filesystem effects wait for existing approval. Review output cannot grant approval or mission completion.

Roles: Luffy coordinates a bounded plan and final evidence summary; Robin derives acceptance criteria from the request; Franky prepares implementation; Usopp independently prepares tests against the criteria; Zoro reviews the actual proposed/current source and check receipts. Extra specialists require a concrete assignment. Model bindings remain configurable and locally verified. Test authorship, review, and implementation have separate attributed turns even when they share local model weights.

## Durable contract before implementation

Add optional localCrew.pipelines with at most 20 records. Each has schemaVersion1, ID, registered project/root, original objective, explicit allowed existing/new paths, criteria, role assignments, stage, revision, timestamps, bounded attributed stage outputs, execution-record references, source hashes, check receipts and captain decision. Source/text budgets reuse LocalExecution. The shared execution history also has a 20-record limit; starting more work fails before overflowing retained evidence. Retain referenced executions; never evict uncertain records or evidence needed by an active pipeline.

Stages: planning → specifying → preparing-tests → preparing-implementation → reviewing → awaiting-apply → applying → awaiting-check → checking → evidence-review → summarizing → awaiting-acceptance → accepted. A rejected proposal stops at needs-user before any write. Failed checks or evidence-review findings enter needs-repair. Each repair is a new bounded attempt tied to the prior source and failure receipt; maximum two, with fresh approval before effects. Exhaustion becomes needs-user. Repair cannot edit the selected independent tests or package.json. No hidden retry or silent test weakening. Stop and failed/unknown effects remain explicit.

Persist stage intent before inference/effects. Bind each result to run ID, revision, role, selected model and input source hashes. Stale completions cannot advance a newer attempt. Revalidate actual files before review, check and acceptance; a passing check on older bytes is insufficient. Acceptance requires criteria satisfaction, completed independent review, successful required checks on the accepted source, and captain action.

One active local coordinator; block conflicting configuration, councils and direct local execution while it owns a stage. Use existing checkout reservations for effect stages and uncertain effects. Coordinator-owned execution calls require an internal ownership token unavailable to renderer arguments. Await cancellation/owned child settlement on close. No automatic continuation on restart: read-only in-flight stages become interrupted; effect stages retain unknown reservations through referenced execution records. Pending approvals never replay.

No SQLite table migration: retain existing envelope. Strictly validate the extension on load and project only public fields. Missing extension means empty history. Older binaries may drop unknown fields: back up the stopped complete profile before activation, retain the new profile on downgrade, and never restore old data over later work. Invalid or uncertain records fail closed rather than being discarded.

## Acceptance evidence

Use an isolated initially empty project. Capture actual local-model turns and role-to-role inputs, proposed/new files, reviewed changes, native approvals, command output and source hashes. Exercise both successful first pass and a deliberately failing independent check followed by bounded repair/retest. The repair must preserve independent test assertions. Verify captain acceptance rejects stale files, missing stages, failed checks, cancellation and unknown effects.

Focused deterministic tests cover transition order, role ownership, stale revisions/source, missing models, rejected/truncated output, storage failure around every effect, cancellation, history retention, restart without replay and command approval binding. Native fixture covers the complete UI flow; live Ollama proof is separate. Existing1834 passing tests prove only the preceding new-file revision; do not describe them as pipeline acceptance.

## Use it

On Luffy’s page select an imported project and enter a concrete request above. Open **Build with the local crew · full pipeline**. Select three to six paths, including root package.json, implementation and independent test files. Mark new paths separately; list the test subset. Configure downloaded models for Luffy, Robin, Usopp, Franky and Zoro through crew setup. Start the pipeline, inspect attributed handoffs and full proposed changes, approve file creation, then separately approve npm test. A failed check offers at most two implementation-only repairs with fresh review/approval. Accept only after the final evidence review. You can cancel settled known work while retaining files; uncertain effects require reconciliation. No dependency installation, deployment, merge, arbitrary command generation, automatic restart or model-granted acceptance is provided. These are fixed bounded engineering roles, not a promise that every crew sprite runs on every task.
