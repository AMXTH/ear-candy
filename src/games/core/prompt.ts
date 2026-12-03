import type { GameDef, Round } from './types';

/** Segments a round plays on its own (start and "hear again"); choice sounds wait for a tap. */
export function promptSegments(def: GameDef, round: Round): number[] {
  return def.prompt ?? round.segments.map((_, i) => i);
}
