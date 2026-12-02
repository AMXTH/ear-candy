import './stack.css';
import type { GadgetProps } from '../core/types';
import { Pick } from '../core/Pick';

function Slabs({ count, want, sounding, missing }: { count: number; want?: number; sounding: boolean; missing?: boolean }) {
  return (
    <div className="slabs" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => {
        const y = 80 - ((i + 0.5) / count) * 80; // i = 0 is the bottom
        return <div key={i} className={`slab ${i === want ? (missing ? 'ghost want' : 'want') : sounding ? 'on' : ''}`} style={{ top: y }} />;
      })}
    </div>
  );
}

export function UnstackGadget({ round, play, sounding, submit, showAnswer, disabled }: GadgetProps<number, number>) {
  const { chord, want } = round.meta as { chord: number[]; want: 'top' | 'middle' | 'bottom' };
  const wi = want === 'bottom' ? 0 : want === 'top' ? chord.length - 1 : 1;
  return (
    <Pick count={3} segOf={(i) => i + 1} play={play} sounding={sounding} answer={round.answer} showAnswer={showAnswer} disabled={disabled} submit={submit}
      tone="black" promptFace={<Slabs count={chord.length} want={wi} sounding={sounding === 0} />} />
  );
}

export function CompleteGadget({ round, play, sounding, submit, showAnswer, disabled }: GadgetProps<number, number>) {
  return (
    <Pick count={3} segOf={(i) => i + 1} play={play} sounding={sounding} answer={round.answer} showAnswer={showAnswer} disabled={disabled} submit={submit}
      tone="black" promptFace={<Slabs count={3} want={showAnswer ? undefined : 2} missing sounding={sounding === 0} />} />
  );
}
