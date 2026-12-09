# Sunny stabilization — 2026-11-12

Scope: stabilize the installed Luffy → crew → reviewed files → tests → captain acceptance workflow. No new providers or speculative features. Runtime baseline4655a28; isolated checkout .sunny-dev/ollama-execution, branch codex/stabilize-sunny-20261112. Primary checkout roadmap edits are unrelated and preserved.

## Current closeout — 2026-11-14

Runtime0f274e0 is installed and native launch verified. Shared character guidance achieved15/15 blind attribution on the Codex voice set; all15 passed four adversarial review cases each (60/60). Reviews now require grounded contract/test/execution judgments; hybrid requires available Codex for independent review. The local coder scored31/60 and is not quality-certified. A real complete crew run created three files and passed six tests; clean full validation passed1,889 tests, build/typecheck and fixture UI. All saved profile IDs remain. See [authoritative evidence and limitations](loose-ends-2026-11-13.md#verified-voice-and-review-results--2026-11-14).

## Previous closeout — 2026-11-13

Runtime 0607461 is installed and native launch verified. The reproduced first-frame failure has a bounded fix, with three isolated cold-start checks and installed first-paint evidence. Clean validation passed all 1,882 tests, both builds/typechecks and fixture workflows; all saved profile IDs remain. A new real-provider service run completed all15 contributions and six actual tests. Independent-turn voice evaluation is complete, but local-model distinctive prose/reviewer quality remains limited. See the authoritative [loose-end closeout](loose-ends-2026-11-13.md) for evidence, limitations and rollback. Earlier entries below are historical.

## Original closeout

Installed and verified runtime f55e70a. Durable inputs, explicit work controls and review handoff fixes are complete. Clean validation passed 1,861 tests, build/typecheck and full fixture workflow. The installed mixed-provider demo created three files, passed six actual tests and reached native acceptance with six contributors. Restart restored saved inputs without replay. Profile IDs preserved; backup and previous package retained. See [final evidence](../evidence/stabilization-2026-11-12.md).

The table below records the original findings and closure requirements; blank-window root cause and personality evaluation remain open.

## Full-roster follow-up

Runtime1221787 supersedes selective participation: all15 completed meaningful assignments in both a live service test and an accepted installed native demo. Clean1,864-test validation passed. See [full-roster evidence](../evidence/full-roster-2026-11-12.md). The blank startup condition recurred and recovered through native interaction; its root cause and systematic personality evaluation remain open.

## Original audit and priorities

| Priority | Finding | Evidence / closure requirement |
| --- | --- | --- |
| P1 | Blank daily window despite window-loaded log | Observed on hybrid4655a28; recovered after foreground/keyboard interaction without restart. Cause unconfirmed. Require reproducible startup/visibility evidence; do not label recovered as fixed. |
| P1 | Captain request and pipeline inputs lost across app exit | Both blank after update. useDraft without workspace options uses sessionStorage. Move to existing durable workspace drafts, verify fresh-renderer restoration and visible persistence errors. |
| P1 | Advice button looks like the work launcher | Ask Luffy & crew dispatches localCouncil:start; editing is hidden in separate disclosure. Explicitly label advice versus file work and expose the build/test entry. Preserve separate approval boundaries. |
| P1 | Installed hybrid demo unfinished | Profile preserved17projects/109tasks/15profiles/10executions; live demo created three approved files and passed all six actual tests; final reviewer rejected missing approval/hash context. Preserve negative receipt and repeat with the corrected handoff before claiming acceptance. |
| P2 | Launch/readme guidance stale | README points to old launch paths and October reconciliation. Replace current instructions and link historical evidence. |
| P2 | Hybrid evidence closeout missing | Full1855-test validator, package and activation receipts exist; finish evidence document with installed outcome. |
| P2 | Personality quality unmeasured | Distinct persona instructions verified; consistent natural voice across real tasks is not established. Keep explicit evaluation backlog; no assertion that unique prompts prove quality. |
| P2 | Feature branch/integration outstanding | No push or merge authorized. Record clean branch and reviewable commits. |

## Durable input decision before implementation

Reuse workspace version1 and existing message drafts with project membership, optimistic revisions, bounded storage and visible failures. Captain request uses one draft; pipeline file selections plus provider policy share one JSON text draft per project to avoid four records per project. No database/schema migration or historical record replay. Invalid draft content must show recovery controls rather than silently replacing user input. Existing session text is a seed only when no saved draft exists. Save before starting inference. Preserve concurrent edits when clearing an advice request. A saved request never resumes work automatically.

Backups/rollback: existing stopped-profile backup before activation; preserve current profile on downgrade. Older binaries ignore these draft IDs but retain the existing supported workspace records. Validate with isolated fixture state, fresh renderer (session storage cleared), failed saves, and local-only policy restoration. Keep runtime and daily-app evidence distinct.

## Review handoff decision — 2026-11-12

The real installed demo exposed two distinct review contexts. Pre-apply review must assess complete proposed source without demanding unrun tests. Post-check review must receive the execution ID, applied paths/time, source SHA256 values and actual command receipt, together with the host-verified ordering and unchanged-source checks. These facts already exist; no persistence migration, new approval authority or model-granted acceptance is introduced. Deterministic regression asserts both contexts and preserves the final captain gate.

## Candidate verification

Focused regression:30 passing tests,0failed/skipped/cancelled (stabilization-focused-final.log). Hidden pipeline fixture restored request, paths, test subset and local-only policy after clearing session storage and reloading the renderer, then completed synthetic reviewed apply/check/accept. Draft hook tests cover migrated seeds, late replies versus newer saved/unsaved input, storage failure and explicit retry. Final clean validation passed 1,861 tests, build/typecheck and full fixture workflow; installed proof accepted six actual tests. See final evidence above; earlier 1,855-test baseline is not credited to these changes.

## Remaining follow-up

- Blank-window reproduction: record build identity/startup log, foreground/minimized/occluded state and whether the UI accessibility tree exists before/after restoring. Do not add automatic reloads or replay work; the observed recovery is not a root-cause fix.
- Personality evaluation: compare blinded real outputs for all15 characters across planning, disagreement, failure and success. Score distinct voice, useful role behavior and factual restraint; revise personas only against observed weaknesses. Current live Luffy/Ace outputs were generic, while Robin/Nami/Zoro supplied more role-specific details.
- Keep tracked Codex tasks, advice councils and the bounded pipeline separately labelled. Broader project/dependency installation remains outside this three-to-six-file workflow.
- Review/integrate the feature branch only with explicit merge authorization. Primary roadmap edits remain untouched.

Model-routing follow-up installed 2026-11-13: runtime567cff0 adds exact starting models and bounded Luffy-reviewed requests. Full1,877-test validation and real15-person switch demo passed; see [evidence](../evidence/model-routing-2026-11-13.md). Startup root-cause and personality-quality follow-ups above remain open.
