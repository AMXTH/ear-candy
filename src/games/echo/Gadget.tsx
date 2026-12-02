import { useRef, useState } from 'react';
import type { GadgetProps } from '../core/types';
import { Pad } from '../../ui/hw';
import type { EchoAnswer, EchoResponse } from './logic';

const TINTS = ['#f2b632', '#e5493a', '#9fe0b0', '#7ab8ff', '#d38cff', '#ffd6a0'];

export function EchoGadget({ round, submit, showAnswer, disabled, playEvents }: GadgetProps<EchoAnswer, EchoResponse>) {
  const pairs = round.answer.pairs;
  const [open, setOpen] = useState<number[]>([]);
  const [matched, setMatched] = useState<Set<number>>(new Set());
  const [miss, setMiss] = useState<number[]>([]);
  const flips = useRef(0);
  const busy = useRef(false);
  const cols = pairs.length > 8 ? 4 : pairs.length === 6 ? 3 : 4;

  const tap = (i: number) => {
    if (disabled || busy.current || matched.has(pairs[i]) || open.includes(i)) return;
    flips.current += 1;
    void playEvents(round.segments[i]);
    const nextOpen = [...open, i];
    setOpen(nextOpen);
    if (nextOpen.length === 2) {
      busy.current = true;
      const [a, b] = nextOpen;
      const hit = pairs[a] === pairs[b];
      setTimeout(() => {
        if (hit) {
          const m = new Set(matched).add(pairs[a]);
          setMatched(m);
          if (m.size === new Set(pairs).size) submit({ flips: flips.current });
        } else {
          setMiss([a, b]);
          setTimeout(() => setMiss([]), 350);
        }
        setOpen([]);
        busy.current = false;
      }, hit ? 500 : 950);
    }
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: 10 }}>
      {pairs.map((p, i) => {
        const isOpen = open.includes(i);
        const isMatched = matched.has(p) || showAnswer;
        return (
          <Pad
            key={i}
            label={`Pad ${i + 1}`}
            tone="black"
            glow={miss.includes(i) ? 'bad' : isOpen ? 'white' : undefined}
            onPress={() => (showAnswer ? void playEvents(round.segments[i]) : tap(i))}
            style={{ height: 64, background: isOpen ? 'linear-gradient(#e9e4d8,#c9c2b2)' : undefined, transform: isOpen ? 'translateY(2px)' : undefined }}
          >
            {isMatched ? (
              <span style={{ width: 12, height: 12, borderRadius: 6, background: TINTS[p % TINTS.length], boxShadow: `0 0 10px 2px ${TINTS[p % TINTS.length]}` }} />
            ) : (
              <span className="hw-led" style={{ width: 8, height: 8 }} />
            )}
          </Pad>
        );
      })}
    </div>
  );
}
