import { describe, it, expect } from 'vitest';
import { scanArchive } from '../src/core/manifest';
import { buildLevelProfiles, difficultyToRisk, riskLabelFor, levelRiskScore } from '../src/core/levels';
import { join } from 'node:path';

const root = join(__dirname, '..', 'assets', 'sample');

describe('levels', () => {
  it('maps difficulty to risk score', () => {
    expect(difficultyToRisk(1)).toBe(10);
    expect(difficultyToRisk(3)).toBe(50);
    expect(difficultyToRisk(5)).toBe(90);
  });

  it('labels risk bands', () => {
    expect(riskLabelFor(10)).toBe('low');
    expect(riskLabelFor(50)).toBe('medium');
    expect(riskLabelFor(80)).toBe('high');
  });

  it('builds profiles from the sample archive', () => {
    const m = scanArchive(root);
    const profiles = buildLevelProfiles(m);
    expect(profiles.length).toBe(2);
    const p = profiles.find(x => x.id === 'level:level1')!;
    expect(p.id).toBe('level:level1');
    expect(p.difficulty).toBe(1);
    expect(p.riskLabel).toBe('low');
    expect(p.license).toBe('CC0');
    expect(p.issues).toEqual([]);
    const p2 = profiles.find(x => x.id === 'level:level2')!;
    expect(p2.difficulty).toBe(3);
    expect(p2.issues.length).toBeGreaterThan(0);
  });

  it('flags missing license/author in risk score', () => {
    const m = scanArchive(root);
    const lvl = m.assets.find(a => a.kind === 'level')!;
    const clean = levelRiskScore(lvl);
    const dirty = levelRiskScore({ ...lvl, license: undefined, author: undefined });
    expect(dirty).toBeGreaterThan(clean);
  });
});
