import { scanArchive, validateManifest, manifestHash } from '../core/manifest.ts';
import { buildLevelProfiles } from '../core/levels.ts';

export interface ManifestSummary {
  root: string;
  generatedAt: string;
  counts: { sprite: number; texture: number; level: number };
  totalAssets: number;
  manifestHash: string;
  issues: { assetId: string; path: string; kind: string; field: string; message: string }[];
  levels: { id: string; name: string; difficulty: number; riskLabel: string; riskScore: number; issues: string[] }[];
}

export function buildSummary(root: string): ManifestSummary {
  const manifest = scanArchive(root);
  const issues = validateManifest(manifest);
  const profiles = buildLevelProfiles(manifest);
  return {
    root: manifest.root,
    generatedAt: manifest.generatedAt,
    counts: manifest.counts,
    totalAssets: manifest.assets.length,
    manifestHash: manifestHash(manifest),
    issues: issues.map(i => ({ assetId: i.assetId, path: i.path, kind: i.kind, field: i.field, message: i.message })),
    levels: profiles.map(p => ({ id: p.id, name: p.name, difficulty: p.difficulty, riskLabel: p.riskLabel, riskScore: p.riskScore, issues: p.issues })),
  };
}

export function main(argv: string[]): number {
  const root = argv[2];
  if (!root) {
    console.error('Usage: build-manifest <archive-folder>');
    return 2;
  }
  try {
    const summary = buildSummary(root);
    console.log(JSON.stringify(summary, null, 2));
    return 0;
  } catch (err: any) {
    console.error(`Error: ${err?.message ?? err}`);
    return 1;
  }
}

const isMain = process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href;
if (isMain) process.exit(main(process.argv));
