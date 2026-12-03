import { useState } from 'react';
import type { GadgetProps } from '../core/types';
import { Screen, Pad, Icon, Led } from '../../ui/hw';
import { note } from '../core/gen';
import type { NamesMeta } from './logic';

export function NamesGadget({ round, phase, play, playEvents, submit, showAnswer, disabled, sounding }: GadgetProps<number, number>) {
  const m = round.meta as NamesMeta;
  const [sel, setSel] = useState<number | null>(null);
  const hint = phase === 'guided' && sounding === 1;
  const press = (i: number) => {
    if (m.audition || showAnswer) void playEvents([note(m.pitches[i], 0, 0.9, 0.6)]);
    if (disabled) return;
    setSel(i);
    if (!m.audition) submit(i);
  };
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <button aria-label="Hear the notes" onClick={() => void play()} style={{ background: 'none', border: 0, padding: 0 }}>
        <Screen style={{ height: 110, display: 'grid', gridTemplateColumns: '1fr 1fr', alignItems: 'center', justifyItems: 'center' }}>
          <span style={{ display: 'grid', justifyItems: 'center', gap: 8 }}>
            <Led on={sounding === 0} color="green" size={10} />
            <span className="lcd" style={{ fontSize: 40, fontWeight: 300, color: '#9fd8a8' }}>{m.ref.name}</span>
          </span>
          <span style={{ display: 'grid', justifyItems: 'center', gap: 8 }}>
            <Led on={sounding === 1} color="amber" size={10} />
            <span className="lcd" style={{ fontSize: 40, fontWeight: 300, color: showAnswer || hint ? 'var(--ec-amber)' : undefined }}>{showAnswer || hint ? m.options[round.answer] : '?'}</span>
          </span>
        </Screen>
      </button>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(m.options.length, 4)}, minmax(0,1fr))`, gap: 8 }}>
        {m.options.map((o, i) => (
          <Pad
            key={o}
            label={o}
            tone="cream"
            style={{ height: 64, font: '300 28px var(--ec-display)' }}
            pressed={sel === i && !showAnswer}
            glow={showAnswer ? (i === round.answer ? 'good' : i === sel ? 'bad' : undefined) : sel === i ? 'amber' : undefined}
            onPress={() => press(i)}
          >
            {o}
          </Pad>
        ))}
      </div>
      {m.audition && (
        <Pad label="Lock in" tone="red" style={{ height: 54 }} disabled={disabled || sel === null} onPress={() => sel !== null && submit(sel)}>
          <Icon name="check" size={24} />
        </Pad>
      )}
    </div>
  );
}
