import type { Rng } from '../../music/rng';
import type { Judgement, Round } from '../core/types';
import { note, round } from '../core/gen';
import { composePiece } from '../../pieces/compose';
import { STYLES, STYLE_IDS, type StyleId } from '../../pieces/styles';
import { degreeNote, spellingFor, type Mode } from '../../music/scale';
import { pc, pcName } from '../../music/pitch';
import { voiceProgression } from '../../music/progression';
import { switchJudge } from '../changes/logic';

export type CrateTask = 'key' | 'bass' | 'changes';

export function crateGenerate(style: StyleId | 'any', task?: CrateTask) {
  return (level: number, rng: Rng): Round<number | number[]> => {
    const s: StyleId = style === 'any' ? rng.pick(STYLE_IDS) : style;
    const t: CrateTask = task ?? rng.pick<CrateTask>(level <= 2 ? ['key', 'bass'] : ['key', 'bass', 'changes']);
    const S = STYLES[s];
    const mode: Mode = level <= 3 ? 'major' : rng.pick(S.modes);
    const tonic = rng.int(55, 64);
    const bars = level <= 3 ? 4 : 8;
    const piece = composePiece(s, tonic, mode, bars as 4 | 8, rng);
    const meta = { style: s, task: t, tonic, mode, degrees: piece.degrees };
    if (t === 'changes') {
      const m = { ...meta, changes: piece.changes, total: bars * piece.barSec, barSec: piece.barSec };
      return round(level, [piece.events], piece.changes, piece.events, m);
    }
    if (t === 'key') {
      const home = 60 + ((pc(tonic) - 60 + 120) % 12) - (pc(tonic) > 6 ? 12 : 0);
      const others = [2, 4, 5, 6, 3].map((d) => degreeNote(home, mode, d)).filter((m) => pc(m) !== pc(tonic));
      const slots = rng.shuffle([home, ...rng.shuffle(others).slice(0, level <= 3 ? 2 : 3)]);
      const segments = [piece.events, ...slots.map((m) => [note(m, 0, 1.2, 0.6)])];
      return round(level, segments, slots.indexOf(home), [...piece.events], { ...meta, slots });
    }
    // bass
    const reg = piece.bassRoots;
    const alt = (): number[] => {
      for (;;) {
        const d = [...piece.degrees];
        const k = rng.int(1, d.length - 2);
        d[k] = rng.pick([1, 2, 4, 5, 6].filter((x) => x !== d[k]));
        const roots = voiceProgression({ tonic, mode, degrees: d }, Math.min(...reg) - ((pc(Math.min(...reg)) - pc(36) + 12) % 12)).map((c) => c[0]);
        if (roots.join() !== reg.join()) return roots;
      }
    };
    const a1 = alt();
    let a2 = alt();
    while (a2.join() === a1.join()) a2 = alt();
    const cands = rng.shuffle([reg, a1, a2]);
    const line = (roots: number[]) => roots.flatMap((m, i) => [note(m, i * piece.barSec, piece.barSec * 0.48, 0.6), note(m, i * piece.barSec + piece.barSec / 2, piece.barSec * 0.45, 0.5)]);
    const segments = [piece.events, ...cands.map(line)];
    return round(level, segments, cands.indexOf(reg), piece.events, { ...meta, cands, bassRoots: reg });
  };
}

export function crateJudge(r: Round<number | number[]>, resp: number | number[]): Judgement {
  const m = r.meta as { task: CrateTask; tonic: number; mode: Mode; style: StyleId };
  const key = `${pcName(m.tonic, spellingFor(m.tonic, m.mode))} ${m.mode}`;
  if (m.task === 'changes') {
    const j = switchJudge(r as Round<number[]>, resp as number[]);
    return { ...j, detail: `${STYLES[m.style].name} in ${key}: ${j.detail}` };
  }
  const correct = resp === r.answer;
  return { correct, score: correct ? 1 : 0, detail: m.task === 'key' ? `${STYLES[m.style].name} in ${key}` : correct ? 'That was the bass' : `The bass was line ${(r.answer as number) + 1}` };
}

