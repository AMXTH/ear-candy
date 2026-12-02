import type { Lesson } from '../curriculum/units';

/** Replaced by the Score Deck lesson runner (Tasks 21–22). */
export function NotationLesson({ onExit }: { lesson: Lesson; onDone: (acc: number) => void; onExit: () => void }) {
  return (
    <div className="page">
      <button className="ghost" onClick={onExit} aria-label="Back">←</button>
    </div>
  );
}
