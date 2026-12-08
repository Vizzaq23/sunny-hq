# Frontend design references

| Resource | Use |
| --- | --- |
| [backgrounds.supply](https://backgrounds.supply) | Backgrounds and textures |
| [uxpilot.ai/motion](https://uxpilot.ai/motion) | Ready-made motion effects |
| [horizonx.so](https://horizonx.so) | UI kits and design assets |
| [inspora.design](https://inspora.design) | Design resources |
| [motionin.design](https://motionin.design) | Motion design prompts |
| [bencho.dev](https://bencho.dev) | Interactive React components |
| [styles.refero.design](https://styles.refero.design) | Design styles for AI agents |
| [60fps.design](https://60fps.design) | UI animations |
| [mobbin.com](https://mobbin.com) | App UI and flows |

## Sunny navigation and reading surfaces, December 7, 2026

The overview opens on the Thousand Sunny. An outstanding decision opens its exact job. The queue below the ship shows the owner, job, project and state. Ship controls opens the separate station and run controls. An always-visible desktop navigation list gives Inbox and Briefings direct entries. On a compact screen the same entries live in the keyboard-accessible menu.

The previous narrow rail put five destinations behind More. A horizontal menu would use less desktop width but would wrap the ten destinations as the window narrows. The wider vertical rail keeps their labels readable. The inbox uses visible state filters, while project and text filters expand on demand. Linear documents the priority inbox and the move from an update to its underlying issue. Primer describes choosing navigation according to the current task. [Linear Inbox](https://linear.app/docs/inbox) · [Primer navigation](https://primer.style/product/ui-patterns/navigation/)

The palette comes from Yahyavision’s Deep Ocean sheet. The printed colors are `#E0F7FF`, `#7FD4F5`, `#2A8FD8`, `#1446A0` and `#0A1A4A`. The lightest and darkest swatches form the selected navigation pair. The middle blue marks its edge. Neutral reading surfaces keep long transcripts legible in both appearances. Existing ship, portrait and room artwork retain their original colors.

Run the Electron workflow fixture with `--whole-ui-audit` after building. It covers the destinations at 1440 and 390 pixels, all ten core crew workspaces, the crew profile panels, library search, settings groups and compact navigation. Use `--review-preview` on the desktop entry point to explore the design with sample work.

### Overview composition

The desktop deck pairs the ship with one decision. On narrow windows the decision comes first. The roster shows members with active tracked work and their assignments. A single job opens directly. Multiple jobs open a filtered list. More crew reveals the other members; All jobs reveals filters and history. Deck and workspace controls, plus secondary navigation, stay behind named disclosures. No job, permission, or acceptance is started by inspection.
