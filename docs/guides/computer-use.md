# Windows computer use

Decision, 2026-12-01: add a main-process Windows adapter to existing direct Codex conversations. Keep the current provider, crew, renderer isolation and supervised-run release gates. Local advice, managed runs and their reviewers, REA investigations and Morgans do not receive this capability.

The proposed tool lists visible windows, captures one selected window, and performs one click, text entry, key or scroll action. Every observation and action requires the captain's existing exact-call approval. Screenshots and window titles can contain private information; approval explicitly permits sending that observation to the conversation's provider. Input cannot target Sunny's own process. Actions bind to a short-lived observation, window handle, process ID and geometry; changes require a fresh observation. Only one computer operation may be pending. Interrupt/disconnect cancels pending approval and native work. No automatic retry.

Use the existing task tool-dispatch intent and recovery path. There is no database schema migration or persistent permission grant. Pending approval, observation tokens and duplicate-call guards are memory-only; process restart grants nothing. An unresolved persisted dispatch intent blocks further actions. This service's saved log receipts omit typed text and image bytes; provider conversation retention is separate. Rollback is the previous package; no profile conversion is required.

Alternatives: inherited MCP would obscure per-task authority; a second agent runtime would duplicate scheduling and recovery. Native main-process tools keep validation close to Sunny's existing approval and stop controls.

Native implementation references: [Windows SendInput](https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-sendinput), [PrintWindow](https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-printwindow). Elevated/secure desktops are not supported. A successful input API call proves dispatch, not the application's resulting behavior; inspect again after each action.

Validation and installation status will be recorded after implementation. This document alone does not establish working or installed computer access.

## How to use

Start a new direct Luffy or specialist conversation in a registered project and ask it to work in a named open Windows app. Approve window-title sharing, then the selected window screenshot. Each input requires its own approval and a fresh observation token. Use Stop to cancel. Approval is not a standing permission. Switching tasks, moving/renaming/closing the window or restarting Sunny requires fresh observation. Existing provider threads do not retroactively gain tools.

Supported: visible, non-minimized windows; left click; literal Unicode text (no control characters or pasted keystroke expressions); Enter/Tab/Escape/Backspace/Delete/arrows/Home/End/PageUp/PageDown; bounded vertical scrolling. No launching arbitrary executables, shell tool, clipboard changes, dragging, global hotkeys or elevated desktop support is added by this adapter. Existing file/terminal capabilities are separate. Sunny/Electron windows are excluded so the tool cannot approve its own prompts.

Windows input shares the physical desktop. Foreground/window/geometry checks reduce wrong-target input but do not make another app a sandbox; foreground changes can still interrupt a batch. Partial/uncertain input requires reconciliation, never automatic retry. Some GPU-backed or protected windows can produce blank PrintWindow captures; a blank image is not proof of application content.

## Verification — 2026-12-01

- Clean Node 24.18.0 `npm ci` passed. Electron install helper explicitly completed because npm withheld dependency lifecycle scripts. Production build/typecheck passed. No lint command exists.
- 106 focused tests passed across computer service/real Hub, existing Hub, captain, approvals, replay and REA boundaries. These include literal-content validation, no effects on decline/cancel, stale/foreign target rejection, duplicate calls, single-use observation tokens, durable uncertain dispatch, and packaged script resolution. Expected denial behavior comes from the authority contract; the new tests do not constitute an independent security audit.
- `node scripts/check-computer-native.cjs`: actual Windows enumeration and PNG capture, literal `Sunny literal {ENTER} $() café`, exactly two button activations verified by the independent WinForms receiver, and stale-title rejection. Scroll API dispatch succeeded; scrolling application content is not separately verified. An initial Unicode pipe-encoding failure was corrected and the same native check passed.
- `node scripts/check-computer-live.cjs --run`: real Sunny Hub, connected Codex model `gpt-6.1-sol`, actual `windows → observe → type → observe`, and independent receiver text `Sunny live proof`. Captain approval was synthetic and constrained to this disposable fixture, not a human acceptance test. Production profile was not used. The first attempt rejected a redundant windowId; the final implementation validates that optional ID against the observation and the fresh attempt passed. No uncertain input was replayed.
- Generated protocol types from the installed Codex CLI confirm `inputImage/imageUrl` tool responses.
- `electron desktop/workflow-smoke.cjs --computer-only`: existing approval UI at 1440×1050 and 390×844; exact read-only preview, reachable controls, keyboard focus, and two clicks produce one decision. Screens inspected. Synthetic IPC does not prove real human approval.
- Full UI workflow fails the same Watch-row assertion (`3 !== 4`, original line254) on both this candidate and untouched3211ccf. The focused computer flow passes. No unrelated UI correction is included.
- Broad `npm test` began before the last refinements and is still running at this milestone. Do not call it a final-revision clean suite. Logs are ignored `.sunny-computer-*.log`; durable receipts and screenshots are under `.sunny-dev/computer-native-check`, `.sunny-dev/computer-live-check`, and `.sunny-dev/workflow-check`.

Branch: `codex/computer-use-20261201`, base3211ccf (latest island-water installed lineage). Primary checkout and its staged Tailwind work are untouched. No hosted CI, merge or public deployment. Packaging/install status is recorded separately below.

## Installed package — 2026-12-01

Installed side by side at `%LOCALAPPDATA%\Programs\Sunny HQ\versions\0.11.0-computer-1e5ae01`, source commit1e5ae01. Both Desktop and Start Menu shortcuts were read back and point there; previous island-water3211ccf remains installed and original shortcuts are backed up in `.sunny-dev/shortcut-backups`. All252 installed files match the tested output.

Exact package checks: bundled computer modules and Hub/captain match source; PowerShell helper is unpacked and successfully runs through the actual packaged Electron runtime; contained startup supervisor accepted with observed process cleanup and no provider effects. Receipt: `.sunny-dev/computer-startup/out/supervisor-result.json`; install receipt: `.sunny-dev/install.json`.

Read-only profile comparison preserved20 project IDs,113 task IDs, settings, localCrew, world and REA configuration hashes. No production profile write, mission replay or running-session restart was performed. The observed running process remains ui-polish1297667: use tray Quit, reopen through the updated shortcut, then start a new conversation to activate this build and its tool catalog. Activation and human acceptance remain unverified.
