# Dashboard reference refinement — 2026-11-29

Branch: `codex/dashboard-reference-20261129`, isolated worktree `.sunny-dev/dashboard-reference-20261129`, based on `05945de` (the consolidated November 25 upgrade). The primary `codex/install-tailwind` checkout and its existing changes are preserved. No installation, push, merge, provider execution or production-profile changes.

## Reference and implementation

Read the signed-in [Project Reference Guide](https://chatgpt.com/library?file_id=libfile_fde3_f-58971c386188819198502db9a26f7729_91ca4dc3d4888191bdc3453c354de996), including the Paulcodes catalogue and Sunny recommendations. It is the user's master reference, not an executable specification. Its TikTok descriptions are explicitly caption/partial-frame evidence; this pass does not claim fresh video playback or recovery of those creators' component source.

- [Curved Sidebar](https://www.tiktok.com/@paulcodes4/video/7708661722428476692): adapt the persistent, rounded selection cue to Sunny's existing room navigation. Preserve the current routes and responsive menu instead of replacing navigation behavior.
- [SWARM](https://www.tiktok.com/@jp.middleton/video/7709187734476311839): adapt portrait + mission + readable status to Captain's Watch. Cards use existing `captainWatch` records and `CrewBadge` artwork. The listed owner is the existing record's crew member, not a newly inferred active specialist.
- Paulcodes' warm dashboard grouping and the guide's Impeccable typography/spacing guidance: distinguish the primary Luffy shortcut, secondary destinations and work evidence. Existing Aceternity Bento components remain in use. Original CSS; no paid source copied or new component dependencies.

`src/dashboard-refinement.css` scopes the visual changes to the existing shell, Home, Watch and project cards. Cards use a three/two/one-column layout; status text remains explicit. The existing actions, filtering, exact-run inspection, focus restoration and both motion preferences are retained. No schema, lifecycle, authority or sprite geometry changes.

## Validation

Node 24.18.0. Clean `npm ci` passed; Electron's locked installer was run separately because the binary was absent after dependency installation. Production build/typecheck passed; the existing large-chunk warning remains. Impeccable's manual detector returned no findings for the UI sources; rendered checks remain the visual evidence.

The extended `desktop/agent-desktop-smoke.cjs` checks populated crew cards, attention-label contrast, both themes, 320/390/768px layouts and minimum 44px action targets in addition to its existing run binding, focus, 200% zoom and motion checks. Synthetic IPC only; no live-provider or installed-app claim.

Full `npm test` completed with **1,930 passed / 2 failed / 1,932 tests**, no cancellations or skips, exit 1 (1,710 seconds). Log: `.sunny-dev-test.log`. The failures were the temporary Git fixture permission error (`git add .`, unable to write `.git/objects`) in `checkpoint-journey-faults.test.cjs`, which passed on isolated rerun, and the unchanged packaged-control bootstrap mismatch reproduced on the base. This suite is not green. Full presentation, fixture and documentation diff reviewed; `git diff --check` passed. Neither failure justifies changing unrelated runtime behavior in this presentation pass.

## Rollback

Revert this presentation change (the CSS import/file and Watch portrait markup) and its fixture additions. No migration or daily-data restore is needed. Review this source candidate before any separately authorized release.

### Verified UI receipts

- `.sunny-dev-build-final.log`: build/typecheck passed; build ID `c0db30d8b5b0ec17daaf915f43454b901a862ad24c3565411dcfaa6a0ff8c677` (source 05945de plus local changes).
- `.sunny-dev/reference-full-reviewed/result.json`: full hidden Electron workflow passed, process exit 0. Earlier full attempt rejected the intentionally changed primary Bento color; the fixture now checks the primary sea-teal card and secondary dark card separately. The failed receipt remains in `reference-full-final`.
- `.sunny-dev/reference-watch-reviewed/result.json`: 18 Watch checks passed, process exit 0. Includes native keyboard opening/return, stale/missing-run binding, 200% zoom, both reduced-motion settings and added palette/phone checks.
- `.sunny-dev-focused.log`: 32 Watch/deck/room/mission-projection regressions passed.
- `.sunny-dev-permission-rerun.log`: the exact predecessor-durability test passed on isolated rerun (1/1). No source or permission change was made for the rerun. This does not erase its first failure or establish the cause of the transient filesystem denial.
- Baseline reproduction: `node --test --test-name-pattern='main routes ordered-control exactly once' tests/packaged-control.test.cjs` fails on unchanged `05945de` in the master-upgrade worktree with `Unexpected ordinary bootstrap import: ./claude-coordinator.cjs`. The dashboard candidate has the same failure; neither the bootstrap nor that test was changed here.

Reviewed captures: [Watch light](dashboard-reference-2026-11-29/watch-light.png), [Watch dark](dashboard-reference-2026-11-29/watch-dark.png), [Home shortcuts](dashboard-reference-2026-11-29/shortcuts-light.png), [320px layout](dashboard-reference-2026-11-29/watch-320.png). Project captures and additional intermediate widths remain in the native receipt folder. These are synthetic fixtures, not real tasks or installed-app screenshots. Physical touch and a screen reader were not tested.

## User correction: cleaner palette and Paulcodes components

The user rejected the warm palette and explicitly requested the collected TikTok components. The signed-in guide was re-read: Paulcodes Dashboard V22 informs white/blue surfaces and card hover feedback; Glassy Navigation Tabs V10 informs the grey grouped Watch filter track. See the exact links in `docs/REFERENCE-REVIEW.md`. Caption-level guide evidence, not recovered creator source. Original CSS; no new dependency.

White/cool grey/slate replace cream/teal/gold across the Home canvas, navigation selection, mission strip, harbor controls, logbook chrome and cards. Original artwork stays colored. Hover and keyboard focus share a border emphasis; no motion added. Existing authoritative status text remains.

Build/typecheck passed (`.sunny-dev-palette-build.log`, build ID `f95770103375cec85f01951c24c930ba0d54575aedb0914fb3d86bcf79bdacdb`). Updated full hidden Electron workflow passed, exit 0 (`.sunny-dev/palette-components-full/result.json`); all 18 Watch checks passed, exit 0 (`.sunny-dev/palette-components-watch/result.json`). Reviewed both appearances and 320px screenshot. The earlier full unit-suite result above remains the latest broad run; it was not repeated for this CSS-only refinement and palette assertion update. Whitespace-only EOF normalization followed the build; rendered styles unchanged. Diff checked and reviewed.

Current previews superseding the warm version: [clean light](dashboard-reference-2026-11-29/clean-watch-light.png), [clean dark](dashboard-reference-2026-11-29/clean-watch-dark.png), [clean 320px](dashboard-reference-2026-11-29/clean-watch-320.png). Local candidate only; not installed, pushed or merged.

## Direct video refinement

Following the user's clarification, actually viewed the original V22 and V10 videos; observations and caption discrepancy are recorded in `docs/REFERENCE-REVIEW.md`. Applied rounded softly lit tabs, subdued count badges and panel highlights as original CSS. Production build/typecheck and 18 hidden Watch checks passed (exit 0); receipts `.sunny-dev/video-reference-build.log` and `.sunny-dev/video-reference-watch/result.json`. Reviewed the [new dark preview](dashboard-reference-2026-11-29/video-reference-dark.png). No motion or work behavior changed. Broad suite/full workflow not repeated for this small CSS follow-up; prior limitations remain. This follow-up is source-only; the installed and dark-mode-verified release remains c8c7fd5.

## Dashboard layout implementation — 2026-11-29

User requested the actual dashboard composition, preserving One Piece and dark mode. This supersedes the earlier styling-only scope: a desktop rail, Luffy portrait header, four actionable overview cards, asymmetric live ship/project-port panels and a broad two-column Watch. Original components and CSS, no new dependencies or creator code/assets. Summary values reuse captainWatch; they are not fabricated analytics. Summary activation clears stale filters, focuses the queue and can exit an inspected run. Project ports open the exact project's Luffy desk without starting a provider call.

Changed renderer files: CaptainOverview.tsx, HomeView.tsx, CaptainWatch.tsx, dashboard-layout.css and main.tsx. The navigation rail restyles the existing Sidebar; desktop navigation, More, Settings and command search retain their existing behavior. Narrow windows retain the drawer and stack panels. No persistence, IPC, runtime or art-byte changes.

Validation: production build/typecheck passed (dashboard-layout-build-contrast.log); 22 Watch/UI check groups passed (dashboard-layout-final-watch/result.json), including summary keyboard activation, clearing stale filters, inspector-to-queue focus, exact-project planning, empty snapshot, both themes, 320/390/768/1000/1440 widths, zoom and both motion preferences. Full hidden Electron workflow passed (dashboard-layout-full/result.json), including drafts, guarded navigation, approvals and crew-room flows. A subsequent two-rule heading contrast correction passed the 16-group harbor fixture (dashboard-layout-harbor/result.json), including shared ship/actor geometry, project return, crew panel focus, both theme contrast, empty/removed project and reduced motion. All receipts are under the worktree's .sunny-dev directory. Fixtures are synthetic, not live missions. Screen reader and physical touch are untested.

The first new summary-keyboard test used the wrong native key/focus setup and timed out; corrected to the existing fixture's focused Enter sequence, with assertions retained. Screenshot review also found the legacy pale harbor heading on white; corrected to the theme's ink/muted colors and verified in harbor contrast checks.

Preview: [dark dashboard](dashboard-reference-2026-11-29/dashboard-layout-dark.png), [light dashboard](dashboard-reference-2026-11-29/dashboard-layout-light.png), [phone](dashboard-reference-2026-11-29/dashboard-layout-phone.png). These are development fixture captures. This layout has not replaced the installed application or the concurrent local-model runtime candidate. Rollback is reverting this renderer/fixture/documentation change; no data restore is needed.

Final broad validation for this layout: `npm test` completed with **1,931 passed / 1 failed / 1,932 tests**, zero cancellations/skips, exit 1 (4,909 seconds). Receipt: `.sunny-dev/dashboard-layout-tests.log`. The sole failure is `main routes ordered-control exactly once before ordinary bootstrap imports or readiness` in `tests/packaged-control.test.cjs:42`, reporting `Unexpected ordinary bootstrap import: ./claude-coordinator.cjs`. It is the same previously reproduced baseline failure; `git diff 05945de -- desktop/main.cjs tests/packaged-control.test.cjs` is empty. The earlier temporary Git permission failure did not recur. This broad suite is not green; no runtime/test workaround was added. Full staged diff reviewed and whitespace check passed. Source-only candidate on `codex/dashboard-reference-20261129`; no install, restart, push or merge in this layout task. Carry the separately staged local-model runtime forward before packaging any combined release.
