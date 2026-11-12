# Local council integrity and portfolio comparison

Candidate: `0c7d7ee80d366a60bdd997052f132fed1c85bb27`, branch `codex/local-council-integrity-20261111`, based on installed smooth `48ba1a0`. Build ID: `93b23f0852a26b7e863c4062407d000947d9b3dffc6e36875fc705178ffc3286`; clean source at build. See [decision](../decisions/2026-11-11-local-council-integrity.md).

## Verified changes

Complete specialist reports reach review/synthesis or the council stops partial with the full reports retained. No middle-splicing. Model-declared context bounds and conservative UTF-8 input limits are enforced before inference. Narrow unsupported schedule/feedback/inspection patterns permit one bounded advisory correction, then fail. Final synthesis requires structured fields and exact supplied quotations. These checks do not prove factual or code correctness.

## Verification

- `npm ci --no-audit --no-fund`: passed.
- Full `npm test`: 1,809 passed, zero failed/skipped/cancelled, 1,779.274 seconds. Log `.sunny-full-test.log`. The run began before final contract edits and its file glob did not include the subsequently added contract test file. Do not represent it as an uninterrupted final-source run.
- Final focused contract/council/crew/transport tests: 88 passed, zero failed/skipped/cancelled, `.sunny-local-focused.log`; covers final runtime changes and new test file.
- Clean candidate `npm run build`: passed, including TypeScript, `.sunny-build-candidate-clean.log`.
- Full native UI fixture: 68 checks passed, `.sunny-dev/council-native-full/result.json` and `native-full.log`. Synthetic IPC, no live-provider proof.
- Dedicated native council fixture: passed, `.sunny-dev/council-native-capabilities/local-council-result.json`; synthetic model. Earlier final-fixture attempt failed because its mocked model omitted context capability; corrected the fixture to explicitly declare 32,768 and retained the failure directory.
- Windows directory package built. First CLI attempt misparsed `-c.directories.output`; corrected `--config.directories.output` succeeded. No application-code workaround.
- Contained exact-package startup: accepted, cleanup observed, `.sunny-dev/council-contained-startup/output/supervisor-result.json`. Initial driver attempt lacked required empty directories and failed before launch; corrected setup passed.
- Legacy `--smoke-test` failed with a renderer script exception on both candidate and unchanged installed smooth package, each using a separate empty profile. Logs `.sunny-dev/package-smoke.err` and `baseline-package-smoke.err`. Root cause not diagnosed; this check is not green and the identical top-level error does not establish identical underlying causes.

## Actual local model observations

Ollama `qwen2.5-coder:14b`, single-model sequential council, actual Hub/provider, isolated state, no generated code executed. Raw outputs under `.sunny-dev/portfolio-council/<run>/result.json`.

| Run | Result |
| --- | --- |
| `34db701d-7195-4cf0-8a85-a404897ff200` | Prompt-only version invented a two-week schedule despite the constraint; reviewer endorsed it. Semantic failure. |
| `8834ff21-7ef8-4bc9-b909-259e46d9ee6a` | Guarded free-text answer avoided dated schedules but still recommended generic planning meetings. Insufficient concrete value. |
| `e4dd2cd5-f131-4562-8eed-208028484aa5` | Structured answer completed in 138.226 seconds, preserved full context and exact supplied quotes. Recommended finalizing mockups; still generic. |
| `8775cd9e-8451-47c8-ba17-ba7fec04ed79` | Source-backed focus task completed in 143.905 seconds with full reports and labelled unexecuted checks. Concrete patch was wrong and rejected. |

The last run's Franky proposal tests whether `entrance.current` exists, rather than which control was activated. Both focus branches then resolve to `entrance.current`. Zoro's cross-review repeats it. The other Zoro contribution always chooses the doorway; Usopp's Explore assertions also select the doorway. Final synthesis names the correct high-level goal but does not repair this evidence. `integrityPassed` in the probe means completed transport/context stages, **not semantic acceptance**.

Codex independently implemented the portfolio fix in `my-portfolio` commit `ca13dba`: explicit doorway identity plus separate ref; original Explore and selected-map fallbacks retained. Production build and browser doorway/Explore return, browser Back from both, and map return passed. That is not a Sunny-executed implementation or a controlled benchmark of model quality.

## Installation and limits

251 files were copied and hash-verified in `%LOCALAPPDATA%/Programs/Sunny HQ/versions/0.11.0-council-0c7d7ee`. Activation is pending normal exit of the current app so its profile can be backed up consistently; daily profile and shortcuts have not yet been switched. The local activation script refuses to proceed while Sunny is running and retains the old version and shortcut/profile backups.

No push, merge, production deployment, saved-history rewrite or execution-gate change. Local council remains advice-only; supervised coding is still unavailable in this build. The fixed data flow and attribution do not make this model a reliable autonomous reviewer. Installation is a bounded local council update, not full reliability-release qualification.

## Follow-up: explicitly selected hybrid workflow

The user selected Codex for coding and Ollama for planning/advisory review. A fresh connection probe retrieved the actual Codex catalog. An isolated **ordinary single task**, through the real Sunny Hub and Codex provider, fixed the rejected focus reproduction using `gpt-6.1-sol`. Result: `.sunny-dev/hybrid-coding/8d141825-7c03-499d-868c-b71b612de92d/result.json`. The task finished; only `focus.cjs` changed; the original test file stayed byte-identical; four checks independently passed. No gate override, synthetic provider, automatic approval or supervised mission was used. This proves that bounded path, not autonomous multi-step crew reliability.

Added an **Open Codex coding draft** action after ready advice. It opens Franky's existing single-task workspace with the original user request, not the unverified model recommendation. A council-specific draft key preserves later user edits without overwriting unrelated drafts. Opening creates no task or supervised handoff; Start task remains explicit. Updated explanatory copy distinguishes individual Codex tasks from disabled automatic crew missions.

Build/typecheck passed (`.sunny-dev/hybrid-build.log`). Extended native council fixture passed (`.sunny-dev/hybrid-native/local-council-result.json`), verifying project/specialist selection, original-request-only transfer, no task creation, no supervised handoff and edited-draft retention. Screenshot `local-council-codex-draft.png` in that directory. Earlier full backend tests remain the baseline; they were not rerun for this renderer/fixture-only addition.

This follow-up is not yet packaged or activated. The staged `0c7d7ee` package predates the draft button. Current smooth app remains running; normal quit, profile backup and new candidate packaging/activation are outstanding. Broad legacy smoke uses obsolete `.deck-dialog` assumptions despite CommandDeck now supplying `onSelectCrew`; that is a source-supported diagnosis, not a repaired or passing test. Live approval replay/containment and final reliability admission also remain outstanding. Do not describe all issues as fixed.

## Activation completed

User explicitly authorized closing Sunny. The in-progress local council finished and displayed ready before closing; no coding task was active. Closed only the verified smooth-version processes (process stop, not a claimed graceful quit). Copied and hash-verified all 78 stopped-profile files, including SQLite WAL/SHM, to `%LOCALAPPDATA%/Sunny HQ Backups/20261111-232747-before-hybrid`. Read-only SQLite quick_check returned ok.

Clean source `9e32ea3ac8c776d5040dc91f70fd7332c466727b` built and packaged with build ID `9f84bcef183b5edc546fb62168825f6ddf7fd9641baf324a0b49be71feed0f53`. Exact package startup accepted with observed cleanup (`.sunny-dev/hybrid-contained-startup/output/supervisor-result.json`). Installed 251 hash-verified files in `%LOCALAPPDATA%/Programs/Sunny HQ/versions/0.11.0-hybrid-9e32ea3`. Both Start menu and desktop shortcuts were backed up, updated and verified; Start menu previously pointed to a different development package. Older versions retained.

Reopened the daily profile. Native window6163204 displayed the exact new installed URL, saved attention records and Portfolio room with Codex Connected. Startup diagnostics confirmed9e32ea3, clean source and window-loaded. The user began navigating the app during inspection; no new model task was launched. Receipt `.sunny-dev/hybrid-install.json`. The draft button has native fixture verification from the preceding section; live activation inspection confirms app/project startup, not a new daily-profile coding mission. Remaining legacy smoke and automatic crew release limitations above still apply.
