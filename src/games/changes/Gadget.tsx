import { useEffect, useRef, useState } from 'react';
import './changes.css';
import type { GadgetProps } from '../core/types';
import { Screen, Pad, Icon, Wave } from '../../ui/hw';
import type { Ending, SwitchMeta } from './logic';

export function SwitchboardGadget({ round, play, submit, showAnswer, disabled, sounding, result }: GadgetProps<number[], number[]>) {
  const m = round.meta as SwitchMeta;
  const t0 = useRef<number | null>(null);
  const [flips, setFlips] = useState<number[]>([]);
  const [up, setUp] = useState(false);
  const [run, setRun] = useState(0);
  const playing = sounding !== null;
  useEffect(() => {
    if (sounding === 0 && t0.current === null) {
      t0.current = performance.now();
      setFlips([]);
      setRun((x) => x + 1);
    }
    if (sounding === null) t0.current = null;
  }, [sounding]);
  const flip = () => {
    if (disabled || t0.current === null) return;
    setUp((u) => !u);
    setFlips((f) => [...f, (performance.now() - t0.current!) / 1000]);
  };
  const pct = (t: number) => `${(t / m.total) * 100}%`;
  return (
    <div className="sb">
      <Screen className="scr">
        <Wave bars={48} seed={m.degrees.length * 5} style={{ height: '100%', padding: '18px 10px', opacity: 0.45 }} />
        {showAnswer && m.changes.map((c, i) => <i key={i} className="mk ch" style={{ left: pct(c) }} />)}
        {flips.map((f, i) => <i key={`f${i}`} className="mk fl" style={{ left: pct(f), background: result ? (result.correct ? 'var(--ec-good)' : '#fff') : '#fff' }} />)}
        {playing && <i key={run} className="ph run" style={{ ['--t' as string]: `${m.total}s` }} />}
      </Screen>
      <div className="bigswitch">
        <button className="lever" aria-label="Flip on a change" onPointerDown={flip} onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && (e.preventDefault(), flip())}>
          <span className={`knobcap hw-pad ${up ? 't-red' : ''}`} style={{ top: up ? 10 : 74 }} />
        </button>
        <div className="side">
          <Pad label="Play" tone="grey" onPress={() => void play()} glow={playing ? 'white' : undefined}><Icon name="play" /></Pad>
          <Pad label="Lock in" tone="red" disabled={disabled || playing || flips.length === 0} onPress={() => submit(flips)}><Icon name="check" /></Pad>
        </div>
      </div>
    </div>
  );
}

export function SettledGadget({ round, submit, showAnswer, disabled, sounding }: GadgetProps<Ending, Ending>) {
  const [pick, setPick] = useState<Ending | null>(null);
  const opt = (k: Ending) => (
    <Pad
      label={k === 'settled' ? 'Settled' : 'Still moving'}
      tone={k === 'settled' ? 'cream' : 'black'}
      style={{ height: 110 }}
      glow={showAnswer ? (k === round.answer ? 'good' : k === pick ? 'bad' : undefined) : sounding === 0 ? 'white' : undefined}
      onPress={() => { if (disabled) return; setPick(k); submit(k); }}
    >
      <Icon name={k === 'settled' ? 'home' : 'next'} size={34} />
    </Pad>
  );
  return <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>{opt('settled')}{opt('moving')}</div>;
}
