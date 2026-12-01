# ArchiveRun

> A browser endless runner where every sprite, texture and level you pass is an archived asset whose provenance you inspect, and those inspections decide whether you repair, flee, or take the risky route.

Task: ArchiveRun: browser runner through game asset archives where inspecting sprites, textures and levels as you run drives decisions, better than generic runners by making asset provenance the mechanic #game #web _(idea from Jarvis)_

## Why it is better than what exists
- FFX Runner: keeps the runner tension but replaces fuel/repair with asset-provenance decisions
- JMPR/JMPR-style Unity runners: runs locally in the browser with no engine install and no paid services
- Generic asset-runner clones: provenance is the mechanic, not decoration
- Simple Android runners: adds inspectable archive metadata, licenses, hashes and level difficulty as gameplay

## Features
- Local asset-archive scanner that builds a manifest from sprites, textures and levels with source path, format, dimensions, license, author, hash and tags
- Canvas browser runner with three lanes: inspect, repair, flee
- Inspection prompts at checkpoints: choose to verify license, compare duplicates, or read level notes before committing
- Provenance-driven scoring: licensed/verified assets feed fuel, unknown/duplicate assets drain it
- Level-select as archive triage: each level is a folder of assets with a difficulty and risk profile
- Run log that records every asset inspected and the decision made
- Deterministic seeded runs for replay and testing
- Pure core logic separate from rendering so it can be wrapped as a plugin

## Stack
TypeScript + Vite + Canvas + Node test runner (Vitest); no paid services, no engine install

## Becoming a plugin
Keep src/core pure (manifest, rules, scoring, seeded RNG) and src/ui thin (Canvas renderer + input); expose core as an ESM entry with a manifest.json declaring gameplay hooks (onAssetInspected, onDecision, onRunEnd) so a host can mount it as a browser plugin or embed it in another runner

## Steps
- [x] 1. npm init -y && install typescript, vite, vitest and a minimal test; run npm test
- [x] 2. Add src/core/manifest.ts and scan a sample archive folder into a JSON manifest; test that sprites/textures/levels are indexed
- [x] 3. Add provenance fields (license, author, hash, dimensions, tags) and a validator; test that missing license is flagged
- [x] 4. Add src/core/rules.ts for lane decisions and fuel/risk scoring; test deterministic seeded runs
- [x] 5. Add src/core/levels.ts that turns archive folders into level risk profiles; test difficulty/risk mapping
- [x] 6. Add src/ui/runner.ts Canvas renderer and input loop; verify it renders a seeded run
- [x] 7. Add inspection prompt UI that pauses the run and shows asset provenance; test decision application through core
- [x] 8. Add run log and replay/seed controls; test that the same seed reproduces the same run
- [x] 9. Add sample archive fixtures under assets/sample with known good and unknown assets; test scanner against them
- [x] 10. Add CLI command to rebuild manifest from an archive folder and print summary; test output JSON
- [x] 11. Wire UI decisions to core scoring and show fuel/risk HUD; test one full run end to end
- [x] 12. Write README with how to run locally, how to add an archive, and how to wrap src/core as a plugin
- [x] 13. Add a root index.html that loads src/ui/runner.ts and verify npm run dev and npm run build succeed
- [x] 14. Fix npm run manifest exit-code masking (e.g. node src/cli/build-manifest.ts or a wrapper that propagates exit 2 on usage errors)
- [ ] 15. Ship a built JS artifact for src/core (e.g. tsc/vite build) and point package.json main/exports at it
- [ ] 16. Wire the runner into index.html with a visible canvas/HUD and smoke-test it in a real browser
