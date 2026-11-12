# Local crew pipeline — 2026-11-12

Status: implementation design; not implemented or accepted. Supersedes the two-person demonstration as the acceptance scope. Existing local execution remains usable independently.

## Required outcome

One captain request in Sunny must produce one durable, inspectable Ollama-only run through planning, assignment, real source handoffs, implementation, independent review, actual checks, bounded repair and retest when needed, and explicit captain acceptance. More advisory replies or manually copied prompts do not establish this outcome. Relevant roles must do actual work; invoking every sprite without a task is not pipeline coverage.

## Implementation boundary

Extend the existing local council and LocalExecution services under Hub ownership. Do not change the Codex supervised admission gate, use Codex as fallback, or construct a second shell executor. Preserve explicit review/apply and native package-command approvals. The coordinator may advance read-only stages automatically; filesystem effects wait for existing approval. Review output cannot grant approval or mission completion.

Roles: Luffy coordinates a bounded plan and final evidence summary; Robin derives acceptance criteria from the request; Franky prepares implementation; Usopp independently prepares tests against the criteria; Zoro reviews the actual proposed/current source and check receipts. Extra specialists require a concrete assignment. Model bindings remain configurable and locally verified. Test authorship, review, and implementation have separate attributed turns even when they share local model weights.

## Durable contract before implementation

Add optional localCrew.pipelines with at most20 records. Each has schemaVersion1, ID, registered project/root, original objective, explicit allowed existing/new paths, criteria, role assignments, stage, revision, timestamps, bounded attributed stage outputs, execution-record references, source hashes, check receipts and captain decision. Source/text budgets reuse LocalExecution. Retain referenced executions; never evict uncertain records or evidence needed by an active pipeline.

Stages: planning → specifying → preparing-tests → preparing-implementation → reviewing → awaiting-apply → applied → awaiting-check → checking → evidence-review → awaiting-acceptance → accepted. Review findings or a failed check enter needs-repair. Each repair is a new bounded attempt tied to the prior source and failure receipt; maximum two, with fresh approval before effects. Exhaustion becomes needs-user. No hidden retry or silent test weakening. Stop and failed/unknown effects remain explicit.

Persist stage intent before inference/effects. Bind each result to run ID, revision, role, selected model and input source hashes. Stale completions cannot advance a newer attempt. Revalidate actual files before review, check and acceptance; a passing check on older bytes is insufficient. Acceptance requires criteria satisfaction, completed independent review, successful required checks on the accepted source, and captain action.

One active local coordinator; block conflicting configuration, councils and direct local execution while it owns a stage. Use existing checkout reservations for effect stages and uncertain effects. Coordinator-owned execution calls require an internal ownership token unavailable to renderer arguments. Await cancellation/owned child settlement on close. No automatic continuation on restart: read-only in-flight stages become interrupted; effect stages retain unknown reservations through referenced execution records. Pending approvals never replay.

No SQLite table migration: retain existing envelope. Strictly validate the extension on load and project only public fields. Missing extension means empty history. Older binaries may drop unknown fields: back up the stopped complete profile before activation, retain the new profile on downgrade, and never restore old data over later work. Invalid or uncertain records fail closed rather than being discarded.

## Acceptance evidence

Use an isolated initially empty project. Capture actual local-model turns and role-to-role inputs, proposed/new files, reviewed changes, native approvals, command output and source hashes. Exercise both successful first pass and a deliberately failing independent check followed by bounded repair/retest. The repair must preserve independent test assertions. Verify captain acceptance rejects stale files, missing stages, failed checks, cancellation and unknown effects.

Focused deterministic tests cover transition order, role ownership, stale revisions/source, missing models, rejected/truncated output, storage failure around every effect, cancellation, history retention, restart without replay and command approval binding. Native fixture covers the complete UI flow; live Ollama proof is separate. Existing1834 passing tests prove only the preceding new-file revision; do not describe them as pipeline acceptance.
