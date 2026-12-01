import { writeFileSync } from 'node:fs';
import { scanArchive } from '../src/core/manifest.ts';

const root = process.argv[2] ?? 'assets/sample';
const out = process.argv[3] ?? 'src/ui/sample-manifest.json';
const manifest = scanArchive(root);
writeFileSync(out, JSON.stringify(manifest, null, 2));
console.log(`wrote ${out} (${manifest.assets.length} assets)`);
