import type { Rng } from '../music/rng';
import type { Skill } from '../state/adaptive';
import type { PlanItem } from './core/runner';

/** ISO week number × 7919 + year, so everyone's weekly run matches. */
export function weeklySeed(d: Date): number {
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((t.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return week * 7919 + t.getUTCFullYear();
}

const isBoard = (g: string) => g.startsWith('echo') || g === 'interval-pairs';

export function buildGauntlet(unlocked: string[], skills: Record<string, Skill>, rng: Rng, choice: Set<string>, n = 12): PlanItem[] {
  const pool = unlocked.filter((g) => g !== 'tune-up');
  const out: PlanItem[] = [];
  let choices = 0, boards = 0, guard = 0;
  while (out.length < n && guard++ < 500 && pool.length) {
    const g = rng.pick(pool);
    if (choice.has(g) && choices >= 3) continue;
    if (isBoard(g) && boards >= 1) continue;
    if (choice.has(g)) choices++;
    if (isBoard(g)) boards++;
    const lv = skills[g]?.level ?? 1;
    out.push({ game: g, range: [lv, lv], guided: false, seed: rng.int(1, 2 ** 30) });
  }
  return out;
}
