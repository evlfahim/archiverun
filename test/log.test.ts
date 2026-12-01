import { describe, it, expect } from 'vitest';
import { scanArchive } from '../src/core/manifest';
import { newRun, runArchive } from '../src/core/rules';
import { buildLog, replay, serializeLog, parseLog, logsEqual } from '../src/core/log';
import { Runner } from '../src/ui/runner';
import { join } from 'node:path';

const root = join(__dirname, '..', 'assets', 'sample');

function stubCanvas(): HTMLCanvasElement {
  const ctx = new Proxy({}, { get: () => () => {} });
  return { width: 800, height: 400, getContext: () => ctx } as unknown as HTMLCanvasElement;
}

describe('run log', () => {
  it('same seed reproduces the same log', () => {
    const m = scanArchive(root);
    const a = replay(m, 'seed-1', 10);
    const b = replay(m, 'seed-1', 10);
    expect(logsEqual(a, b)).toBe(true);
    expect(a.entries.length).toBe(b.entries.length);
    expect(a.final).toEqual(b.final);
  });

  it('different seeds give different logs', () => {
    const m = scanArchive(root);
    const a = replay(m, 'seed-1', 10);
    const b = replay(m, 'seed-2', 10);
    expect(logsEqual(a, b)).toBe(false);
  });

  it('log entries match the final state', () => {
    const m = scanArchive(root);
    const state = runArchive(m, 'seed-3', 10);
    const log = buildLog('seed-3', state, 10);
    expect(log.entries.length).toBe(state.decisions.length);
    expect(log.final.fuel).toBe(state.fuel);
    expect(log.final.score).toBe(state.score);
    expect(log.final.steps).toBe(state.steps);
  });

  it('serialize/parse round-trips', () => {
    const m = scanArchive(root);
    const log = replay(m, 'seed-4', 5);
    const parsed = parseLog(serializeLog(log));
    expect(logsEqual(log, parsed)).toBe(true);
  });

  it('Runner.getLog and replay reproduce the same run', () => {
    const m = scanArchive(root);
    const r = new Runner(stubCanvas(), { manifest: m, seed: 'seed-5', prompts: false });
    for (let i = 0; i < 5; i++) r.step();
    const log1 = r.getLog();
    r.replay(); // same seed
    for (let i = 0; i < 5; i++) r.step();
    const log2 = r.getLog();
    expect(logsEqual(log1, log2)).toBe(true);
  });
});
