export type GameStep = { kind: 'game'; game: string; level: [number, number]; rounds: number; guided?: number; lives?: number; seed?: number };
export type NotationStep = { kind: 'notation'; exercise: string; level: number; count: number };
export type GauntletStep = { kind: 'gauntlet'; rounds: number; lives: number; weekly?: boolean };
export type Step = GameStep | NotationStep | GauntletStep;
export type Track = 'listen' | 'write';
export type Lesson = { id: string; title: string; track: Track; steps: Step[] };
export type Unit = { n: number; title: string; lessons: Lesson[] };

const L = (id: string, title: string, steps: Step[]): Lesson => ({ id, title, track: 'listen', steps });
const W = (id: string, title: string, steps: Step[]): Lesson => ({ id, title, track: 'write', steps });
export const game = (g: string, level: [number, number], rounds: number, extra: Partial<GameStep> = {}): GameStep => ({ kind: 'game', game: g, level, rounds, ...extra });
export const ex = (exercise: string, level: number, count: number): NotationStep => ({ kind: 'notation', exercise, level, count });

export const UNITS: Unit[] = [
  { n: 1, title: 'High, low, same', lessons: [] },
  { n: 2, title: 'Follow the shape', lessons: [] },
  { n: 3, title: 'Hear the beat', lessons: [] },
  { n: 4, title: 'Steps, skips, names', lessons: [] },
  { n: 5, title: 'Sharps and flats', lessons: [] },
  { n: 6, title: 'Notes together', lessons: [] },
  { n: 7, title: 'Major and minor', lessons: [] },
  { n: 8, title: 'Chord root', lessons: [] },
  { n: 9, title: 'Find home', lessons: [] },
  { n: 10, title: 'Chord changes', lessons: [] },
  { n: 11, title: 'Rebuild a phrase', lessons: [] },
  { n: 12, title: 'Listen inside a piece', lessons: [] },
  { n: 13, title: 'Final projects', lessons: [] },
];

/** Lessons are added per unit as games and exercises land. */
export function addLessons(unit: number, lessons: Lesson[], at?: number): void {
  const u = UNITS[unit - 1];
  const fresh = lessons.filter((l) => !u.lessons.some((x) => x.id === l.id));
  if (at === undefined) u.lessons.push(...fresh);
  else u.lessons.splice(at, 0, ...fresh);
}

export { L, W };
