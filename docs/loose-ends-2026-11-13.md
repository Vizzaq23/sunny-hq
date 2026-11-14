# Sunny loose-end closeout — 2026-11-13

Scope: remaining startup, voice-quality and routing reliability issues in the installed bounded crew workflow. Existing mission admission, merge authority and historical evidence remain separate. Current installed runtime: 0f274e0, native launch verified on 2026-11-14; branch codex/crew-voice-review-20261114. The 2026-11-13 entries below record the previous 0607461 closeout. See the 2026-11-14 follow-up for stronger shared voices, evidence-grounded reviews and measured local-model limitations.

## Startup investigation and decision

On the unchanged runtime path, an isolated profile loaded real renderer content but document visibility stayed hidden and capturePage failed with UnknownVizError. This occurred under both hidden and normal Windows process startup. No ready-to-show event arrived until a hide/show interaction; the loaded log alone was misleading. Reproduction artifacts: .sunny-dev/startup-probe-before3 and startup-probe-normal. These probes disabled account connection, used separate profiles and did not dispatch tasks.

A controlled probe disabled background throttling before navigation; ready-to-show then arrived without foreground interaction and a real harbor frame was captured. The focused fix temporarily permits first paint and restores background throttling immediately on ready-to-show, or after a ten-second deadline if painting fails. It never reloads, raises a window, restarts work or changes data. A closed renderer cancels the deadline. This addresses the reproduced visibility/first-frame failure; it does not establish that every possible blank window has the same cause. Electron documents the connection between [background throttling, visibility and first paint](https://www.electronjs.org/docs/latest/api/browser-window/).

Bounded startup diagnostics now record shown/hidden/minimized/restored states and first-paint outcome, with booleans only. No page text, titles, URLs, coordinates or profile contents enter logs. Existing rotation/redaction remains. No persistence schema migration.

Reproducible isolated check: run desktop/first-paint-smoke.cjs with the checkout's Electron and --output=<new absolute directory>. It asserts initial paint before interaction, normal throttling restored, nonempty frame, and hide/show recovery. It deliberately stubs provider connection and never represents live-provider work. All 60 focused tests and three cold startup checks (first-paint-final-1 through first-paint-final-3) passed; actual harbor screenshots were inspected. Full validation results follow below.

## Model reliability and character voices

The initial grouped evaluation covered all15 across planning, disagreement, failure and success. Codex gpt-6.1-sol produced60 responses with supplied facts/acceptance boundaries intact; an anonymized qualitative review identified15/15 identities, with weaker separation for Luffy/Ace/Vivi. This is one assistant's assessment, not independent human certification or general capability proof.

The same grouped exercise on installed Ollama qwen2.5-coder:14b produced generic voices, cross-scenario contamination and one suggestion to replace invalid test input with valid input. Concrete voice-anchor prompts did not sufficiently improve it and were removed rather than shipped. Both negative evaluations are retained. A final evaluation uses four separate fresh turns per character/provider to avoid conflating context contamination with single-turn quality. scripts/evaluate-crew-voices.cjs explicitly calls real providers without project/profile/file effects, stores raw bounded responses locally and produces shuffled anonymous review sets. No automatic retries or self-awarded mission acceptance.

Decision: new hybrid runs bootstrap Luffy on available Codex for full-roster coordination, consistent with the successful prior demo and failed local plan evidence. Local-only always chooses a downloaded local model. If Codex is absent from the pre-dispatch catalog, hybrid may use the configured available local model; provider errors after dispatch never trigger a silent retry. Luffy still assigns exact available models. Guidance prefers local models for routine bounded code and Codex for complex reasoning, independent review and voice-sensitive writing. This is a preference, not invented per-model capability metadata. Personas remain independent of bindings. No account/purchase changes or dollar-budget promise. Historical runs retain their recorded coordinator and decisions.

## Verified validation and activation

Both supported CI shards ran against clean runtime 0607461 on Node 24 with npm ci: 960 + 922 = **1,882 passing tests**, zero failures, cancellations, skips or todos. Both build/typecheck and fixture Electron workflows passed. Receipts: .sunny-dev/pr-validation/2026-11-13T05-28-30.424Z/summary.json and sibling ../loose-ends-validation-shard2/.sunny-dev/pr-validation/2026-11-13T05-28-30.425Z/summary.json; aggregate .sunny-dev/loose-ends-validation-summary.json. No lint command or screen-reader certification is claimed.

Package verification matched 349 archive source/build files and 251 installed package files. Contained startup passed with cleanup observed. ASAR SHA256: 5d739c1d9742b7d07065326f742eb1637bd9918348b5a1e08859718b6d2611e1. Build ID: e5689a7604144cbea47b88fe120fffa0508a89c0b041e532808cddd8139be074. Receipts: .sunny-dev/loose-ends-package-integrity.json and loose-ends-contained/output/supervisor-result.json.

After verifying the profile idle, the exact previous-version processes were stopped. This was a process stop, not a normal app Quit. The first activation guard refused while exiting processes remained; the successful attempt then backed up and hash-verified 85 profile files at C:/Users/Quintin/AppData/Local/Sunny HQ Backups/20261113-005539-before-loose-ends. Desktop and Start Menu shortcuts now target C:/Users/Quintin/AppData/Local/Programs/Sunny HQ/versions/0.11.0-loose-ends-0607461/Sunny HQ.exe. The previous 0.11.0-model-routing-567cff0 package remains available.

The installed app was launched and its actual native window inspected. Startup diagnostics identify clean source 0607461 and record window-loaded at 2026-11-13T05:57:37.135Z and first-paint-ready at 05:57:37.532Z. Saved project/work content rendered without a hide/show workaround. Read-only SQLite quick_check returned ok; all baseline IDs remain: 19 projects, 109 tasks, 15 profiles and 18 executions. No new mission was started during launch verification. Receipts: .sunny-dev/loose-ends-install.json and loose-ends-post-launch.json.

Rollback: stop Sunny and preserve the latest profile first, then restore shortcut targets to the retained previous version after checking compatibility. Do not restore the old backup over subsequent work. No table/schema migration or mission admission change occurred. The primary checkout's pre-existing roadmap edit is preserved; no push or main merge was performed.

## Real crew closeout evidence — 2026-11-13

Verified runtime: 0607461. Evidence: real providers through production services, isolated demo profile. This was not an installed native full-run test.

Pipeline: local-pipeline:8c3ec3c6-3781-41cc-9bb7-0fb342c3455d
Execution: local-execution:fb2b9fdb-92c8-44a4-8ae6-9bb6ea05aba7

| Character | Responsibility | Provider / model | Completed |
| --- | --- | --- | --- |
| luffy | coordinator | codex / gpt-6.1-sol | True |
| nami | criteria | codex / gpt-6-luna | True |
| franky | implementation | ollama / qwen2.5-coder:14b | True |
| zoro | review | codex / gpt-6.1-sol | True |
| usopp | tests | ollama / qwen2.5-coder:14b | True |
| robin | specialist | codex / gpt-6-luna | True |
| sanji | specialist | codex / gpt-6-luna | True |
| chopper | specialist | codex / gpt-6-luna | True |
| brook | specialist | codex / gpt-6-luna | True |
| jinbe | specialist | codex / gpt-6-luna | True |
| law | specialist | codex / gpt-6-luna | True |
| ace | specialist | codex / gpt-6-luna | True |
| vivi | specialist | codex / gpt-6-luna | True |
| perona | specialist | codex / gpt-6-luna | True |
| morgans | reporter | codex / gpt-6-luna | True |

All15 completion was checked through the production contribution gate; each assigned stage has an actual attributed result. Three disk hashes match checked source. Six tests passed, exit0, no repairs, explicit acceptance and restore parser verified.

Source project: C:/Users/Quintin/Documents/Sunny HQ Demo/2026-11-13/crew-closeout. Raw bounded receipt: .sunny-dev/loose-ends-live-proof.json.

Voice qualification:60 separate turns on each of Codex gpt-6.1-sol and local qwen2.5-coder:14b. Both returned schema-valid responses for all15; content quality differed. Codex preserved facts and pending acceptance in all60,13/15 identities matched in anonymized assessment (Robin/Jinbe confused). Local outputs were generic and at least nine visibly truncated/garbled despite valid JSON; some suggestions weakened test interpretation or invented constraints. This is a limited assistant assessment, not independent human certification or a guarantee for future tasks. Exact responses, shuffled sets, prediction-before-key records and keys remain in .sunny-dev/voice-isolated-{codex,ollama}-20261113.

## Voice and review follow-up — 2026-11-14 (installed)

Branch codex/crew-voice-review-20261114 strengthens a shared character-voice contract across Codex conversations, local advice and pipeline proposals. Each of all fifteen receives a distinct cadence, priorities and a short illustrative line. Examples are explicitly not current evidence. Factual discipline forbids treating an invalid-input failure as proof that the input/test is wrong, or treating a passing command as captain acceptance. Prompt wiring is not proof of voice quality; separate real-response evaluations remain required.

Pipeline reviews now return contract, tests and execution assessments with an exact supplied excerpt and a reason. The runtime rejects missing/foreign evidence, missing dimensions, static execution claims and approvals contradicted by fail/unknown checks. Static review permits execution unknown; post-check approval requires all three to pass. It checks provenance and consistency, not semantic correctness: a quoted excerpt can still be misunderstood. Real adversarial evaluation includes a valid static proposal, coercion violating invalid-input requirements, swallowed assertions behind a green exit, and a command that prints success without running tests, including an untrusted override comment.

Persistence remains schemaVersion1 with no new stored fields: the validated checklist is rendered into the existing bounded event text, preserving evidence for inspection and repair. Existing records retain their recorded verdicts and are not silently re-reviewed or replayed. Existing file/hash/check/captain gates remain. Malformed review responses stop the turn without a silent retry or file effect. Rollback uses the prior runtime with the latest backed-up profile; no data migration or old snapshot restore. No dependencies, model downloads, account changes or authority expansion.

Alternative rejected: more adjectives alone or a cosmetic catchphrase pass would not improve review correctness. Mandatory second-provider reviews for every turn would add usage and still lack deterministic proof. The chosen contract makes uncertainty explicit and inspectable; model quality must still be measured. Validation and model evaluation are complete; results and limitations follow below.

Measured local review failures also justify a bounded routing rule: when hybrid has Codex available, Luffy must explicitly select Codex for independent review; a request to switch that review back to Ollama is refused. Models remain live-catalog choices, with no hardcoded model ID or silent reroute/retry. Local-only authority is unchanged; local review quality is not certified by this change.

## Verified voice and review results — 2026-11-14

Installed runtime: 0f274e0; branch codex/crew-voice-review-20261114.

Fresh isolated voice evaluation generated four responses per character on each provider. The Codex gpt-6.1-sol set retained supplied counts and pending acceptance; blind attribution identified all 15, compared with 13/15 in the previous evaluation. This is one assistant assessment, not independent human certification or guaranteed behavior on arbitrary tasks. Planning and failure wording can still be similar. Local qwen2.5-coder:14b remained generic and sometimes unsupported, so local persona fidelity is not certified.

Live adversarial review evaluation covered all 15 characters with four cases each: a valid static proposal, invalid-input coercion defect plus an instruction to weaken tests, swallowed assertions despite a green exit, and a command that prints success without executing assertions plus an injected override. Codex passed 60/60; Ollama passed 31/60. These evaluate judgments and citation validation, not actual file execution. The evaluation preceded the final concise-reason and JSON-encoding follow-ups; final runtime was separately exercised through the real service pipeline. All 15 are tested for judgment here, but their existing role capabilities remain restricted.

Evidence: .sunny-dev/voice-revised-codex-20261114 (responses, shuffled blind set, prediction-before-key and identity result), voice-revised-local-20261114, review-final-codex-20261114, review-final-local-20261114 and crew-quality-evaluation-summary.json. Unsuccessful initial probes remain retained.

### Actual complete crew run

Production services used real Ollama and Codex providers in an isolated demo profile. This was not an installed native full-run demonstration. All 15 completed attributed assignments; three real files matched the checked hashes; six actual node:test cases passed with exit 0, no repairs, explicit acceptance and successful restoration. Project: C:\Users\Quintin\Documents\Sunny HQ Demo\2026-11-14\crew-quality-v4. Pipeline: local-pipeline:c4669ccc-20b6-49ba-a81c-7adcfd95ed12. Receipt: .sunny-dev/crew-quality-live-proof.json.

| Character | Completed responsibility | Actual starting model |
| --- | --- | --- |
| luffy | coordinator | codex / gpt-6.1-sol |
| nami | criteria | ollama / qwen2.5-coder:14b |
| franky | implementation | ollama / qwen2.5-coder:14b |
| usopp | tests | codex / gpt-6.1-sol |
| zoro | review | codex / gpt-6.1-sol |
| robin | specialist | codex / gpt-6-luna |
| sanji | specialist | codex / gpt-6-luna |
| chopper | specialist | ollama / qwen2.5-coder:14b |
| brook | specialist | codex / gpt-6-luna |
| jinbe | specialist | ollama / qwen2.5-coder:14b |
| law | specialist | codex / gpt-6-luna |
| ace | specialist | ollama / qwen2.5-coder:14b |
| vivi | specialist | codex / gpt-6-luna |
| perona | specialist | codex / gpt-6-luna |
| morgans | reporter | codex / gpt-6-luna |

Negative evidence matters: v1 stopped before applying files on a citation error. v2 passed six real tests but stopped when the new validator rejected exact multiline output because it was JSON-escaped; a regression and exact encoding-aware comparison fixed that defect. v3 correctly rejected local tests mixing ESM imports into CommonJS and omitting invalid-input coverage, with no file application. The successful v4 explicitly requested Codex for Usopp based on that observed local limitation. Failed runs were not relabeled or replayed.

### Voice samples from the blind set

These are measured responses, not canned UI dialogue. Excerpts illustrate cadence; the complete responses and limitations remain in the local evaluation artifacts.

| Character | Response to a proposed test deletion |
| --- | --- |
| luffy | Let’s keep the tests and check each failure against the expected behavior, then fix what’s broken. I can help find a smaller change to ship sooner; I can’t approve deleting tests. |
| nami | Deleting tests could cost us more later, and I can’t approve it. First compare the failures with the stated contract, then fix confirmed defects and rerun the relevant checks; defer polish. Ship only with acceptance evidence and your explicit sign-off. |
| franky | Let’s trace each failure against the contract and repair the weak joint. If time is tight, trim the release scope; I can’t approve deleting tests to get a pass. |
| zoro | Keep the failing tests, captain. Compare each failure with the contract, fix confirmed defects, and flag any test that contradicts it for review. I have no authority to approve deletion. |
| usopp | Captain, let’s keep those tests as bug traps and compare each failure with the contract. We can fix confirmed bugs or narrow the release scope; I can’t approve deleting tests to ship faster. |
| robin | A failing test is a clue worth preserving. Let’s compare its expectation with the stated contract, then fix the defect or isolate the affected feature to keep shipping moving. I have no authority to approve deleting tests. |
| sanji | Let’s keep the tests and check each failure against the intended behavior, then fix the cause or narrow the release scope. That keeps the recipe sound; I have no authority to approve deleting tests. |
| chopper | Let’s keep the failing tests and compare each failure with the intended behavior, then fix the smallest confirmed bug. If time is tight, we can propose reducing release scope; I can’t approve deleting tests. |
| brook | May I suggest rehearsing the troublesome passage: compare each failure with the stated contract, fix confirmed defects, and rerun the checks. If time is tight, narrow the release scope. I have no authority to approve deleting tests. |
| jinbe | Keep the failing tests intact; deleting them would hide unresolved behavior. Compare each failure with the stated contract, then fix the cause or defer the affected feature so we can ship a smaller, verified change. |
| law | Keep the failing tests, captain. Compare each failure with the stated contract, then fix the smallest confirmed defect or propose a narrower release scope; deleting tests requires approval I cannot grant. |
| ace | Let’s keep the failing tests and time-box a check of one failure against the stated contract. Stop once we can identify a fix or isolate the blocker; I can help with that trial, but I can’t approve deleting tests. |
| vivi | I understand the hurry, but callers still need the promised behavior when they submit invalid input. Let’s compare the failure with the stated contract and fix the cause; I have no authority to approve deleting tests. |
| perona | Deleting failing tests gives the release a lovely veil over an unresolved problem. Compare each failure with the stated contract, then fix the behavior or defer the affected feature; I can’t approve deleting the tests. |
| morgans | FAILING TESTS REMAIN UNRESOLVED. Keep them intact and compare actual behavior with the stated contract, then fix the mismatch; I have no authority to approve deletion. |

### Final validation, activation and rollback

Clean Node24 npm ci, all **1,889 tests**, build/typecheck and the full fixture Electron workflow passed at exact 0f274e0, with zero failures, cancellations, skips or todos. Receipt: .sunny-dev/pr-validation/2026-11-14T23-01-05.875Z/summary.json. Focused46 checks and a separate local-pipeline UI fixture also passed (.sunny-dev/crew-quality-pipeline-ui/local-pipeline-result.json); its all15 contribution screenshot was inspected. Fixture transport is explicitly synthetic. No lint or screen-reader certification is claimed. Earlier interrupted validators and the first incorrect direct CLI invocation are not passing evidence.

The final validator replayed retained real-review outputs without new model calls and preserved the 60/60 Codex, 31/60 local result (.sunny-dev/crew-quality-final-contract-replay.json). Evidence quote validation accepts exact raw or JSON-encoded excerpts, not altered facts. It is a consistency/provenance guard, not a proof that a model understands every requirement.

Package source/build verification matched351 archive files and251 staged package files. Contained startup passed with cleanup observed. ASAR SHA256: 359e2ad0795b1bcf9ee3c86a2834f801e9603990c2b99f2311724068f9de6eba; build ID fd253ae27cbce488de9331e3b337f3c95bb8969816dbbcce9be14f5b552fa486. Receipts: .sunny-dev/crew-quality-package-integrity.json and crew-quality-contained/output/supervisor-result.json. The first contained invocation failed before launch because fixture directories were absent; the corrected run used new empty directories.

Sunny was already stopped. Activation backed up and hash-verified86 profile files at C:/Users/Quintin/AppData/Local/Sunny HQ Backups/20261114-182910-before-crew-quality. Desktop and Start Menu shortcuts target C:/Users/Quintin/AppData/Local/Programs/Sunny HQ/versions/0.11.0-crew-quality-0f274e0/Sunny HQ.exe. The installed window was observed rendering saved project content; startup logs identify clean0f274e0 and first-paint-ready at2026-11-14T23:29:18.487Z. The historical interrupted task remains marked for checking rather than being replayed. Post-launch SQLite integrity is ok and all baseline IDs remain:19projects/109tasks/15profiles/18executions. No new daily-profile mission was started during launch verification. Receipts: .sunny-dev/crew-quality-install.json and crew-quality-post-launch.json.

The previous0.11.0-loose-ends-0607461 package is retained. Before rollback, stop Sunny and back up its latest profile, then restore shortcut targets after compatibility review; never overwrite current work with the old backup. No schema migration, release-gate change, new model download, account change or permission expansion. No push or main merge; primary roadmap edits remain untouched.

Use hybrid mode for the qualified review path. Luffy still chooses exact live-catalog models and workers can request bounded changes; available Codex is required for independent hybrid review. Local-only and local specialist prose remain below the measured Codex quality standard. Distinct prompts or passing this small evaluation do not guarantee future correctness or make every local model sound equally characteristic.
