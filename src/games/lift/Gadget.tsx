import { useState } from 'react';
import './gadgets.css';
import type { GadgetProps } from '../core/types';
import { Screen, Fader } from '../../ui/hw';
import type { Dir, SD } from './logic';

const PX = 9; // px per semitone on the screen

export function LiftGadget({ round, phase, submit, result, showAnswer, disabled, sounding }: GadgetProps<Dir, Dir>) {
  const [v, setV] = useState(0);
  const { first, second } = round.meta as { first: number; second: number };
  const allowSame = round.level >= 4;
  const reveal = showAnswer || (phase === 'guided' && sounding === 1);
  const off = Math.max(-100, Math.min(100, (second - first) * PX));
  const tone = result ? (result.correct ? 'good' : 'bad') : '';
  const release = (x: number) => {
    if (disabled) return;
    if (x > 0.35) { setV(1); submit('up'); }
    else if (x < -0.35) { setV(-1); submit('down'); }
    else if (allowSame) { setV(0); submit('same'); }
    else setV(0);
  };
  return (
    <div className="lift">
      <Screen className="scr">
        <div className="mid" />
        {allowSame && <span className="glyph" style={{ top: 'calc(50% - 22px)' }}>=</span>}
        <div className={`bar a ${sounding === 0 ? 'on' : ''}`} style={{ top: '50%' }} />
        <div className={`bar b ${sounding === 1 ? 'on' : ''} ${reveal ? tone : ''}`} style={{ top: `calc(50% - ${reveal ? off : 0}px)`, opacity: reveal || sounding === 1 ? 1 : 0.6 }} />
      </Screen>
      <Fader label="Higher, lower or same" value={v} onChange={(x) => !disabled && setV(x)} onRelease={release} length={232} thickness={60} disabled={disabled} />
    </div>
  );
}

export function SameDiffGadget({ round, submit, result, showAnswer, disabled, sounding }: GadgetProps<SD, SD>) {
  const [v, setV] = useState(0);
  const [pick, setPick] = useState<SD | null>(null);
  const showing = pick ?? (showAnswer ? round.answer : null);
  const tone = result ? (result.correct ? 'good' : 'bad') : '';
  const gapPct = showing === null ? 22 : showing === 'same' ? 4 : 32;
  const release = (x: number) => {
    if (disabled) return;
    if (x < -0.35) { setV(-1); setPick('same'); submit('same'); }
    else if (x > 0.35) { setV(1); setPick('different'); submit('different'); }
    else setV(0);
  };
  return (
    <div className="sd">
      <Screen className="scr">
        <div className={`orb ${sounding === 0 ? 'on' : ''} ${showing ? tone : ''}`} style={{ left: `${50 - gapPct}%` }} />
        <div className={`orb ${sounding === 1 ? 'on' : ''} ${showing ? tone : ''}`} style={{ left: `${50 + gapPct}%` }} />
      </Screen>
      <div className="ends"><span aria-hidden="true">=</span><span aria-hidden="true">≠</span></div>
      <div className="rail">
        {/* Horizontal fader: left = same, right = different */}
        <Fader label="Same or different" vertical={false} value={v} onChange={(x) => !disabled && setV(x)} onRelease={release} length={300} thickness={56} disabled={disabled} />
      </div>
    </div>
  );
}
