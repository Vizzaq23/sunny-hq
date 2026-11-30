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
