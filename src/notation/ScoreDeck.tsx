import { useEffect, useState } from 'react';
import './notation.css';
import { Body, Screen, Pad } from '../ui/hw';
import { KeyGlyph } from './glyphs';
import { StaffView } from './render';
import { DotsView } from './DotsView';
import { Keypad, MiniKeys } from './Keypad';
import { Transport } from './Transport';
import { applyKey, initEditor, insertPitch, movePitch, keySound, type EditorState, type KeyId } from './keypad';
import type { Diff, Score } from './model';
import { getEngine } from '../audio/engine';

type Props = {
  score: Score;
  onChange?: (s: Score) => void;
  keys?: KeyId[];
  editable?: boolean;
  target?: Score;
  marks?: Diff[];
  good?: boolean;
  piano?: boolean;
  /** Tap the staff to place a note at that line/space. */
  placeOnStaff?: boolean;
  /** Dots mode: slots at or after this index can be placed and dragged. */
  dotsEditFrom?: number | null;
  dotSlots?: number;
  onDotPlace?: (index: number, midi: number) => void;
  onDotRelease?: (index: number, midi: number) => void;
  dotsGhost?: number[];
  transport?: boolean;
  resetKey?: string;
  highlight?: number | null;
  onNoteTap?: (index: number) => void;
  /** Rhythm writing: a pad that inserts this pitch at the current duration. */
  rhythmPitch?: number;
};

export function ScoreDeck({ score, onChange, keys = [], editable, target, marks, good, piano, placeOnStaff, dotsEditFrom, dotSlots, onDotPlace, onDotRelease, dotsGhost, transport = true, resetKey, highlight, onNoteTap, rhythmPitch }: Props) {
  const [ed, setEd] = useState<EditorState>(() => initEditor(score));
  const [head, setHead] = useState<number | null>(null);
  useEffect(() => setEd(initEditor(score)), [resetKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const cur = editable ? ed.score : score;
  const update = (next: EditorState) => {
    setEd(next);
    onChange?.(next.score);
  };
  const sound = (m: number) => getEngine().play([{ midi: m, time: 0, dur: 0.6, vel: 0.6 }], { dry: true, exclusive: false });
  return (
    <Body finish="graphite" className="sdeck" style={{ width: '100%' }}>
      <Screen className="screen">
        {cur.clef === 'dots' ? (
          <DotsView score={cur} highlight={head ?? highlight} slots={dotSlots} editableFrom={dotsEditFrom} onPlace={onDotPlace} onRelease={onDotRelease} ghost={dotsGhost} good={good} marks={marks?.map((m) => m.index)} />
        ) : (
          <StaffView
            score={cur}
            highlight={head ?? highlight}
            cursor={editable ? ed.cursor : null}
            marks={marks}
            good={good}
            onNoteTap={onNoteTap}
            onTap={
              editable && placeOnStaff
                ? (m) => {
                    sound(m);
                    update(insertPitch({ ...ed, chord: ed.chord }, m));
                  }
                : undefined
            }
            onMoveNote={
              editable && placeOnStaff
                ? (i, m) => {
                    sound(m);
                    setEd((cur) => {
                      const next = movePitch(cur, i, m);
                      if (next !== cur) onChange?.(next.score);
                      return next;
                    });
                  }
                : undefined
            }
          />
        )}
      </Screen>
      {transport && <Transport score={cur} target={target} onPlayhead={setHead} />}
      {editable && piano && (
        <MiniKeys
          onKey={(pc) => {
            const m = (ed.octave + 1) * 12 + pc;
            sound(m);
            update(insertPitch(ed, m));
          }}
        />
      )}
      {editable && rhythmPitch !== undefined && (
        <Pad label="Note" tone="red" style={{ height: 64 }} onPress={() => { sound(rhythmPitch); update(insertPitch(ed, rhythmPitch)); }}>
          <KeyGlyph k={ed.dur} />
        </Pad>
      )}
      {editable && keys.length > 0 && <Keypad keys={keys} dur={ed.dur} chord={ed.chord} onKey={(k) => {
        const next = applyKey(ed, k);
        const ev = keySound(k, ed, next, rhythmPitch);
        if (ev.length) getEngine().play(ev, { dry: true, exclusive: true });
        update(next);
      }} />}
    </Body>
  );
}
