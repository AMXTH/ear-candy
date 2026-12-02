import { useEffect, useRef, useState } from 'react';
import './tune.css';
import type { GadgetProps } from '../core/types';
import { Screen, Knob, Pad, Icon } from '../../ui/hw';
import { getEngine, type Sustained } from '../../audio/engine';
import { note } from '../core/gen';
import { noteName } from '../../music/pitch';
import { RANGE, type TuneMeta } from './logic';

function Gauge({ cents }: { cents: number }) {
  const c = Math.max(-50, Math.min(50, cents));
  const a = (c / 50) * 60;
  const tone = Math.abs(cents) <= 3 ? '#9fe0b0' : Math.abs(cents) <= 10 ? '#f2b632' : '#ff7a66';
  return (
    <svg viewBox="0 0 200 110" style={{ width: '80%', height: 120 }} aria-hidden="true">
      <path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke="rgba(255,255,255,.15)" strokeWidth="2" />
      {Array.from({ length: 11 }, (_, i) => {
        const t = ((-60 + i * 12) * Math.PI) / 180;
        const r1 = i === 5 ? 64 : 70;
        return <line key={i} x1={100 + Math.sin(t) * r1} y1={100 - Math.cos(t) * r1} x2={100 + Math.sin(t) * 80} y2={100 - Math.cos(t) * 80} stroke={i === 5 ? '#9fe0b0' : 'rgba(255,255,255,.4)'} strokeWidth={i === 5 ? 3 : 1.5} />;
      })}
      <text x="22" y="108" fill="rgba(255,255,255,.45)" fontSize="12">♭</text>
      <text x="172" y="108" fill="rgba(255,255,255,.45)" fontSize="12">♯</text>
      <line x1="100" y1="100" x2={100 + Math.sin((a * Math.PI) / 180) * 76} y2={100 - Math.cos((a * Math.PI) / 180) * 76} stroke={tone} strokeWidth="3" strokeLinecap="round" style={{ filter: `drop-shadow(0 0 4px ${tone})`, transition: 'all .08s' }} />
      <circle cx="100" cy="100" r="6" fill="#d8d2c4" />
    </svg>
  );
}

export function TuneGadget({ round, phase, play, submit, showAnswer, disabled, result }: GadgetProps<number, number>) {
  const { target, start } = round.meta as TuneMeta;
  const [cents, setCents] = useState(start);
  const sus = useRef<Sustained | null>(null);
  const [ringing, setRinging] = useState(false);
  const open = phase !== 'scored' || !!result;
  const stop = () => { sus.current?.stop(); sus.current = null; setRinging(false); };
  const ring = () => {
    if (sus.current) return;
    sus.current = getEngine().sustain(target, { detuneCents: cents, vel: 0.6 });
    setRinging(true);
  };
  useEffect(() => stop, []);
  useEffect(() => { if (result) stop(); }, [result]);
  return (
    <div className="tune">
      <Screen className="meter">
        {open && <span className="nm">{noteName(target)}</span>}
        <Gauge cents={cents} />
        {showAnswer && <span className="cents" style={{ color: Math.abs(cents) <= 5 ? 'var(--ec-good)' : '#ffb4a6' }}>{cents > 0 ? '+' : ''}{Math.round(cents)}¢</span>}
        <div className={`shutter ${open ? 'open' : ''}`} />
      </Screen>
      <div className="row">
        <Knob
          label="Tune"
          value={cents}
          min={-RANGE}
          max={RANGE}
          step={1}
          size={124}
          finish="cream"
          sensitivityPx={600}
          onChange={(v) => {
            if (disabled) return;
            setCents(v);
            ring();
            sus.current?.setDetune(v);
          }}
        />
        <div className="pads">
          <Pad label="Reference" tone="grey" onPress={() => void play(0)}><Icon name="ear" /></Pad>
          <Pad label="String" tone="cream" glow={ringing ? 'amber' : undefined} onPress={() => (ringing ? stop() : ring())}><Icon name="wave" /></Pad>
          <Pad label="Both" tone="black" onPress={() => { ring(); getEngine().play([note(target, 0, 2.2, 0.55)], { dry: true, exclusive: false }); }}><Icon name="copy" /></Pad>
          <Pad label="Lock in" tone="red" disabled={disabled} onPress={() => { stop(); submit(cents); }}><Icon name="check" /></Pad>
        </div>
      </div>
    </div>
  );
}
