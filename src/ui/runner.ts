import type { Manifest, AssetEntry } from '../core/manifest';
import { newRun, applyDecision, decideLane, type RunState, type Lane, type Rng } from '../core/rules';

export interface SceneAsset {
  id: string;
  kind: AssetEntry['kind'];
  x: number; // 0..1 across the track
  lane: number; // 0..2
  license?: string;
  author?: string;
}

export interface SceneFrame {
  fuel: number;
  risk: number;
  score: number;
  steps: number;
  playerLane: number;
  assets: SceneAsset[];
  scroll: number; // 0..1 track scroll offset
}

/** Pure scene computation — no canvas needed, safe to unit test. */
export function computeScene(state: RunState, assets: AssetEntry[], scroll: number): SceneFrame {
  const pool = assets.length ? assets : [];
  const sceneAssets: SceneAsset[] = [];
  const count = Math.min(pool.length, 6);
  for (let i = 0; i < count; i++) {
    const a = pool[(state.steps + i) % pool.length];
    const x = ((i / count) + scroll) % 1;
    sceneAssets.push({
      id: a.id,
      kind: a.kind,
      x,
      lane: (state.steps + i) % 3,
      license: a.license,
      author: a.author,
    });
  }
  return {
    fuel: state.fuel,
    risk: state.risk,
    score: state.score,
    steps: state.steps,
    playerLane: state.steps % 3,
    assets: sceneAssets,
    scroll,
  };
}

export interface RunnerOptions {
  manifest: Manifest;
  seed: number | string;
  maxSteps?: number;
  onDecision?: (rec: { assetId: string; lane: Lane }) => void;
}

/** Canvas runner: input loop + renderer. Canvas is only touched in draw(). */
export class Runner {
  state: RunState;
  rng: Rng;
  assets: AssetEntry[];
  maxSteps: number;
  scroll = 0;
  running = false;
  private raf = 0;
  private last = 0;
  private onDecision?: (rec: { assetId: string; lane: Lane }) => void;

  constructor(private canvas: HTMLCanvasElement, opts: RunnerOptions) {
    const { state, rng } = newRun(opts.seed);
    this.state = state;
    this.rng = rng;
    this.assets = opts.manifest.assets;
    this.maxSteps = opts.maxSteps ?? 20;
    this.onDecision = opts.onDecision;
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    const loop = (t: number) => {
      if (!this.running) return;
      const dt = Math.min(64, t - this.last);
      this.last = t;
      this.scroll = (this.scroll + dt / 4000) % 1;
      this.draw();
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  /** Advance one decision (called by input or auto-step). Returns the record. */
  step() {
    if (this.assets.length === 0) return undefined;
    if (this.state.steps >= this.maxSteps || this.state.fuel <= 0) return undefined;
    const a = this.assets[Math.floor(this.rng.next() * this.assets.length)];
    const lane = decideLane(a, this.rng);
    const rec = applyDecision(this.state, a, lane);
    this.onDecision?.({ assetId: rec.assetId, lane: rec.lane });
    this.draw();
    return rec;
  }

  handleKey(key: string): boolean {
    if (key === ' ' || key === 'Enter') {
      this.step();
      return true;
    }
    const laneMap: Record<string, Lane> = { '1': 'inspect', '2': 'repair', '3': 'flee', i: 'inspect', r: 'repair', f: 'flee' };
    const lane = laneMap[key.toLowerCase()];
    if (lane) {
      if (this.assets.length === 0) return false;
      const a = this.assets[Math.floor(this.rng.next() * this.assets.length)];
      const rec = applyDecision(this.state, a, lane);
      this.onDecision?.({ assetId: rec.assetId, lane: rec.lane });
      this.draw();
      return true;
    }
    return false;
  }

  draw() {
    const ctx = this.canvas.getContext('2d');
    if (!ctx) return;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const scene = computeScene(this.state, this.assets, this.scroll);
    // background
    ctx.fillStyle = '#0d1117';
    ctx.fillRect(0, 0, w, h);
    // lanes
    const laneH = (h - 60) / 3;
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i === scene.playerLane ? '#1c2430' : '#141a22';
      ctx.fillRect(0, 40 + i * laneH, w, laneH);
      ctx.strokeStyle = '#2a3340';
      ctx.strokeRect(0, 40 + i * laneH, w, laneH);
    }
    // assets
    for (const a of scene.assets) {
      const x = a.x * w;
      const y = 40 + a.lane * laneH + laneH / 2;
      ctx.fillStyle = a.license ? '#3fb950' : '#d29922';
      ctx.beginPath();
      ctx.arc(x, y, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e6edf3';
      ctx.font = '10px monospace';
      ctx.fillText(a.kind, x - 14, y + 26);
    }
    // player
    const py = 40 + scene.playerLane * laneH + laneH / 2;
    ctx.fillStyle = '#58a6ff';
    ctx.fillRect(40, py - 14, 24, 28);
    // HUD
    ctx.fillStyle = '#e6edf3';
    ctx.font = '14px monospace';
    ctx.fillText(`fuel ${this.state.fuel}  risk ${this.state.risk}  score ${this.state.score}  steps ${this.state.steps}`, 10, 22);
  }
}
