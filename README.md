# ArchiveRun

A browser endless runner where every sprite, texture and level you pass is an archived asset whose provenance you inspect — and those inspections decide whether you **repair**, **flee**, or take the risky **inspect** route.

![ArchiveRun runner](docs/screenshots/runner.png)

Provenance is the mechanic, not decoration: licensed/verified assets feed fuel, unknown/duplicate assets drain it.

## Why ArchiveRun

| Alternative | What it does | What ArchiveRun adds |
| --- | --- | --- |
| FFX Runner | Runner tension with fuel/repair | Replaces fuel/repair with asset-provenance decisions |
| JMPR / JMPR-style Unity runners | Runs in-browser, no engine install | Local browser build with inspectable archive metadata (license, hashes, tags, difficulty) as gameplay |
| Generic asset-runner clones | Sprites + obstacles | Provenance is the mechanic, not decoration |
| Simple Android runners | Endless runner | Inspectable archive metadata, licenses, hashes and level difficulty as gameplay |

## Features

- Local asset-archive scanner: builds a manifest from sprites, textures and levels (source path, format, dimensions, license, author, hash, tags)
- Canvas browser runner with three lanes: **inspect**, **repair**, **flee**
- Inspection prompts at checkpoints: verify license, compare duplicates, or read level notes before committing
- Provenance-driven scoring: licensed/verified assets feed fuel; unknown/duplicate assets drain it
- Level-select as archive triage: each level is a folder of assets with a difficulty and risk profile
- Run log recording every asset inspected and the decision made
- Deterministic seeded runs for replay and testing
- Pure core logic (`src/core`) separate from rendering, exposed as an ESM plugin entry

## Install and run

```bash
npm install
npm run dev       # Vite dev server — browser runner at http://localhost:5173/
npm run build     # production build (vite + tsc core artifact)
```

The root `index.html` loads `src/ui/main.ts`, which mounts the Canvas runner (`src/ui/runner.ts`) with the bundled sample manifest (`src/ui/sample-manifest.json`, generated from `assets/sample`).

### Controls

- **Space / Enter** — advance one step (auto-lane, or confirm an inspection prompt)
- **1 / i** — inspect   **2 / r** — repair   **3 / f** — flee

Inspection prompts pause the run and show the asset's provenance (path, format, dimensions, bytes, hash, license, author, tags, risk, fuel value). Resolving the prompt applies the decision through core scoring.

## Tests

```bash
npm test          # Vitest suite (41 tests)
```

## Add an archive

An archive is a folder of assets. Expected layout:

```
my-archive/
  sprites/   *.png (+ optional *.png.json sidecar)
  textures/  *.png (+ optional *.png.json sidecar)
  levels/    <level-name>/level.json
```

Each asset may have a sidecar JSON (`<file>.json`) with provenance:

```json
{ "license": "CC0-1.0", "author": "Jane Doe", "tags": ["hero", "ui"] }
```

Level folders carry `level.json`:

```json
{ "name": "Level 1", "difficulty": 2, "risk": "low", "license": "CC0-1.0", "author": "Jane Doe", "notes": "..." }
```

Scan it and print a summary:

```bash
npm run manifest -- my-archive
```

This prints JSON with counts, manifest hash, validation issues (missing license/author/dimensions) and per-level risk profiles. Exit codes: 0 on success, 1 on scan error, 2 on usage error (no folder given).

To regenerate the bundled browser manifest after changing `assets/sample`:

```bash
node --experimental-strip-types scripts/build-browser-manifest.ts assets/sample src/ui/sample-manifest.json
```

## Plugin

`src/core` is pure (no DOM, no canvas) and exposed as a built ESM entry (`dist/core/index.js` + `.d.ts`, built by `npm run build:core`):

```ts
import { scanArchive, validateManifest, runArchive, buildLog, replay, buildLevelProfiles } from 'archiverun-core';
// or directly: import { scanArchive } from './dist/core/index.js'
```

`package.json` `main`/`types`/`exports` point at the built artifact; `manifest.json` declares the same entry plus the gameplay hooks.

`manifest.json` (repo root) declares the gameplay hooks a host can mount:

| Hook | Signature | Purpose |
| --- | --- | --- |
| `onAssetInspected` | `(asset: AssetEntry, state: RunState) => void` | fired when an asset is inspected |
| `onDecision` | `(record: DecisionRecord, state: RunState) => void` | fired after every lane decision |
| `onRunEnd` | `(log: RunLog, state: RunState) => void` | fired when the run ends |

A host can:

1. `scanArchive(folder)` to build a manifest,
2. `validateManifest(m)` to flag missing provenance,
3. `runArchive(m, seed, maxSteps)` for a deterministic auto-lane run, or drive `newRun` + `applyDecision` itself for interactive play,
4. `buildLog` / `replay` / `logsEqual` for run logs and replay,
5. `buildLevelProfiles(m)` for level-select triage (difficulty → risk label).

The UI layer (`src/ui/runner.ts`, `src/ui/prompt.ts`) is thin: Canvas renderer + input. It consumes core and never owns gameplay rules.

## Project layout

```
src/core/    manifest.ts, rules.ts, levels.ts, log.ts, index.ts (pure)
src/ui/      runner.ts (Canvas), prompt.ts (inspection overlay)
src/cli/     build-manifest.ts (archive scanner CLI)
assets/sample/  known-good and unknown fixture assets
test/        Vitest suite (41 tests)
docs/screenshots/  README screenshots
```

## Deterministic runs

Seeds are strings or numbers (`hashSeed` normalizes strings). The same seed reproduces the same decisions, log and score — verified by the test suite.
