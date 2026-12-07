# Reuse owned history in approval saves

On the expanded-deck package, a 30 MiB profile produced approval round-trip p95 of 213.2 ms against the 200 ms gate. Three subsequent trials produced 189.3, 198.1 and 237.0 ms. The third trial spent 30.3 ms p95 in synchronous store handoff.

Adapt the validated immutable-snapshot implementation from repository commit `96d7b01` to the current profile, including executions, pipelines and archived history. Compare live fields with the previous privately sealed snapshot on each shared capture. Reuse equal branches, copy changed branches, and keep mutable working copies for operations that edit the mission book before submission. A sealed queued image remains stable if its caller later changes the live task.

The store still performs the durable intent write before sending the provider response and records the submitted outcome afterwards. A restart with an uncertain outcome still requires reconciliation. Profile schema, compact JSON, SQLite durability, queue bounds and time limits are unchanged. Reverting the capture optimization preserves compatibility with saved profiles.

An exploratory run of the existing benchmark measured Stop at 113.3 ms p95 and approval at 165.6 ms p95. The synchronous handoff was 0.4 ms p95 for approval. The [release manifest](../evidence/trusted-voyage/release-manifest.json) records the independent package results.
