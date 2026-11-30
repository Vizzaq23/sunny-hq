# REA investigations — 2026-11-16

## Decision and persistence contract

REA runs in the backend over supported stdio MCP. Codex can expose MCP tools,
but Sunny cannot intercept those provider-owned calls to enforce target-specific
approval. A bounded backend client therefore supplies Sunny dynamic tools.
Inherited REA registration is disabled in investigation sessions.

Optional `rea.json` beside the Sunny profile contains enabled, command, args and
timeoutMs, never credentials. It is disabled when absent. Updates back up the
previous file. No profile migration: investigation receipts use existing task
messages and mission artifacts, with kind `rea-evidence`, bounded inline evidence,
SHA-256 and producer/attempt references. Older clients ignore the new artifact
kind. Rollback disables REA and retains evidence; do not restore an old profile.

Calls bind to active task/thread/turn. Static project inspection is read-only;
attachment, execution and writes require a fresh approval. Unknown tools fail
closed. Approvals are never restored or replayed. Existing task recovery remains
authoritative. Failure, timeout and cancellation stop the owned REA session;
reconnection never replays the failed call. Evidence is not mission acceptance.

## Setup and use

Install REA using its [official setup](https://github.com/morluto/rea/blob/main/docs/installation.md).
The verified version is REA 6.4.0 with Node 24.18 and matching skill 37. No npm
dependency was added to Sunny. Configure **Settings → REA investigations** with
the absolute installed Node executable and the package's `scripts/rea.mjs`.
Sunny launches exactly `node <rea.mjs> mcp`, without a shell or runtime flags.
The skill is loaded from that same package, not a separately versioned copy.
Save, then Connect; Ready means the server completed initialization and discovery.
No target has been analyzed merely because the connection is ready.

Start a **new** conversation or mission with “Investigate this with REA” plus
the target path/URL. REA goals use the existing research mission route and review
boundary, without creating a write/build run. Existing conversations must start
a new investigation so their tool policy can be restricted. Researcher, builder,
debugger, tester and designer roles can investigate; reviewers and Morgans cannot.
Luffy may delegate a restricted investigation, and the restriction follows the
child. Investigation sessions disable shell, applications, plugins, other MCP
servers and agent spawning. Their dynamic tools are REA and, for Luffy, delegation.
An implementation proposal is a separate future task, never an automatic edit.

The agent discovers live tool names, requests a selected tool's exact schema,
uses scoped static analysis, then saves findings. Each mapping must cite evidence
from this session and include confidence and limitations. Saved mission cards show
those fields; task receipts retain bounded raw evidence. Oversized results must
be requested as summaries or selected pages (240 KiB per stored receipt).

Calls outside the selected project and tools outside the small audited static
allowlist require an exact-call approval. Approval records precede dispatch.
Only standalone specialist investigations may request effects; managed-run and
captain sessions reject them. Optional dependency installation is never automatic.
Declining or cancelling sends no target action. Do not approve an installation or
target launch unless it is needed for the investigation you requested.

## Troubleshooting and limits

- **Disabled:** enable and save the launch settings. Start a new investigation.
- **Missing runtime/script:** select an existing supported Node installation and
  installed REA entrypoint. A cleared npm cache can invalidate a cached path;
  rerun official setup or choose a stable installation. Sunny does not install Node.
- **Failed/server exited/timeout:** inspect the error and reconnect explicitly.
  The failed request is not replayed. Stop cancels pending analysis and kills the
  owned server tree. Unverified process cleanup blocks reconnect.
- **Invalid rea.json:** correct it through Settings; prior versions have timestamped
  backups beside the file. Never put credentials or environment secrets in it.
- **Unavailable target:** check the path/access. Outside-project paths require
  approval. A URL alone does not reveal private source or provide a browser CDP
  endpoint. Supply an accessible capture/source or approve the appropriate runtime
  observation. Inaccessible backend behavior remains unknown.
- **Native provider unavailable:** configure its supported environment before
  launching Sunny. The Codex registration's environment is not copied to Sunny.
  This task verified JavaScript analysis, not Ghidra/IDA or every advertised tool.
- **After app interruption:** saved evidence remains. Effectful calls with uncertain
  outcomes retain Sunny's existing recovery intent; do not blindly retry them.
  There is no automatic restart/resume. Abrupt OS/host termination is outside the
  portable stdio client's process-tree cleanup guarantee.

Configuration changes need no Sunny restart, but apply to new investigations.
This feature branch is not installed into the daily application. To review it
locally, launch this checkout with `SUNNY_DATA_DIR` set to a new absolute profile
directory and Electron's `--crew-development` argument; do not point a candidate
at the daily profile. Package installation and deployment are separate from merging this change.

## Verification

`node --test tests/rea-client.test.cjs tests/rea-service.test.cjs` covers real child
protocol startup, discovery, malformed messages, missing runtime, crashes,
timeout/cancellation/tree cleanup, scoped paths, approvals and evidence persistence.
The service tests use a labelled fake REA response; they are not live analysis proof.

`node scripts/rea-live-smoke.cjs <absolute-node> <absolute-rea.mjs> <new-output-dir>`
uses a live Codex provider, real REA, an inert sample, production mission services
and a fresh SQLite profile. It checks saved feature mappings, unchanged target
hashes and evidence restoration after reopening. No approvals are auto-accepted.

`desktop/workflow-smoke.cjs` tests the real renderer with synthetic IPC and hidden
isolated Electron windows, including REA settings and evidence presentation.
`--rea-only` runs its focused REA UI checks. This is separate from live-provider
verification. Build/typecheck and the full repository suite remain distinct gates;
see the task's final verification report for actual outcomes and baseline failures.

### Recorded verification and regression correction

The live post-fix smoke used Codex app-server and real REA, created mission
`665d9a77-9de6-4fe9-9fd1-2be988679b9c`, saved analysis and a feature mapping,
and reopened its SQLite profile successfully. Target hashes were unchanged.
Status was WAITING_FOR_REVIEW, not human acceptance. The full hidden renderer
workflow passed separately using synthetic IPC, including five REA UI checks.

Fixed a concrete integration regression: transient connection status must not
call `hub.changed()` or dirty authoritative mission state, particularly during
disabled shutdown/disconnect. A regression test checks generation, saved image
and mission-sync queue. Also fixed durable effect-intent removal, cancelled
discovery, real `namespace: null` bindings, reviewer/turn restrictions, first-run
settings shape, inherited MCP restrictions, and explicit-intent routing.

Final focused suite: 90 passed, zero failures/cancellations/skips. All six cases
that failed in the initial full-suite run subsequently passed on the candidate:

| Checkpoint case | Unchanged baseline 05cc5cf | Post-fix candidate |
| --- | --- | --- |
| Source durability | 180-second timeout | Passed, 147.0 s |
| Metadata durability | 180-second timeout | Passed, 144.5 s |
| Disconnect drain | Passed, 156.8 s | Passed, 144.5 s |
| Close drain | Passed, 111.3 s | Passed, 148.0 s |
| Disjoint successor/read-only | Passed, 150.2 s | Isolated pass, 159.6 s |
| Three-wave ownership | Not separately rerun | Passed, 247.7 s |

The disjoint case also timed out at 180 seconds in the earlier candidate batch.
Its exact timing cause remains unproven; the isolated pass does not erase that
failure. Baseline durability timeouts differ from the initial candidate's
persistence errors and do not establish identical causes. The original full
suite was interrupted for the regression fix; no clean final full-suite pass
is claimed. Logs and screenshots are retained in the worktree and task outputs.

### Merge reconciliation — 2026-11-29

Rebased by cherry-pick onto remote default `codex/sunny-hq` at `1f96366`.
Preserved upstream dark-mode controls and workflow fixtures. Restricted dynamic
tools even when REA is disabled; captains may retain delegation and optional
read-only assignment paging, never inherited delivery/write tools.

Verification on the reconciled source:
- 91 focused REA, Hub, captain, approval, projection and persistence tests passed.
- 8 upstream crew-delegation and ship-log tests passed (99 total).
- `npm run build` passed (TypeScript and Vite; chunk-size warning only).
- Full hidden `desktop/workflow-smoke.cjs` passed, exit 0. Its receipt explicitly
  records syntheticTransport=true and liveProviderProof=false. An initial launch
  lacked a receipt; a supervised attempt exposed Settings placement interfering
  with crew navigation. Restoring REA after Codex fixed it; the complete rerun passed.

The later full-suite investigation on the original REA candidate covered all 191
files across an interrupted prefix and continuation: 1,746 named results, 1,732
passed, 7 failed, 7 timed out/cancelled, zero skipped. Of the 14 unsuccessful cases,
13 reproduced their failure type on unchanged baseline `05cc5cf`; the remaining
runtime-acceptance case passed in isolation on both (343.2 s baseline, 344.7 s
candidate). A hung worker required supervised cleanup. This is neither a clean
uninterrupted full-suite pass nor a controlled performance comparison. No further
confirmed REA regression remained. The complete broad suite was not repeated for
this merge; intervening upstream backend source was unchanged. The new checks
above cover the restriction fix and upstream fixture/UI reconciliation.

The earlier real Codex-to-REA smoke remains historical live-provider evidence;
no fresh live-provider run is claimed for this merge. The user authorized merging
on November 29. Application installation and deployment remain separate actions.
