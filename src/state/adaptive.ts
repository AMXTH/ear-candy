export type Skill = { level: number; recent: boolean[] };

const WINDOW = 10;

/** Staircase that holds the learner near 80% correct. */
export function step(s: Skill, correct: boolean, maxLevel: number): Skill {
  const recent = [...s.recent, correct].slice(-WINDOW);
  const right = recent.filter(Boolean).length;
  if (right >= 9 && s.level < maxLevel) return { level: s.level + 1, recent: [] };
  if (recent.length >= 6 && right / recent.length <= 0.6 && s.level > 1) return { level: s.level - 1, recent: [] };
  return { level: s.level, recent };
}
