import type { Manifest } from './manifest.js';
import { newRun, runArchive, type RunState, type DecisionRecord, type Lane } from './rules.js';

export interface LogEntry extends DecisionRecord {
  fuel: number;
  risk: number;
  score: number;
}

export interface RunLog {
  seed: string;
  maxSteps: number;
  entries: LogEntry[];
  final: { fuel: number; risk: number; score: number; steps: number; inspected: number; verified: number };
}

/** Build a run log from a finished run state. */
export function buildLog(seed: number | string, state: RunState, maxSteps: number): RunLog {
  // Reconstruct per-entry snapshots by replaying decisions from the initial state.
  const { state: fresh } = newRun(seed);
  const entries: LogEntry[] = [];
  for (const d of state.decisions) {
    // apply the same deltas to the fresh state to get snapshot values
    fresh.fuel = Math.max(0, fresh.fuel + d.fuelDelta);
    fresh.risk = Math.max(0, Math.min(100, fresh.risk + d.riskDelta));
    fresh.score += Math.max(0, d.fuelDelta) * 2 - Math.max(0, d.riskDelta);
    fresh.steps++;
    if (d.lane === 'inspect') fresh.inspected++;
    entries.push({ ...d, fuel: fresh.fuel, risk: fresh.risk, score: fresh.score });
  }
  return {
    seed: String(seed),
    maxSteps,
    entries,
    final: {
      fuel: state.fuel, risk: state.risk, score: state.score,
      steps: state.steps, inspected: state.inspected, verified: state.verified,
    },
  };
}

/** Serialize / deserialize a run log. */
export function serializeLog(log: RunLog): string {
  return JSON.stringify(log, null, 2);
}

export function parseLog(json: string): RunLog {
  const j = JSON.parse(json);
  if (!j || typeof j !== 'object' || !Array.isArray(j.entries)) throw new Error('invalid run log');
  return j as RunLog;
}

/** Replay a run from a seed and return a fresh log. Same seed => identical log. */
export function replay(m: Manifest, seed: number | string, maxSteps = 20): RunLog {
  const state = runArchive(m, seed, maxSteps);
  return buildLog(seed, state, maxSteps);
}

/** Compare two logs for equality (ignoring formatting). */
export function logsEqual(a: RunLog, b: RunLog): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

export type { Lane };
