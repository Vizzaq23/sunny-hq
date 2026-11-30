# Automatic crew instructions

Decision: 2026-11-30. Source: [shared package](https://chatgpt.com/share/6b0dc247-2f68-83ea-baa8-376e0d314318), `Sunny-Crew-Instructions.zip`. All fifteen supplied role cards were reviewed and installed unchanged. The package's installer checks the canonical registry and preserves conflicting files. Its original README described manual installation only; this document describes the implemented integration.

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
