import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, extname } from 'node:path';
import { createHash } from 'node:crypto';

export type AssetKind = 'sprite' | 'texture' | 'level';

export interface Provenance {
  license?: string;
  author?: string;
  tags: string[];
}

export interface AssetEntry {
  id: string;
  kind: AssetKind;
  path: string; // relative to archive root
  format: string;
  width?: number;
  height?: number;
  bytes: number;
  hash: string;
  license?: string;
  author?: string;
  tags: string[];
  levelMeta?: { name?: string; difficulty?: number; risk?: string; notes?: string };
}

export interface Manifest {
  root: string;
  generatedAt: string;
  assets: AssetEntry[];
  counts: { sprite: number; texture: number; level: number };
}

export interface ValidationIssue {
  assetId: string;
  path: string;
  kind: AssetKind;
  field: string;
  message: string;
}

function pngSize(buf: Buffer): { width: number; height: number } | undefined {
  if (buf.length < 24 || buf.readUInt32BE(0) !== 0x89504e47) return undefined;
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

function readJson(path: string): any {
  return JSON.parse(readFileSync(path, 'utf8'));
}

function sha256(buf: Buffer): string {
  return createHash('sha256').update(buf).digest('hex');
}

function readSidecar(filePath: string): Provenance {
  const sidecar = filePath + '.json';
  if (existsSync(sidecar)) {
    try {
      const j = readJson(sidecar);
      return {
        license: typeof j.license === 'string' && j.license.trim() ? j.license.trim() : undefined,
        author: typeof j.author === 'string' && j.author.trim() ? j.author.trim() : undefined,
        tags: Array.isArray(j.tags) ? j.tags.filter((t: any) => typeof t === 'string') : [],
      };
    } catch {
      return { tags: [] };
    }
  }
  return { tags: [] };
}

export function scanArchive(root: string): Manifest {
  if (!existsSync(root)) throw new Error(`archive root not found: ${root}`);
  const assets: AssetEntry[] = [];

  const walk = (dir: string, kind: AssetKind) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      const st = statSync(full);
      if (kind === 'level') {
        if (st.isDirectory()) {
          const metaPath = join(full, 'level.json');
          if (existsSync(metaPath)) {
            const meta = readJson(metaPath);
            const buf = readFileSync(metaPath);
            assets.push({
              id: `level:${name}`,
              kind: 'level',
              path: relative(root, full),
              format: 'json',
              bytes: st.size,
              hash: sha256(buf),
              license: typeof meta.license === 'string' && meta.license.trim() ? meta.license.trim() : undefined,
              author: typeof meta.author === 'string' && meta.author.trim() ? meta.author.trim() : undefined,
              tags: Array.isArray(meta.tags) ? meta.tags.filter((t: any) => typeof t === 'string') : [],
              levelMeta: {
                name: typeof meta.name === 'string' ? meta.name : undefined,
                difficulty: typeof meta.difficulty === 'number' ? meta.difficulty : undefined,
                risk: typeof meta.risk === 'string' ? meta.risk : undefined,
                notes: typeof meta.notes === 'string' ? meta.notes : undefined,
              },
            });
          }
        }
        continue;
      }
      if (!st.isFile()) continue;
      const ext = extname(name).toLowerCase();
      if (ext !== '.png' && ext !== '.jpg' && ext !== '.jpeg' && ext !== '.webp') continue;
      const buf = readFileSync(full);
      const size = ext === '.png' ? pngSize(buf) : undefined;
      const prov = readSidecar(full);
      assets.push({
        id: `${kind}:${relative(root, full)}`,
        kind,
        path: relative(root, full),
        format: ext.slice(1),
        width: size?.width,
        height: size?.height,
        bytes: buf.length,
        hash: sha256(buf),
        license: prov.license,
        author: prov.author,
        tags: prov.tags,
      });
    }
  };

  const spritesDir = join(root, 'sprites');
  const texturesDir = join(root, 'textures');
  const levelsDir = join(root, 'levels');
  if (existsSync(spritesDir)) walk(spritesDir, 'sprite');
  if (existsSync(texturesDir)) walk(texturesDir, 'texture');
  if (existsSync(levelsDir)) walk(levelsDir, 'level');

  const counts = { sprite: 0, texture: 0, level: 0 };
  for (const a of assets) counts[a.kind]++;

  return { root, generatedAt: new Date().toISOString(), assets, counts };
}

export function validateManifest(m: Manifest): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  for (const a of m.assets) {
    if (!a.license) {
      issues.push({ assetId: a.id, path: a.path, kind: a.kind, field: 'license', message: 'missing license' });
    }
    if (!a.author) {
      issues.push({ assetId: a.id, path: a.path, kind: a.kind, field: 'author', message: 'missing author' });
    }
    if (a.kind !== 'level' && (a.width === undefined || a.height === undefined)) {
      issues.push({ assetId: a.id, path: a.path, kind: a.kind, field: 'dimensions', message: 'missing dimensions' });
    }
    if (!a.hash) {
      issues.push({ assetId: a.id, path: a.path, kind: a.kind, field: 'hash', message: 'missing hash' });
    }
  }
  return issues;
}

export function manifestHash(m: Manifest): string {
  const h = createHash('sha256');
  for (const a of m.assets) h.update(`${a.id}|${a.path}|${a.format}|${a.bytes}|${a.hash}\n`);
  return h.digest('hex');
}
