# Automatic crew instructions

Decision: 2026-11-30. Source: user-supplied crew instruction package, `Sunny-Crew-Instructions.zip`. All fifteen supplied role cards were reviewed and installed unchanged. The package's installer checks the canonical registry and preserves conflicting files. Its original README described manual installation only; this document describes the implemented integration.

## Ownership and loading

The Markdown files here are the editing source. `node scripts/compile-crew-instructions.cjs` compiles them to the app-owned `desktop/crew-instruction-cards.json`, keyed by the canonical role IDs in `desktop/crew-bindings.json`. Each entry includes the crew identity, access, capabilities, registry revision and normalized-text SHA-256. Review both the Markdown and generated diff. `npm run build` checks that they agree before building; the normal test suite also detects drift. The generated bundle ships through the existing `desktop/**/*` packaging rule.

`desktop/crew-instructions.cjs` resolves exact registered crew IDs, checks bundle bindings and supplies one card plus route-specific limits. It never reads a card, instruction path or replacement bundle from the assigned project's directory. It does not change global or repository AGENTS.md, register skills, select models, dispatch agents or grant authority.

| Route | Integration | Boundary |
| --- | --- | --- |
| New connected work threads, including delegated and assigned review threads | Hub thread start, after existing binding/admission checks | Current binding and recruitment checked; tool, approval, review and checkout scopes stay with their existing owners |
| Legitimate legacy Luffy replacement | Existing replacement-thread path | Coordinator card; replacement still requires the original explicit send and checks |
| Local chat and council contributions | LocalCrew specialist guidance | Advisory use of supplied material; personal preferences/skills unchanged; existing total input and 4,000-character saved-preference limits retained |
| Local/hybrid pipeline, bounded code proposal and optional Claude coordination | Pipeline persona | Exactly one selected card; stage schema, admitted assignment and output limits take precedence; Sunny applies approved effects |
| Connected reporter | Dedicated reporter launch | Morgans card only; sanitized packet, read-only, no tools/approvals/skills/delegation |
| Local and pipeline reporter | Existing sanitized reporter paths | Morgans card only; no new private context or project access |
| Fictional crew discussions | No change | No work cards, no tools, ephemeral read-only conversation |

Existing connected provider threads keep the instructions with which they started. Ordinary resume does not silently replace a thread or replay a task. Start a new conversation to use updated cards; the already-supported legacy captain replacement includes the coordinator card. Local and pipeline prompts compose their cards on each new request. Imported historical chats remain read-only.

## Review decisions

The original cards contain concrete examples of Sunny workflows and model comparisons. These are role guidance, not authority or current measured results. The runtime wrapper explicitly subordinates them to the current assignment and stage. In particular, Luffy's legacy sequence cannot replace a supervised assignment or the hybrid pipeline's schema. A review card does not grant `sunny_review`; main-bound independent-review checks still own that tool. Naming another crewmate does not dispatch them. Sanji, Franky, Usopp and Perona retain the supplied reference and responsive verification requirements; no UI/art was changed by this integration.

A shared `characterInstructions` modification was rejected because fictional discussions reuse it. Runtime Markdown discovery was rejected because it could promote task-project content into privileged role instructions. The static bundle avoids either route while retaining editable, reviewable source cards.

## Compatibility and rollback

No schema migration, profile rewrite, credential change, permission expansion or provider dependency. Cards consume part of the existing prompt budget; an oversized request still fails before inference. Reduce supplied context rather than bypassing that bound. Card edits require recompilation and a rebuilt app; they are not a live profile setting.

Rollback the integration commit and rebuild, or select the retained previous installed version. Do not restore an older database over current user data. See [verification evidence](../evidence/crew-instructions-2026-11-30.md) for exact checks and installation status.

## Agent harness and specialized handoffs · 2026-12-07

Each registered crewmate now has a work method in `desktop/crew-behaviors.json`. Sunny appends it to the existing work card when building a model request. The method also appears under **Instructions and personality** on the crew profile. Start a fresh connected work thread for a changed method. Local requests pick it up on their next turn. Personal journals, selected models, recruitment, and access still use their existing routes.

Local council specialists return an answer, their particular work product, and a selected source excerpt. For example, Usopp returns an input and expected result, Zoro a challenged claim and discriminating case, and Chopper an observation and how to interpret it. Luffy retains his assignment and synthesis formats. Morgans receives excerpts from the sanitized status packet. His attribution must pair a recorded contributor with that contributor’s recorded status. A council with no contributors uses the council status. Direct conversations and engineering pipelines retain their existing output formats.

The main process derives up to eight literal source excerpts and constrains the provider’s response schema. Before forwarding a specialist result, it checks field names, types, lengths, required components, obvious placeholders, and excerpt membership. A rejected source is recorded on the exact turn. A malformed work product fails that contribution. Earlier saved contributions remain readable. A matching excerpt establishes provenance only. The captain and reviewer still need independent evidence for substantive claims. This adds no provider, weight update, database migration, tool or execution authority.

Run `node scripts/evaluate-crew-harness.cjs INSTALLED_LOCAL_MODEL` to exercise all fifteen roles in four local councils against the same synthetic inbox records. Append a specialist ID for a smaller run. To grade your own bounded case, append `--case example.json`. The JSON object takes `project`, a nonnegative integer `displayedCount` and up to forty `rows` such as `[["A","N-8","unread"]]`. The Python checker derives the correct ID set from the rows. The harness requires Python for the independent grading script and uses the local Ollama service. It writes a fresh isolated project under `.sunny-dev/crew-harness-*`. Its `evaluation.json` contains the source rows, outputs, statuses and grades. An incomplete council or incorrect count exits nonzero. Inspect each work product separately for domain quality. The numeric grade only covers the count and qualifying IDs.

### Local evaluation

On December 7, 2026, the installed `qwen2.5-coder:14b` handled all fifteen roles in the isolated council evaluation. Thirteen specialist answers and four captain summaries matched the independent two-ID answer. The four cross-reviews and the bulletin were separate outputs. A first draft accepted “Not applicable at this stage” as Usopp’s test case. Requiring input and expected result produced the five source rows and expected count of two. A separate six-row case yielded three qualifying IDs, H-3, J-8 and V-2, from Usopp and Luffy. Morgans’ attribution matched Usopp’s recorded status. These are two scoped counting problems on one model. Numeric checks and source membership do not establish the quality of design, operations or creative recommendations.

Two additional advisory cases exercised handoffs beyond counting on the same model. In a keyboard-focus brief, Usopp specified Escape and the expected return of focus. Zoro challenged an unrelated initial-focus change and Luffy removed it. In a release brief, seven failed saves per 100 exceeded the stop threshold of five. Vivi asked the captain to authorize a rollback to B17. Luffy initially buried the pending decision below the opening recommendation. With revised captain and operator methods, the identical brief put human authorization in the opening answer and in Jinbe’s recovery step. These are observed examples. Authorization continues to come from the existing runtime controls.

For concurrent work, the builder and architect trace the proposed change to the component that owns the write. The reviewer tries an interleaving that can break the proposal. Run `python scripts/check_crew_concurrency.py` to reproduce an independent reference case for two concurrent callers using one resource ID. It enumerates all six orderings that preserve each caller's read-before-write order. Checking only in the client permits two effects in four orderings. An atomic reservation by the owner produces one effect in all six. The diagnostic and experiment roles also ask which variables changed and which observation would contradict the prediction. A well-formed contribution can still contain a wrong technical judgment.
