import { useRef, useState } from 'react';
import './mood.css';
import type { GadgetProps } from '../core/types';
import { Screen, Pad, Icon } from '../../ui/hw';
import type { Mood } from './logic';

export function BrightShadeGadget({ round, phase, submit, showAnswer, disabled, sounding, result }: GadgetProps<Mood, Mood | 'timeout'>) {
  const [dx, setDx] = useState(0);
  const [heard, setHeard] = useState(false);
  const start = useRef<number | null>(null);
  const clock = (round.meta as { clock: number }).clock;
  if (!heard && sounding === 0) setHeard(true);
  const choose = (m: Mood) => {
    if (disabled) return;
    setDx(m === 'maj' ? -120 : 120);
    submit(m);
  };
  const lit = showAnswer ? round.answer : dx < -40 ? 'maj' : dx > 40 ? 'min' : null;
  const timed = phase === 'scored' && heard && !result;
  return (
    <div className="bs">
      <div className="lamps2">
        <button className="lamp" aria-label="Bright" onClick={() => choose('maj')} style={{ background: 'none' }}>
          <Screen className={lit === 'maj' ? 'glowsun' : ''} style={{ width: '100%', height: 120, display: 'grid', placeItems: 'center' }}><span className="sun" /></Screen>
        </button>
        <button className="lamp" aria-label="Shade" onClick={() => choose('min')} style={{ background: 'none' }}>
          <Screen className={lit === 'min' ? 'glowmoon' : ''} style={{ width: '100%', height: 120, display: 'grid', placeItems: 'center' }}><span className="moon" style={{ opacity: lit === 'min' ? 1 : 0.6 }} /></Screen>
        </button>
      </div>
      <div
        className="track"
        onPointerDown={(e) => {
          if (disabled) return;
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          start.current = e.clientX;
        }}
        onPointerMove={(e) => start.current !== null && setDx(Math.max(-130, Math.min(130, e.clientX - start.current)))}
        onPointerUp={() => {
          if (start.current === null) return;
          start.current = null;
          if (dx < -60) choose('maj');
          else if (dx > 60) choose('min');
          else setDx(0);
        }}
      >
        <div className={`tile ${start.current !== null ? 'drag' : ''}`} style={{ transform: `translateX(${dx}px)` }}>
          <Pad label="Chord tile" tone={result ? 'cream' : 'black'} glow={result ? (result.correct ? 'good' : 'bad') : sounding === 0 ? 'white' : undefined} style={{ width: '100%', height: '100%' }}>
            <Icon name="keys" size={24} />
          </Pad>
        </div>
      </div>
      <div className="clock" aria-hidden="true">
        {timed ? <i key={round.id} style={{ ['--t' as string]: `${clock}s` }} onAnimationEnd={() => !disabled && submit('timeout')} /> : <i className="paused" style={{ animation: 'none' }} />}
      </div>
    </div>
  );
}

export function FlipGadget({ submit, showAnswer, disabled, round, result }: GadgetProps<number, number>) {
  const [pick, setPick] = useState<number | null>(null);
  return (
    <div className="voices">
      {[2, 1, 0].map((v) => (
        <Pad
          key={v}
          label={['Bottom note', 'Middle note', 'Top note'][v]}
          tone="cream"
          glow={showAnswer ? (v === round.answer ? 'good' : v === pick ? 'bad' : undefined) : undefined}
          onPress={() => { if (disabled) return; setPick(v); submit(v); }}
        >
          <span className="bar" style={{ color: result && v === round.answer ? '#3f8f5a' : '#3b3a36' }} />
        </Pad>
      ))}
    </div>
  );
}
