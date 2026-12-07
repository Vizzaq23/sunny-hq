# Council continuity and tracking

A council already uses fifteen named role cards, distinct voices, scoped journals and bounded assignments. Specialists can use the same local model. The captain needs to see whose work reached the next person and what a returning worker received.

## Decision

Keep the existing Ollama council. On an explicit same-project follow-up, a specialist may receive their own complete, successful prior contribution beside the existing council summary. Other specialists do not receive it. Omit an oversized recollection whole. Zoro's independent review still starts from the current reports. Morgans still receives only the sanitized bulletin packet. The local model receives quoted prior work as data.

Add optional `turns` to each existing council. Each entry records the crewmate, stage, correlation ID, local model, digest of the actual role/voice/preference guidance, number of journal entries included, supplied crew sources, prior-context flags, timestamps and outcome. Record preparation before inference. A restart converts a prepared entry to an unknown outcome and never retries it. Successful means a complete response was returned by the local model. Review quality and captain acceptance remain separate. The trace contains no prompt bodies, journal text or tool credentials. Retain the most recent 64 turns per council; the council's existing 20-record retention remains in effect.

Existing profiles load without migration. Old councils have no historical turn telemetry. Use normal SQLite backup and side-by-side installation to roll back the application. Older readers can ignore the optional trace fields and may omit them on future saves. Test privacy, context length, cancellation, restoration, projection and historical records with isolated fixtures.

A specialist can open their profile from a recorded turn to inspect the packaged instructions and voice. The settings page exposes the same information for Morgans. The roster, model bindings, role cards and voice text remain owned by their existing runtime contracts. The work log references the existing saved output for the matching stage. Each council can show its own historical log.

A live follow-up surfaced a rejected quotation in Luffy's synthesis. Preserve the original rejection. For this specific failure only, allow one additional advisory synthesis with the same reports and an output schema restricted to literal excerpts of the captain's brief. Revalidate the result normally. A second rejection ends the run. No specialist, command or execution request is replayed.

A same-input direct-versus-council exercise exposed a second gap. The recommendation format could describe how to produce an answer while omitting the deliverable. New synthesis responses must include an answer, displayed first. Older saved summaries are plain text and remain readable. This field enforces the presence of a reply; an independent check must still establish its correctness.

## Research and alternatives

Anthropic's research system assigns bounded tasks to specialists and brings their results back to a lead. Its research benchmark involves independent searches. Sunny's local council uses supplied material and cannot reproduce that benchmark. [Anthropic's multi-agent research system](https://www.anthropic.com/research/multi-agent-research-system)

The OpenAI Agents SDK distinguishes session history and traces of handoffs or calls. Sunny can make the same distinction using its existing project journals and local council records. Adding a second orchestrator or exporting private prompt traces would duplicate ownership. [Session memory](https://openai.github.io/openai-agents-python/sessions/) · [Tracing](https://openai.github.io/openai-agents-js/guides/tracing/)

## Measured behavior

In a matched provider-input fixture, neither specialist received their own previous report on the installed baseline. The candidate delivered both reports to their intended owner and neither private report to the other specialist. A real local SQLite run retained the resulting per-turn records after reopening. Morgans received sanitized status and zero journal entries.

The four-row case asked for the unique unread IDs in project A. The only qualifying ID was T-7. All trials used qwen2.5-coder:14b locally. Counts are Ollama-reported input and generated tokens summed across calls. Times are individual observations on the same machine, without isolation from other tests.

| Method | Delivered answer | Calls | Input / output tokens | Wall time |
| --- | --- | ---: | ---: | ---: |
| Franky alone | 1, T-7 | 1 | 1,336 / 168 | 19.0 s |
| Council, original recommendation format | Omitted the count | 5 | 13,681 / 2,128 | 88.2 s |
| Council, answer first | 1, T-7 | 5 | 12,497 / 1,488 | 45.4 s |

Two packaged-window follow-ups exposed a substantive limitation. On the four-row variant, Zoro's review counted a second project's item and Luffy returned 2. A project lesson instructed Zoro to check membership before deduplication. On new rows he received that lesson, yet the final answer still counted the foreign ID F-4 and returned 4 instead of 3. A returned turn and a quoted source are both observable even when the answer is wrong.

The independent Python oracle reads JSON containing `project`, `rows` and the captain's `answer` on stdin. It derives the eligible ID set from the original rows and grades the answer above the evidence section. Exit 0 means count and IDs match, 1 means missing or incorrect output and 2 means unreadable evidence. [Counting-case evaluator](../../scripts/check_crew_count.py)

## Implementation order

1. **Verify the result before recommending acceptance.** For a checkable job, bind a specific input and executable check to the assignment. Give Zoro the original contract and independent expected result. Keep adverse evidence visible beside Luffy's answer. Qualify on the wrong-project and duplicate-ID cases above, a deliberately wrong but unanimous council, and a task with no independent oracle.
2. **Show the whole team from the ship.** Join the existing Captain's Watch task IDs, council turn IDs and handoff parcels in one project view. A captain should be able to start at a blocked job, see its owner and recipient, open the exact request and return to the same job after restart. Preserve the visible distinction between a dependency, an actual delivered report and an approval awaiting the captain.
3. **Carry forward lessons selectively.** Keep personal notes editable and project-scoped. Offer an explicit action to promote a reviewed lesson into the project's shared decisions with its author, source and revision. Test correction, forgetting, project switching and the reporter's isolation.
4. **Measure where more crew help.** Compare direct and coordinated work on held-out research, implementation and review briefs using the same inputs and success criterion. Track correctness against an independent reference, elapsed time, model calls, total tokens and captain interventions. Keep simple jobs on the direct route until additional calls show a measurable benefit.

## Dashboard follow-up

The ship header now holds the project selector and Talk to Luffy. One crew queue below the ship owns the status counts, search and exact job links. Project shortcuts fold away. A local council appears while planning, collecting reports, reviewing, synthesizing or writing a bulletin. Opening it pins the project and session ID, even when a newer council arrives. When the queue is quiet, the most recent settled council can be reopened from the same surface.

GitHub’s agent session list informed the row-to-log interaction. LangGraph’s human review step informed the separate treatment of a request awaiting a decision. Sunny opens the request for inspection and leaves approval to the captain. [GitHub agent sessions](https://docs.github.com/en/enterprise-cloud%40latest/copilot/how-tos/copilot-on-github/use-copilot-agents/manage-and-track-agents) · [LangGraph human review](https://docs.langchain.com/oss/javascript/langgraph/thinking-in-langgraph)
