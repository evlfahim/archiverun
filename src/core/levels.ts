import type { AssetEntry, Manifest } from './manifest.js';

export type RiskLabel = 'low' | 'medium' | 'high';

export interface LevelProfile {
  id: string;
  name: string;
  difficulty: number; // 1-5
  riskLabel: RiskLabel;
  riskScore: number; // 0-100
  license?: string;
  author?: string;
  tags: string[];
  notes?: string;
  issues: string[];
}

export function difficultyToRisk(difficulty: number): number {
  const d = Math.max(1, Math.min(5, Math.round(difficulty)));
  return (d - 1) * 20 + 10; // 10,30,50,70,90
}

export function riskLabelFor(score: number): RiskLabel {
  if (score < 35) return 'low';
  if (score < 65) return 'medium';
  return 'high';
}

export function levelRiskScore(level: AssetEntry): number {
  const meta = level.levelMeta ?? {};
  const difficulty = meta.difficulty ?? 3;
  let score = difficultyToRisk(difficulty);
  if (meta.risk === 'low') score = Math.min(score, 30);
  if (meta.risk === 'high') score = Math.max(score, 70);
  if (!level.license) score += 15;
  if (!level.author) score += 10;
  return Math.max(0, Math.min(100, Math.round(score)));
}

export function buildLevelProfiles(m: Manifest): LevelProfile[] {
  const profiles: LevelProfile[] = [];
  for (const a of m.assets) {
    if (a.kind !== 'level') continue;
    const meta = a.levelMeta ?? {};
    const issues: string[] = [];
    if (!a.license) issues.push('missing license');
    if (!a.author) issues.push('missing author');
    if (meta.difficulty === undefined) issues.push('missing difficulty');
    const score = levelRiskScore(a);
    profiles.push({
      id: a.id,
      name: meta.name ?? a.id.replace(/^level:/, ''),
      difficulty: meta.difficulty ?? 3,
      riskLabel: riskLabelFor(score),
      riskScore: score,
      license: a.license,
      author: a.author,
      tags: a.tags,
      notes: meta.notes,
      issues,
    });
  }
  return profiles.sort((x, y) => x.difficulty - y.difficulty || x.id.localeCompare(y.id));
}
