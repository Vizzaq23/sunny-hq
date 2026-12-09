# Coordinator handoffs — 2026-11-25

User direction: one Sunny coordinator should automatically brief workers, receive their results and reduce repeated context. The first handoff slice is described below. The integrated branch now adds a Claude coordinator to the hybrid pipeline.

## Observed reference and local gap

[T3 Code source](https://github.com/pingdotgg/t3code/blob/main/packages/provider-core/src/server/orchestrationInstructions.ts), inspected November 25, distinguishes native delegation from cross-provider delegation and requires capability discovery before cross-provider calls. This is static source evidence, not a live T3 test or proof of savings. The REA skill routes complete source analysis to normal repository inspection; no runtime attachment was needed.

Sunny already automatically briefs sequential specialists through `Captain.delegate`, validates GPT models against its live catalog, waits for results and preserves stop/approval/recovery boundaries. Its Hub still owns one Codex client. Claude CLI was not found on this session's PATH; no Claude connectivity is established. A Claude coordinator needs a real main-process adapter and verified stop, tool-response and recovery handling; changing the model name cannot supply that.

## Decision

Improve the existing working delegation path with a 4,000-character leading result and an explicit truncation flag. An authenticated captain tool can read the remaining original response in 8,000-character pages. Keep status, errors and observed usage outside the preview. Prompt workers to put outcomes, files, checks and blockers first; require the coordinator to retrieve omitted relevant evidence before judging completion. This is deterministic extraction, not an AI summary or acceptance evidence.

Alternatives: retaining a 16,000-character tail repeatedly sends more text and silently loses the beginning; model-generated summaries introduce another call and possible omissions; a new orchestration framework duplicates existing authority. This slice changes neither concurrency nor provider execution. Reading every page can cost more than the old cap, but restores access to evidence the old tail omitted. No measured token or monetary saving is claimed.

## Compatibility and recovery

No storage schema migration. Existing opaque delegation-result JSON gains optional `resultDetails` metadata. Existing task transcripts remain the authoritative full text. Increment captain tool version from 3 to 4 using the existing idle-thread replacement path on the next explicit message; never restart active or uncertain work. Active older captains retain the old 16,000-character result format until replacement. Existing historical results without a bound message remain viewable in their conversations, but the paging tool refuses to guess their source. Pages are bound to the recorded assistant message, not the latest follow-up. Cross-project, unrelated, external, active and uncertain assignments are rejected.

Normal profile backup remains available; this development work touches only fixture profiles. Rollback is reverting these source changes and rebuilding; old code ignores the extra result metadata. Already-created provider threads retain their tool schema, so begin a new captain conversation after rollback. No installed application update or release gate change is included.

## Acceptance criteria from the original handoff

Add a Claude coordinator through the main-process provider boundary with discovered capabilities and credentials retained by its runtime. Expose only bounded Sunny delegation tools. Prove Claude → GPT worker → Claude with a synthetic project, actual provider usage, unavailable-provider rejection, cancellation, duplicate calls, stale results and disconnected/restarted recovery. Compare identical accepted tasks against the existing coordinator before making savings claims. Preserve existing release gates and human acceptance.

## Verification

Node 24.18.0: clean npm ci passed; production build/typecheck passed (existing large-chunk warning). Final focused suite: 82 passed, zero failures, covering long-result reconstruction, evidence at the end, failed results, cross-project/stale caller rejection, original-result paging after a child follow-up, old active sessions and idle tool-version replacement. The full npm test attempt was terminated at the explicit 120-second validation bound: 176 passing results, no reported failures before termination, incomplete coverage. It ran before the final old-session compatibility adjustment; the final focused suite covers that adjustment. Receipts are under .sunny-dev/orchestrator-validation in this worktree. No live Claude, measured savings, installed-app or full-suite pass is claimed. No renderer changes; no UI fixture run was required.

## November 25 implementation decision for the hybrid crew pipeline

A captain may explicitly choose Claude for Luffy on a hybrid run. Store the optional coordinator value `claude` on that run. Its pending calls and Luffy events may carry that provider, the selected canonical model ID and observed input/output token counts. Worker bindings keep their existing provider set. Existing records and default routes retain their current meaning. The older reader rejects new Claude records, so use an isolated profile for qualification and retain an export before any later activation. Reverting the binary alone on a profile containing those records requires a compatible reader. Exercise recovery with fixture records, including interruption during planning, invalid provider ownership and rejection of stale or duplicate controls.

Implementation and test results for the optional hybrid route are in the [master upgrade evidence](../evidence/master-upgrade-2026-11-25.md). The ordinary captain chat still runs through Codex.
The desktop consumes its dedicated `SUNNY_ANTHROPIC_API_KEY` launch variable before starting worker processes. The key stays in module memory. Pipeline tools, provider subprocesses and project commands receive the environment after removal. The production process needs a restart after changing this launch setting. The read-only model lookup and Messages requests use the fixed Anthropic origin. A missing Codex worker catalog prevents the Claude lookup.

The coordinator gets one worker catalog in the planning brief. Later Claude synthesis and summary calls omit it. Workers eligible to request model switches still receive the available choices. The fixture asserts both message shapes. A matched live usage comparison remains open.
