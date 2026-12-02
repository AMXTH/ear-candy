import { useState } from 'react';
import type { GadgetProps } from '../core/types';
import { Pick } from '../core/Pick';
import { Pad, Icon } from '../../ui/hw';
import type { GravityMeta } from './logic';

function Bowl({ count, at, lit }: { count: number; at: number | null; lit: boolean }) {
  const xs = Array.from({ length: count }, (_, i) => 60 + (i * 180) / Math.max(1, count - 1));
  const y = (x: number) => {
    const t = (x - 10) / 280;
    return 14 * (1 - t) ** 2 + 300 * t * (1 - t) + 14 * t ** 2;
  };
  const bx = at === null ? 22 : xs[at];
  const by = at === null ? 18 : y(xs[at]) - 9;
  return (
    <svg viewBox="0 0 300 90" style={{ width: '92%', height: 84 }} aria-hidden="true">
      <path d="M10 14 Q150 150 290 14" fill="none" stroke="rgba(255,255,255,.2)" strokeWidth="2" />
      {xs.map((x, i) => <circle key={i} cx={x} cy={y(x)} r="4" fill="rgba(255,255,255,.45)" />)}
      <circle cx={bx} cy={by} r="9" fill="#e5493a" style={{ filter: `drop-shadow(0 0 ${lit ? 10 : 5}px #e5493a)`, transition: 'cx .4s, cy .4s' }} />
    </svg>
  );
}

export function GravityGadget({ round, play, sounding, submit, showAnswer, disabled }: GadgetProps<number, number>) {
  const m = round.meta as GravityMeta;
  return (
    <Pick
      count={m.slots.length}
      segOf={(i) => i + 1}
      play={play}
      sounding={sounding}
      answer={round.answer}
      showAnswer={showAnswer}
      disabled={disabled}
      submit={submit}
      promptFace={<Bowl count={m.slots.length} at={showAnswer ? round.answer : null} lit={sounding === 0} />}
    />
  );
}

export function LanesGadget({ round, submit, showAnswer, disabled, sounding }: GadgetProps<'maj' | 'min', 'maj' | 'min'>) {
  const [pick, setPick] = useState<'maj' | 'min' | null>(null);
  const lane = (k: 'maj' | 'min') => (
    <Pad
      label={k === 'maj' ? 'Bright lane' : 'Shaded lane'}
      tone={k === 'maj' ? 'amber' : 'black'}
      style={{ height: 96, width: '100%' }}
      glow={showAnswer ? (k === round.answer ? 'good' : k === pick ? 'bad' : undefined) : sounding === 0 ? 'white' : undefined}
      onPress={() => { if (disabled) return; setPick(k); submit(k); }}
    >
      <Icon name={k === 'maj' ? 'sun' : 'moon'} size={30} />
    </Pad>
  );
  return <div style={{ display: 'grid', gap: 12 }}>{lane('maj')}{lane('min')}</div>;
}
