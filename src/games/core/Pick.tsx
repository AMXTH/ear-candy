import { useState, type ReactNode } from 'react';
import './choice.css';
import { Pad, Icon, Screen, Led, Wave, type PadTone } from '../../ui/hw';

type Props = {
  count: number;
  /** segment index for candidate i */
  segOf: (i: number) => number;
  promptSegs?: number[];
  play: (segment?: number) => Promise<void>;
  sounding: number | null;
  answer: number;
  showAnswer: boolean;
  disabled: boolean;
  submit: (i: number) => void;
  face?: (i: number, revealed: boolean) => ReactNode;
  tone?: PadTone;
  promptFace?: ReactNode;
  columns?: number;
  /** if true, a single tap answers (no commit) */
  instant?: boolean;
};

/** Prompt screen + candidate pads: tap to hear and select, red pad to commit. */
export function Pick({ count, segOf, promptSegs = [0], play, sounding, answer, showAnswer, disabled, submit, face, tone = 'cream', promptFace, columns, instant }: Props) {
  const [sel, setSel] = useState<number | null>(null);
  const promptOn = sounding !== null && promptSegs.includes(sounding);
  const playPrompt = async () => {
    for (const s of promptSegs) await play(s);
  };
  return (
    <div className="pick">
      {promptSegs.length > 0 && (
        <button className="prompt" aria-label="Hear the prompt" onClick={() => void playPrompt()} style={{ background: 'none' }}>
          <Screen style={{ width: '100%', height: 96, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14 }}>
            {promptFace ?? (
              <>
                <Led on={promptOn} color="amber" size={10} />
                <Wave bars={28} seed={7} live={promptOn} style={{ height: 46, width: '58%' }} />
              </>
            )}
          </Screen>
        </button>
      )}
      <div className="cands" style={{ gridTemplateColumns: `repeat(${columns ?? count}, 1fr)` }}>
        {Array.from({ length: count }, (_, i) => {
          const glow = showAnswer ? (i === answer ? 'good' : i === sel ? 'bad' : undefined) : sounding === segOf(i) ? 'white' : sel === i ? 'amber' : undefined;
          return (
            <Pad
              key={i}
              label={`Choice ${i + 1}`}
              tone={tone}
              glow={glow}
              pressed={sel === i && !showAnswer}
              onPress={() => {
                void play(segOf(i));
                if (disabled) return;
                setSel(i);
                if (instant) submit(i);
              }}
            >
              {face?.(i, showAnswer) ?? <span className="dots">{Array.from({ length: i + 1 }, (_, k) => <i key={k} />)}</span>}
            </Pad>
          );
        })}
      </div>
      {!instant && (
        <Pad label="Lock in" tone="red" className="commit" disabled={disabled || sel === null} onPress={() => sel !== null && submit(sel)}>
          <Icon name="check" size={24} />
        </Pad>
      )}
    </div>
  );
}

export function MiniContour({ notes, color = 'currentColor' }: { notes: number[]; color?: string }) {
  const lo = Math.min(...notes), hi = Math.max(...notes);
  const pts = notes.map((m, i) => `${4 + (i * 48) / Math.max(1, notes.length - 1)},${hi === lo ? 13 : 22 - ((m - lo) / (hi - lo)) * 18}`).join(' ');
  return (
    <svg className="mini" viewBox="0 0 56 26" aria-hidden="true">
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
