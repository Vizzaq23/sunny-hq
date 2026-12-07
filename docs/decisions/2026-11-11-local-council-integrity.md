# Local council context and explicit constraints

## Problem and decision

A real portfolio council retained Brook's complete three-direction answer in storage but removed its middle from the review/synthesis prompts. The final answer then called the missing direction unfinished. Nami also invented a schedule, Sanji invented user feedback, and model review propagated unsupported claims.

Preserve complete current reports in review and synthesis. When the full packet exceeds its budget, retain every report, mark the council partial and do not generate a combined recommendation. Do not treat omitted review context as unfinished specialist work. Prior conversation context is included whole within its separate small allowance or omitted with the existing contextLimited warning.

Local contribution requests permit up to 28,000 characters; the combined system/user UTF-8 byte budget is at most 28,000, further restricted to the model context minus 4,096. Requested context is at most 32,768 tokens and bounded by declared model context; unknown context uses the prior 16,384 default. This leaves an explicit output/template margin and rejects oversized inputs before inference. It is intentionally conservative, not an exact tokenizer measurement. No cloud fallback or model download is introduced.

All stages receive an evidence contract distinguishing supplied facts, proposals and unknowns. Review must inspect unsupported observations, invented feedback/schedules and deviations from the approved direction. Review itself is attributed and fallible; synthesis must compare it to the complete reports.

The first live test showed prompts alone still failed: Nami invented a two-week schedule and Zoro endorsed it. Add a narrow deterministic check for numeric/ordinal schedule claims when the objective explicitly prohibits invented schedules, and certain asserted user-feedback/inspection/test claims absent from supplied text. One advisory-only correction call is allowed. A second violation fails the contribution/review/synthesis; no unbounded retry or execution replay. Cancellation and the existing per-call-chain timeout apply. These pattern checks are not a general fact checker: paraphrased falsehoods and semantic scope errors still require review.

The second live run retained the direction and avoided dated schedules but produced a generic recommendation to hold another planning meeting. Luffy synthesis now requests structured JSON with exact supplied quotes, one next slice, changes, acceptance checks, rejected claims and unknowns. Validate shape, bounds and quote membership before rendering readable text. Reject recommendations whose only changes are meetings/team assembly. This is a deliverable-shape check, not semantic verification of every proposed change. Routing still uses its existing separate JSON contract; specialist/review advice remains free text.

## Compatibility and authority

No schema change or migration. Full reports, partial statuses and the existing limitation flags already persist. Older truncated-council history remains history; the UI warning now explains limited review context without asserting every record was shortened. No saved history is rewritten. Existing installed package and daily profile must be retained for rollback before installing a tested update.

Supervised execution remains disabled by its existing reliability-release gate. Local advice does not edit the portfolio, browse its preview, run tests or authorize implementation. This fix does not convert local planning into a tool-enabled coding agent.

## Verification

Regression tests cover preserving a middle design direction, full overflow retention without a review call, complete objective preservation, UTF-8 input rejection, one correction and persistent-violation failure. Existing cancellation, storage, routing, handoff and transport regressions remain required.

`node scripts/check-portfolio-council.cjs qwen2.5-coder:14b tests/fixtures/portfolio-council-brief.txt` runs the actual local provider through Sunny's Hub/council in isolated state. It checks transport/completion separately from semantic quality. Inspect full outputs before acceptance; a ready state is not a quality pass. Native council fixtures use synthetic model transport and are not live inference proof.
