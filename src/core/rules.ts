import type { AssetEntry, Manifest } from './manifest.js';

export type Lane = 'inspect' | 'repair' | 'flee';

export interface Rng { next(): number }

export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return {
    next() {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
  };
}

export function hashSeed(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

export interface RunState {
  fuel: number;
  risk: number;
  score: number;
  steps: number;
  inspected: number;
  verified: number;
  decisions: DecisionRecord[];
}

export interface DecisionRecord {
  step: number;
  assetId: string;
  lane: Lane;
  fuelDelta: number;
  riskDelta: number;
  reason: string;
}

export const START_FUEL = 100;

export function assetRisk(a: AssetEntry): number {
  let r = 0.3;
  if (!a.license) r += 0.4;
  if (!a.author) r += 0.2;
  if (a.kind === 'level') r += 0.1;
  return Math.min(1, r);
}

export function assetFuelValue(a: AssetEntry): number {
  let v = 0;
  if (a.license) v += 8;
  if (a.author) v += 4;
  if (a.tags.length > 0) v += 2;
  return v;
}

export function decideLane(a: AssetEntry, rng: Rng): Lane {
  const r = assetRisk(a);
  if (r >= 0.6) return 'inspect';
  if (r >= 0.4) return rng.next() < 0.5 ? 'inspect' : 'repair';
  return rng.next() < 0.5 ? 'flee' : 'repair';
}

export function applyDecision(state: RunState, a: AssetEntry, lane: Lane): DecisionRecord {
  const risk = assetRisk(a);
  let fuelDelta = 0;
  let riskDelta = 0;
  let reason = '';
  if (lane === 'inspect') {
    const v = assetFuelValue(a);
    fuelDelta = v;
    riskDelta = -Math.round(risk * 20);
    reason = a.license ? 'verified licensed asset' : 'inspected unlicensed asset';
    state.inspected++;
    if (a.license && a.author) state.verified++;
  } else if (lane === 'repair') {
    fuelDelta = a.license ? 4 : -6;
    riskDelta = a.license ? -5 : 10;
    reason = a.license ? 'repaired licensed asset' : 'repair failed: missing license';
  } else {
    fuelDelta = -4;
    riskDelta = -Math.round(risk * 10);
    reason = 'fled risky asset';
  }
  state.fuel = Math.max(0, state.fuel + fuelDelta);
  state.risk = Math.max(0, Math.min(100, state.risk + riskDelta));
  state.score += Math.max(0, fuelDelta) * 2 - Math.max(0, riskDelta);
  state.steps++;
  const rec: DecisionRecord = { step: state.steps, assetId: a.id, lane, fuelDelta, riskDelta, reason };
  state.decisions.push(rec);
  return rec;
}

export function newRun(seed: number | string): { state: RunState; rng: Rng } {
  const s = typeof seed === 'string' ? hashSeed(seed) : seed;
  return {
    state: { fuel: START_FUEL, risk: 0, score: 0, steps: 0, inspected: 0, verified: 0, decisions: [] },
    rng: mulberry32(s),
  };
}

export function runArchive(m: Manifest, seed: number | string, maxSteps = 20): RunState {
  const { state, rng } = newRun(seed);
  const pool = m.assets.length ? m.assets : [];
  if (!pool.length) return state;
  for (let i = 0; i < maxSteps; i++) {
    const a = pool[Math.floor(rng.next() * pool.length)];
    const lane = decideLane(a, rng);
    applyDecision(state, a, lane);
    if (state.fuel <= 0) break;
  }
  return state;
}
