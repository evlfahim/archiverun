import type { AssetEntry } from '../core/manifest';
import { assetRisk, assetFuelValue } from '../core/rules';

export interface PromptModel {
  assetId: string;
  kind: AssetEntry['kind'];
  path: string;
  format: string;
  width?: number;
  height?: number;
  bytes: number;
  hash: string;
  license?: string;
  author?: string;
  tags: string[];
  levelMeta?: AssetEntry['levelMeta'];
  risk: number;
  fuelValue: number;
  lines: string[];
}

/** Build the provenance prompt model for an asset (pure, testable). */
export function buildPrompt(a: AssetEntry): PromptModel {
  const risk = assetRisk(a);
  const fuelValue = assetFuelValue(a);
  const dims = a.width !== undefined && a.height !== undefined ? `${a.width}x${a.height}` : 'n/a';
  const lines = [
    `${a.kind.toUpperCase()}  ${a.id}`,
    `path: ${a.path}`,
    `format: ${a.format}  size: ${dims}  ${a.bytes} bytes`,
    `license: ${a.license ?? 'MISSING'}`,
    `author: ${a.author ?? 'MISSING'}`,
    `tags: ${a.tags.length ? a.tags.join(', ') : '(none)'}`,
    `hash: ${a.hash.slice(0, 16)}…`,
    `risk: ${risk.toFixed(2)}  fuel value: ${fuelValue}`,
  ];
  if (a.levelMeta) {
    const lm = a.levelMeta;
    lines.push(`level: ${lm.name ?? '?'}  difficulty: ${lm.difficulty ?? '?'}  risk: ${lm.risk ?? '?'}`);
    if (lm.notes) lines.push(`notes: ${lm.notes}`);
  }
  return {
    assetId: a.id,
    kind: a.kind,
    path: a.path,
    format: a.format,
    width: a.width,
    height: a.height,
    bytes: a.bytes,
    hash: a.hash,
    license: a.license,
    author: a.author,
    tags: a.tags,
    levelMeta: a.levelMeta,
    risk,
    fuelValue,
    lines,
  };
}
