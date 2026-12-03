import type { FC } from 'react';
import type { NoteEvent } from '../../audio/engine';
import type { Rng } from '../../music/rng';
import type { Finish } from '../../ui/hw';

export type Phase = 'demo' | 'guided' | 'scored' | 'review';

export interface Round<A = unknown> {
  id: string;
  seed: number;
  level: number;
  /** Playback segments. play() with no index plays all segments in sequence. */
  segments: NoteEvent[][];
  answer: A;
  /** What the Piano Roll shows at reveal time. */
  reveal: NoteEvent[];
  meta?: Record<string, unknown>;
}

export interface Judgement {
  correct: boolean;
  /** 0..1 */
  score: number;
  /** ≤ 8 words, shown after answering. */
  detail?: string;
}

export interface GadgetProps<A = unknown, R = unknown> {
  round: Round<A>;
  phase: Phase;
  /** Plays a segment (or all). Returns when it finishes. */
  play: (segment?: number) => Promise<void>;
  /** Plays arbitrary events (dry during scoring). */
  playEvents: (events: NoteEvent[], onNote?: (i: number) => void) => Promise<void>;
  submit: (r: R) => void;
  /** Index of the segment sounding right now during round playback, else null. */
  sounding: number | null;
  /** Set once judged (or in demo, with the correct answer shown). */
  result?: Judgement;
  /** True in demo/review or after judging: draw the answer. */
  showAnswer: boolean;
  disabled: boolean;
}

export interface GameDef<A = unknown, R = unknown> {
  id: string;
  name: string;
  body: Finish;
  icon: string;
  maxLevel: number;
  /** Sparse multiple-choice games are flagged so mixes can limit them. */
  choice?: boolean;
  /** Short gap between segments when playing all, seconds. */
  gap?: number;
  /** Segments the round plays by itself; the rest are choices heard on tap (default: all). */
  prompt?: number[];
  /** Play the round automatically when it appears (default true). */
  autoplay?: boolean;
  /** Show the shared "hear again" control (default true). */
  replay?: boolean;
  generate(level: number, rng: Rng): Round<A>;
  judge(round: Round<A>, r: R): Judgement;
  Gadget: FC<GadgetProps<A, R>>;
}
