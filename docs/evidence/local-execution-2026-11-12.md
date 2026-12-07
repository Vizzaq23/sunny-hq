# Approved Ollama execution verification — 2026-11-12

Scope: user explicitly selected Ollama itself editing files and running checks, without Codex. Implementation commit `c00b95984253cc8f1b4ce34a886176d5e192017c`, branch `codex/ollama-execution-20261111`, isolated worktree `.sunny-dev/ollama-execution` under the main repository. The existing main checkout roadmap edit was preserved. No push, merge, cloud fallback, or supervised release-gate override.

## Delivered behavior

Crew local profiles prepare exact replacements against captain-selected existing source files. Review precedes applying edits. Project checks use existing npm scripts with an explicit native confirmation that includes pre/post lifecycle commands and the account-level execution consequence. Checkout reservations, source hashes, bounded context/output, cancellation and durable effect intent are enforced. Interrupted work is never replayed; uncertain effects retain their reservation. See [contract and usage](../guides/local-execution.md).

## Observed evidence

- Clean dependency installation with Node 24.18.0; Electron 44.4.3 installed through its bundled installer. Existing dependency install-script notices were retained. No dependency or lockfile change.
- Final focused regressions: **131 passed, 0 failed**, `.sunny-focused-final.log`. Includes real Hub persistence/shutdown, path/link rejection, unchanged independent tests, lost persistence after effects, checkout contention, changed package definitions and cancellation/unknown cleanup.
- Production build/typecheck passed. Clean package identifies source `c00b959`, build ID `a4bd03c5de4d739ef9b5c10c51c870fc6e0851d53140f4806c7141ee215e8baf`. No configured lint command was run.
- Real `qwen2.5-coder:14b` generated the addition fix in an isolated project. The initial independent check exited 1; after Sunny applied the narrowly authorized proposal, the unchanged check exited 0 with three assertions. No Codex call. `.sunny-dev/live-result.json` and `live-execution.cjs` retain the fixture and receipt. This trivial case establishes the execution path, not general coding competence.
- Native local-profile fixture passed review → keyboard approval → actual fixture-file write → synthetic check receipt. Compact layout and screenshots: `.sunny-dev/workflow-check/2026-11-12T04-48-03.380Z`. Local council fixture also passed, including opening Franky's local tools without creating a Codex task.
- Full native interface fixture: **68 checks passed**, `.sunny-dev/workflow-check/2026-11-12T04-51-22.292Z/result.json`, with its named check list in `.sunny-dev/full-ui.log`. These transports/model responses are synthetic.
- Exact final package startup accepted with cleanup observed: `.sunny-dev/contained-final/output/supervisor-result.json`. Archive JSON parses, changed desktop files match source, and 251 staged installation files match the final package hashes.
- A separate-profile launch of the final package logged `window-loaded` with the exact source/build identity. Manual desktop inspection could not proceed because the computer-use app-access request timed out. The owned test instance was stopped; this is not a claimed normal-quit test or a manual live click-through.

## Retained failure and correction

The first package exited before startup. Inspection found its archive package.json shifted by one byte and missing the final brace. Build-info metadata had been regenerated while packaging was still active. Preserved first-package/startup logs; rebuilt into `ollama-package-final` from fixed inputs, parsed archive metadata, checked source bytes, and repeated contained startup successfully. No runtime guard was weakened.

## Remaining activation checkpoint

The full npm test run completed: **1,826 passed, 0 failed/cancelled/skipped**, 1,960,807 ms (32.7 minutes), process exit 0. Receipts: `.sunny-full-tests.log` and `.sunny-dev/full-tests-exit.txt`. It began during final implementation; final focused checks above cover the finished source. It is not a pristine final-commit run. Daily Sunny remains `0.11.0-hybrid-9e32ea3`. New package staged at `%LOCALAPPDATA%/Programs/Sunny HQ/versions/0.11.0-ollama-c00b959`; shortcuts and daily profile are unchanged. Activation script `.sunny-dev/activate.ps1` refuses an open Sunny instance or missing passing suite/startup receipts, backs up and hashes the stopped profile, then changes only expected shortcuts. Old binaries are retained.


## Activated — 2026-11-12

User explicitly instructed the agent to quit Sunny. Read-only saved state showed no active tasks, councils, local chats or file operations. Stopped only processes whose executable and creation identity matched the installed hybrid version; this was a process stop, not a normal-quit claim. Activation verified 251 package files and backed up/hash-verified 79 profile files at `%LOCALAPPDATA%/Sunny HQ Backups/20261112-001810-before-local-execution`. Backup and daily SQLite quick_check both returned ok.

Updated and verified Start menu and desktop shortcuts to `0.11.0-ollama-c00b959`, retaining old binaries and shortcut backups. Reopened that exact executable; the main window title was Sunny HQ, and fresh startup diagnostics logged clean c00b959 with window-loaded at 2026-11-12T05:18:23Z. Read-only comparison preserved the IDs of all 13 projects, 109 tasks and 15 local profiles. Receipt: `.sunny-dev/install.json`. No new coding task was launched on the daily profile; earlier real-provider and native fixture evidence remains applicable.
