import { describe, it, expect } from 'vitest';
import { scanArchive, validateManifest } from '../src/core/manifest';

describe('sample archive fixtures', () => {
  const m = scanArchive('assets/sample');

  it('indexes all fixtures', () => {
    expect(m.counts).toEqual({ sprite: 3, texture: 3, level: 2 });
  });

  it('known-good assets have license, author, dimensions, hash', () => {
    const hero = m.assets.find(a => a.path === 'sprites/hero.png')!;
    expect(hero.license).toBe('CC0');
    expect(hero.author).toBe('Jane Doe');
    expect(hero.width).toBe(32);
    expect(hero.height).toBe(32);
    expect(hero.hash).toMatch(/^[0-9a-f]{64}$/);
    const ground = m.assets.find(a => a.path === 'textures/ground.png')!;
    expect(ground.license).toBe('MIT');
    expect(ground.width).toBe(64);
  });

  it('unknown assets lack provenance', () => {
    const boss = m.assets.find(a => a.path === 'sprites/boss.png')!;
    expect(boss.license).toBeUndefined();
    expect(boss.author).toBeUndefined();
    const cloud = m.assets.find(a => a.path === 'textures/cloud.png')!;
    expect(cloud.license).toBeUndefined();
    expect(cloud.author).toBe('Unknown');
    const level2 = m.assets.find(a => a.path === 'levels/level2')!;
    expect(level2.license).toBeUndefined();
    expect(level2.author).toBeUndefined();
    expect(level2.levelMeta?.difficulty).toBe(3);
  });

  it('validator flags missing license/author on unknown fixtures', () => {
    const issues = validateManifest(m);
    const flagged = new Set(issues.map(i => `${i.assetId}:${i.field}`));
    expect(flagged.has('sprite:sprites/boss.png:license')).toBe(true);
    expect(flagged.has('sprite:sprites/boss.png:author')).toBe(true);
    expect(flagged.has('texture:textures/cloud.png:license')).toBe(true);
    expect(flagged.has('level:level2:license')).toBe(true);
    expect(flagged.has('level:level2:author')).toBe(true);
    // known-good assets are not flagged for license/author
    expect(flagged.has('sprite:sprites/hero.png:license')).toBe(false);
    expect(flagged.has('texture:textures/ground.png:license')).toBe(false);
  });
});
