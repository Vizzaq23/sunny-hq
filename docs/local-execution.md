# Local crew execution — 2026-11-11

## Use it

Open a crewmate's **Local profile → Work on files locally · Ollama**. After a Luffy council, **Open Franky's local tools** opens that profile for the same project. Save a downloaded local model first. Enter one to six existing project-relative source paths and one small change, then choose **Prepare local edits**. Nothing changes during preparation. Review every exact replacement and choose **Approve and apply these edits**. **Review and run check** offers test/build/typecheck/lint scripts that must already exist in package.json; the native dialog shows the actual script before execution. It runs for at most two minutes plus cleanup, with the last 16,000 output characters retained. A zero exit code is a check receipt, not mission acceptance.

Choose smaller files when the model's context budget is exceeded. No new-file creation, unrestricted shell, unattended council execution or automatic repair loop is included. To iterate, inspect the output, refine the objective, and prepare a fresh proposal against current files. Existing source snapshots and replacements remain in the local history for review; Sunny does not automatically undo partial work.

## Decision and persistence

Decision: add explicitly approved local edits and project checks to crew profiles using downloaded Ollama weights. Keep advisory councils and Codex tasks unchanged. Do not open the supervised multi-agent release gate.

The captain supplies a small list of existing source files and an objective. Sunny reads only those files, asks the configured local model for exact replacements, and presents the complete changes before approval. The captain may apply the proposal and separately run an existing package.json test/build/typecheck/lint script. No model-generated shell command, package installation, deletion, publishing or automatic retry is supported. A check runs repository code with the user's OS permissions, not in a sandbox; show this consequence at approval. File boundaries constrain Sunny's editor, not arbitrary project test code.

Use the existing checkout gate throughout preparation and effects. Reject links, private/generated paths, stale contents and unregistered projects. Limit source, proposals, output and runtime. Cancellation stops inference or the owned check tree; uncertain cleanup retains the checkout reservation. No cloud fallback.

Persistence contract (before implementation): optional localCrew.execution records, maximum 20, contain IDs, project/root binding, selected member/model, status, source hashes/text, proposed replacements, timestamps and actual check receipts. Existing JSON/SQLite envelope remains unchanged. Before effects persist applying/checking intent; on restart convert in-flight effects to unknown and reserve their project. Planning/review becomes interrupted. Never replay work or approvals. Uncertain work requires explicit captain reconciliation after checking files/processes. Records are local private profile data and included in existing backup exports; do not commit them.

Compatibility: absent field initializes empty; older applications ignore/drop the field on save and cannot enforce its reservations. Before activation or downgrade, quit Sunny, back up the complete profile, retain old binaries, and reconcile all local operations. Roll back binaries only; never overwrite newer profile data with an old backup. No database migration or model-weight change.

Verification must cover strict input/path validation, no writes before approval, stale source rejection, checkout exclusion, persistence failure before effects, cancellation, recovery without replay, fixed command selection, and a real Ollama-generated edit with an independent test. Synthetic tests do not establish model correctness. Native fixture must verify review/approval controls and result labels. Install only after recording actual build/test results and preserving the daily profile.
