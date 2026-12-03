import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import './runner.css';
import { GAMES } from '../registry';
import { initialRun, runnerReducer, accuracy, type PlanItem, type RunState } from './runner';
import type { Judgement, Round } from './types';
import { createRng, randomSeed } from '../../music/rng';
import { useApp } from '../../state/store';
import { Body, Pad, Icon, Led } from '../../ui/hw';
import { PianoRoll } from '../../ui/PianoRoll';
import { cueEvents, joinSegments } from '../../audio/cues';
import { getEngine, type NoteEvent } from '../../audio/engine';
import { playEvents } from './play';
import { promptSegments } from './prompt';
import { ReviewPanel } from './ReviewPanel';
import { useProbe } from '../../devnotes/probe';
import { HelpButton, RateButton } from '../../ui/WidgetTools';
import { gameHelp } from '../../ui/help';

export type RunResult = { accuracy: number; score: number; run: RunState };

type Props = {
  items: PlanItem[];
  lives?: number;
  demo?: boolean;
  lessonId?: string;
  onDone: (r: RunResult) => void;
  onExit: () => void;
};

const clamp = (v: number, [a, b]: [number, number]) => Math.max(a, Math.min(b, v));

export function RoundRunner({ items, lives, demo, lessonId, onDone, onExit }: Props) {
  const [run, dispatch] = useReducer(runnerReducer, initialRun);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Judgement | undefined>();
  const [roll, setRoll] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sounding, setSounding] = useState<number | null>(null);
  const recordAnswer = useApp((s) => s.recordAnswer);
  const skills = useApp((s) => s.skills);
  const setProbe = useProbe((s) => s.set);

  useEffect(() => {
    dispatch({ type: 'start', items, lives, demo });
    setResult(undefined);
  }, [items, lives, demo, attempt]);

  const item = run.phase === 'demo' ? items[0] : run.items[run.index];
  const def = item ? GAMES[item.game] : undefined;

  const round: Round | undefined = useMemo(() => {
    if (!item || !def || run.phase === 'review' || run.phase === 'idle') return undefined;
    const level = run.phase === 'demo' ? item.range[0] : clamp(skills[item.game]?.level ?? item.range[0], item.range);
    const seed = item.seed ?? randomSeed();
    const r = def.generate(level, createRng(seed));
    return { ...r, seed, level, id: `${def.id}:${level}:${seed}:${run.index}` };
    // regenerate per round, not on every skill change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run.index, run.phase === 'demo', attempt, item, def]);

  const scoring = run.phase === 'scored' && !result;
  const playRound = useCallback(
    async (segment?: number) => {
      if (!round || !def) return;
      const which = segment === undefined ? promptSegments(def, round) : [segment];
      const segs = which.map((k) => round.segments[k] ?? []);
      const segOf = segs.flatMap((s, i) => s.map(() => which[i]));
      const ev = joinSegments(segs, def.gap ?? 0.35);
      setBusy(true);
      try {
        await playEvents(ev, { dry: scoring, onNote: (i) => setSounding(segOf[i] ?? null) });
      } finally {
        setBusy(false);
        setSounding(null);
      }
    },
    [round, def, scoring],
  );
  const playAny = useCallback(
    (ev: NoteEvent[], onNote?: (i: number) => void) => playEvents(ev, { dry: scoring, onNote }),
    [scoring],
  );

  const roundKey = round?.id;
  const firstPlay = useRef(true);
  useEffect(() => {
    if (!round) return;
    setResult(undefined);
    setProbe({ game: def?.id, level: round.level, seed: round.seed, phase: run.phase, lesson: lessonId });
    if (def?.autoplay === false) return;
    const t = setTimeout(() => void playRound(), firstPlay.current ? 500 : 350);
    firstPlay.current = false;
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roundKey]);

  const submit = useCallback(
    (r: unknown) => {
      if (!round || !def || result || run.phase === 'demo') return;
      const j = def.judge(round, r);
      setResult(j);
      dispatch({ type: 'judged', j, round });
      if (run.phase === 'scored') recordAnswer(def.id, round.level, round.seed, j.correct, def.maxLevel);
      const engine = getEngine();
      engine.stopAll(); // answering ends the prompt at once
      engine.play(cueEvents(j.correct ? 'good' : 'bad'), { dry: true, exclusive: false });
    },
    [round, def, result, run.phase, recordAnswer],
  );

  const next = () => {
    setRoll(false);
    getEngine().stopAll();
    setResult(undefined);
    dispatch({ type: 'next' });
  };

  if (run.phase === 'review') {
    return (
      <div className="rr">
        <ReviewPanel
          run={run}
          onAgain={() => { firstPlay.current = true; setAttempt((a) => a + 1); }}
          onDone={() => onDone({ accuracy: accuracy(run), score: run.score, run })}
        />
      </div>
    );
  }
  if (!round || !def) {
    return <div className="rr"><div className="muted">…</div></div>;
  }

  const Gadget = def.Gadget;
  const showAnswer = run.phase === 'demo' || !!result;
  const done = run.history.length;
  return (
    <div className="rr">
      <div className="rr-strip">
        <button className="ghost" aria-label="Exit" onClick={() => { getEngine().stopAll(); onExit(); }}><Icon name="x" /></button>
        <HelpButton name={def.name} help={gameHelp(def.id)} />
        <div className="rr-chip"><span className="lcd">{run.score}</span></div>
        {run.multiplier > 1 && <div className="rr-chip mult"><span className="lcd">×{run.multiplier}</span></div>}
        {run.lives !== null && (
          <div className="rr-chip" aria-label={`${run.lives} lives`}>{Array.from({ length: lives ?? 3 }, (_, i) => <Led key={i} on={i < (run.lives ?? 0)} color="red" />)}</div>
        )}
        <RateButton gadget={def.id} name={def.name} />
        <div className="rr-dots" aria-hidden="true">
          {Array.from({ length: run.total }, (_, i) => {
            const h = run.history[i];
            return <i key={i} className={h ? (h.judgement.correct ? 'done' : 'miss') : i === done && run.phase === 'scored' ? 'now' : ''} />;
          })}
        </div>
      </div>

      <div className="rr-stage" style={{ position: 'relative' }}>
        {run.phase !== 'scored' && (
          <div className="rr-badge">{run.phase === 'demo' ? <><Icon name="ear" size={14} /> watch</> : <><Icon name="star" size={14} /> try</>}</div>
        )}
        <Body finish={def.body} style={{ width: '100%', maxWidth: 420 }}>
          <Gadget
            key={`${round.id}-${attempt}`}
            round={round}
            phase={run.phase as never}
            play={playRound}
            playEvents={playAny}
            submit={submit}
            sounding={sounding}
            result={run.phase === 'demo' ? { correct: true, score: 1 } : result}
            showAnswer={showAnswer}
            disabled={!!result || run.phase === 'demo'}
          />
        </Body>
      </div>

      <div className={`rr-detail ${result ? (result.correct ? 'good' : 'bad') : ''}`} aria-live="polite">{result?.detail ?? ''}</div>

      <div className="rr-controls">
        <Pad label="Hear again" tone="grey" disabled={def.replay === false} onPress={() => void playRound()} glow={busy ? 'white' : undefined}><Icon name="replay" size={24} /></Pad>
        {showAnswer ? (
          <Pad label="Show keys" tone="black" onPress={() => setRoll(true)}><Icon name="keys" size={24} /></Pad>
        ) : (
          <span aria-hidden="true" />
        )}
        <Pad label="Next" tone="red" disabled={!showAnswer} onPress={next}><Icon name="next" size={26} /></Pad>
      </div>
      <PianoRoll events={round.reveal} open={roll} onClose={() => setRoll(false)} />
    </div>
  );
}
