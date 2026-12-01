import { describe, it, expect } from 'vitest';
import { scanArchive } from '../src/core/manifest';
import { computeScene, Runner } from '../src/ui/runner';
import { newRun } from '../src/core/rules';
import { join } from 'node:path';

const root = join(__dirname, '..', 'assets', 'sample');

function stubCanvas(): HTMLCanvasElement {
  const ctx = new Proxy({}, { get: () => () => {} });
  return { width: 800, height: 400, getContext: () => ctx } as unknown as HTMLCanvasElement;
}

describe('runner scene', () => {
  it('computes a deterministic scene from a seeded run', () => {
    const m = scanArchive(root);
    const { state } = newRun('seed-1');
    const scene = computeScene(state, m.assets, 0.25);
    expect(scene.assets.length).toBeGreaterThan(0);
    expect(scene.fuel).toBe(100);
    expect(scene.scroll).toBe(0.25);
  });

  it('Runner steps deterministically with the same seed', () => {
    const m = scanArchive(root);
    const r1 = new Runner(stubCanvas(), { manifest: m, seed: 'seed-1' });
    const r2 = new Runner(stubCanvas(), { manifest: m, seed: 'seed-1' });
    for (let i = 0; i < 5; i++) { r1.step(); r2.step(); }
    expect(r1.state.fuel).toBe(r2.state.fuel);
    expect(r1.state.score).toBe(r2.state.score);
    expect(r1.state.decisions.map(d => d.lane)).toEqual(r2.state.decisions.map(d => d.lane));
  });

  it('handleKey applies an explicit lane decision', () => {
    const m = scanArchive(root);
    const r = new Runner(stubCanvas(), { manifest: m, seed: 'seed-2' });
    const before = r.state.steps;
    const ok = r.handleKey('1');
    expect(ok).toBe(true);
    expect(r.state.steps).toBe(before + 1);
    expect(r.state.decisions[r.state.decisions.length - 1].lane).toBe('inspect');
  });
});
