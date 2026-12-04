# Trusted Voyage implementation checks — 2026-12-03

Candidate branch: `codex/trusted-voyage-20261203`, from `1c0cda6` (installed runtime lineage `1e5ae01`). This file records implementation checks; the manifest is the release status authority. All model transport below is synthetic. No daily-profile migration, installed-app launch, live inference or gate opening.

## History and continuity

- `tests/local-work-history.test.cjs`: archive identities, linked ownership, unknown/reserved work, storage failure before commit and acknowledgement loss, project boundaries, bounded pagination/capacity, SQLite/JSON reopening, backup acceptance evidence, actual baseline admission and save/admission race. Initial missing-module and ordinary capacity regressions were observed failing before implementation.
- `tests/local-pipeline.test.cjs`: real normal pipeline entry at 20 active executions archives the complete prior group, retaining its independent test proposal and builder record. Archived IDs cannot be applied.
- Focused archive, execution, pipeline, Hub, handoff, work context and draft-hook run: 84 passed (`.sunny-voyage-focused-final.log`). Expected arithmetic in pipeline tests is the independent 2 + 3 = 5 example; archive tests compare original IDs/check output and cardinality, not generated success text.
- Two additional component tests verify keyed project isolation and ignoring delayed prior-page/prior-project responses (`tests/local-work-history-ui.test.cjs`).
- Handoff callback regression observed undefined project before correction, then passed. New-task test selects B from an A-origin form, preserves A's draft, uses B's draft and returns B membership before a snapshot contains the new task.
- Downgrade experiment executed the original `persistedImage` method extracted from `1e5ae01:desktop/hub.cjs` against an isolated current profile image: root archive and original check receipt survived unchanged (`.sunny-voyage-downgrade.log`). This proves the persistence passthrough contract; it does not authorize running an older daily profile or make archive browsing available there.

## Native history flow

`desktop/workflow-smoke.cjs --history-only`: passed using production renderer and history read service with explicit synthetic records. Inspected screenshots at 1440×900 and 390×844, plus 200% zoom. Keyboard opened the disclosure and selected a record; switching projects hid prior history and switching back reopened it. No execution records were started. Screenshot directory `.sunny-dev/workflow-check/2026-12-04T00-46-04.157Z`.

Existing palette, artwork, typography and component styles retained; no new color palette, animation or world redesign. Saved Project Reference Guide reviewed; the implementation reuses Sunny's existing disclosure pattern and current content. Narrow tests establish desktop resize behavior, not a mobile product. Screen reader behavior and user acceptance are untested.

## Baseline UI fixture reconciliation

Unchanged `1c0cda6` native run reproduced Watch count 3 vs 4. Current `CaptainWatch` deliberately starts with 3 and provides Show more; the revised fixture asserts both 3 and the exact remaining count, then expands and asserts 4. No runtime behavior changed for that failure.

Further fixture traversal found assertions for retired Bento cards and a former room-name header. Current unchanged `HomeView`/`CaptainOverview` use four overview counts, Talk to Luffy, project ports and import; unchanged `Workbench` header names project and checkout. Tests now exercise those actual controls (keyboard, navigation, import, no task dispatch, narrow/zoom layout) and assert the originating project/checkout. Existing ship/room reduced-motion checks remain. These are baseline contract updates, not removed product requirements or relaxed test thresholds.

## Remaining qualification

Full unchanged baseline and complete clean candidate validation must reach final results. Continuous journey/recovery, contained exact-package matrix, hosted CI, admitted live-provider qualification and human acceptance are separate gates; no focused or synthetic result substitutes for them.
