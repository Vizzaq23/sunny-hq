# Local work history — 2026-12-03

Status: implementation contract for Trusted Voyage Release A.

## Storage and compatibility

Add optional root `localWorkHistory: {version:1, revision:number, entries:ArchiveEntry[]}` to the existing profile image; do not put it in `localCrew`, whose older normalizer drops unknown fields. Each entry contains `id`, `projectId`, `archivedAt`, `sha256`, and `group:{pipeline:null|Pipeline,executions:Execution[]}`. Original record IDs, source hashes, checks and acceptance remain unchanged. Digest covers JSON bytes of the group. The archive is data, never execution authority.

Existing SQLite fragment transactions and durable JSON replacement commit the archive and the shortened active arrays as ONE image. No sidecar, second commit or database schema migration. Readers validate version, IDs, digest, membership and terminal state; corruption blocks archive access/admission without discarding the original profile. Archive defaults to empty only when absent. Maximum 1,024 entries and 64 MiB serialized archive; reaching either limit blocks archival explicitly. No implicit deletion.

`Hub.persistedImage` must include the archive even if profiles is empty. Archive is excluded from routine renderer snapshots; validated, project-scoped list/read IPC returns read-only projections on demand. Page size defaults to20, max100; a cursor is bound to project, archive revision and offset, and stale cursors fail explicitly. Read removes privileged absolute roots/source snapshots using the existing public-state projection schema. Archive exports retain original complete records.

Known older runtime1e5ae01 preserves unknown top-level profile fields via savedProfile spread, so it preserves this section even though its UI cannot show it. Prove this behavior with its original persistedImage implementation before claiming downgrade compatibility. Other builds are not certified. Keep a closed-profile backup before any separately authorized installation. Prefer rolling back code with the current archive retained; never overwrite later work with a pre-upgrade backup. Normal export includes archive and localCrew together. Profile/fragment schema remains version3.

## Eligibility and atomicity

Pure `planHistoryArchive({pipelines,executions,unresolvedIds,reservedIds})` returns groups of complete terminal ownership. Only accepted, failed or interrupted pipelines without active effects qualify, and every referenced execution must exist once and belong to the same project/pipeline. Include all records carrying that pipeline ID, even a rejected preparation not appended to its execution list; reject shared ownership. Planning, applying, checking and unknown executions are never eligible. A closed pipeline can retain an unexecuted baseline/test proposal or a known completed failed check: archive these with the whole terminal owner, never independently. Standalone checked/no-change/failed/interrupted records qualify if not reserved. A pipeline with zero executions can be archived only when failed/interrupted. Shared, orphaned or inconsistent ownership fails closed. Preserve active records and references.

Archive only enough oldest eligible groups to admit the requested next execution/pipeline while keeping each active array at most20. Admission rechecks after awaiting persistence, preventing a concurrent launch from consuming the same capacity. Serialize archive attempts; do not replay effectful work on error. An archived group already present must have exactly the same digest; otherwise fail closed.

Before commit, keep original arrays/archive in memory. Install the candidate image, mark dirty, and await the existing persistence barrier. On failure restore the previous in-memory records; propagate the original uncertainty and keep the Hub's existing storage failure/quiescence behavior. On uncertain commit, restart reads the authoritative durable image; it contains either all old records or the complete archive plus retained active records. There is no state where archived evidence is missing from both locations. No effects may be admitted on failed persistence. Abort if closure or state changes invalidate the admission after the await.

## Required checks

- A21st record archives an eligible complete group and preserves every original ID/check/acceptance; separate pipeline and execution capacity limits are exercised.
- Unknown/reserved/unfinished effects never archive or release reservations; when every record is protected, admission blocks without changes.
- Invalid hash, wrong project, missing/shared execution, duplicate ID, malformed cursor, unsupported version and resource overflow fail closed.
- Inject pre-commit and committed-but-unacknowledged failure: reopened durable state contains all original records exactly once logically; no provider replay. Use real SQLite and JSON profile stores as independent durability checks.
- Backup/export and reopened profile preserve complete archive contents. Old runtime roundtrip preserves top-level archive while newer runtime can read it again.
- UI history is read-only and stale async responses cannot replace the current project's history or draft.

Alternatives rejected: increasing the20-record limit postpones saturation; dropping completed evidence destroys auditability; sidecar commits add unnecessary crash states; changing the global persistence engine is unrelated scope.
