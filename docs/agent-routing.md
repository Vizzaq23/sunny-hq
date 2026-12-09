# Agent routing and authority

Research date: 2026-09-21; implementation update: 2026-09-23. The existing `desktop/model-routing.cjs` live-catalog validation remains the execution policy. An optional Jev advisor now prepares context for explicitly selected projects; it does not execute work or change human authority.

## Role bindings

| Stable role | Preferred binding | Current/fallback | Risk | Approval |
| --- | --- | --- | --- | --- |
| Coordinator | Fable 5.1 preference | Existing Luffy/Codex coordinator; account catalog | Routine planning; high if it dispatches consequential work | Cannot authorize external actions |
| Planner | Fable 5.1 preference | Nami/Codex, supported general model | Low/routine | Local plans automatic |
| General reasoning | GPT-5.6 Sol preference | Supported catalog model | Routine, escalate uncertainty | Depends on action, not model |
| Builder | Codex now; Claude Code optional | Franky/Codex; stop if no capable worker | Local scoped writes routine | Human for consequential external steps |
| Architecture/review | GPT-6 Astra preference | Zoro/Codex; human when unavailable | High uncertainty | Review is evidence, never authorization |
| Research | Supported reasoning model | Robin/Codex | Read-only low; sources untrusted | No external communications by default |
| Visual design | Opus/Fable preference | Sanji/Brook with available tool | Local art routine | Human for publication/spending |
| Vision inspection | Gemini vision-class preference | Human or verified available vision tool | Read-only evaluation | No new data transfer by default |
| Validator | Deterministic tests/CI first | Usopp/Codex for investigation | Routine isolated checks | Production probes need authorization |
| Decision router | Rules first; Jev candidate | Existing catalog policy and planner | Semantic uncertainty varies | Never approves consequential actions |
| Operator | Jinbe with bounded tools | Human | High external consequences | Explicit action-bound human approval |
| Captain | Human | None | Final authority | Merge/deploy/spend/publish/delete/credentials |

Sol/Astra are exposed by this development session's model catalog. That does not establish every model's availability in Sunny or another provider account. Fable/Opus/Gemini bindings remain preferences until the selected runtime reports usable IDs/capabilities. Do not silently substitute an unavailable explicitly requested model.

## Routing order

1. Validate project, attempt, capability, checkout ownership and permission profile in code.
2. Apply deterministic rules for explicit role requests, exact tool eligibility, budgets, deadlines and mandatory approvals.
3. Use semantic classification only when rules cannot determine a useful role. Candidate set includes `abstain`; a model cannot invent an executable tool or model ID.
4. Use a supported capable model for normal reasoning; escalate ambiguous/high-impact design to the architecture reviewer. Human authority is separate from reviewer confidence.
5. Before execution recheck the attempt revision, permission and any action-bound approval. Reject stale decisions. Record the decision source, version, selected candidate, evidence reference and outcome.

## Jev: verified primary-source findings

[TypeSafe's API](https://docs.typesafe.ai/api) accepts `POST https://api.typesafe.ai/v1/systemone` with Bearer authentication, `state`, typed `questions` and an optional model. Choice returns a chosen option and distribution; Score returns an ordered-level score; Noul returns a yes probability. Choice/Score include confidence; Noul does not. This is a hosted decision model, not a coding worker or orchestrator. No local model distribution was established in the reviewed docs.

[JavaScript SDK](https://docs.typesafe.ai/sdk/javascript): `@typesafe-ai/sdk`, Node 20+, ESM/CommonJS/TypeScript, `TypeSafeClient.systemOne` and typed question helpers. Python is also documented. Keys belong in the main process, never a Vite environment variable exposed to the renderer. Official docs link SDK source at [typesafe-ai/typesafe-sdk-js](https://github.com/typesafe-ai/typesafe-sdk-js).

[Model documentation](https://docs.typesafe.ai/models), inspected directly: `jev-1.13.0`, $0.042 per million input tokens, no output-token charge; published limits 250,000 tokens/second and 1,200 requests/minute, explicitly subject to change. Budget is 64k total request tokens and 32k for state plus the longest question. Questions share state. Responses report token usage; no claim that requests consume zero tokens is valid. English is the strongest documented language; other languages require evaluation. Pin model version and record the returned version. No paid calls, account creation or SDK installation were performed.

[Confidence](https://docs.typesafe.ai/confidence) is derived from the response distribution, not proof of correctness or authorization. Do not copy universal 0.5/0.9 thresholds from examples. Calibrate against Sunny-labelled tasks and cost-weighted error outcomes. High confidence never skips a required human gate. [Known limitations](https://docs.typesafe.ai/model-jaggedness/jev-1.13) include literal interpretation, arithmetic/date comparison, indirection, irrelevant context and adversarial inputs. Numeric rules remain code. Vendor throughput and social speedup claims are not Sunny end-to-end latency measurements; no independent uptime/SLA or production reliability result was established here.

### Picture-guided engineering lanes — 2026-09-24

An optional, separately flagged decision now classifies a selected project's next task brief as NOT_ENGINEERING, SMALL, MEDIUM, HIGH or ESCALATE before `turn/start`. SMALL/MEDIUM/HIGH request Luna low/medium/high; ESCALATE requests Sol high. The live catalog must support the exact model and effort. Explicit execution choices win; unavailable or low-confidence decisions leave the existing route in place and display a fallback. The classifier sees the bounded current brief, not the repository, and cannot authorize actions or certify completion. Its three-second read-only deadline never triggers a worker retry. See [activation and data scope](engineering/jev-integration.md).

The worker receives a fixed instruction to inspect real repository state and diff, run relevant deterministic checks, and report failures. HIGH and ESCALATE request fresh Sol High review before mission COMPLETE, but this prompt alone cannot prove the review happened. Coordinator missions already have an ordered reviewer stage; the mission board's actual check artifacts and human acceptance remain the authority. Direct conversations still end as provider turns, not accepted missions. Because a second Jev call adds latency, token use and data transfer with no measured Sunny benefit, `SUNNY_JEV_ENGINEERING_ROUTING` stays off by default under the captain's “only benefits” direction. Evaluation on representative tasks is required before default activation.

## Original adapter proposal and current scope

Input: decisionId, attemptId, stateRevision, sanitized task brief, permitted role/model candidates, deadline and policy version. Output is either `selected` (candidateId, provider/model version, probabilities/confidence when supplied, usage and elapsed time) or `abstain` (reason code). Only prevalidated candidates are accepted. Timeouts, overload, malformed results, stale revisions and missing credentials abstain; bounded retry only for a read-only decision within its deadline. Never retry a worker side effect because the router timed out.

The original proposal called for shadow evaluation before automatic routing. That evaluation is still outstanding. The implemented adapter is narrower: when `SUNNY_JEV_ENABLED=1`, an exact registered project ID is allowlisted, and a key is present in the launching process, Jev may rank existing crew-journal context and return advisory role/model suggestions. The existing Codex worker, catalog validation, mission stage rules and captain approvals remain authoritative. Morgans' report-only turns bypass Jev, and Morgans is excluded from the advice candidate set. See [integration and rollback](engineering/jev-integration.md). No paid live Jev call or measured quality improvement is claimed. A held-out comparison of relevance, abstention, latency, usage and task outcomes is still required before changing routing policy.

## Claude Code evaluation

Not found on PATH or at `%USERPROFILE%\.local\bin\claude.exe`. No installation was needed for this foundation: existing Codex already supplies the first worker path. [Official setup](https://code.claude.com/docs/en/setup) documents native Windows support, Git Bash and native installer/WinGet routes; the stable PowerShell installer is hosted at `https://claude.ai/install.ps1`. Review the downloaded installer and published integrity checks before execution rather than piping an unknown script into a shell. Authentication requires a supported Claude account or provider credentials; no subscription purchase or credential setup was performed.

Potential value: an independent implementation/review worker for cross-provider evaluation and fallback. It overlaps with Codex on files, commands and coding tasks. Both are useful only if actual task quality, availability or independent review merits maintaining two integrations. A future adapter must test cancellation, tool permissions, streamed events, recovery and authentication separately; a successful CLI launch alone is insufficient.

The inspected setup requirements are Windows 10 1809+/Server 2019+, 4 GB RAM and x64/ARM64. Git Bash is optional in current documentation, with PowerShell fallback; native Windows does not provide Claude Code's native OS sandbox. Do not treat Windows support as a sandbox guarantee. These requirements and available account plans should be rechecked at installation time.

## Implemented mission routing (2026-09-21)

The mission board now uses stable role IDs through `desktop/mission-roles.cjs`. The selected capability, crew/provider binding, reason and policy version are saved before dispatch and shown on each attempt. Codex is the only connected worker implementation; unsupported provider bindings reject, not fallback silently. This supplements the live model/effort selector and existing read-only coordinator's six-assignment sequential delegation limit. Scoped mission context includes objective and acceptance criteria without the full saved ledger. Automatic semantic assignment, provider configuration UI and live Jev evaluation remain future work; explicit role selection and optional advice are not evidence of those capabilities.

New coordinator-led mission attempts now enforce ordered plan/work/validate/review stages at the Captain tool boundary (workflow version 1). Each requires a finished child task with a provider result. Early coordinator completion fails the attempt with the missing-stage explanation. The board projects real stage/task references. This supersedes the earlier future-work note about stage enforcement for newly created coordinator attempts only. Agent text remains attributed output, not proof of correctness; local checks and human criteria review still matter.

## Live worker verification (2026-09-21)

Sunny's actual Codex app-server adapter has now completed one bounded builder mission in an isolated local Git repository. The signed-in live catalog selected the default gpt-6-astra model through existing efficient routing. The provider repaired an intentionally failing implementation; unchanged tests then passed through Sunny's evidence collector, with exact branch/source evidence and durable WAITING_FOR_REVIEW. See [the recorded result](evidence/live-mission-2026-09-21.json). This establishes one live worker path; multi-agent handoffs and GitHub integration remain separately unverified live. No alternate providers were connected or represented as available.

Live coordinated verification subsequently completed all four mission stages through the actual Sunny delegation tool (planner, builder, validator, reviewer), with distinct provider task/result IDs. [Evidence](evidence/live-coordinated-mission-2026-09-21.json). The coordinator selected available models from the live catalog and the mission remained awaiting review. Project journal retrieval now filters by exact project before relevance ranking, and specialists receive their own role brief/task ID instead of coordinator instructions. These changes retain bounded, attributed recall without a new memory service.

### Agent handoff files (2026-12-08)

For a sequence of captain delegations, the outgoing specialist authors a short Markdown report in its final response. Sunny saves it in the local profile's `agent-handoffs` directory and attaches the saved text to the next specialist's assignment in the same project and captain turn. The manual Handoff action can also materialize a report from an existing task's latest turn. Reports are advisory. The recipient checks the cited files and decides what the assigned objective requires.

Files are bounded, keyed by project, task and turn, and independent of the project checkout. Back up this directory with the profile. Delegation records optionally retain the parent turn and the reporting turn so later edits to the source task cannot change which report is delivered. Historical records can still be opened and handed off manually. Existing tasks require no database migration. Rolling back the code leaves the files available for inspection. A missing expected report blocks the dependent delegation. In supervised assignment graphs, production workers receive bounded excerpts from their declared dependencies in the same run. Independent reviewer and improvement sessions retain their dedicated evidence inputs.

#### Retaining blockers and evidence in long handoffs (2026-12-08)

Sunny keeps the opening and closing text when a new report exceeds 16,000 characters, and marks the omitted middle. The receiver gets complete dependency reports whenever they fit together. When their total exceeds 32,000 characters, short reports keep their space and the remaining budget is shared across longer ones. The limit includes separators and uses JavaScript string length. Existing files remain readable. Text discarded when an older file was written cannot be recovered from that file.

The fixture with three dependencies measures delivery of an explicit blocker, next action and evidence reference. The old policy retained 0 of 3 in 21,559 characters. The new policy retains 3 of 3 in 28,665 characters under the same cap. A second case forces all three reports to share a crowded packet and checks that every closing action survives. These checks measure text delivery. Downstream task success requires a live evaluation.

The design follows guidance on retaining unresolved work during compaction and selecting input for the receiving agent. [Anthropic context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) · [OpenAI Agents SDK handoffs](https://openai.github.io/openai-agents-python/handoffs/)
