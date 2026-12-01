# Changelog

## 0.1.0

Initial release.

- Local asset-archive scanner: builds a manifest from sprites, textures and levels (source path, format, dimensions, license, author, hash, tags)
- Provenance validator: flags missing license/author/dimensions
- Canvas browser runner with three lanes: inspect, repair, flee
- Inspection prompts at checkpoints with provenance overlay
- Provenance-driven scoring: licensed/verified assets feed fuel; unknown/duplicate assets drain it
- Level-select as archive triage: difficulty → risk profile per level folder
- Run log recording every asset inspected and the decision made
- Deterministic seeded runs for replay and testing
- CLI (`npm run manifest -- <folder>`) printing a JSON summary with exit codes 0/1/2
- Pure core exposed as a built ESM plugin entry (`dist/core/index.js` + `.d.ts`) with gameplay hooks (`onAssetInspected`, `onDecision`, `onRunEnd`)
- Vitest suite (41 tests) and production build (vite + tsc)
