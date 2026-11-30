# Sunny UI simplification — 2026-11-30

Scope: existing interface refinement on `codex/ui-simplification-20261130`. Base `3f08f13` retains the installed REA/deadline runtime fixes; cherry-picks `92b964b` and `23e8d26` retain the concurrent bug-loop dependency and baseline-check fixes. The primary checkout was left untouched. No install, provider call or daily-profile mutation.

## Findings and changes

| Priority | Observed problem | Change |
| --- | --- | --- |
| High | Home repeated the same destinations in its header, three promotional cards, ship controls and instruction sidebar. Work started below a large scene. | Removed promotional cards and course instructions; moved work ahead of the retained ship; kept one primary header action. |
| High | Entire user prompts could dominate work cards. | Two-line visual summaries, full accessible action labels and full text in the existing selected-run view; show three records initially with Show more. Errors and review instructions remain visible. |
| High | Empty voyage chrome occupied space without a selectable mission. | Omit it only when neither context nor missions exist. Historical/unavailable context stays visible. |
| Medium | Repeated header slogans, large hero banners and oversized captain artwork delayed controls. | Shorter page copy and compact banners across Projects, Crew, Settings, Library and News. Smaller Luffy poster and Morgans blimp; existing art retained. |
| Medium | Search/filter controls, infrastructure, accepted results and idle build setup competed with the main action. | Native disclosures retain keyboard access; existing pipeline records remain expanded. |
| Medium | Luffy's composer repeated its title and a long explanation of implementation. | Removed promotional copy; brief advice-versus-file-work distinction; retained approvals, saving/error feedback and model setup. |
| Medium | Global companion and captain buttons repeated local actions. | Companion remains in Ship and Settings; captain action retained where there is no equivalent local action. |

The Island and ship world retain their spatial controls and task projections. No decorative motion was added. Runtime, model bindings, persistence schemas, IPC and approval logic were not edited by the UI change.

## Evidence and checks

- Clean `npm ci` with Node 24.18.0; production build including TypeScript passed. Vite still reports its existing large-chunk warning.
- 26 focused tests passed: Captain's Watch, work navigation, result status, imported history UI and workspace drafts.
- Hidden Electron `--simplicity-audit` covers eleven main destinations at 1440×900 and 390×844, selected-run opening and return focus, stale/missing records, storage recovery, dark/light inspector contrast, 320/390/768 layouts, 200% zoom and both reduced-motion settings. It also opens the exact project's composer and reopens a draft after navigation at both primary sizes. Transport/data are explicitly synthetic.
- Hidden Electron `--studio-captures` passed crew/tool searches, selected-project tool invocation, draft preservation, desktop/laptop/phone views, ship/crew alignment and wanted-poster zoom. This does not launch a real provider or prove a production tool connection.
- Additional `--agent-pipeline-only` execution check failed before awaiting-apply: the synthetic model in `desktop/local-crew-smoke.cjs:20` could not parse its JSON prompt (`Unexpected non-whitespace character after JSON at position 56`), followed by a UI wait timeout. Runtime source was not changed to bypass this. A clean baseline reproduction was not run, so this is an unresolved fixture/integration failure, not a proven pre-existing failure. Receipt: `.sunny-dev/pipeline-simplicity-check/result.json`.
- `npm test` was stopped incomplete after 212 passing tests, with no failure recorded at that point. The sequential suite was dominated by slow unrelated checkpoint fixtures. No full-suite green claim.
- Impeccable detector on changed targets returned no findings. Broader existing component styles report 12 accent-border warnings; state cues and themed poster edges were not indiscriminately removed.

Audit confidence (0–4, limited to observed scope): accessibility 3 (keyboard/focus/contrast checks; no screen reader), responsiveness 3 (eleven top-level screens and selected flows; not every dialog), theming 3 (dark screens plus light/dark review checks), performance 2 (no new dependency; existing chunk warning; no new benchmark), integrity 3 (fixture contracts and authority preserved; live providers not retested).

Screenshots and receipts are in `.sunny-dev/simplicity-release-check/`; broader studio evidence is in `.sunny-dev/studio-verified/`. Review every screenshot as fixture data, not real completed work. External app links and real model inference were not exercised by this UI-only pass. The source-reference browser destinations were inspected as documented in `REFERENCE-REVIEW.md`.

## Rollback and remaining validation

Revert the UI commit to restore the prior presentation. The two prerequisite runtime cherry-picks are separate and should remain. No data migration is needed. Full backend suite, installed-app validation, live-provider work and user acceptance remain separate gates. No push, merge or install was performed.


Selected final captures (synthetic data): [desktop 1440×900](evidence/ui-simplification-2026-11-30/home-desktop.png), [phone 390×844](evidence/ui-simplification-2026-11-30/home-phone.png), [crew](evidence/ui-simplification-2026-11-30/crew-desktop.png). [Final UI receipt](evidence/ui-simplification-2026-11-30/result.json).
