# Water rendering — 2026-11-30

The captain requested realistic waves and reflections throughout Sunny while preserving the One Piece artwork. This renderer-only change adds shared local WebGL water to the command deck, illustrated ship view, Grand Line chart, ten crew-room illustrations and project quarters. Source artwork, sprite atlases, geometry, task state and persistence remain unchanged. Decorative header thumbnails remain static.

## Decision and tradeoffs

Four crossing wave scales provide surface-normal lighting, sun glints and angle-dependent sky reflection instead of repeating CSS rings. Illustrated scenes retain their original palette and foam with subtle refraction and reflected light. These are lighting approximations on a 2D scene, not ray-traced reflections of moving crew or a fluid simulation.

`src/waterMask.ts` uses conservative cyan selection and edge-connected open sea to avoid blue roofs. Normalized room apertures exclude interior furniture and rugs. One-pixel erosion and a destination-mask check keep displaced samples away from land. White foam, clouds and waterfall highlights remain illustrated. Canvas placement follows the actual image box, with letterbox compensation for compact room artwork.

Replacement illustrations would discard established artwork and still be static; full 3D water would require scene/depth geometry and a larger runtime. The shared shader adds no dependency, downloaded asset or network destination.

## Runtime boundaries

- Decorative canvases are aria-hidden and ignore pointer input. Existing keyboard controls and task labels remain authoritative.
- App/system reduced motion and scene pause controls freeze water. Hidden documents and offscreen canvases stop scheduling frames; room focus mode follows its visibility setting.
- Animation is capped around 30 fps, pixel ratio at 1.25 and backing width at 1200 pixels. These are workload bounds, not measured FPS guarantees on every GPU.
- Observers, listeners and GPU objects are released on unmount. Failed decoding, unavailable WebGL or lost context leave the original art/gradient available; navigation remounts the effect.
- Transparent desktop companion mode does not gain an opaque ocean rectangle.

## Verification and limits

Isolated worktree: `.sunny-dev/realistic-water`, branch `codex/realistic-water`, based on `05cc5cf`. The primary checkout's existing staged and unstaged work was not included or modified.

- Node 24.18.0; clean `npm ci` and `npm run build` passed (existing bundle-size warning).
- `node --test tests/water-mask.test.cjs tests/deck-motion.test.cjs tests/room-motion.test.cjs`: 15 passed. Mask cases cover disconnected blue roofs, green land, shoreline erosion and blue room furnishings outside apertures.
- Existing hidden Electron fixture extended with `--water-only`: passed on the corrected candidate. Native screenshot pixels verify normal motion, reduced motion, pause and resume. Mobile, island, project quarters and all ten crew rooms were captured; all ten overlay/image alignments passed. Receipt: `.sunny-dev/water-verified/water-result.json`. Screenshots in the same directory. Franky's initial alignment failure was fixed before this passing run.
- Native fixtures used the primary checkout's existing Electron executable against this worktree's built UI and isolated fixture profile; `npm ci` alone does not download the locked Electron 44 executable.
- The broad native workflow failed at its draft-revision contract assertion: an expected rejected IPC evaluation timed out after ten seconds. Receipt: `.sunny-dev/water-workflow/result.json`. This is outside the water journey; baseline attribution remains unverified. Do not call the broad workflow green.
- Full `npm test` was stopped incomplete after 175 passing tests, while still in the lengthy checkpoint fault journeys; no all-suite result exists. The broad native failure remains unresolved. The owned test process tree was stopped; other concurrent test runs were left alone. A focused pass does not establish a clean full suite.

No installation, push, merge or publishing. Rollback is the focused water commit; no data migration or external asset removal is needed.

## Installation candidate — 2026-11-30

The captain explicitly authorized finishing validation and installing the water update. The combined candidate lives in `.sunny-dev/water-install` on `codex/water-install-20261130`, based on `0f4c73b`: it retains the dashboard, local bug-loop and bounded Codex deadline/handoff fixes in addition to the water commit. Concurrent uncommitted coding-worker work remains separate.

The old evaluation timeout did not recur in the first complete combined workflow. Expected IPC rejections now settle inside the renderer and return plain rejection evidence, avoiding a rejected evaluation promise crossing Electron's boundary. The ten-second timeout, rejection-message assertions, stale-draft preservation and no-dispatch assertions remain. A dedicated hidden `--ipc-rejections-only` journey verified 50 repeated rejected updates and unchanged workspace data.

The existing ordered-control bootstrap regression failed before the fix because the optional Claude credential handler loaded before fixture dispatch. Credential claiming now runs only in ordinary application bootstrap, still before Hub/provider initialization. The unchanged regression and coordinator tests pass (10 tests); the fixture remains isolated without weakening its expected import boundary.

Final full-suite, water/workflow and packaged-install receipts are retained in this candidate's `.sunny-dev` directory and logs. The initial incomplete validation above describes the earlier preview, not a release result.

The installed-source integration exposed an opaque dark-mode `.page` layer over the sea; the failing pixel-animation check reproduced it. The compact ship now has an explicit transparent foreground layer. The newer Home harbor and its cropped island water also use the shared renderer, with an accessible pause control. The same check now passes for the command deck and Home harbor at 1440×1050 and 480×850, including pause/resume at both harbor sizes; all ten rooms remain aligned. Evidence: `.sunny-dev/water-integrated/water-result.json` and screenshots. Full workflow after the IPC change passed at `.sunny-dev/workflow-fixed/result.json`.

The broad suite caught the new component-level CSS import in the existing server-rendered external-history test. Water CSS now loads through `src/main.tsx`, alongside the other application styles, leaving the component importable in that test. The unchanged history test and four branch tests pass on rerun (5/5); the branch fixture's first run reported a Git object Permission denied, without a branch-service change.

## Installed result — 2026-11-30

Installed source `80daa272ed86332ada22c47c6502f4ede0222931` as `0.11.0-water-80daa27`; Start Menu and Desktop shortcuts point to it. The previous packages remain available. The app was opened and its Home harbor and The Sunny sea were visually inspected in the actual installed window (1506×973).

- Full `npm test` completed: 1,955 tests, 1,953 passed, two failed, zero skipped/cancelled (`full-tests.log`). These are the CSS-import regression and Git permission case described above; final-source affected regressions passed 17/17 (`final-regressions.log`). This is completed coverage with passing corrective reruns, not one pristine full-suite pass.
- Final hidden full workflow and normal/reduced-motion water journeys passed: `.sunny-dev/final-full/result.json`, `.sunny-dev/final-water-only/water-result.json`. Desktop 1440×1050 and phone 480×850 harbor captures, pause/resume and ten room alignments are retained there. The 50-repeat rejection journey passed without extending its timeout.
- Clean dependency installation, TypeScript/build and contained packaged startup passed. The final startup supervisor accepted the result and observed cleanup (`.sunny-dev/ready-startup/output/supervisor-result.json`). All 360 bundled source/dist files matched; archive SHA-256 `1e3ea2f258ff5cf7b19e98eb800ed0564c8ddea4fab25e4818739091c7e16a30` (`.sunny-dev/ready-package-proof.json`).
- Before activation, 97 stopped-profile files were backed up and hash-verified; all 251 installed package files were verified. Backup: `%LOCALAPPDATA%/Sunny HQ Backups/before-water-80daa27-20261130-133054`. After launch, SQLite integrity remained `ok`, all 20 project IDs, 112 task IDs and 12 pipeline IDs were retained, and model bindings, settings and REA configuration hashes were unchanged (`.sunny-dev/profile-preservation.json`).
- Installation and release receipts: `.sunny-dev/install.json`, `.sunny-dev/validation-ready.json`. No live mission was started, no old task was resumed, and no push/merge or hosted deployment was performed. Hosted CI and user visual acceptance are not claimed. This final evidence update is documentation only; the packaged source remains `80daa27`.

## Larger swells and hull reflection

Open water and painted seas use longer wavelengths. On the deck and in the harbor, the keyed Sunny texture supplies both the reflected colors and the lower hull contour. Each column is mirrored from that contour, compressed, displaced with the swell, tinted teal and faded with distance. The sea pause control and reduced motion also freeze the reflection. The floating desktop companion has no surrounding ocean. The native water fixture checks rendered reflection pixels in motion and at rest.

## Reference correction
The saved water review identifies Evan Wallace's WebGL Water (https://madebyevan.com/webgl-water/) and the three.js GPGPU water demo (https://threejs.org/examples/webgl_gpgpu_water.html). Open water now accepts pointer disturbances, with traveling rings, overlapping surface slopes, distorted sky highlights and moving refracted light patterns. Illustrated water mixes its original pixels with this lighting. Yahyavision Deep Ocean (09/20, attachment 12) supplies the five quarter stops. Brightest colors are confined to glints and focused light so the crew silhouettes stay clear. The renderer models four decaying disturbances analytically and approximates caustics and hull reflections in 2D.

The Island uses the Deep Ocean quarter stops over the chart's connected blue sea, with the original foam and coastline showing through. Chart texture coordinates follow the stretched map image. Pointer events on the scrolling viewport feed wave disturbances during pan. The Sunny painted into the center of the chart has its own compressed, distorted hull reflection beneath it.
