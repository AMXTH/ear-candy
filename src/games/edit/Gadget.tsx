import { useState } from 'react';
import './edit.css';
import type { GadgetProps } from '../core/types';
import { Knob, Pad, Icon, Screen } from '../../ui/hw';
import { note } from '../core/gen';
import { toEvents, type EditMeta, type NudgeMeta } from './logic';

export function SpotEditGadget({ round, play, playEvents, submit, showAnswer, disabled, sounding }: GadgetProps<number, number>) {
  const m = round.meta as EditMeta;
  const n = m.orig.length;
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const scrub = (v: number) => {
    const i = Math.round(v);
    if (i === idx) return;
    setIdx(i);
    void playEvents([note(m.edited[i], 0, m.editedDur[i] * 0.9, 0.6)]);
  };
  return (
    <div className="spot">
      <div className="dialbay">
        <Knob label="Scrub" value={idx} min={0} max={n - 1} detents={n} onChange={scrub} size={112} sensitivityPx={160} arc />
      </div>
      <div className="band">
        {m.orig.map((_, i) => {
          const cls = showAnswer ? (i === round.answer ? 'good' : i === picked ? 'bad' : '') : i === idx ? 'on' : '';
          return (
            <div key={i} className={`slot ${cls} ${sounding !== null && showAnswer ? '' : ''}`}>
              <span className="win" />
              <i />
            </div>
          );
        })}
      </div>
      <div className="row">
        <Pad label="Original" tone="cream" glow={sounding === 0 ? 'white' : undefined} onPress={() => void play(0)}>A</Pad>
        <Pad label="Edited" tone="cream" glow={sounding === 1 ? 'white' : undefined} onPress={() => void play(1)}>B</Pad>
        <Pad label="Lock in" tone="red" disabled={disabled} onPress={() => { setPicked(idx); submit(idx); }}><Icon name="check" size={24} /></Pad>
      </div>
    </div>
  );
}

export function NudgeGadget({ round, play, playEvents, submit, showAnswer, disabled, sounding }: GadgetProps<number, number>) {
  const m = round.meta as NudgeMeta;
  const [cur, setCur] = useState(m.wrong);
  const [lit, setLit] = useState<number | null>(null);
  const hear = (pitch: number) => {
    const ev = toEvents(m.orig.map((p, i) => (i === m.index ? pitch : p)), m.durs);
    void playEvents(ev, (i) => setLit(i)).then(() => setLit(null));
  };
  const nudge = (d: number) => {
    if (disabled) return;
    const v = cur + d;
    setCur(v);
    hear(v);
  };
  return (
    <div className="nudge">
      <Screen className="slots2">
        {m.orig.map((_, i) => {
          const sel = i === m.index;
          const on = lit === i || (sounding !== null && false);
          return (
            <span key={i} style={{ display: 'grid', justifyItems: 'center', gap: 6 }}>
              <span className={`dot ${sel ? 'sel' : ''} ${on ? 'lit' : ''} ${sel && showAnswer && cur === round.answer ? 'good' : ''}`} style={sel ? { transform: `translateY(${-(cur - round.answer) * (showAnswer ? 8 : 0)}px)` } : undefined} />
            </span>
          );
        })}
      </Screen>
      <div className="row">
        <Pad label="Down a half step" tone="black" disabled={disabled} onPress={() => nudge(-1)}><Icon name="down" size={26} /></Pad>
        <Pad label="Target" tone="grey" glow={sounding === 0 ? 'white' : undefined} onPress={() => void play(0)}><Icon name="ear" size={24} /></Pad>
        <Pad label="Up a half step" tone="black" disabled={disabled} onPress={() => nudge(1)}><Icon name="up" size={26} /></Pad>
      </div>
      <Pad label="Lock in" tone="red" style={{ width: '100%', height: 54, marginTop: 10 }} disabled={disabled} onPress={() => submit(cur)}>
        <Icon name="check" size={24} />
      </Pad>
    </div>
  );
}
