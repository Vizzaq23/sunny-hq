# Release A mission qualification

The current Windows candidate is `c083f01`. All 2,014 source tests and all 18 distinct offline package scenarios passed. The ordinary-launcher journey took 146.1 seconds with both validators finished. Earlier deadline misses and outstanding external release requirements are documented below.

## Earlier package

The Windows package built from `af05c044772e489001c7c1385ec24c5a292ba3da` completed the two-attempt `journey-cue` fixture. Both attempts used the normal mission, build, review and playable-result handlers with the finite offline provider. The captain action was scripted. Live provider qualification and the human installation decision are separate.

| Observation | Initial attempt | Requested revision |
| --- | --- | --- |
| Source behavior | 42 and “Hello crew” | 43 and “Hello crew again” |
| Sealed manifest SHA-256 | `cba09927b13d3bd055ee7a9b3b6ce4f5982ad7269cd492ff1b4c2369ede69998` | `a76923dc10e90e08dccb6b0e1000865eabece0da7fdaa20591d1dd0a1206d27c` |
| Independent review records | Two approvals bound to the result and attempt | Two approvals bound to the revised result and attempt |
| Runtime | One recorded interaction, confirmed stop | One recorded interaction, confirmed stop |

The seeded project returned 0 and an empty greeting. Its supplied test exited 1. Extracting the same test from both reviewed commits produced identical bytes and exit 0 in both cases. The test SHA-256 was `57c53442ac7ed43b9e5d5fb17a8882d432f18fc0770f220175074cecb118e061`. The feedback record references the first hash and debits one revision. The acceptance record references the second hash. A new Electron process reopened the same identity, including the first attempt, without replaying work.

The read-only Python check hashed the four saved HTML and JavaScript files against their respective sealed manifests after restart. Changing one JavaScript file in a temporary copy caused the check to fail.

## Reproduce the byte check

Run `python scripts/test_voyage_journey.py PATH_TO_FIXTURE_ROOT` with the directory containing both `profile` and `evidence`. The recorded run is in `.sunny-dev/release-a-journey-cue-6945dc593d9c41eb8a66bd2a726d8ec1` in the expanded-deck checkout. The raw receipts are `evidence/supervisor-result.json`, `evidence/phase-1.json`, `evidence/phase-2.json` and `independent-oracle.json`. The accepted run took 299,494 ms against a 300,000 ms deadline. Two earlier runs ended after feedback. Their incomplete receipts remain available.

## Rebuilt candidate

The package from `c083f01` reuses immutable history during durable approval saves. In three consecutive 30 MiB trials, Stop p95 was 107.6, 94.9 and 133.0 ms. Approval p95 was 140.7, 136.7 and 141.9 ms. The earlier package measured 213.2, 189.3, 198.1 and 237.0 ms against the same 200 ms approval limit.

The first full journey on this package recorded both reviewed results and scripted acceptance. Its first phase completed at 295,737 ms, and the supervisor reached its 300,000 ms limit before restart verification. Cleanup was observed. The raw receipt is in `.sunny-dev/f-final/journey-cue/evidence`.

The supplied project test independently failed on the seed and passed on both reviewed revisions from this package. The saved outputs were 42 / “Hello crew” and 43 / “Hello crew again”. The first run's source oracle is in `.sunny-dev/f-final/journey-cue/independent-oracle.json`.

Two diagnostic runs also reached the deadline. A local microbenchmark measured 91.0 ms for a Git read through the Windows launcher and 47.9 ms through the same installation's direct executable. The direct-executable journey still timed out after feedback while the Windows validation suites were running. A separate Git trace counted 2,348 completed commands before timeout, including 504 ancestry checks, 470 workspace identity reads and 248 repository-root reads. These counts include concurrent commands. Git durations cannot be added to infer elapsed time saved. The aggregate is in `.sunny-dev/f-gittrace/git-profile-summary.json`. Investigate repeated reads within one unchanged operation, retaining fresh checks across mutations, persistence barriers and authority decisions.

With the Windows validators finished, an isolated run using the installed Git for Windows executable completed both attempts and restart in **107,928 ms** under the same 300,000 ms deadline. The executable and ASAR hashes matched the previous trials. Python verified the sealed results `ad11c8f2e749e27e35cbdb3e6927571f6b1e688af43a2fe6585c50bf7a2cee42` and `3508763bb0fd1d69a2cbc08ad0a07a5821411f460cda925bc653069fcd8c1c01`. The unchanged project test failed on the seed and passed on each reviewed version. Raw receipts and the source oracle are in `.sunny-dev/f-isolated/journey-cue`. The trial changed PATH only for its own process tree.

The isolated repeat with the **ordinary Windows Git launcher** completed in **146,134 ms** with cleanup observed. Both reviews, the feedback debit, final scripted acceptance and reopening without replay were recorded. Python independently checked both sealed manifests and all four saved assets. The unchanged project test again failed on the seed and passed both revisions. The fixture is in `.sunny-dev/f-stock/journey-cue`. Across these trials all 18 distinct package scenarios have a passing receipt. The earlier timeouts remain relevant to performance under load.

The other 17 unique package scenarios passed, including all eight recovery cases, run-ui, playable restart, both reduced-motion settings, audio, and native Stop and approval at 1, 10 and 30 MiB. The run-ui fixture recorded 67 cases and 45 keyboard entries. The independent quarters check found zero failures across 16 state and size combinations.

Both complete Windows validation shards passed on clean checkouts of `c083f01` under Node 24.18.0. The first passed 965 tests and the second passed 1,049, with zero failures, skips or cancellations. Both rebuilt the same source fingerprint and passed the hidden native Electron workflow. The two-writer delivery case that failed in the earlier full run passed in this full run. GitHub returned no push or pull-request workflow runs for the candidate commit.

## Release boundaries

| Prerequisite | Evidence or open condition |
| --- | --- |
| Baseline and exact package | The [release manifest](release-manifest.json) identifies the build, local validation results and package receipts. |
| Approval and reconnect | The synthetic suite covers approval decisions. Live pending-request replay remains unverified. |
| Recovery and containment | Recovery, native Stop and approval measurements are recorded separately in the manifest. A native stopped-profile capture has separate admission requirements. |
| Continuous crew mission | The earlier package completed revision and restart with a finite offline provider. The preceding section records timing and restart evidence for the rebuilt package. The full live journey from a council brief through accepted work remains open. Production supervised execution is closed in `desktop/supervised-runs.cjs`. |
| Hosted CI and release | No hosted qualification or installation is claimed for this candidate. Keep the current daily profile and shortcuts until the release prerequisites and installation decision are satisfied. |
