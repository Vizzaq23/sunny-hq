# Agent desktop work watch — 2026-11-17

Status: implemented in an isolated source checkout; full-suite validation pending. Not an installed-app release.

## Problem and resulting behavior

Captain's Watch previously showed Codex tasks and tracked mission reviews but omitted local/hybrid crew pipelines. A build could need file approval, test approval or captain acceptance without appearing in the shared watch. The watch also lived inside the collapsible captain desk.

The watch now remains visible beneath the harbor, includes pipeline records, and supports project/search/status filters. Selecting a pipeline opens that exact project/run's saved changes, tests, reviews and crew contributions using the existing pipeline controls. Newer runs cannot replace the selected identity; removed runs show unavailable. Historical runs are read-only. Storage uncertainty suppresses approval/acceptance actions, and accepted runs leave the watch only with a captain receipt. Offline Codex does not suppress recorded local pipeline work.

The inspector preserves the captain desk/drafts and restores focus and filters when returning. It uses the existing art and light/dark palettes. No dependency, IPC action, persisted schema, provider, scheduler or execution permission was added. No external service was called to populate these checks.

## Source and ownership

- Repository: C:/Users/Quintin/Documents/GitHub/sunny-hq
- Worktree: .sunny-dev/agent-desktop
- Branch: codex/agent-desktop-20261117
- Base: bf06defd26afb8513d196946df38e2c1bcae7367, clean crew-polish source.
- Changes: src/captainWatch.ts, CaptainWatch and LocalPipelinePanel components, HomeView, watch CSS, focused tests and Electron fixtures; reference/roadmap/world documentation.
- Existing primary Tailwind/Bento and separate REA/art work were not edited or integrated.

## Verification

Receipts below are relative to this worktree's .sunny-dev/agent-desktop-validation/.

| Check | Observed result | Receipt |
| --- | --- | --- |
| Node 24.18.0 clean npm ci | Passed; 417 packages installed, existing audit findings reported, no dependency edits | Tool output; Electron's locked install.js subsequently fetched its required binary |
| npm run build / tsc --noEmit | Passed; existing large-chunk warning | build.log |
| Focused projection, pipeline, approval and navigation regressions | 57 passed, zero failures/skips/cancellations | focused.log |
| Full hidden Electron workflow | Passed, process exit 0 | workflow/result.json and workflow.log |
| New watch/inspector native scenarios | 11 passed, process exit 0 | native-final/result.json |
| Pipeline service through new inspector | Passed, process exit 0; real fixture file apply and test execution, explicit acceptance, all 15 recorded contributions, accepted run removed from watch | pipeline/local-pipeline-result.json; pipeline/*.png |
| Full npm test | Completed: 1,895 passed, 0 failed/cancelled/skipped; exit 0. Receipt checked November 25. Applies to the agent-desktop source, not the later combined candidate. | npm-test.log; npm-test.exit |

New native checks cover watch visibility, project/search filtering, native Enter activation, exact-run evidence, light/dark heading contrast >=4.5, new-run and missing-run behavior, restored focus/filters, cross-project routing, uncertain storage, local work with Codex offline, desktop/390px/200% zoom layout, and both Sunny motion settings. Screenshots inspected: watch desktop/mobile, inspector light/dark. Screen-reader speech was not tested. These checks use synthetic model/transport responses and isolated fixture data; they are not live-provider or installed-profile proof.

Earlier failed native receipts are retained: native contains a fixture selector quoting error; native-v2 exposed hidden-window key delivery; native-v3 found return-focus loss after record removal/recreation. The focus bug and screenshot-discovered dark inspector contrast issue were fixed. native-v4 and native-final pass. No test deadlines or authority guards were weakened.

## Rollback and remaining scope

Revert this focused source change to remove the watch extension; there is no data migration to undo. The prior daily application and profile remain untouched. No push, merge, package installation or activation was performed.

The original full-suite receipt is complete; later integrations require their own qualification. Council/advice visibility, standalone local work, desktop notification consolidation, isolated concurrent execution and remote/mobile approvals remain future work. See the dated direction in ../agent-platform-roadmap.md and provenance in ../REFERENCE-REVIEW.md.
