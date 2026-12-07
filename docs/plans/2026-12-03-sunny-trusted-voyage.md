# Sunny Trusted Voyage Upgrade Implementation Plan

> **For agentic workers:** Use `superpowers:executing-plans` to implement this plan task-by-task. Use the current skill catalog; this plan does not require delegation. Steps use checkboxes for tracking.

**Goal:** Make Sunny a dependable personal headquarters where a goal becomes inspectable, tested, reviewed and explicitly accepted work while preserving the One Piece world.

**Architecture:** Extend the existing Hub, mission, local execution, persistence and presentation services. Keep one authoritative lifecycle for each existing work route and project it consistently into the world. Deliver three separately reviewable releases; complete the first release before expanding default autonomy.

**Tech stack:** Windows, Node 24, CommonJS Electron services, strict TypeScript/React renderer, existing SQLite/JSON persistence, existing Codex/Ollama integrations.

**Spec:** December 3 project audit; repository `docs/agent-platform-roadmap.md` and `docs/history/crew-voyage-qualification-2026-11-09.md` in the installed lineage. The existing M0–M7 roadmap remains the milestone authority; this plan scopes the next delivery sequence.

## Implementation status

Release A has a local Windows candidate on `codex/sunny-expanded-deck`. It includes the enlarged ship, project quarters, history archive, project continuity and durable approval performance changes. Both clean validation shards passed all 2,014 tests and their native workflow checks. See the [qualification report](../evidence/trusted-voyage/journey.md) for exact-package timings, recovery, restart evidence and outstanding release prerequisites. Release B and Release C remain follow-on work.

## Global constraints

- Preserve crew, Sunny, islands, logbooks, existing artwork and playful atmosphere. Animation never proves progress.
- Keep `contextIsolation: true`, `sandbox: true`, `nodeIntegration: false` and privileged operations in the main process.
- Preserve cancellation, uncertain outcomes, checkout reservations, source-bound approval and explicit captain acceptance.
- Use Node 24 and existing test/build commands. Do not add a new framework or dependency without a demonstrated need.
- Use one writer per affected subsystem. Preserve the dirty primary checkout; implement in an isolated `codex/` worktree after rechecking current ownership.
- A known candidate base is installed runtime `1e5ae01`, evidence HEAD `1c0cda6`, under `.sunny-dev/computer-use-20261201`. Reconcile newer changes before selecting the actual base.
- Do not silently change configured models or export context to another provider. Local model qualification and paid coordinator use require the applicable user scope/budget.
- This planning request does not authorize implementation, installation, daily-profile migration, gate opening, external messages, merge or deployment.
- Distinguish fixtures, live providers, exact-package validation, hosted CI and human acceptance. No incomplete suite becomes a pass.

## Review focus

1. History at capacity with an unknown execution must preserve its reservation and evidence; covered by Tasks 2–3.
2. A crash between archive write and active-state update must not lose or duplicate work; covered by Task 3.
3. A delayed response after switching projects must not change the selected task or save a draft into another project; covered by Task 4.
4. A changed file, stale approval or old attempt must not qualify the current result for acceptance; covered by Task 5.
5. Installed bytes, receipt source and claimed features must agree after packaging; covered by Tasks 1 and 6.

## Delivery sequence

| Release | User-visible outcome | Entry/exit boundary |
|---|---|---|
| A — Trusted Voyage | Start work without filling history, stay in the right project, follow one mission to a reviewed result, reopen it reliably | Tasks 1–6 below; satisfy applicable existing M0–M3 prerequisites. |
| B — Capable Crew | Better source investigation and task-appropriate worker selection, with measured quality | Separate worker plan after A's baseline; retain experimental labels until qualified. |
| C — Clear Headquarters | A coherent goal/work/review/knowledge flow across ship and rooms | Separate interaction plan using A's proven lifecycle and B's qualified capabilities. |

Release A is the recommended next implementation scope. B and C are scoped follow-on work, not implied additions to A. Use task completion gates rather than promising dates before reproducing the release failures.

## Release A: implementation tasks

### Task 1: Establish one release baseline

**Files:** Inspect `scripts/write-build-info.cjs`, `scripts/validate-windows.cjs`, `docs/history/crew-voyage-qualification-2026-11-09.md`, `docs/guides/computer-use.md`; modify the candidate's `docs/agent-platform-roadmap.md` current-status links; create `docs/evidence/trusted-voyage/release-manifest.json`.

**Interface:** The manifest is a record, not an execution permission. Fields: `schemaVersion: 1`, `sourceCommit`, `sourceFingerprint`, `packageSha256`, `profileVersion`, `includedChanges`, `checks`, `knownFailures`. Each check records `name`, `status` (`not-run|passed|failed|blocked|incomplete`), `sourceCommit`, and `receiptPath`. Unbuilt package/hash fields are null; never substitute an older package's receipt.

- [ ] Re-read repository instructions and status, inspect the selected installed package and any newer integration work, then create a clean feature worktree from the reconciled source. Record included/excluded candidate commits explicitly.
- [ ] Record the baseline manifest and update current-status links without deleting historical evidence. Keep public documentation free of private profile paths or prompts.
- [ ] Run existing Windows validation on the clean baseline. Reproduce the saved Watch assertion failure if still present; classify failures against unchanged source. Fix actual fixture assumptions only when the asserted product contract is independently established.
- [ ] Produce final totals and failure receipts. Do not raise timeouts or weaken assertions merely to obtain green output.
- [ ] Commit explicit baseline-documentation and independently justified validation-fix paths separately.

**Done:** One identified baseline, explained failures and trustworthy receipts. A passing November candidate is useful history, not a replacement for current qualification.

### Task 2: Specify safe archival for executions and pipelines

**Files:** Inspect `desktop/local-execution.cjs`, `local-pipeline.cjs`, `local-crew.cjs`, `profile-json.cjs`, `profile-snapshot.cjs`, `persistence-worker.cjs`, `fragment-store.cjs`, `backup.cjs`; create `docs/decisions/2026-12-03-local-work-history.md` in the implementation branch.

**Boundary:** Existing `local-history-archive.cjs` serves imported ChatGPT conversations. Do not repurpose its format for execution records. Both execution and pipeline arrays currently have 20-record restore limits; pipeline references protect linked executions from eviction.

**Proposed pure interface:** `planHistoryArchive({pipelines, executions, unresolvedIds, reservedIds}) -> {groups, retainedIds, blockers}`. Each group contains one terminal pipeline and all exclusively owned execution records, or one standalone terminal execution. Planning has no filesystem or provider effects. The implementation design must settle the durable storage API before Task 3.

- [ ] Define eligible terminal states from actual lifecycle semantics. Initially archive accepted pipeline groups and fully reconciled failed/interrupted groups only; exclude active, waiting-for-action, unknown, reserved and pending-effect records.
- [ ] Specify stable original IDs, schema version, project ownership, checksums and receipt references. Archive entries are immutable and read-only; reopening never re-executes or re-grants approval.
- [ ] Choose storage by checking the existing persistence transaction facilities. Prefer an atomic transaction in the existing profile store; if a sidecar is required, specify write-before-remove, crash reconciliation, integrity checks and inclusion in backups.
- [ ] Define migration and downgrade behavior. Old binaries must not silently discard newer archive references. Require a separate closed-profile backup before activation; do not restore an old profile over new work.
- [ ] Specify paginated reading, resource limits, disk-full handling and retention visibility. At storage capacity, block explicitly and preserve data; no automatic evidence deletion.
- [ ] Review the decision against the five failure cases above and commit the schema/rollback contract before implementation.

**Done:** A concrete storage decision, compatibility protocol and independently checkable migration examples. If atomicity cannot be guaranteed, stop this subsystem at design completion rather than inventing a shortcut.

### Task 3: Implement history preservation and bounded active state

**Files:** Create `desktop/local-work-history.cjs`, `tests/local-work-history.test.cjs`; modify the Task 2 selected persistence owner, `desktop/local-execution.cjs`, `local-pipeline.cjs`, `local-crew.cjs`, `backup.cjs`; extend `tests/local-execution.test.cjs`, `local-pipeline.test.cjs` and applicable persistence/backup tests.

**Interfaces:** Implement `planHistoryArchive` exactly as Task 2 defines it. Provide main-process `list({projectId,cursor,limit})` and `read({projectId,id})` through the existing IPC validation pattern; default page size 20, maximum 100. Return immutable historical records without active-action methods. Schema and durable writer signatures come from the committed Task 2 decision.

- [ ] Write a regression that seeds 20 terminal linked records, starts record 21 and asserts: old IDs remain readable, the new record is admitted, references match, and no provider execution was replayed.
- [ ] Add cases with mixed active/unknown records: protected records remain active and reserved; when no safe archival group exists, return an explicit capacity blocker without mutation.
- [ ] Add injected failure cases before archive commit, after archive commit and before active-state commit; reopen and assert every original record is retained exactly once logically. Also test disk-full, corruption, duplicate IDs and cross-project reads.
- [ ] Run these cases against the unchanged implementation to confirm the intended regressions fail. Implement the minimal archival integration; do not change model prompts or execution authority here.
- [ ] Verify backup/restore on isolated fixture profiles. Check archive contents, original acceptance evidence and reservations after reopening.
- [ ] Run `node --test --test-concurrency=1 tests/local-work-history.test.cjs tests/local-execution.test.cjs tests/local-pipeline.test.cjs` plus the affected persistence tests. Commit explicit paths with the migration decision and receipts.

**Done:** Retaining more than 20 completed records no longer prevents new work when safe archival is possible. Evidence survives independently verified restore; unresolved effects remain protected.

### Task 4: Make project/work continuity reliable

**Files:** Inspect/modify only as needed `src/workContext.ts`, `workNavigation.ts`, `App.tsx`, `components/LocalCaptainPanel.tsx`, `LocalPipelinePanel.tsx`, `views/Workbench.tsx`, `shared.ts`; extend existing workspace routing/draft/handoff tests and `desktop/workflow-smoke.cjs`. Add archive read access to the existing history surface instead of another work dashboard.

**Interface:** Keep existing project/task/mission/attempt identifiers and typed workspace contracts. Historical records expose read-only identity and evidence; actions require fresh current-state membership/revision checks. Do not store a second lifecycle in renderer state.

- [ ] Reproduce the previously reported project-switch mismatch using the ordinary new-task form on the reconciled baseline. If it no longer reproduces, record that and retain a regression for the required behavior; do not label it freshly fixed.
- [ ] Add cases for two project drafts, rapid A→B switching, delayed A responses, missing projects and a selected historical run. Assert that drafts, current selection and action targets never cross projects.
- [ ] Apply the smallest routing correction and connect read-only archived evidence. Current stop/approve/review actions must keep their original authority checks.
- [ ] Validate the same create/switch/reopen flow in the native fixture at 1440×900 and 390×844, keyboard-only and 200% zoom. Narrow viewport testing does not imply a mobile release.
- [ ] Before any layout/color change, inspect current UI/content, saved Project Reference Guide and palette sheets, and relevant live reference interactions. Preserve current palette/art unless a specific contrast defect demands a documented adjustment. Check reduced motion for touched world surfaces.
- [ ] Run existing workspace and handoff tests, build, native workflow and review screenshots. Commit only the scoped fix/history presentation.

**Done:** The same work remains selected across navigation, and archived work cannot acquire live authority.

### Task 5: Qualify one continuous mission

**Files:** Existing `desktop/local-council.cjs`, `council-handoff.cjs`, `hub.cjs`, `missions.cjs`, `mission-results.cjs`, `supervised-runs.cjs`; existing approval/replay, handoff, mission-result and journey tests. Create `docs/evidence/trusted-voyage/journey.md` with source-bound receipt links.

**Acceptance example:** Use a registered disposable project with an independently supplied failing test for a small bug. The crew fixes it, the original test passes, the captain requests one explicit revision, and the revised artifact is reviewed and accepted. Preserve the first attempt and request-changes record.

- [ ] Inventory every existing M0–M3 release prerequisite and mark each evidenced, failed or not yet observed. Do not add a test-only bypass to the production path.
- [ ] Use the existing normal council/handoff/mission contracts in fixture tests. Exercise success, denial, stop, provider disconnect, restart, stale source and duplicate response; assert one effect, correct reservations and no false completion.
- [ ] Verify each criterion maps to the exact attempt/result hash and actual check receipt. Changing source invalidates stale acceptance; a green test or reviewer response cannot supply captain acceptance.
- [ ] When execution and provider scope are separately authorized, perform the continuous live journey through the admitted path. Keep the real and synthetic receipts separate. If admission remains closed, report this gate blocked and leave it closed.
- [ ] Reopen the accepted result and compare its saved identity/content with the reviewed version. Reopening must not replay tools or substitute later file contents.
- [ ] Commit focused fixes, if any, and the redacted evidence index. Human acceptance remains a recorded user decision, never a synthetic fixture claim.

**Done:** Complete observable journey evidence, including rework and recovery, on the combined candidate. A partial live demo is not sufficient.

### Task 6: Package and release the exact candidate

**Files:** Existing validation/package scripts, release manifest, `docs/agent-platform-roadmap.md` status links and release evidence. No installer/framework replacement.

- [ ] Review the entire feature diff; confirm existing water, role cards, computer controls, model settings and recovery behavior remain covered. Commit the candidate before the clean-checkout validator.
- [ ] Run `npm run validate:windows` under Node 24 in the complete clean checkout. Inspect the script's existing install/test/build/native stages first; do not duplicate expensive checks without a new reason. The full `npm test` and build must have final results.
- [ ] Package that revision and run the existing contained startup/recovery/control and reduced-motion matrix against those bytes. Keep the existing Stop/approval latency thresholds, including the 200 ms p95 gate where defined.
- [ ] Update the manifest with exact source, build, package and receipt hashes. Recheck after any source change; do not splice receipts from incompatible candidates.
- [ ] Check hosted CI independently when the branch is published within authorization. Record unavailable hosted checks as unavailable, not passed.
- [ ] Prepare a reviewable installation/rollback checklist. On explicit installation authorization, take the prescribed backup, install side by side, verify shortcuts and running version, check preserved profile identities, and obtain user acceptance. No automatic replay of historical work.

**Done:** Required source, native and package gates pass on one candidate; external/release prerequisites and captain decisions are separately satisfied. Otherwise deliver a candidate with exact blockers, not an announced upgrade completion.

## Release B: worker capability follow-on

Create a separate worker implementation plan after A's baseline. Inspect the existing `codex/coding-context-20261130` candidate and its `docs/history/coding-worker-upgrade.md`; selectively integrate proven context fixes instead of recreating them. Preserve failed-check diagnostics, bound search/read context, support verified edits and use managed task workspaces where admitted. Revalidate the combined source, not the old candidate's receipts.

Offer explicit quick-task, build-mission and research-task routes with disclosed providers and completion boundaries. Keep full-crew participation selectable; small-task routing should use only useful roles without removing characters. Do not silently migrate saved profiles or substitute an unavailable requested model.

Qualification: same task inputs, revisions, tools, budgets and independent graders for the current direct-provider baseline, local candidate and full-crew route. Start with the audit's 30-case corpus (10 bugs, 8 features, 6 research, 6 UI), kept separate from prompt-development data. Report accepted outcomes, regressions, interventions, wall time and actual usage. No local-model quality claim from fixture passes or tokens/sec. A proposed 90% bounded-task acceptance target is a decision threshold, not achieved performance or a general reliability guarantee. Budget approval precedes paid evaluation.

## Release C: interface and knowledge follow-on

Create a separate interaction plan after inspecting actual screens and the proven A journey. Reuse M4–M7 voyage context, handoffs, review table and accepted-work shelf; identify missing integration before proposing new UI. Goals: enter a task through Luffy, inspect changed work with Franky, checks with Usopp, review with Zoro, and accepted knowledge with Robin while preserving the same project/attempt.

Choose exact colors/stops from the saved palette sheets after inspecting their fit, record the sheet and any contrast changes, and link observed live references to resulting decisions. Validate desktop and narrow views, main actions and resulting states, saved data reopening, external destinations, keyboard focus and reduced motion. Knowledge retains attribution, project boundaries and acceptance status. No claim of model training or independent self-improvement.

## Handoff and self-review

Recommended execution is sequential native implementation with focused review between persistence, workflow and release tasks. Separate worktrees/ownership are required if later delegation is explicitly selected. Do not run competing writers in the primary checkout.

Self-review: audit priorities map to A1–A6, B or C; migration is explicitly designed before writes; archive and live-action contracts stay separate; existing M4–M7 implementation is reused; all five review-focus conditions have named checks; release gates remain mandatory. Storage details intentionally belong to the independently reviewable Task 2 design deliverable, and B/C require separate detailed plans before coding. This plan does not invent APIs in the current application or claim tests already passed.
