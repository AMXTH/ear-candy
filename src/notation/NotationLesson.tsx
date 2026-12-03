import { useEffect, useMemo, useState } from 'react';
import type { Lesson } from '../curriculum/units';
import { NOTATION, type Task } from './exercises';
import { ExerciseView } from './ExerciseView';
import { createRng, randomSeed } from '../music/rng';
import type { Judgement } from '../games/core/types';
import { Body, Pad, Icon, Led } from '../ui/hw';
import { useApp } from '../state/store';
import { useProbe } from '../devnotes/probe';
import { HelpButton, RateButton } from '../ui/WidgetTools';
import { exerciseHelp } from '../ui/help';
import '../games/core/runner.css';

type Item = { id: string; task: Task; key: string };

export function NotationLesson({ lesson, onDone, onExit }: { lesson: Lesson; onDone: (acc: number) => void; onExit: () => void }) {
  const [attempt, setAttempt] = useState(0);
  const items = useMemo<Item[]>(() => {
    const out: Item[] = [];
    lesson.steps.forEach((s) => {
      if (s.kind !== 'notation' || !NOTATION[s.exercise]) return;
      for (let i = 0; i < s.count; i++) {
        const seed = randomSeed();
        out.push({ id: s.exercise, task: NOTATION[s.exercise].generate(s.level, createRng(seed)), key: `${s.exercise}-${i}-${seed}` });
      }
    });
    return out;
  }, [lesson, attempt]);
  const [i, setI] = useState(0);
  const [results, setResults] = useState<Judgement[]>([]);
  const record = useApp((s) => s.recordAnswer);
  const savePiece = useApp((s) => s.savePiece);
  const setProbe = useProbe((s) => s.set);
  const cur = items[i];
  const res = results[i];
  useEffect(() => {
    if (cur) setProbe({ exercise: cur.id, lesson: lesson.id, phase: res ? 'review' : 'scored' });
  }, [cur?.key, res, lesson.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!cur) {
    const acc = results.length ? results.reduce((a, r) => a + (r.correct ? Math.max(0.75, r.score) : r.score * 0.5), 0) / results.length : 0;
    const stars = acc >= 0.95 ? 3 : acc >= 0.85 ? 2 : acc >= 0.7 ? 1 : 0;
    return (
      <div className="page"><div className="review">
        <Body finish="graphite" style={{ padding: 20 }}>
          <div className="big lcd">{Math.round(acc * 100)}%</div>
          <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>{[1, 2, 3].map((k) => <Led key={k} on={stars >= k} color="amber" size={12} />)}</div>
        </Body>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 12 }}>
          <Pad label="Again" style={{ height: 60 }} onPress={() => { setResults([]); setI(0); setAttempt((a) => a + 1); }}><Icon name="replay" /></Pad>
          <Pad label="Done" tone="red" style={{ height: 60 }} onPress={() => onDone(acc)}><Icon name="check" size={26} /></Pad>
        </div>
      </div></div>
    );
  }

  return (
    <div className="page">
      <div className="rr" style={{ maxWidth: 560 }}>
        <div className="rr-strip">
          <button className="ghost" aria-label="Exit" onClick={onExit}><Icon name="x" /></button>
          <HelpButton name={NOTATION[cur.id].name} help={exerciseHelp(cur.id, cur.task)} />
          <RateButton gadget={`n:${cur.id}`} name={NOTATION[cur.id].name} />
          <div className="rr-dots">{items.map((_, k) => <i key={k} className={results[k] ? (results[k].correct ? 'done' : 'miss') : k === i ? 'now' : ''} />)}</div>
        </div>
        <ExerciseView
          key={cur.key}
          def={NOTATION[cur.id]}
          task={cur.task}
          taskKey={cur.key}
          result={res}
          onJudged={(j, resp) => {
            setResults((r) => { const n = [...r]; n[i] = j; return n; });
            record(`n:${cur.id}`, 1, 0, j.correct, 3);
            if (cur.task.freeform && j.correct && typeof resp !== 'number') {
              const at = Date.now();
              savePiece({ id: `p${at}`, title: new Date(at).toLocaleDateString(), at, score: resp });
            }
          }}
        />
        <div className={`rr-detail ${res ? (res.correct ? 'good' : 'bad') : ''}`} aria-live="polite">{res?.detail ?? ''}</div>
        <Pad label="Next" tone="red" style={{ height: 56 }} disabled={!res} onPress={() => setI((k) => k + 1)}><Icon name="next" size={26} /></Pad>
      </div>
    </div>
  );
}
