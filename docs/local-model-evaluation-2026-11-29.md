# Local inference settings and Sunny regression evaluation — 2026-11-29

Scope: local crew advice, council replies and Ollama pipeline generation. Initial base was dashboard source `c8c7fd5`; the concurrently installed UI refinement `414ab75` was carried forward unchanged; work is isolated on `codex/local-model-eval-20261129`. No model training, cloud inference, schema migration or saved crew-profile change is part of this source change.

## Decision

Use one capability-based request policy. Preserve explicit `think:false` only when `/api/show` advertises boolean false. For a thinking model without that control, reserve 6,144 additional generation tokens because `num_predict` also counts reasoning. The ordinary generation allowance remains 2,048 (pipeline callers retain their own allowance). Mandatory reasoning raises the combined cap to 8,192; Ollama does not guarantee any portion remains for a final answer. Temperature is zero across these local routes. Chat and each council reply have a four-minute deadline, matching the existing pipeline stage limit.

Keep the existing route context ceilings: 16,384 for chat/pipeline and 32,768 for council, capped by declared model context; missing metadata falls back to 16,384. Count the entire serialized message list in UTF-8 and reserve generation plus 512 template tokens before inference. Oversized requests fail explicitly; do not silently trim memories, history or the assignment. Hidden reasoning is never saved as an answer. Existing cancellation, incomplete-response rejection and no-automatic-retry boundaries remain.

Alternatives: always disabling thinking can request an unsupported control; model-name heuristics drift; unbounded output or context increases memory and latency. This bounded policy may reject more long requests on mandatory-reasoning models. It does not make a weak model qualified for coding. Rollback: revert the shared helper and its three call sites/deadline changes; no data restore needed.

## Evaluation protocol

Five downloaded local models, one attempt each on four tasks. Fresh stateless calls, temperature zero, 32K context for comparison, 2K answer allowance plus 6K only for mandatory reasoning. Preload separately; report Ollama total minus load duration and generated tokens / generation duration. GPU/CPU is Ollama's placement report, not measured utilization. Timings are indicative on a shared desktop: source validation/build overlapped some inference, so this is not a controlled hardware purchasing benchmark.

Coding responses use an identical JSON exact-substring edit contract, applied without human repair. Models see only the pre-fix target and, for routing, the pre-fix crew registry dependency. Fixes/tests are withheld. Each scored model/task gets a disposable detached worktree. No model-generated commands are executed. A four-minute timeout is a failed delivery, not a passing patch. This differs from the earlier raw-patch 8K experiment, so it is not a causal test of settings alone.

| Task | Fix commit | Hidden regression suite | Pre-fix control | Reference control |
| --- | --- | --- | --- | --- |
| Recovery window cleanup | `98f1e15` | `tests/recovery-reader-ipc.test.cjs` | 6/7 | 7/7 |
| Eligible crew routing | `39aeb84` | `tests/jev-context.test.cjs` | 11/13 | 13/13 |
| Recalled-work assignment (repeat calibration) | `3ebdd6d` | `tests/journey-provider.test.cjs` | 0/4 | 4/4 |

Fourth task: propose a bounded Sunny model-selection change from a supplied objective, respecting identities, sessions, no cloud/training/deployment and evidence limits. Score through Sunny's actual synthesis renderer and constraint checker, then inspect content. Contract success is not proof of factual correctness or an implemented feature.

Separate integration task, declared before running it: all five models receive the new settings helper through the actual `LocalCrew.contribute` service with Franky's same default guidance and isolated in-memory state. Predict three metadata cases and one input-overflow case as JSON (10 field assertions). One call each, no feedback or repair. This is source comprehension and real adapter compatibility, not another bug-fix qualification. It does not access or save daily conversations.

Raw protocol, requests, responses, patches, controls, TAP and metrics are in `C:/Users/Quintin/Documents/Codex/2026-11-29/sunny-local-evaluation/`. The completed model comparison is recorded below; release validation is recorded separately.

## Adapter format finding

The initial integration run uses the `4fe5f66` adapter. Its evidence instruction demanded prose quotations even when the caller requested JSON-only fields without a quote field. Score its embedded JSON content separately from strict format compliance; do not mislabel this prompt conflict as inability to read code. A separate prompt-clarification experiment still produced fenced output for both tested models and reduced Gemma content accuracy from 10/10 to 6/10; Qwen 14B remained 7/10. That wording change was reverted, not shipped. The raw supplemental calls are retained as negative evidence, not counted as benchmark successes. Free-text advice is not a strict JSON transport; structured pipeline/council routes already use schemas.

## Model results

| Model | Recovery | Crew routing | Journey | Bugs fixed | Source reading |
| --- | --- | --- | --- | --- | --- |
| gemma4:12b | 6/7 | 11/13 | 0/4 | 0/3 | 10/10; strict JSON no |
| deepseek-r1:8b | Incomplete answer | Incomplete answer | Incomplete answer | 0/3 | 9/10; strict JSON no |
| deepseek-coder-v2:16b | Non-unique or missing exact edit | 11/13 | 0/4 | 0/3 | 2/10; strict JSON no |
| qwen2.5-coder:14b | 6/7 | 11/13 | 0/4 | 0/3 | 7/10; strict JSON no |
| qwen2.5-coder:32b | 6/7 | 5/13 | 0/4 | 0/3 | 6/10; strict JSON yes |

These are zero fully fixed bugs across 15 one-shot patch attempts. Recovery and routing already passed 6/7 and 11/13 tests before any patch; those passes are not improvements. Qwen 32B introduced a missing `crewBinding` import and regressed routing to 5/13. R1 exhausted all 8,192 tokens without a final patch in each coding case. No generated patch was repaired or shipped.

Source reading is one case with ten requested fields. The content score strips surrounding prose/fences only, with no repaired field names, structure or values; raw strict-format failures remain in the receipts. R1 put the correct overflow conclusion inside the mandatory case rather than at the requested root. DeepSeek Coder misplaced several fields and invented a mandatory output budget of 8,608. Gemma got all ten fields right but was verbose. The separate prompt experiment below showed that this result is prompt-sensitive.

Practical interpretation: Gemma is the most promising of these five for reviewed explanations of supplied code. R1 can provide slow analysis but is a poor bounded patch worker here. Qwen 14B remains an inexpensive drafting candidate requiring checks; neither DeepSeek Coder nor Qwen 32B demonstrated an advantage worth changing bindings for. None is qualified by this small test to implement Sunny changes autonomously. The tests do not measure a multi-turn tool-using coding agent, training benefits, or Mac performance.

All five planning replies passed the JSON/evidence validator, but human review found weak plans: Gemma overfit routing to the toy trim test; R1 rejected a supplied fact; DeepSeek Coder invented a distinct Sunny model; Qwen 14B listed user constraints as rejected claims; Qwen 32B offered investigation rather than an implementation slice. Machine format success was not counted as useful planning.

### Measured turns

Order in each cell: recovery / routing / journey / synthesis. Seconds exclude model loading; throughput includes hidden reasoning. See the artifact `report.md` for all 25 individual measurements and GPU placement.

| Model | Seconds | Generated tokens/s | GPU / CPU placement | Source-reading seconds |
| --- | --- | --- | --- | --- |
| gemma4:12b | 8.0 / 8.0 / 9.2 / 13.2 | 29.0 / 34.9 / 30.8 / 26.2 | 100% / 0% | 27.5 |
| deepseek-r1:8b | 142.6 / 140.0 / 143.1 / 68.2 | 57.8 / 59.6 / 58.6 / 66.1 | 100% / 0% | 100.6 |
| deepseek-coder-v2:16b | 11.4 / 29.3 / 30.6 / 8.3 | 23.9 / 9.8 / 8.5 / 30.6 | 98% / 2% | 24.7 |
| qwen2.5-coder:14b | 7.5 / 15.0 / 16.3 / 7.1 | 30.1 / 16.4 / 14.5 / 33.2 | 100% / 0% | 7.9 |
| qwen2.5-coder:32b | 34.1 / 101.4 / 81.7 / 45.7 | 3.9 / 3.6 / 3.5 / 4.2 | 54% / 46% | 47.7 |

### Final validation and installation — 2026-11-29

Clean `npm ci`, build/typecheck, all 132 focused local-provider/council/pipeline checks, and exact-package contained startup passed. Five packaged runtime modules matched source and all 251 installed package files were hash-verified. The broad `npm test` completed with **1,936/1,937 passing**, one failure and no skipped/cancelled tests. The failing test was `main routes ordered-control exactly once before ordinary bootstrap imports or readiness`: `Unexpected ordinary bootstrap import: ./claude-coordinator.cjs`. A fresh targeted run reproduced it on the unchanged installed baseline; see `baseline-packaged-control.tap`. This is not an all-green release. The broad run began during implementation; focused tests, build and packaged startup were rerun after the final runtime edits.

Installed runtime source is `691ab032b07e8330851bea8648ba9523491a9947`, build `4b88792c49983349e2a8d82560f03dd5c7567d0600ba16e85819647c5e232f2c`, at `C:/Users/Quintin/AppData/Local/Programs/Sunny HQ/versions/0.11.0-local-models-691ab03`. The Start Menu shortcut was updated and read back successfully. The current dashboard414ab75 process was deliberately left running: **quit and reopen Sunny from the Start Menu to activate these settings**. The previous release remains available, with the old shortcut and an integrity-checked SQLite backup at `C:/Users/Quintin/AppData/Local/Sunny HQ Backups/before-local-models-691ab03`. To roll back, restore that shortcut; no database migration or restore is needed.

REA configuration and all saved local model profiles were verified unchanged. Primary checkout HEAD, branch, status, index and all eight pre-existing modified/untracked file hashes match the starting receipt; no disposable evaluation worktrees remain. Changes are isolated on `codex/local-model-eval-20261129`; no push or main merge occurred. Final documentation is committed separately from packaged runtime source. Evidence includes `full-tests.tap`, `focused-final.txt`, `shipping-startup-evidence/supervisor-result.json`, `shipping-package-source-check.json`, `install-receipt.json`, and `final-preservation.json` in the artifact directory.
