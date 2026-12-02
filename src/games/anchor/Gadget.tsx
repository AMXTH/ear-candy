import { useState } from 'react';
import './anchor.css';
import type { GadgetProps } from '../core/types';
import { Pad, Icon } from '../../ui/hw';

const POS = [-90, 30, 150].map((a) => ({ x: 50 + 38 * Math.cos((a * Math.PI) / 180), y: 50 + 38 * Math.sin((a * Math.PI) / 180) }));

export function AnchorGadget({ round, play, submit, showAnswer, disabled, sounding }: GadgetProps<number, number>) {
  const [sel, setSel] = useState<number | null>(null);
  const [dropped, setDropped] = useState(false);
  const at = dropped && sel !== null ? POS[sel] : showAnswer ? POS[round.answer] : { x: 50, y: 50 };
  return (
    <div>
      <div className="orbit">
        <button className="core" aria-label="Hear the chord" onClick={() => void play(0)} />
        {POS.map((p, i) => (
          <Pad
            key={i}
            label={`Tone ${i + 1}`}
            tone="cream"
            className="op"
            style={{ left: `${p.x}%`, top: `${p.y}%` }}
            glow={showAnswer ? (i === round.answer ? 'good' : i === sel ? 'bad' : undefined) : sounding === i + 1 ? 'white' : sel === i ? 'amber' : undefined}
            onPress={() => { void play(i + 1); if (!disabled) setSel(i); }}
          />
        ))}
        <div className="anchor" style={{ left: `${at.x}%`, top: `${at.y}%`, boxShadow: sounding === 0 ? '0 0 26px rgba(229,73,58,.95)' : undefined }} />
      </div>
      <Pad label="Drop anchor" tone="red" style={{ width: '100%', height: 56, marginTop: 14 }} disabled={disabled || sel === null} onPress={() => { if (sel === null) return; setDropped(true); submit(sel); }}>
        <Icon name="down" size={26} />
      </Pad>
    </div>
  );
}
