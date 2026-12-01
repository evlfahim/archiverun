import { Runner } from './runner';
import { decideLane } from '../core/rules';
import type { Manifest } from '../core/manifest';
import manifestJson from './sample-manifest.json';

const manifest = manifestJson as Manifest;

const canvas = document.getElementById('game') as HTMLCanvasElement | null;
const seedInput = document.getElementById('seed') as HTMLInputElement | null;
const status = document.getElementById('status');

if (!canvas) throw new Error('missing #game canvas');

const seed = seedInput?.value?.trim() || 'archive-1';
const runner = new Runner(canvas, {
  manifest,
  seed,
  maxSteps: 20,
  prompts: true,
  onDecision: ({ assetId, lane }) => {
    if (status) status.textContent = `decision: ${lane} on ${assetId}`;
  },
});

runner.start();

window.addEventListener('keydown', (e) => {
  if (runner.handleKey(e.key)) e.preventDefault();
});

document.getElementById('restart')?.addEventListener('click', () => {
  const s = seedInput?.value?.trim() || seed;
  runner.replay(s);
  runner.start();
});

document.getElementById('auto')?.addEventListener('click', () => {
  // auto-resolve pending prompts with the core's default lane choice
  if (runner.pendingPrompt && runner.pendingAsset) {
    runner.resolvePrompt(decideLane(runner.pendingAsset, runner.rng));
  }
});
