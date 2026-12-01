import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, extname } from 'node:path';
import { createHash } from 'node:crypto';

export type AssetKind = 'sprite' | 'texture' | 'level';

export interface AssetEntry {
  id: string;
  kind: AssetKind;
  path: string; // relative to archive root
  format: string;
  width?: number;
  height?: number;
  bytes: number;
}

export interface Manifest {
  root: string;
  generatedAt: string;
  assets: AssetEntry[];
  counts: { sprite: number; texture: number; level: number };
}

function pngSize(buf: Buffer): { width: number; height: number } | undefined {
  if (buf.length < 24 || buf.readUInt32BE(0) !== 0x89504e47) return undefined;
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, 'utf8'));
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
            readJson(metaPath); // validate level.json parses
            assets.push({
              id: `level:${name}`,
              kind: 'level',
              path: relative(root, full),
              format: 'json',
              bytes: st.size,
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
      assets.push({
        id: `${kind}:${relative(root, full)}`,
        kind,
        path: relative(root, full),
        format: ext.slice(1),
        width: size?.width,
        height: size?.height,
        bytes: buf.length,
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

export function manifestHash(m: Manifest): string {
  const h = createHash('sha256');
  for (const a of m.assets) h.update(`${a.id}|${a.path}|${a.format}|${a.bytes}\n`);
  return h.digest('hex');
}
