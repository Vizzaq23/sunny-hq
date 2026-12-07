# Crew instruction integration — 2026-11-30

Requested: review/install the shared fifteen-card package and automatically load the correct guidance without expanding Sunny's roles or safeguards.

Base: `33f7c26`, the documented installed-water lineage (application source `80daa27`). Isolated branch: `codex/crew-instructions-20261130`; worktree: `.sunny-dev/crew-instructions-20261130`. The primary checkout's existing Tailwind/roadmap changes and other worktrees are outside this change.

Package SHA-256: `68eeced15a4754da2849ba4898406eff299cba791e934835f68400570ed40cc1`. The fifteen original cards were read, compared with the current registry and installed byte-for-byte through the reviewed installer. No supplied script was run before inspection. Scope and rollback: [automatic instructions](../crew-instructions/README.md).

## Observed checks

- Node `v24.18.0`; clean `npm ci` completed. Existing dependency audit reported 12 vulnerabilities (7 moderate, 5 high); no dependency changes made. Electron's packaged binary required its existing install script after the clean dependency install.
- Windows installer/trust-boundary probes: clean install, identical rerun, conflicting card preserved, mismatched registry rejected, junction destination rejected, and hostile project card ignored. Six checks passed; `.sunny-dev/installer-checks.json` and `check-installer.cjs`.
- Focused integration: 156/156 passed, no skips/cancellations; `.sunny-dev/crew-focused.tap`. Captures actual Hub thread requests for all fourteen workers, legacy replacement and a delegated child; verifies the isolated reporter and fictional discussion. Existing local/council tests capture all fifteen generated system prompts and preserved preferences; the pipeline fixture traverses approved file application, actual fixture tests, review and explicit acceptance with synthetic model outputs.
- Focused safeguards: 92/92 passed; `.sunny-dev/crew-safeguards.tap`. Includes independent reviewer binding, replay, human approvals, local input budgets and guarded file execution.
- Production build/typecheck and generated-card freshness check passed; `.sunny-dev/build.log`.

Expected authority comes from the pre-existing registry, Hub/thread options, reviewer contract and approval tests, not from assertions in the downloaded cards. The compiler equality check establishes packaging consistency, not model quality. No live provider or model-quality improvement is claimed by these fixtures.

Full suite, native workflow, exact-package checks and installation receipts are recorded below when complete. No full-suite or daily-app activation claim is made by the focused results above.

## Combined release candidate

While verification ran, the installed shortcuts advanced to `0.11.0-swell-a58cef7`. The release candidate therefore carries `a58cef7` forward as `cab0a72` in `.sunny-dev/crew-instructions-release-20261130`, branch `codex/crew-instructions-release-20261130`. The first worktree was left unchanged so its ongoing full suite was not contaminated by the UI integration. Compared with the newer installed source, this release contains only the crew-instruction changes described above.

- Fresh clean dependency install and build/typecheck passed on the combined release; its actual Windows CRLF checkout also passes bundle freshness validation. The dedicated CRLF regression passed.
- Combined focused tests: 159/159 passed (`.sunny-dev/release-focused.tap`), including all crew integration cases and the water unit cases. Original additional safeguard suite remains 92/92.
- Full hidden Electron workflow passed on both the original candidate and combined release (`.sunny-dev/release-workflow/result.json`). Synthetic transport, no real provider execution.
- Actual packaged Electron/Node loaded all fifteen role cards from `app.asar` (`.sunny-dev/packaged-cards.json`). All 362 packaged source/dist files matched the combined source (`release-package-proof.json`). Contained exact-package startup passed with observed cleanup (`package-startup/output/supervisor-result.json`).
- Static comparison of the four runtime assembly owners against `a58cef7` found only five instruction insertions; after removing those insertions, their normalized source is identical (`authority-diff-check.json`). This complements the behavioral scope tests; it is not live-provider proof.
- Additional water pixel verification failed at `reduced motion freezes sea` on the combined release and on an unchanged `a58cef7` baseline. Both initial and fresh combined runs failed the same check. This existing visual-test limitation was preserved and disclosed; no renderer or assertion was changed to make it pass. The ordinary full UI workflow passed independently.

Combined package source: `cab0a728b036ba46c7787718cdac23c4922ab822`; build ID `ae9e8fc8a2a43cfda1025c97ecef94966ce34e921a98e858f462a339637d097d`; archive SHA-256 `e04005b05516e9043995a9ed3e55df092f83d21880e13a2085218761a9bc9be2`.

## Completed verification and installation

The broader `npm test` run on the original integration candidate completed in 2,195,308.6 ms: **1,975 passed / 1 failed / 1,976 total**, zero skipped/cancelled (`.sunny-dev/full-tests.tap`, copied unchanged from the original worktree). The sole failure was `checkpoint rejects generation change across completed-check durability`, where Git reported Permission denied writing a temporary fixture object. The exact test passed on fresh candidate and unchanged-baseline runs (`checkpoint-rerun.tap`, `checkpoint-baseline.tap`). This is a completed non-green broad run with successful isolated reruns, not one pristine green run. The later combined release and project-specific wording passed **159/159** focused tests (`release-focused-final.tap`); the full broad suite was not repeated after those final changes.

Final review additionally scopes Sunny-specific paths, tooling and visual examples to Sunny assignments; other projects retain their own contracts and identity. Final packaged source is `0d9d6ccd440460c0fbabf00d5e9aa3584b3d2c65`, build ID `0a77dd88404857a5f92927ec199264b7ea200b543a6aaeb9db6fe8ffa7c1813e`, archive SHA-256 `961a84aa75594701146299c5846618534ff626a7bee6e9f91335632aa0aaf3ce`. This supersedes the initial combined package above. Final source/dist equality, actual packaged card loading and contained startup were rerun successfully (`release-package-proof.json`, `packaged-cards.json`, `package-ready-startup/output/supervisor-result.json`).

Installed side by side at `%LOCALAPPDATA%/Programs/Sunny HQ/versions/0.11.0-crew-instructions-0d9d6cc`; all **251 installed files** were hash-verified. Both Start Menu and Desktop shortcuts now point to it. The prior swell package remains available and original shortcut files are backed up in `.sunny-dev/shortcut-backup`. Installation receipt: `.sunny-dev/install.json`.

The existing Sunny process was deliberately left running. **Choose Quit from Sunny's tray menu, then reopen from either shortcut to activate the new version.** Start a new connected crew conversation to receive the card; existing provider threads retain their original instructions. No historical mission was replayed or auto-accepted.

Read-only before/after snapshots verified unchanged saved crew models, skills, personal instructions, application settings and REA configuration; all **20 project IDs, 112 task IDs and 12 pipeline IDs** were retained (`profile-preservation.json`). No profile migration or live-data restore occurred. No push, merge, hosted CI or live-model quality proof. The inherited water pixel-test limitation above remains unresolved.
