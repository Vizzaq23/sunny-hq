# Master upgrade integration — 2026-11-25

## Scope and decision

The captain requested implementation of the consolidated Obsidian master prompt, using niche and UI references and finishing existing work. This candidate combines the existing slices and adds an opt-in Claude coordinator to the hybrid crew pipeline. It is not completion of the entire master prompt or an installed release.

Branch: `codex/master-upgrade-20261125`; worktree: `.sunny-dev/master-upgrade-20261125` in the main repository. Base `8e7ab66` contains the newer crew workflow (`bf06def`) and Captain Watch. REA commit `c3cd230` was replayed as `58c11f8`, retaining newer diagnostic hooks, council admission, scoped thread options, dark mode, review focus, and all fixture routes. Compact handoffs and Bento were integrated from their existing unfinished worktrees. The primary `codex/install-tailwind` checkout and its unrelated edits remain untouched.

The Start Menu target observed at task start was `versions/0.11.0-crew-polish-3f05e35/Sunny HQ.exe`. It was not launched or replaced. The candidate lives in a separate checkout and used isolated fixture profiles throughout validation.

## Master prompt coverage

| Requirement | Candidate state / remaining acceptance |
| --- | --- |
| Reconcile unfinished work | Integrated latest crew pipeline/Watch, REA, compact handoffs, Tailwind and Home Bento in one branch. |
| Claude coordinating GPT | Hybrid runs can select Claude as Luffy. The desktop validates the configured model through Anthropic, validates worker assignments against the Codex/Ollama catalog, and records provider evidence. A transport fixture exercises planning, worker review, local checks, return to Claude, and explicit acceptance. A live paid round trip and savings comparison remain open. |
| Automatic compact worker handoffs | 4,000-character preview, explicit truncation and 8,000-character scoped pages; original result binding, error/status/usage retained. Existing active captain sessions remain compatible. |
| All 15 crew, pipeline review and accepted work | Inherited from the newer crew base, not rewritten. Existing service/UI tests qualify these independently of live-provider execution. |
| Captain Watch and exact-run inspection | Inherited and preserved; local/hybrid visibility, filters, focus return, review and uncertainty remain authoritative. |
| Reference-led Home UI | Actual Aceternity Bento Grid reused with existing Sunny artwork. Three real actions, collapsed-desk focus fix, dark appearance, responsive layout, keyboard and both reduced-motion preferences. Watch remains above shortcuts. |
| REA investigations | Scoped integration, settings, approval-bound runtime operations and saved feature-to-code evidence. Compact-result reads now survive REA's tool allowlist; disabling REA cannot retain delivery/plan tools. |
| World, posters, rooms, voyage and diagnostics | Existing newer implementations preserved. Fixture validates navigation and room interactions; no new artwork or animation-as-progress claims. MagicPixel reported that the retained interrupted palette job saved no output and refunded its credits. Art delivery is still open. |
| Usage and savings | Actual usage fields retained; no measured savings claim. Matched accepted-task comparison remains required. |
| Durability and activation | Adds an optional provider to the existing run format. See the compatibility notes before profile activation. Source candidate only; live cross-provider and installed-package acceptance remain outstanding. |

## References applied

- [T3 orchestration source](https://github.com/pingdotgg/t3code/blob/main/packages/provider-core/src/server/orchestrationInstructions.ts): bounded cross-provider discovery and handoff direction. Compact paging is Sunny's own implementation; T3 was not executed and savings were not measured.
- [Aceternity Bento Grid](https://ui.aceternity.com/components/bento-grid): actual registry component, verified November 25 against the live registry after line-ending normalization. Source hash and retained license are in `docs/licenses/crew-components/`. Sunny supplies its own actions, artwork and appearance styles.
- [Emdash](https://github.com/generalaction/emdash), [Pixel Agents](https://github.com/pixel-agents-hq/pixel-agents), [Vibe Kanban](https://github.com/BloopAI/vibe-kanban), and [Conductor](https://www.conductor.build): prior primary-source research informs isolated work, visible real activity and reviewable outcomes. No code or runtime dependency from these projects was introduced. Their advertised capabilities are not Sunny capabilities.
- [Claude Agent SDK reference](https://code.claude.com/docs/en/agent-sdk/typescript): reviewed as an adapter reference. No SDK installation, authentication, connection or provider execution is claimed.

## Verification

Receipts are local to this candidate under `.sunny-dev/`.

- Clean Node 24 npm ci and production typecheck/build passed. The final dependency cleanup removes unused installer-added Tabler icons; final receipts follow below.
- Initial focused integration suite: 106 passed, zero failed/skipped/cancelled (`focused.log`). Subsequent REA/compact-result boundary checks: 22 passed (`rea-handoff.log`).
- Combined hidden Electron workflow: passed, exit 0, `.sunny-dev/workflow-final/result.json`. Covers new shortcut actions, native Enter, opening the collapsed desk, existing folder-picker route, island navigation, no task dispatch, image loading, 390px layout, 200% zoom, normal/OS/Sunny motion, dark appearance, plus existing application workflow and REA settings/evidence checks. Synthetic IPC and model responses; not live-provider or installed-profile proof.
- First UI run exposed fixture-only appearance restoration failure; retained at `.sunny-dev/workflow/`. Fixed the screenshot fixture to restore its original appearance; no assertion weakened.
- The full integration run finished, exit 1. Out of 1,929 tests, 1,928 passed, one failed, and none were skipped or cancelled. The sole failure was the v3 captain continuation fixture. After updating its current-session setup to v4, that exact assertion passed in the 129-test focused run. The full run began before the final integration edits and has no clean final-revision receipt. See `.sunny-dev/npm-test.log`, `.sunny-dev/npm-test.exit`, and `.sunny-dev/focused-final.log`.

No screen-reader speech test or live Claude run has been performed. Existing npm audit findings and large-chunk warning were not represented as clean gates.

## Rollback and next work

This is an isolated branch with no profile migration; abandoning the candidate leaves the daily installation and source worktrees intact. A later release must use the exact tested revision and preserve the normal recovery/approval gates.

Complete combined qualification and verify the configured Claude model with a real GPT worker. The tracked MagicPixel job was reconciled without a new generation. Isolated parallel writers, additional provider availability, remote approvals and measured efficiency remain separate acceptance work; do not imply this integration delivered them.

## Additional implementation and receipts

In the hybrid pipeline, choose **Use Claude as Luffy for this run** before starting. Configure `SUNNY_ANTHROPIC_API_KEY` and `SUNNY_CLAUDE_MODEL` in the desktop environment. Sunny looks up the configured model ID and output capacity, binds the returned ID, and uses Anthropic's Messages API to return one structured decision. Sunny validates that decision and dispatches the crew. A cancellation aborts the outstanding request. An error ends that attempt. The crew log displays the input and output token counts returned with Claude stage replies. [Anthropic model API](https://platform.claude.com/docs/en/api/models/retrieve) · [Anthropic tool-use API](https://platform.claude.com/docs/en/agents-and-tools/tool-use/implement-tool-use).

The Claude → Codex → Claude fixture ran real file apply, npm test and explicit acceptance against a temporary project. It checked the review handoff, returned command receipt, attributed usage, interrupted recovery and invalid provider ownership. The Anthropic and Codex responses were simulated. Additional tests cover missing credentials, insufficient discovered capacity, and cancellation before dispatch. 32 coordinator, pipeline and projection checks passed in `.sunny-dev/coordinator-final.log`. Live verification needs a configured Anthropic account; this environment has no Anthropic API key.

Navigation icons, the logbook and the run inspector now respond to selection with finite 150–220 ms cues. Shortcut arrows also respond to keyboard focus. Both Sunny and OS reduced motion suppress the additions. The existing [reference review](../REFERENCE-REVIEW.md) supplied the interaction rationale. 14 native Watch checks passed, including a single inspector arrival across snapshot updates and keyboard focus return. The additional ChatGPT Library share redirected to sign-in in the available browser. Its contents remain unverified.

Final clean npm ci, production build/typecheck and 129 focused integration regressions passed. The broad suite started before the stale v3 captain fixture was corrected. Use the broad-run receipt together with the targeted correction and later coordinator coverage. The old Watch branch's clean result applies only to that revision.

Final source fixture receipts: `.sunny-dev/combined-full/result.json`, `.sunny-dev/combined-agent-pipeline-only/local-pipeline-result.json` and `.sunny-dev/combined-agent-desktop-only/result.json`. All three native processes exited 0. The pipeline UI check exercised the per-run Claude control and billing notice, then selected local execution for the fixture file/check/acceptance journey.
The final credential boundary run passed 61 coordinator, pipeline, hybrid and projection tests (`.sunny-dev/credential-scope.log`). It verified removal of the dedicated launch key from the inherited process environment and retained the existing Codex and Ollama paths.

Final implementation commit `ef117ff` built with `sourceDirty:false`. Its hidden pipeline journey passed in `.sunny-dev/final-pipeline/local-pipeline-result.json`. Forty-two affected tests passed after removing redundant worker catalogs. Claude transport interruption records uncertain usage and sends no automatic retry.
