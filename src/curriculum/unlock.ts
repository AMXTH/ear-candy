import { UNITS, type Lesson, type Unit } from './units';
import { PASS, type AppState, type LearnMode } from '../state/store';
import type { PlanItem } from '../games/core/runner';

export function findLesson(id: string, units: Unit[] = UNITS): { unit: Unit; lesson: Lesson } | null {
  for (const unit of units) {
    const lesson = unit.lessons.find((l) => l.id === id);
    if (lesson) return { unit, lesson };
  }
  return null;
}

const isDone = (st: AppState, id: string) => (st.lessons[id]?.best ?? 0) >= PASS;

export function isUnitOpen(n: number, st: AppState, units: Unit[] = UNITS): boolean {
  if (st.settings.unlockAll || n <= 1) return true;
  const prev = units[n - 2];
  if (!prev) return false;
  // Any finished lesson counts; the bar is sized to the learner's own track.
  const pool = lessonsFor(prev, st.learnMode);
  const need = Math.min(3, (pool.length ? pool : prev.lessons).length);
  return isUnitOpen(n - 1, st, units) && prev.lessons.filter((l) => isDone(st, l.id)).length >= need;
}

export function isUnlocked(lessonId: string, st: AppState, units: Unit[] = UNITS): boolean {
  const found = findLesson(lessonId, units);
  if (!found) return false;
  if (st.settings.unlockAll) return true;
  const { unit, lesson } = found;
  if (!isUnitOpen(unit.n, st, units)) return false;
  const track = unit.lessons.filter((l) => l.track === lesson.track);
  const i = track.indexOf(lesson);
  return i === 0 || isDone(st, track[i - 1].id);
}

export function lessonsFor(unit: Unit, mode: LearnMode): Lesson[] {
  const listen = unit.lessons.filter((l) => l.track === 'listen');
  const write = unit.lessons.filter((l) => l.track === 'write');
  if (mode === 'listen') return listen;
  if (mode === 'write') return write;
  const out: Lesson[] = [];
  for (let i = 0; i < Math.max(listen.length, write.length); i++) {
    if (listen[i]) out.push(listen[i]);
    if (write[i]) out.push(write[i]);
  }
  return out;
}

export function nextLesson(st: AppState, units: Unit[] = UNITS): Lesson | null {
  for (const u of units) for (const l of lessonsFor(u, st.learnMode)) if (!isDone(st, l.id) && isUnlocked(l.id, st, units)) return l;
  return null;
}

export function lessonToRun(lesson: Lesson): { items: PlanItem[]; lives?: number } {
  const items: PlanItem[] = [];
  let lives: number | undefined;
  for (const s of lesson.steps) {
    if (s.kind !== 'game') continue;
    for (let i = 0; i < (s.guided ?? 0); i++) items.push({ game: s.game, range: s.level, guided: true });
    for (let i = 0; i < s.rounds; i++) items.push({ game: s.game, range: s.level, guided: false, seed: s.seed !== undefined ? s.seed + i : undefined });
    if (s.lives) lives = s.lives;
  }
  return { items, lives };
}

/** Games reachable in free play: any game in a lesson the learner has unlocked. */
export function unlockedGames(st: AppState, units: Unit[] = UNITS): string[] {
  const set = new Set<string>();
  for (const u of units) for (const l of u.lessons) if (isUnlocked(l.id, st, units)) for (const s of l.steps) if (s.kind === 'game') set.add(s.game);
  return [...set];
}
