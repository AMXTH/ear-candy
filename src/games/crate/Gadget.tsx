import './crate.css';
import type { GadgetProps } from '../core/types';
import { Pick, MiniContour } from '../core/Pick';
import { Icon } from '../../ui/hw';
import { SwitchboardGadget } from '../changes/Gadget';
import { STYLES, type StyleId } from '../../pieces/styles';
import { pcName } from '../../music/pitch';
import { spellingFor, type Mode } from '../../music/scale';
import type { CrateTask } from './logic';

const LABEL: Record<StyleId, string> = { ballad: '#c9a0dc', blues: '#6c7aa0', gospel: '#d9b36a', pop: '#e5493a', jazz: '#8fa39a', classical: '#e8e2d4', lofi: '#c96a52' };

export function CrateGadget(props: GadgetProps<number | number[], number | number[]>) {
  const { round, play, sounding, submit, showAnswer, disabled } = props;
  const m = round.meta as { task: CrateTask; style: StyleId; slots?: number[]; cands?: number[][]; tonic: number; mode: Mode };
  if (m.task === 'changes') return <SwitchboardGadget {...(props as unknown as GadgetProps<number[], number[]>)} />;
  const face = (
    <span className="deck2">
      <span className={`record ${sounding === 0 ? 'spin' : ''}`} style={{ ['--label' as string]: LABEL[m.style] }} />
      <span className="genre">{STYLES[m.style].name}</span>
      <span style={{ opacity: 0.8 }} aria-label={m.task === 'key' ? 'Find home' : 'Find the bass'}><Icon name={m.task === 'key' ? 'home' : 'wave'} size={22} /></span>
    </span>
  );
  const count = m.task === 'key' ? m.slots!.length : 3;
  return (
    <Pick
      count={count}
      segOf={(i) => i + 1}
      play={play}
      sounding={sounding}
      answer={round.answer as number}
      showAnswer={showAnswer}
      disabled={disabled}
      submit={submit as (i: number) => void}
      tone="cream"
      promptFace={face}
      face={(i, rev) =>
        m.task === 'bass' ? <MiniContour notes={m.cands![i]} /> : rev ? <span className="letter">{pcName(m.slots![i], spellingFor(m.tonic, m.mode))}</span> : undefined
      }
    />
  );
}
