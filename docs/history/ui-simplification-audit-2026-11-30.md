# Sunny UI simplification — 2026-11-30

Scope: existing interface refinement on `codex/ui-simplification-20261130`. Base `3f08f13` retains the installed REA/deadline runtime fixes; cherry-picks `92b964b` and `23e8d26` retain the concurrent bug-loop dependency and baseline-check fixes. The primary checkout was left untouched. No install, provider call or daily-profile mutation.

## Findings and changes

| Priority | Observed problem | Change |
| --- | --- | --- |
| High | Home repeated the same destinations in its header, three promotional cards, ship controls and instruction sidebar. Work started below a large scene. | Removed promotional cards and course instructions; moved work ahead of the retained ship; kept one primary header action. |
| High | Entire user prompts could dominate work cards. | Two-line visual summaries, full accessible action labels and full text in the existing selected-run view; show three records initially with Show more. Errors and review instructions remain visible. |
| High | Empty voyage chrome occupied space without a selectable mission. | Omit it when no mission is selected and no missions exist. Historical/unavailable mission context stays visible. |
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


Selected final captures (synthetic data): [desktop 1440×900](../evidence/ui-simplification-2026-11-30/home-desktop.png), [phone 390×844](../evidence/ui-simplification-2026-11-30/home-phone.png), [crew](../evidence/ui-simplification-2026-11-30/crew-desktop.png). [Final UI receipt](../evidence/ui-simplification-2026-11-30/result.json).


## Every-page follow-through

The user corrected the scope: the initial home/shared-chrome pass did not satisfy a whole-app simplification. The continuation inspects and simplifies the task content and inner panels, not only page introductions. The same Paulcodes nested-navigation and Linear list/selected-detail observations from the live reference review guide this continuation. The current local guide and refreshed global/repository instructions were reread during work.

| Surface | Main task and simplification | Verification |
| --- | --- | --- |
| Home / Luffy | Start or inspect work; retained compact queue and one primary entry; supporting setup stays disclosed. | Project-specific draft reopened at both sizes; exact-run navigation and focus. |
| Crew | Find a specialist; poster thumbnails beside readable names/roles replace oversized vertical cards. | Search from the studio fixture; roster and four profile sections at both sizes. |
| Crew profiles | Inspect work, memories, relationships or local setup; remove repeated explanation and group optional skill/output detail. | Overview, Memories, Relationships, Local profile rendered at both sizes; dialog close retained. |
| Projects | Choose a project; compact rows with state and actions replace tall cards. | Workbench and Luffy project selection. |
| The Sunny | Monitor crew; existing station/activity/run tabs retained, repeated wording shortened. | Desktop/phone deck and crew-room entry. |
| Island | Choose a destination; shorter instruction and discoverable crew directory. Existing map and place identities retained. | Desktop/phone map; project-room entry. |
| Project room | Inspect project activity; disclose history, open unseen signals, preserve health/check evidence. | Signals/history opened at both sizes; fixed dark-mode panel contrast. |
| Missions / review | Review existing work or create a mission; new brief is a disclosure when records exist; compact mission selector rows. | Existing review-table fixture: criterion identity, missing/stale evidence, no automatic acceptance, keyboard refresh, narrow layout and 200% zoom. |
| Inbox | Find a request; search/filter and imported history disclosures remove repeated blocks. | Both sizes; existing lane/navigation tests. |
| Library | Find and open a note; shorter empty state and bounded browser panel keep editor reachable. | Two known fixture results, selected Launch Notes opened at both sizes. |
| Tools | Launch a tool in its selected project; previous search and infrastructure grouping retained. | Existing selected-project tool-routing fixture plus both sizes. |
| Settings | Change one category; Experience remains visible, Local crew/Codex/App investigation/Data groups expand individually. | Four groups opened at both sizes; corrected layout to a single readable column. |
| Morgans | Read/import news or generate a report; sources and briefing options move beneath the main content. | Main page and expanded options at both sizes. |
| Workbench / ten crew rooms | Write/review first; conversation is the default with an explicit Crew room switch. Artwork and room actions remain available. | All ten specialists in conversation and room layouts at desktop and phone sizes. |
| Files / Git / Terminal / Preview | Inspect one tool at a time; preserve existing tabs, stack Git controls above diff on phones and correct dark surfaces. | Four tabs at both sizes; synthetic Git file selection/diff; terminal fixture explicitly says no shell is running. |
| Captain's log | Inspect selected evidence and find work; remove duplicate heading decoration and initially show six queue records with Show more. | Open at both sizes; existing goal/navigation/status tests. |
| Franky's workshop | Observe selected work and use its real controls; preserve visual stage, remove repeated banner label. | Reachable workshop capture; no simulated work presented as a real execution. |
| Desktop companion | Move/resize/restore the ship; existing four compact, labelled controls already fit the task and were retained. | Separate companion render and four accessible toolbar labels. Native OS effects not executed. |

The continuation adds `task-surfaces.css` for these layouts, with no new dependency or art replacement. Restored dark contrast in project room panels, Git and scheduled runs; kept review evidence and actionable error messages intact. Pinned One Piece art and fonts take precedence over generic minimalism.

Final-source build passed (source fingerprint `0871ba74e3660c2372bc8de46c9fddf4ea96744fa96aee10c683c229cb5e284b`). 49 focused regression tests pass. Hidden `--whole-ui-audit`, `--surface-details-audit` and `--review-table` receipts are under `.sunny-dev/whole-ui-final`, `.sunny-dev/surface-details-finished` and `.sunny-dev/review-whole-final`. Final scoped captures include the corrected Settings widths and dark Git branch label. The whole audit uses a five-minute fixture watchdog because it captures both layouts for ten rooms plus all pages; ordinary fixture limits remain unchanged.

These are synthetic UI checks, not live provider, Git commit, shell-command, publishing or external-link execution evidence. Existing full-suite incompleteness and pipeline mock JSON failure above remain unresolved; no full green release or installation claim. Screen readers, physical touch devices, every dialog error permutation and live external destinations remain untested. Initial fixture-helper disclosure toggling was corrected; previously unsupported Git/terminal IPC was replaced with explicitly scoped synthetic UI data rather than running native tools.

Current whole-app captures: [Settings desktop 1440×900](../evidence/ui-simplification-2026-11-30/settings-groups-desktop.png), [Crew phone 390×844](../evidence/ui-simplification-2026-11-30/crew-compact-phone.png), [Projects desktop](../evidence/ui-simplification-2026-11-30/projects-compact-desktop.png), [Git phone](../evidence/ui-simplification-2026-11-30/git-dark-phone.png). Receipts: [whole app](../evidence/ui-simplification-2026-11-30/whole-app-result.json), [inner panels](../evidence/ui-simplification-2026-11-30/surface-details-result.json), [review](../evidence/ui-simplification-2026-11-30/review-result.json). Final Impeccable detection includes the new stylesheet and returns no findings.

Concurrent continuity note: the vault records a later water installation based on 80daa27. This UI candidate is based on 3f08f13 plus the two documented bug-loop cherry-picks; it does not include that later water branch or the separate coding-worker candidate. Reconcile against the actual installed source before packaging. This pass does not alter the installed app.

## Palette correction after visual feedback

The user rejected the uniform blue fill, pale outlines and highlights behind text. Corrected the shared dark theme to charcoal canvas (#111315), elevated neutral surfaces (#1b1e22), warm white text and quiet borders. Rust is reserved for primary actions and enabled toggles; brass accents connect the controls to Sunny's artwork. Removed background fills from Settings rows, message copy and work-status labels. Ordinary page headings use the existing Barlow face; character names and themed world headings retain Bangers. Art, runtime, model bindings and behavior are unchanged.

This continues the firsthand [Paulcodes sidebar](https://www.tiktok.com/@paulcodes4/video/7708661722428476692) observation of a restrained navigation ground and [Linear](https://linear.app/) public task demonstration's emphasis on work content. The palette is an original Sunny adaptation, not a copied creator design. Final desktop Settings and phone Crew screenshots were visually inspected; active toggles remain distinguishable and Git branch/diff text stays readable. New screenshot names use the palette prefix in the existing evidence directory.

Final build/typecheck passed, source fingerprint be03f2d8c1a1e69c607163b279bdb93864d28f2083f6ee33ec76781832d7ec02. Final surface-details fixture passed. The initial detail run overlapped the build and timed out loading a workbench; it is invalid evidence and retained under .sunny-dev/palette-details. Subsequent runs began after build completion. Impeccable detector on all three changed stylesheets reports no findings. Earlier full-suite and pipeline-fixture limitations remain; this CSS-only correction does not claim a new full-suite pass, live-provider proof or installed-app update.

The whole-app palette audit passed all35 groups on fingerprint31700963 (all11 main pages, both sizes, all10 workspaces, profile/settings disclosures, saved drafts, keyboard/focus/zoom/reduced-motion checks). The last refinement removes the remaining cream background from the workspace layout switch; its affected tool flow is rechecked in the final surface fixture. Contrast was also checked independently from the declared palette: secondary text #b9bec3 on #1b1e22 and status text #e7ac93 on #111315 exceed 4.5:1 under WCAG relative luminance.
