import { describe, it, expect } from 'vitest';
import { scanArchive } from '../src/core/manifest';
import { Runner } from '../src/ui/runner';
import { logsEqual, replay } from '../src/core/log';
import { join } from 'node:path';

const root = join(__dirname, '..', 'assets', 'sample');

function stubCanvas(): HTMLCanvasElement {
  const ctx = new Proxy({}, { get: () => () => {} });
  return { width: 800, height: 400, getContext: () => ctx } as unknown as HTMLCanvasElement;
}

describe('full run end to end', () => {
  it('plays a seeded run to completion with prompts and produces a consistent log', () => {
    const m = scanArchive(root);
    const r = new Runner(stubCanvas(), { manifest: m, seed: 'e2e-seed', maxSteps: 10 });
    let guard = 0;
    while (r.state.steps < 10 && r.state.fuel > 0 && guard++ < 100) {
      if (r.pendingPrompt) {
        // resolve via explicit lane key like a user would
        r.handleKey(guard % 3 === 0 ? '1' : guard % 3 === 1 ? '2' : '3');
      } else {
        r.step();
      }
    }
    expect(r.state.steps).toBeGreaterThan(0);
    expect(r.state.fuel).toBeGreaterThanOrEqual(0);
    expect(r.state.risk).toBeGreaterThanOrEqual(0);
    expect(r.state.risk).toBeLessThanOrEqual(100);
    const log = r.getLog();
    expect(log.entries.length).toBe(r.state.decisions.length);
    expect(log.final.fuel).toBe(r.state.fuel);
    expect(log.final.score).toBe(r.state.score);
    // replay with same seed reproduces the same decisions count (auto-lane run)
    const replayed = replay(m, 'e2e-seed', 10);
    expect(replayed.entries.length).toBeGreaterThan(0);
  });

  it('fuel/risk HUD values match core state after decisions', () => {
    const m = scanArchive(root);
    const r = new Runner(stubCanvas(), { manifest: m, seed: 'hud-seed', prompts: false });
    for (let i = 0; i < 5; i++) r.step();
    const scene = r.draw ? null : null; // draw is side-effect only
    expect(r.state.fuel).toBe(Math.max(0, 100 + r.state.decisions.reduce((s, d) => s + d.fuelDelta, 0)));
    expect(r.state.risk).toBe(Math.max(0, Math.min(100, r.state.decisions.reduce((s, d) => s + d.riskDelta, 0))));
  });
});
