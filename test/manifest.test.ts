import { describe, it, expect } from 'vitest';
import { scanArchive } from '../src/core/manifest';

describe('scanArchive', () => {
  const m = scanArchive('assets/sample');

  it('indexes sprites', () => {
    const sprites = m.assets.filter(a => a.kind === 'sprite');
    expect(sprites.length).toBe(3);
    expect(sprites.map(s => s.path).sort()).toEqual(['sprites/boss.png', 'sprites/enemy.png', 'sprites/hero.png']);
  });

  it('indexes textures with dimensions', () => {
    const tex = m.assets.filter(a => a.kind === 'texture');
    expect(tex.length).toBe(3);
    const ground = tex.find(t => t.path.endsWith('ground.png'))!;
    expect(ground.width).toBe(64);
    expect(ground.height).toBe(64);
  });

  it('indexes levels', () => {
    const levels = m.assets.filter(a => a.kind === 'level');
    expect(levels.length).toBe(2);
    expect(levels[0].path).toBe('levels/level1');
  });

  it('reports counts', () => {
    expect(m.counts).toEqual({ sprite: 3, texture: 3, level: 2 });
  });
});
