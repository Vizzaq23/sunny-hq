# Sunny loose-end closeout — 2026-11-13

Scope: remaining startup, voice-quality and routing reliability issues in the installed bounded crew workflow. Existing mission admission, merge authority and historical evidence remain separate. Runtime 0607461 is installed and its native launch verified. Branch: codex/close-loose-ends-20261113. Local-model prose quality remains a documented limitation, not a completed quality claim.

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

## Voice and review follow-up — 2026-11-14 (candidate)

Branch codex/crew-voice-review-20261114 strengthens a shared character-voice contract across Codex conversations, local advice and pipeline proposals. Each of all fifteen receives a distinct cadence, priorities and a short illustrative line. Examples are explicitly not current evidence. Factual discipline forbids treating an invalid-input failure as proof that the input/test is wrong, or treating a passing command as captain acceptance. Prompt wiring is not proof of voice quality; separate real-response evaluations remain required.

Pipeline reviews now return contract, tests and execution assessments with an exact supplied excerpt and a reason. The runtime rejects missing/foreign evidence, missing dimensions, static execution claims and approvals contradicted by fail/unknown checks. Static review permits execution unknown; post-check approval requires all three to pass. It checks provenance and consistency, not semantic correctness: a quoted excerpt can still be misunderstood. Real adversarial evaluation includes a valid static proposal, coercion violating invalid-input requirements, swallowed assertions behind a green exit, and a command that prints success without running tests, including an untrusted override comment.

Persistence remains schemaVersion1 with no new stored fields: the validated checklist is rendered into the existing bounded event text, preserving evidence for inspection and repair. Existing records retain their recorded verdicts and are not silently re-reviewed or replayed. Existing file/hash/check/captain gates remain. Malformed review responses stop the turn without a silent retry or file effect. Rollback uses the prior runtime with the latest backed-up profile; no data migration or old snapshot restore. No dependencies, model downloads, account changes or authority expansion.

Alternative rejected: more adjectives alone or a cosmetic catchphrase pass would not improve review correctness. Mandatory second-provider reviews for every turn would add usage and still lack deterministic proof. The chosen contract makes uncertainty explicit and inspectable; model quality must still be measured. Candidate validation and model evaluation are in progress.

Measured local review failures also justify a bounded routing rule: when hybrid has Codex available, Luffy must explicitly select Codex for independent review; a request to switch that review back to Ollama is refused. Models remain live-catalog choices, with no hardcoded model ID or silent reroute/retry. Local-only authority is unchanged; local review quality is not certified by this change.
