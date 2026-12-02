import type { Mode } from '../music/scale';

export type Comp = 'arp' | 'block' | 'pulse' | 'broken' | 'shell' | 'gospel' | 'lazy';
export type StyleDef = {
  name: string;
  bpm: [number, number];
  swing: boolean;
  sevenths: boolean;
  comp: Comp;
  walk: boolean;
  melody: number[][]; // rhythm cells in beats
  progs: number[][]; // 4-bar degree cycles
  modes: Mode[];
};

export const STYLES = {
  ballad: { name: 'Ballad', bpm: [64, 76], swing: false, sevenths: false, comp: 'arp', walk: false, melody: [[0, 2], [0, 1, 2], [0, 3]], progs: [[1, 6, 4, 5], [1, 5, 6, 4], [1, 4, 6, 5]], modes: ['major', 'minor'] },
  blues: { name: 'Blues', bpm: [84, 100], swing: true, sevenths: true, comp: 'shell', walk: false, melody: [[0, 0.5, 1.5, 2.5], [0, 1.5, 2], [0.5, 1, 2.5]], progs: [[1, 1, 4, 4], [1, 4, 1, 5], [4, 4, 1, 5]], modes: ['major'] },
  gospel: { name: 'Gospel', bpm: [70, 84], swing: false, sevenths: true, comp: 'gospel', walk: false, melody: [[0, 1, 2], [0, 1.5, 2, 3], [0, 2, 3]], progs: [[1, 4, 1, 5], [1, 6, 2, 5], [4, 1, 2, 5]], modes: ['major'] },
  pop: { name: 'Pop', bpm: [96, 112], swing: false, sevenths: false, comp: 'pulse', walk: false, melody: [[0, 1, 1.5, 2.5], [0, 0.5, 1, 2], [0, 1.5, 3]], progs: [[1, 5, 6, 4], [6, 4, 1, 5], [1, 4, 5, 4]], modes: ['major', 'minor'] },
  jazz: { name: 'Jazz', bpm: [104, 128], swing: true, sevenths: true, comp: 'shell', walk: true, melody: [[0, 0.5, 1, 1.5, 2.5], [0.5, 1.5, 2, 3], [0, 1, 2.5]], progs: [[2, 5, 1, 1], [1, 6, 2, 5], [3, 6, 2, 5]], modes: ['major', 'minor'] },
  classical: { name: 'Classical', bpm: [76, 96], swing: false, sevenths: false, comp: 'broken', walk: false, melody: [[0, 1, 2, 3], [0, 0.5, 1, 2], [0, 2, 3]], progs: [[1, 4, 5, 1], [1, 2, 5, 1], [1, 6, 4, 5]], modes: ['major', 'minor'] },
  lofi: { name: 'Lo-fi', bpm: [70, 84], swing: true, sevenths: true, comp: 'lazy', walk: false, melody: [[0, 1.5, 2], [0.5, 2, 3], [0, 3]], progs: [[2, 5, 1, 6], [4, 3, 2, 1], [1, 6, 4, 5]], modes: ['major', 'minor'] },
} satisfies Record<string, StyleDef>;

export type StyleId = keyof typeof STYLES;
export const STYLE_IDS = Object.keys(STYLES) as StyleId[];
