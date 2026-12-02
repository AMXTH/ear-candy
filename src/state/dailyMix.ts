import type { Rng } from '../music/rng';
import type { Skill } from './adaptive';
import type { ReviewItem } from './review';

export type MixStep = { game: string; level: number; rounds: number; seed?: number; lives?: number };

/**
 * Today's session: up to 3 due reviews (oldest first), 2 steps from the next unfinished lesson
 * (at the learner's current level when higher), then one tune-up round. About 20 rounds.
 */
export function buildDailyMix(
  st: { reviews: ReviewItem[]; skills: Record<string, Skill> },
  now: number,
  rng: Rng,
  upcoming: MixStep[],
): MixStep[] {
  const due = st.reviews
    .filter((r) => r.due <= now)
    .sort((a, b) => a.due - b.due)
    .slice(0, 3)
    .map((r) => ({ game: r.game, level: r.level, rounds: 2, seed: r.seed }));
  const fresh = upcoming.slice(0, 2).map((u) => ({
    ...u,
    level: Math.max(u.level, st.skills[u.game]?.level ?? 1),
    rounds: Math.min(u.rounds, 7),
  }));
  void rng;
  return [...due, ...fresh, { game: 'tune-up', level: Math.max(1, st.skills['tune-up']?.level ?? 1), rounds: 1 }];
}
