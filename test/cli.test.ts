import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import { buildSummary } from '../src/cli/build-manifest';

describe('build-manifest CLI', () => {
  it('builds a summary for the sample archive', () => {
    const s = buildSummary('assets/sample');
    expect(s.counts).toEqual({ sprite: 3, texture: 3, level: 2 });
    expect(s.totalAssets).toBe(8);
    expect(s.manifestHash).toMatch(/^[0-9a-f]{64}$/);
    expect(s.levels).toHaveLength(2);
    expect(s.issues.length).toBeGreaterThan(0);
  });

  it('prints valid JSON from the CLI entry', () => {
    const out = execFileSync('node', ['--experimental-strip-types', 'src/cli/build-manifest.ts', 'assets/sample'], { encoding: 'utf8' });
    const parsed = JSON.parse(out);
    expect(parsed.root).toBe('assets/sample');
    expect(parsed.counts.level).toBe(2);
    expect(Array.isArray(parsed.levels)).toBe(true);
  });

  it('exits non-zero with usage when no folder is given', () => {
    let code = 0;
    try {
      execFileSync('node', ['--experimental-strip-types', 'src/cli/build-manifest.ts'], { encoding: 'utf8', stdio: 'pipe' });
    } catch (e: any) {
      code = e.status;
    }
    expect(code).toBe(2);
  });
});

describe('npm run manifest wrapper', () => {
  it('propagates exit 2 on usage error via npm run', () => {
    let code = 0;
    try {
      execFileSync('npm', ['run', 'manifest'], { encoding: 'utf8', stdio: 'pipe' });
    } catch (e: any) {
      code = e.status;
    }
    expect(code).toBe(2);
  });
});
