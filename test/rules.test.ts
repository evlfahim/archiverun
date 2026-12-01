import { describe, it, expect } from 'vitest';
import { scanArchive } from '../src/core/manifest';
import { newRun, runArchive, applyDecision, decideLane, assetRisk, assetFuelValue, mulberry32, hashSeed } from '../src/core/rules';

describe('rules', () => {
  const m = scanArchive('assets/sample');

  it('seeded runs are deterministic', () => {
    const a = runArchive(m, 'seed-1', 10);
    const b = runArchive(m, 'seed-1', 10);
    expect(a.score).toBe(b.score);
    expect(a.fuel).toBe(b.fuel);
    expect(a.decisions.map(d => d.assetId + d.lane)).toEqual(b.decisions.map(d => d.assetId + d.lane));
  });

  it('different seeds give different runs', () => {
    const a = runArchive(m, 'seed-1', 10);
    const b = runArchive(m, 'seed-2', 10);
    expect(a.decisions.map(d => d.assetId)).not.toEqual(b.decisions.map(d => d.assetId));
  });

  it('inspecting licensed asset feeds fuel', () => {
    const hero = m.assets.find(a => a.path === 'sprites/hero.png')!;
    const { state } = newRun(42);
    applyDecision(state, hero, 'inspect');
    expect(state.fuel).toBeGreaterThan(100);
    expect(state.verified).toBe(1);
  });

  it('unknown asset drains fuel on repair', () => {
    const enemy = m.assets.find(a => a.path === 'sprites/enemy.png')!;
    const { state } = newRun(42);
    applyDecision(state, enemy, 'repair');
    expect(state.fuel).toBeLessThan(100);
  });

  it('risk scoring: unlicensed asset has higher risk', () => {
    const hero = m.assets.find(a => a.path === 'sprites/hero.png')!;
    const enemy = m.assets.find(a => a.path === 'sprites/enemy.png')!;
    expect(assetRisk(enemy)).toBeGreaterThan(assetRisk(hero));
    expect(assetFuelValue(hero)).toBeGreaterThan(assetFuelValue(enemy));
  });

  it('decideLane returns a valid lane', () => {
    const rng = mulberry32(1);
    for (const a of m.assets) {
      expect(['inspect', 'repair', 'flee']).toContain(decideLane(a, rng));
    }
  });

  it('hashSeed is stable', () => {
    expect(hashSeed('abc')).toBe(hashSeed('abc'));
  });
});
