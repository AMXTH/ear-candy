import { useState } from 'react';
import './rebuild.css';
import type { GadgetProps } from '../core/types';
import { Pad, Icon, Led } from '../../ui/hw';
import { gridToEvents, type Grid, type RebuildMeta } from './logic';

export function RebuildGadget({ round, play, playEvents, submit, showAnswer, disabled }: GadgetProps<Grid, Grid>) {
  const m = round.meta as RebuildMeta;
  const first = round.answer[0]!;
  const [pass, setPass] = useState<'rhythm' | 'pitch'>('rhythm');
  const [on, setOn] = useState<boolean[]>(() => [true, ...Array(7).fill(false)]);
  const [grid, setGrid] = useState<Grid>(() => [first, ...Array(7).fill(null)]);
  const [now, setNow] = useState<number | null>(null);
  const current: Grid = pass === 'rhythm' ? on.map((o, i) => (o ? (i === 0 ? first : m.twoPass ? grid[i] ?? first : 0) : null)) : grid;
  const hearMine = () => {
    const g = current.map((s, i) => (s === null ? null : s ?? first));
    const ev = gridToEvents(g, m.rows, m.step);
    const colOf = g.flatMap((s, i) => (s === null ? [] : [i]));
    void playEvents(ev, (k) => setNow(colOf[k])).then(() => setNow(null));
  };
  const advance = () => {
    if (pass === 'rhythm' && m.twoPass) {
      setGrid(on.map((o, i) => (o ? (i === 0 ? first : grid[i] ?? first) : null)));
      setPass('pitch');
    } else submit(current.map((s) => (s === null ? null : s)));
  };
  const rows = pass === 'rhythm' ? [0] : m.rows.map((_, r) => m.rows.length - 1 - r);
  return (
    <div>
      {m.twoPass && (
        <div className="rb-pass" aria-hidden="true"><Led on color="amber" /><Led on={pass === 'pitch'} color="amber" /></div>
      )}
      <div className="seq" role="grid" aria-label="Sequencer">
        {rows.map((r) =>
          Array.from({ length: 8 }, (_, c) => {
            const isOn = pass === 'rhythm' ? on[c] : grid[c] === r;
            const ans = showAnswer && (pass === 'rhythm' || !m.twoPass ? round.answer[c] !== null : round.answer[c] === r);
            const colOff = pass === 'pitch' && grid[c] === null;
            return (
              <Pad
                key={`${r}-${c}`}
                label={`Step ${c + 1}${pass === 'pitch' ? ` row ${r + 1}` : ''}`}
                className={`cell ${c === 0 ? 'fixed' : isOn ? 'on' : ''} ${ans ? 'ans' : ''} ${colOff ? 'off' : ''} ${now === c ? 'now' : ''}`}
                disabled={disabled || c === 0 || colOff}
                style={pass === 'rhythm' ? { height: 64 } : undefined}
                onPress={() => {
                  if (pass === 'rhythm') setOn((a) => a.map((v, i) => (i === c ? !v : v)));
                  else setGrid((g) => g.map((v, i) => (i === c ? r : v)));
                }}
              />
            );
          }),
        )}
      </div>
      <div className="rb-row">
        <Pad label="Original" tone="grey" onPress={() => void play(0)}><Icon name="ear" /></Pad>
        <Pad label="Yours" tone="cream" onPress={hearMine}><Icon name="play" /></Pad>
        <Pad label={pass === 'rhythm' && m.twoPass ? 'Next pass' : 'Lock in'} tone="red" disabled={disabled} onPress={advance}>
          <Icon name={pass === 'rhythm' && m.twoPass ? 'next' : 'check'} size={24} />
        </Pad>
      </div>
    </div>
  );
}
