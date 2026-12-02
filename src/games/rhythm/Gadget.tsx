import { useEffect, useRef, useState } from 'react';
import './rhythm.css';
import type { GadgetProps } from '../core/types';
import { Screen, Pad, Icon } from '../../ui/hw';
import { Pick } from '../core/Pick';
import { alignTaps, type TapAnswer } from './logic';

export function TapGadget({ round, phase, submit, showAnswer, disabled, sounding }: GadgetProps<TapAnswer, number[]>) {
  const [taps, setTaps] = useState<number[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const { hitsMs } = round.answer;
  const span = Math.max(1, hitsMs[hitsMs.length - 1] - hitsMs[0]);
  const pos = (ms: number) => `${6 + (ms / span) * 88}%`;
  useEffect(() => () => clearTimeout(timer.current), []);
  const tap = () => {
    if (disabled || sounding !== null) return;
    const now = performance.now();
    const next = [...taps, now];
    setTaps(next);
    clearTimeout(timer.current);
    if (next.length >= hitsMs.length) timer.current = setTimeout(() => submit(next), 250);
    else timer.current = setTimeout(() => submit(next), 2200);
  };
  const rel = taps.length ? taps.map((t) => t - taps[0]) : [];
  const errs = showAnswer && taps.length ? alignTaps(hitsMs, taps).errors : [];
  const showHits = showAnswer || phase === 'guided';
  return (
    <div>
      <Screen className="reels">
        <div className={`reel ${sounding !== null ? 'spin' : ''}`} />
        <div className={`reel ${sounding !== null ? 'spin' : ''}`} style={{ animationDelay: '-.4s' }} />
      </Screen>
      <div className="tape" aria-hidden="true">
        {showHits && hitsMs.map((h, i) => <i key={`h${i}`} className="hit" style={{ left: pos(h - hitsMs[0]) }} />)}
        {rel.map((t, i) => <i key={`t${i}`} className={`tap ${errs.length && errs.every((e) => e <= 150) ? 'good' : ''}`} style={{ left: pos(t) }} />)}
      </div>
      <Pad label="Tap" tone="red" className="tappad" style={{ width: "100%" }} onPress={tap} disabled={disabled || sounding !== null} glow={sounding !== null ? undefined : taps.length ? 'red' : undefined}>
        <Icon name="tape" size={30} />
      </Pad>
    </div>
  );
}

export function PendulumGadget({ round, submit, showAnswer, disabled, sounding, result }: GadgetProps<number, number>) {
  const [pick, setPick] = useState<number | null>(null);
  const bpm = (round.meta as { bpm: number }).bpm;
  const options = round.level >= 6 ? [2, 3, 4, 6] : [2, 3, 4];
  const beat = round.answer === 6 ? (3 * 60) / bpm : 60 / bpm;
  return (
    <div>
      <Screen className="pend">
        <div className={`arm ${sounding !== null || showAnswer ? 'swing' : ''}`} style={{ ['--beat' as string]: `${showAnswer ? (round.answer === 6 ? 3 : round.answer) * (60 / bpm) : beat}s` }} />
        <div className="pivot" />
      </Screen>
      <div className="lamps" style={{ gridTemplateColumns: `repeat(${options.length}, 1fr)` }}>
        {options.map((m) => (
          <Pad
            key={m}
            label={`Groups of ${m}`}
            tone="black"
            glow={showAnswer ? (m === round.answer ? 'good' : m === pick ? 'bad' : undefined) : undefined}
            disabled={disabled && !showAnswer}
            onPress={() => {
              if (disabled) return;
              setPick(m);
              submit(m);
            }}
          >
            <span className="lcd" style={{ color: result && m === round.answer ? 'var(--ec-good)' : undefined }}>{m === 6 ? '6⁄8' : m}</span>
          </Pad>
        ))}
      </div>
    </div>
  );
}

export function GapsGadget({ round, play, sounding, submit, showAnswer, disabled }: GadgetProps<number, number>) {
  const strips = (round.meta as { strips: number[][] }).strips;
  const len = Math.max(...strips.flat()) || 1;
  return (
    <Pick
      count={3}
      columns={1}
      segOf={(i) => i + 1}
      play={play}
      sounding={sounding}
      answer={round.answer}
      showAnswer={showAnswer}
      disabled={disabled}
      submit={submit}
      tone="cream"
      face={(i) => (
        <span className="strip" aria-hidden="true">
          {strips[i].map((b, k) => <i key={k} style={{ left: `${4 + (b / len) * 92}%` }} />)}
        </span>
      )}
    />
  );
}
