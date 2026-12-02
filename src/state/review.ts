export type ReviewItem = { key: string; game: string; level: number; seed: number; box: 0 | 1 | 2 | 3 | 4; due: number };

const DAY = 86_400_000;
export const BOX_DAYS = [0, 1, 3, 7, 14];

export function schedule(item: ReviewItem, correct: boolean, now: number): ReviewItem {
  if (!correct) return { ...item, box: 0, due: now };
  const box = Math.min(4, item.box + 1) as ReviewItem['box'];
  return { ...item, box, due: now + BOX_DAYS[box] * DAY };
}
