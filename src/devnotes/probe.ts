import { create } from 'zustand';

/** What the learner is looking at right now; dev notes attach it automatically. */
export type ProbeCtx = { game?: string; level?: number; seed?: number; phase?: string; lesson?: string; unit?: number; exercise?: string };

export const useProbe = create<{ ctx: ProbeCtx; set(c: ProbeCtx): void }>((set) => ({
  ctx: {},
  set: (c) => set({ ctx: c }),
}));
