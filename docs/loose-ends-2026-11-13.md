# Sunny loose-end closeout — 2026-11-13

Scope: remaining startup, voice-quality and routing reliability issues in the installed bounded crew workflow. Existing mission admission, merge authority and historical evidence remain separate. Candidate branch: codex/close-loose-ends-20261113. Validation/installation pending at this checkpoint.

## Startup investigation and decision

On the unchanged runtime path, an isolated profile loaded real renderer content but document visibility stayed hidden and capturePage failed with UnknownVizError. This occurred under both hidden and normal Windows process startup. No ready-to-show event arrived until a hide/show interaction; the loaded log alone was misleading. Reproduction artifacts: .sunny-dev/startup-probe-before3 and startup-probe-normal. These probes disabled account connection, used separate profiles and did not dispatch tasks.

A controlled probe disabled background throttling before navigation; ready-to-show then arrived without foreground interaction and a real harbor frame was captured. The focused fix temporarily permits first paint and restores background throttling immediately on ready-to-show, or after a ten-second deadline if painting fails. It never reloads, raises a window, restarts work or changes data. A closed renderer cancels the deadline. This addresses the reproduced visibility/first-frame failure; it does not establish that every possible blank window has the same cause. Electron documents the connection between [background throttling, visibility and first paint](https://www.electronjs.org/docs/latest/api/browser-window/).

Bounded startup diagnostics now record shown/hidden/minimized/restored states and first-paint outcome, with booleans only. No page text, titles, URLs, coordinates or profile contents enter logs. Existing rotation/redaction remains. No persistence schema migration.

Reproducible isolated check: run desktop/first-paint-smoke.cjs with the checkout's Electron and --output=<new absolute directory>. It asserts initial paint before interaction, normal throttling restored, nonempty frame, and hide/show recovery. It deliberately stubs provider connection and never represents live-provider work. Focused60 tests passed; first-paint-final-1 passed. Full candidate validation is still required.

## Model reliability and character voices

The initial grouped evaluation covered all15 across planning, disagreement, failure and success. Codex gpt-6.1-sol produced60 responses with supplied facts/acceptance boundaries intact; an anonymized qualitative review identified15/15 identities, with weaker separation for Luffy/Ace/Vivi. This is one assistant's assessment, not independent human certification or general capability proof.

The same grouped exercise on installed Ollama qwen2.5-coder:14b produced generic voices, cross-scenario contamination and one suggestion to replace invalid test input with valid input. Concrete voice-anchor prompts did not sufficiently improve it and were removed rather than shipped. Both negative evaluations are retained. A final evaluation uses four separate fresh turns per character/provider to avoid conflating context contamination with single-turn quality. scripts/evaluate-crew-voices.cjs explicitly calls real providers without project/profile/file effects, stores raw bounded responses locally and produces shuffled anonymous review sets. No automatic retries or self-awarded mission acceptance.

Decision: new hybrid runs bootstrap Luffy on available Codex for full-roster coordination, consistent with the successful prior demo and failed local plan evidence. Local-only always chooses a downloaded local model. If Codex is absent from the pre-dispatch catalog, hybrid may use the configured available local model; provider errors after dispatch never trigger a silent retry. Luffy still assigns exact available models. Guidance prefers local models for routine bounded code and Codex for complex reasoning, independent review and voice-sensitive writing. This is a preference, not invented per-model capability metadata. Personas remain independent of bindings. No account/purchase changes or dollar-budget promise. Historical runs retain their recorded coordinator and decisions.

## Closure criteria

- Exact candidate: clean Node24 install, full tests, build/typecheck and fixture UI.
- Repeat cold first-paint checks with screenshots and normal throttling restored.
- Complete and review both isolated60-response voice sets; report failures honestly.
- Verify package/source identity, stopped-profile backup, installed launch and preserved records.
- Update current runbook and Obsidian; preserve primary roadmap edits, no push or merge.
