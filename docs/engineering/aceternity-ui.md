# Aceternity UI on Home

## Decision — 2026-11-16

The captain requested the actual Aceternity Bento Grid on Home. `components.json` already existed with the Aceternity registry; its shadcn configuration now identifies the Vite/React client, Tailwind v4 stylesheet and `@/` aliases. TypeScript and Vite resolve that alias to `src/`.

Installed using `npx shadcn@latest add @aceternity/bento-grid --yes`. The registry-created `src/components/ui/bento-grid.tsx` is retained unchanged. Source: [Aceternity registry item](https://ui.aceternity.com/registry/bento-grid.json), authored by Manu Arora. The shared `cn` helper uses `clsx` and `tailwind-merge`. The installer-added Tabler package is omitted from the integration because this component uses existing Lucide icons.

`HomeBento` composes the installed grid and items with Sunny artwork and scoped styles. Its three buttons open the collapsed captain desk and focus Luffy's existing brief, invoke the existing project-import action, and navigate to the island. They do not launch tasks or represent mission progress. The existing captain panel, saved work and mission controls remain available below the grid. No artwork bytes or backend/persistence behavior change.

Preflight remains disabled. Scoped unlayered CSS supplies the existing Sunny palette, typography, borders and responsive layout without rewriting the vendor component. Both OS and Sunny reduced-motion preferences disable the component's hover translation and transitions. Native buttons retain keyboard activation and visible focus.

## Validation and rollback

Run `npm run build` and the hidden `desktop/workflow-smoke.cjs` fixture against the resulting `dist`. The fixture checks the three shortcut actions, loaded images, desktop/mobile overflow, 200% zoom, and normal/OS/Sunny reduced-motion transitions. It captures `bento-desktop.png`, `bento-mobile.png`, and `bento-zoom.png`. These are synthetic UI checks, not live-provider evidence.

Full backend-suite results and any baseline failures belong in the task's validation receipt; do not infer a full-suite pass from this UI fixture. No lint script is configured.

Rollback the Bento integration commit to restore the preceding Home view; keep the independent Tailwind setup. No data migration or profile rollback is needed.

## Integration — 2026-11-25

Integrated with the newer Captain Watch and exact-run inspector; those controls remain above the shortcuts. Added Sunny dark-appearance rules, retained both motion preferences, and verified the vendor source against the live registry (line endings normalized). Provenance is in docs/licenses/crew-components/sources.json. Current combined validation and unresolved scope: [master upgrade candidate](../evidence/master-upgrade-2026-11-25.md).
