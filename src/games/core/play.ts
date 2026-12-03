import { getEngine, type NoteEvent } from '../../audio/engine';
import { useApp } from '../../state/store';

/** Plays events and resolves when they end. Dry when scoring. */
export function playEvents(events: NoteEvent[], opts: { dry?: boolean; onNote?: (i: number) => void; onNoteEnd?: (i: number) => void; exclusive?: boolean } = {}): Promise<void> {
  const engine = getEngine();
  engine.setReverb(opts.dry ? 0 : useApp.getState().settings.reverb);
  const h = engine.play(events, { dry: opts.dry, onNote: opts.onNote, onNoteEnd: opts.onNoteEnd, exclusive: opts.exclusive ?? true });
  return h.done;
}
