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
