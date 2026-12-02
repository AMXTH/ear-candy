import { useState } from 'react';
import './ladder.css';
import type { GadgetProps } from '../core/types';
import { Pad, Icon } from '../../ui/hw';
import { Pick } from '../core/Pick';
import { noteName } from '../../music/pitch';

const top = (i: number) => `${92 - i * 12}%`;

export function LadderGadget({ round, phase, submit, showAnswer, disabled, sounding, result }: GadgetProps<number, number>) {
  const { from, rungs, names, spell } = round.meta as { from: number; rungs: number[]; names: boolean; spell: 'sharp' | 'flat' };
  const [at, setAt] = useState(from);
  const [moved, setMoved] = useState(false);
  return (
    <div>
      <div className="ladder">
        <div className="rail" style={{ left: '22%' }} />
        <div className="rail" style={{ right: '22%' }} />
        <div className="home" style={{ top: top(from) }} />
        {rungs.map((m, i) => (
          <button
            key={i}
            className="rung"
            style={{ top: top(i) }}
            aria-label={names ? noteName(m, spell).replace(/\d/, '') : `Rung ${i + 1}`}
            disabled={disabled}
            onClick={() => { setAt(i); setMoved(i !== from); }}
          >
            {(names || (phase === 'guided' && i === from)) && <span className="nm">{noteName(m, spell).replace(/\d/, '')}</span>}
          </button>
        ))}
        {sounding !== null && <div className="lit" style={{ top: top(sounding === 0 ? from : phase === 'guided' || showAnswer ? round.answer : from) }} />}
        {showAnswer && <div className="target" style={{ top: top(round.answer) }} />}
        <div className="puck hw-knob" style={{ top: top(at), boxShadow: result && !result.correct ? '0 0 0 3px var(--ec-bad), 0 6px 10px rgba(0,0,0,.5)' : undefined }} />
      </div>
      <Pad label="Lock in" tone="red" style={{ width: '100%', height: 56, marginTop: 8 }} disabled={disabled || !moved} onPress={() => submit(at)}>
        <Icon name="check" size={24} />
      </Pad>
    </div>
  );
}

export function FillGadget({ round, play, sounding, submit, showAnswer, disabled }: GadgetProps<number, number>) {
  const { notes, missing, choices, first, names, spell } = round.meta as { notes: number[]; missing: number; choices: number[]; first: string; names: boolean; spell: 'sharp' | 'flat' };
  return (
    <Pick
      count={choices.length}
      segOf={(i) => i + 1}
      play={play}
      sounding={sounding}
      answer={round.answer}
      showAnswer={showAnswer}
      disabled={disabled}
      submit={submit}
      promptFace={
        <>
          {names && <span className="letter" style={{ color: '#9fd8a8' }}>{first.replace(/\d/, '')}</span>}
          <span className="slots">{notes.map((_, i) => <i key={i} className={i === missing ? 'gap' : sounding === 0 ? 'on' : ''} />)}</span>
        </>
      }
      face={(i, rev) => (names || rev ? <span className="letter">{noteName(choices[i], spell).replace(/\d/, '')}</span> : undefined)}
    />
  );
}
