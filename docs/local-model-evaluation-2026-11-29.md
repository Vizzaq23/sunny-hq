# Local inference settings and Sunny regression evaluation — 2026-11-29

Scope: local crew advice, council replies and Ollama pipeline generation. Base is installed dashboard source `c8c7fd5`; work is isolated on `codex/local-model-eval-20261129`. No model training, cloud inference, schema migration or saved crew-profile change is part of this source change.

## Decision

Use one capability-based request policy. Preserve explicit `think:false` only when `/api/show` advertises boolean false. For a thinking model without that control, reserve 6,144 additional generation tokens because `num_predict` also counts reasoning. The ordinary final-answer allowance remains 2,048 (pipeline callers retain their own allowance). Temperature is zero across these local routes. Chat and each council reply have a four-minute deadline, matching the existing pipeline stage limit.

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

Raw protocol, requests, responses, patches, controls, TAP and metrics are in `C:/Users/Quintin/Documents/Codex/2026-11-29/sunny-local-evaluation/`. Results and release status will be recorded after the run completes.
